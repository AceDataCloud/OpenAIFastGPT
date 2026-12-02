import {
  createToolHandler,
  defineToolSet,
  type InputSchemaMetaType,
  type OutputSchemaMetaType,
  type SecretSchemaMetaType
} from '@fastgpt-plugin/sdk-factory';
import z from 'zod';
import { chatCompletion, responseText } from './src/client.ts';

const secretSchema = z.object({
  apiKey: z.string().min(1).meta({
    title: 'Ace Data Cloud API key',
    description: 'Application key without Bearer.',
    isSecret: true
  } satisfies SecretSchemaMetaType)
});

const inputSchema = z.object({
  model: z.string().trim().min(1).max(128).default('gpt-4.1-mini').meta({
    title: 'Text model',
    description: 'A text-capable model supported by the selected endpoint and your application.'
  } satisfies InputSchemaMetaType),
  prompt: z.string().trim().min(1).max(8000).meta({
    title: 'Workflow text',
    description: 'One prompt or text from a preceding workflow node.',
    isToolParam: true
  } satisfies InputSchemaMetaType),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().min(1).max(8000)
  })).max(40).optional().meta({
    title: 'Prior text turns',
    description: 'Optional user/assistant text messages from this same conversation; passed in order and billed as input.',
    isToolParam: true
  } satisfies InputSchemaMetaType),
  maxOutputTokens: z.number().int().min(1).max(4096).default(1024).meta({
    title: 'Maximum output tokens',
    description: 'Limit passed to the selected API.'
  } satisfies InputSchemaMetaType),
  confirmed: z.boolean().default(false).meta({
    title: 'Confirm billable request',
    description: 'Enable after confirming this request can use credits.'
  } satisfies InputSchemaMetaType)
});

const outputSchema = z.object({
  answer: z.string().meta({ title: 'Answer text' } satisfies OutputSchemaMetaType),
  requestedModel: z.string().meta({ title: 'Requested model' } satisfies OutputSchemaMetaType),
  reportedModel: z.string().meta({ title: 'Model reported by the API' } satisfies OutputSchemaMetaType),
  status: z.enum(['completed', 'length']).meta({ title: 'Result status' } satisfies OutputSchemaMetaType),
  inputTokens: z.number().nullable().meta({ title: 'Reported input tokens' } satisfies OutputSchemaMetaType),
  outputTokens: z.number().nullable().meta({ title: 'Reported output tokens' } satisfies OutputSchemaMetaType),
  traceId: z.string().meta({ title: 'Trace ID' } satisfies OutputSchemaMetaType)
});

const chat = createToolHandler({
  secretSchema,
  inputSchema,
  outputSchema,
  handler: async (input, ctx) => chatCompletion(input, ctx.secrets?.apiKey ?? '')
});

const responses = createToolHandler({
  secretSchema,
  inputSchema,
  outputSchema,
  handler: async (input, ctx) => responseText(input, ctx.secrets?.apiKey ?? '')
});

export default defineToolSet({
  manifest: {
    pluginId: 'acedataOpenAI',
    version: '0.1.2',
    name: { en: 'Ace Data Cloud OpenAI Text', 'zh-CN': 'Ace Data Cloud OpenAI 文本' },
    description: {
      en: 'Run one confirmed text request through Chat Completions or Responses with an Ace application key.',
      'zh-CN': '使用 Ace 应用密钥，通过 Chat Completions 或 Responses 确认并执行一次文本请求。'
    },
    versionDescription: { en: 'Accept explicit prior text turns', 'zh-CN': '支持传入此前的文本对话' },
    author: 'Ace Data Cloud',
    repoUrl: 'https://github.com/AceDataCloud/OpenAIFastGPT',
    tutorialUrl: 'https://github.com/AceDataCloud/OpenAIFastGPT#quick-start',
    tags: ['productivity'],
    permission: []
  },
  secretSchema,
  children: [
    {
      id: 'chatCompletion',
      name: { en: 'OpenAI Chat Completions', 'zh-CN': 'OpenAI Chat Completions' },
      description: { en: 'Run one stateless Chat Completions text request.', 'zh-CN': '执行一次无状态的 Chat Completions 文本请求。' },
      toolDescription: 'After confirming the credit cost, send one text prompt to the selected Chat Completions model.',
      handler: chat
    },
    {
      id: 'responses',
      name: { en: 'OpenAI Responses text', 'zh-CN': 'OpenAI Responses 文本' },
      description: { en: 'Run one stateless Responses text request.', 'zh-CN': '执行一次无状态的 Responses 文本请求。' },
      toolDescription: 'After confirming the credit cost, send one text prompt to the selected Responses model.',
      handler: responses
    }
  ]
});
