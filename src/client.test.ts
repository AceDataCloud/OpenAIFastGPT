import { afterEach, expect, test, vi } from 'vitest';
import { chatCompletion, responseText } from './client.js';

const input = { model: 'gpt-4.1-mini', prompt: 'Summarize these notes.', maxOutputTokens: 512, confirmed: true };
const chat = {
  model: 'gpt-4.1-mini-2025-04-14',
  choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Summary.', reasoning_content: 'private reasoning' } }],
  usage: { prompt_tokens: 8, completion_tokens: 3 }
};
const responses = {
  status: 'completed',
  model: 'gpt-4.1-mini-2025-04-14',
  output: [
    { type: 'reasoning', summary: [{ text: 'private reasoning' }] },
    { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Summary.' }] }
  ],
  usage: { input_tokens: 8, output_tokens: 3 }
};
afterEach(() => vi.unstubAllGlobals());

test('Chat Completions sends one bounded request and reports text and usage', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(chat, { headers: { 'x-trace-id': 'trace-fixture' } }));
  vi.stubGlobal('fetch', fetchMock);
  await expect(chatCompletion(input, 'fixture-key')).resolves.toEqual({
    answer: 'Summary.', requestedModel: input.model, reportedModel: chat.model, status: 'completed',
    inputTokens: 8, outputTokens: 3, traceId: 'trace-fixture'
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0]!;
  expect(url).toBe('https://api.acedata.cloud/openai/chat/completions');
  expect(options.redirect).toBe('error');
  expect(options.headers.Authorization).toBe('Bearer fixture-key');
  expect(JSON.parse(options.body)).toEqual({ model: input.model, messages: [{ role: 'user', content: input.prompt }], stream: false, store: false, max_completion_tokens: 512 });
});

test('Responses uses its own endpoint and returns only completed assistant output text', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(responses));
  vi.stubGlobal('fetch', fetchMock);
  const result = await responseText(input, 'fixture-key');
  expect(result).toEqual({ answer: 'Summary.', requestedModel: input.model, reportedModel: responses.model, status: 'completed', inputTokens: 8, outputTokens: 3, traceId: '' });
  expect(JSON.stringify(result)).not.toContain('private reasoning');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0]!;
  expect(url).toBe('https://api.acedata.cloud/openai/responses');
  expect(options.redirect).toBe('error');
  expect(JSON.parse(options.body)).toEqual({ model: input.model, input: input.prompt, stream: false, background: false, store: false, max_output_tokens: 512 });
});

test('omitted optional inputs receive defaults when the host does not apply schema defaults', async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(Response.json(chat)).mockResolvedValueOnce(Response.json(responses));
  vi.stubGlobal('fetch', fetchMock);
  await expect(chatCompletion({ prompt: 'Hello', confirmed: true }, 'fixture-key')).resolves.toMatchObject({ requestedModel: 'gpt-4.1-mini' });
  await expect(responseText({ prompt: 'Hello', confirmed: true }, 'fixture-key')).resolves.toMatchObject({ requestedModel: 'gpt-4.1-mini' });
  expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ model: 'gpt-4.1-mini', messages: [{ role: 'user', content: 'Hello' }], stream: false, store: false, max_completion_tokens: 1024 });
  expect(JSON.parse(fetchMock.mock.calls[1]![1].body)).toEqual({ model: 'gpt-4.1-mini', input: 'Hello', stream: false, background: false, store: false, max_output_tokens: 1024 });
});

test('both endpoints forward explicit prior text turns without creating server-side state', async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(Response.json(chat)).mockResolvedValueOnce(Response.json(responses));
  vi.stubGlobal('fetch', fetchMock);
  const history = [
    { role: 'user' as const, content: 'What is the capital of France?' },
    { role: 'assistant' as const, content: 'Paris.' }
  ];
  const current = { ...input, prompt: 'What country is that in?', history };
  await chatCompletion(current, 'fixture-key');
  await responseText(current, 'fixture-key');
  const chatBody = JSON.parse(fetchMock.mock.calls[0]![1].body);
  const responsesBody = JSON.parse(fetchMock.mock.calls[1]![1].body);
  expect(chatBody.messages).toEqual([...history, { role: 'user', content: current.prompt }]);
  expect(responsesBody.input).toEqual([
    ...history.map((turn) => ({ type: 'message', ...turn })),
    { type: 'message', role: 'user', content: current.prompt }
  ]);
  expect(chatBody.store).toBe(false);
  expect(responsesBody.store).toBe(false);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('rejects unsupported, empty and oversized history before a paid request', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  for (const history of [
    [{ role: 'system', content: 'unexpected' }],
    [{ role: 'assistant', content: '' }],
    Array.from({ length: 41 }, () => ({ role: 'user', content: 'x' })),
    Array.from({ length: 9 }, () => ({ role: 'user', content: 'x'.repeat(8000) }))
  ]) {
    await expect(chatCompletion({ ...input, history } as never, 'fixture-key')).rejects.toThrow('history');
  }
  expect(fetchMock).not.toHaveBeenCalled();
});

test('confirmation, key, prompt, model and token bounds fail before any request', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  await expect(chatCompletion({ ...input, confirmed: false }, 'fixture-key')).rejects.toThrow('Confirm');
  await expect(responseText({ ...input, prompt: '字'.repeat(8001) }, 'fixture-key')).rejects.toThrow('8000');
  await expect(chatCompletion({ ...input, model: '../invalid' }, 'fixture-key')).rejects.toThrow('model');
  await expect(responseText({ ...input, maxOutputTokens: 4097 }, 'fixture-key')).rejects.toThrow('4096');
  await expect(chatCompletion(input, 'Bearer fixture-key')).rejects.toThrow('without the Bearer prefix');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('Chat Completions reports length and rejects refusal or non-text output', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ ...chat, usage: undefined, choices: [{ ...chat.choices[0], finish_reason: 'length' }] }))
    .mockResolvedValueOnce(Response.json({ ...chat, choices: [{ finish_reason: 'content_filter', message: { role: 'assistant', content: null, refusal: 'refused' } }] }));
  vi.stubGlobal('fetch', fetchMock);
  await expect(chatCompletion(input, 'fixture-key')).resolves.toMatchObject({ status: 'length', inputTokens: null, outputTokens: null });
  await expect(chatCompletion(input, 'fixture-key')).rejects.toThrow('usable final text');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('Responses rejects incomplete and non-text output instead of treating it as success', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ ...responses, status: 'incomplete' }))
    .mockResolvedValueOnce(Response.json({ ...responses, output: [{ type: 'function_call', name: 'tool' }] }));
  vi.stubGlobal('fetch', fetchMock);
  await expect(responseText(input, 'fixture-key')).rejects.toThrow('completed text response');
  await expect(responseText(input, 'fixture-key')).rejects.toThrow('completed text response');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('access and rate-limit errors omit response bodies and do not retry', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: 'private diagnostic' }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ error: 'private diagnostic' }, { status: 429 }));
  vi.stubGlobal('fetch', fetchMock);
  await expect(chatCompletion(input, 'fixture-key')).rejects.toThrow('HTTP 403');
  const limited = responseText(input, 'fixture-key');
  await expect(limited).rejects.toThrow('HTTP 429');
  await expect(limited).rejects.not.toThrow('private diagnostic');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('ambiguous transport failures make one request and require checking the original', async () => {
  const fetchMock = vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError'));
  vi.stubGlobal('fetch', fetchMock);
  await expect(responseText(input, 'fixture-key')).rejects.toThrow('Check the original application request');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
