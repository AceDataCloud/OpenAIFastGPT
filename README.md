# Ace Data Cloud OpenAI Text for FastGPT

![OpenAI](logo.png)

Use a service-scoped Ace Data Cloud application key for one confirmed text request from a FastGPT workflow. The two tools use the distinct [Chat Completions and Responses APIs](https://docs.acedata.cloud/openapi/openai.json). This community integration is maintained by Ace Data Cloud and is not an OpenAI endorsement. Image generation remains in the separate GPT Image plugin.

## Quick start

1. Install the plugin and configure an application key that can use the desired OpenAI API and model. [Applications](https://platform.acedata.cloud/console/applications)
2. Add **OpenAI Chat Completions** or **OpenAI Responses text** to a workflow. Enter a text-capable model available to your application, a prompt of up to 8000 characters, and an output-token limit. The default model is `gpt-4.1-mini`.
3. Optionally connect **Prior text turns** from the same conversation, for example `[{"role":"user","content":"Where is the Eiffel Tower?"},{"role":"assistant","content":"Paris."}]`. The current prompt is appended as the next user message.
4. Confirm the request may use credits, run once, and pass **Answer text** to a later node. The output also reports the requested and returned model, status, token counts, and trace ID. Chat status `length` means the output reached its limit.

Each call is stateless and non-streaming. The workflow supplies prior turns explicitly in the role/content format above; map any differently shaped FastGPT history before connecting it. The plugin neither stores history nor associates it with users. Pass only the current user's own history. Up to 40 user/assistant turns and 64,000 combined characters are accepted, with at most 8,000 characters per turn. Prior text counts toward input usage. Attachments and function tools are not supported. A model's availability, limits and billing depend on the application and current platform terms; choosing a model does not grant access. On timeout, check the original application request before retrying. [Privacy](PRIVACY.md)

## Development

Use Node.js 22+ and pnpm 10. Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm run type-check`, `pnpm run build`, `pnpm run check`, and `pnpm run pack`. Tests use fixtures and make no paid requests. [Apache 2.0 license](LICENSE) · [Product artwork](https://cdn.acedata.cloud/7dljuv.png)
