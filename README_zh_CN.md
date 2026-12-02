# Ace Data Cloud OpenAI 文本工作流

在 FastGPT 中使用 Ace Data Cloud 应用密钥，分别调用 Chat Completions 或 Responses 完成一次经确认的文本请求。选择应用已获准使用的文本模型，设置提示词及输出 token 上限，再确认本次请求可使用 Credits。节点返回文本、请求和实际模型、状态、token 用量与 trace ID。Chat 的 `length` 表示输出达到上限。

两种调用均无状态、非流式；首版不支持附件、函数工具和多轮历史。超时后先检查原请求，避免重复扣费。图片生成请使用独立的 GPT Image 插件。

[英文使用指南](README.md) · [API 规范](https://docs.acedata.cloud/openapi/openai.json) · [隐私说明](PRIVACY.md)
