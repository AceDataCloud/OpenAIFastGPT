export type HistoryTurn = { role: 'user' | 'assistant'; content: string };

export type TextInput = {
  model?: string;
  prompt: string;
  history?: HistoryTurn[] | null | undefined;
  maxOutputTokens?: number;
  confirmed?: boolean;
};

export type TextOutput = {
  answer: string;
  requestedModel: string;
  reportedModel: string;
  status: 'completed' | 'length';
  inputTokens: number | null;
  outputTokens: number | null;
  traceId: string;
};

const origin = 'https://api.acedata.cloud';

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function tokens(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function validate(input: TextInput, apiKey: string): {
  model: string; prompt: string; history: HistoryTurn[]; key: string; maxOutputTokens: number;
} {
  const key = apiKey.trim();
  if (!key || /^Bearer\s/i.test(key)) throw new Error('Enter the application API key without the Bearer prefix.');
  const model = input.model == null ? 'gpt-4.1-mini' : typeof input.model === 'string' ? input.model.trim() : '';
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
  const maxOutputTokens = input.maxOutputTokens ?? 1024;
  if (!/^[A-Za-z0-9][A-Za-z0-9:._-]{0,127}$/.test(model)) throw new Error('Enter a valid text model name.');
  if (!prompt || prompt.length > 8000) throw new Error('Enter text up to 8000 characters.');
  if (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 1 || maxOutputTokens > 4096) {
    throw new Error('Set the output token limit between 1 and 4096.');
  }
  const rawHistory: unknown = input.history ?? [];
  if (!Array.isArray(rawHistory) || rawHistory.length > 40) throw new Error('Provide at most 40 text history turns.');
  const history: HistoryTurn[] = [];
  let historyChars = 0;
  for (const rawTurn of rawHistory) {
    const turn = object(rawTurn);
    if (!turn || (turn.role !== 'user' && turn.role !== 'assistant') ||
        typeof turn.content !== 'string' || !turn.content.trim() || turn.content.length > 8000) {
      throw new Error('Each history turn must have a user or assistant role and nonempty text up to 8000 characters.');
    }
    historyChars += turn.content.length;
    if (historyChars > 64000) throw new Error('Keep the combined history within 64000 characters.');
    history.push({ role: turn.role, content: turn.content });
  }
  if (input.confirmed !== true) throw new Error('Confirm the billable request before running this tool.');
  return { model, prompt, history, key, maxOutputTokens };
}

async function post(path: string, key: string, payload: unknown): Promise<{ body: Record<string, unknown>; traceId: string }> {
  let response: Response;
  try {
    response = await fetch(origin + path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(60_000)
    });
  } catch {
    throw new Error('Could not confirm the completion request. Check the original application request before retrying.');
  }
  if (!response.ok) throw new Error(`Ace Data Cloud HTTP ${response.status}. Check application access and the original request.`);
  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    throw new Error('Ace Data Cloud returned invalid JSON.');
  }
  const body = object(raw);
  if (!body || body.error) throw new Error('Ace Data Cloud did not return a usable response.');
  const traceId = typeof body.trace_id === 'string' ? body.trace_id : response.headers.get('x-trace-id') ?? '';
  return { body, traceId };
}

export async function chatCompletion(input: TextInput, apiKey: string): Promise<TextOutput> {
  const { model, prompt, history, key, maxOutputTokens } = validate(input, apiKey);
  const { body, traceId } = await post('/openai/chat/completions', key, {
    model,
    messages: [...history, { role: 'user', content: prompt }],
    stream: false,
    store: false,
    max_completion_tokens: maxOutputTokens
  });
  const choice = Array.isArray(body.choices) && body.choices.length === 1 ? object(body.choices[0]) : undefined;
  const message = object(choice?.message);
  const reason = choice?.finish_reason;
  if (!message || message.role !== 'assistant' || typeof message.content !== 'string' || !message.content.trim() ||
      (reason !== 'stop' && reason !== 'length') || typeof body.model !== 'string' || !body.model) {
    throw new Error('Ace Data Cloud did not return a usable final text completion.');
  }
  const usage = object(body.usage);
  return {
    answer: message.content,
    requestedModel: model,
    reportedModel: body.model,
    status: reason === 'length' ? 'length' : 'completed',
    inputTokens: tokens(usage?.prompt_tokens),
    outputTokens: tokens(usage?.completion_tokens),
    traceId
  };
}

export async function responseText(input: TextInput, apiKey: string): Promise<TextOutput> {
  const { model, prompt, history, key, maxOutputTokens } = validate(input, apiKey);
  const { body, traceId } = await post('/openai/responses', key, {
    model,
    input: history.length
      ? [...history, { role: 'user', content: prompt }].map((turn) => ({ type: 'message', ...turn }))
      : prompt,
    stream: false,
    background: false,
    store: false,
    max_output_tokens: maxOutputTokens
  });
  if (body.status !== 'completed' || !Array.isArray(body.output) || typeof body.model !== 'string' || !body.model) {
    throw new Error('Ace Data Cloud did not return a completed text response.');
  }
  const pieces: string[] = [];
  for (const raw of body.output) {
    const item = object(raw);
    if (item?.type !== 'message' || item.role !== 'assistant' || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      const content = object(part);
      if (content?.type === 'output_text' && typeof content.text === 'string' && content.text.trim()) pieces.push(content.text);
    }
  }
  if (!pieces.length) throw new Error('Ace Data Cloud did not return a completed text response.');
  const usage = object(body.usage);
  return {
    answer: pieces.join('\n'),
    requestedModel: model,
    reportedModel: body.model,
    status: 'completed',
    inputTokens: tokens(usage?.input_tokens),
    outputTokens: tokens(usage?.output_tokens),
    traceId
  };
}
