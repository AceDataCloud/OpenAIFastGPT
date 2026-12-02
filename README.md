# Ace Data Cloud OpenAI Text for FastGPT

![OpenAI](logo.png)

Use a service-scoped Ace Data Cloud application key for one confirmed text request from a FastGPT workflow. The two tools use the distinct [Chat Completions and Responses APIs](https://docs.acedata.cloud/openapi/openai.json). This community integration is maintained by Ace Data Cloud and is not an OpenAI endorsement. Image generation remains in the separate GPT Image plugin.

## Quick start

1. Install the plugin and configure an application key that can use the desired OpenAI API and model. [Applications](https://platform.acedata.cloud/console/applications)
2. Add **OpenAI Chat Completions** or **OpenAI Responses text** to a workflow. Enter a text-capable model available to your application, a prompt of up to 8000 characters, and an output-token limit. The default model is `gpt-4.1-mini`.
3. Confirm the request may use credits, run once, and pass **Answer text** to a later node. The output also reports the requested and returned model, status, token counts, and trace ID. Chat status `length` means the output reached its limit.

Each call is stateless and non-streaming. These tools do not support attachments, function tools, or multi-turn history. A model's availability, limits and billing depend on the application and current platform terms; choosing a model does not grant access. On timeout, check the original application request before retrying. [Privacy](PRIVACY.md)

## Development

Use Node.js 22+ and pnpm 10. Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm run type-check`, `pnpm run build`, `pnpm run check`, and `pnpm run pack`. Tests use fixtures and make no paid requests. [Apache 2.0 license](LICENSE) · [Product artwork](https://cdn.acedata.cloud/7dljuv.png)
