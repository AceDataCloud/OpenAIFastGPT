# Ace Data Cloud OpenAI 文本工作流

在 FastGPT 中使用 Ace Data Cloud 应用密钥，分别调用 Chat Completions 或 Responses 完成一次经确认的文本请求。选择应用已获准使用的文本模型，设置提示词及输出 token 上限，再确认本次请求可使用 Credits。节点返回文本、请求和实际模型、状态、token 用量与 trace ID。Chat 的 `length` 表示输出达到上限。

可选的“此前文本对话”接收当前会话的 user/assistant 消息数组，例如 `[{"role":"user","content":"埃菲尔铁塔在哪里？"},{"role":"assistant","content":"巴黎。"}]`；当前提示词会作为下一条 user 消息追加。最多 40 条、合计 64,000 字符，每条最多 8,000 字符；历史内容计入输入用量。

两种调用均无状态、非流式。历史由工作流显式传入；如果 FastGPT 历史的结构不同，请先转换为上面的 role/content 格式。插件不保存或按用户隔离历史，请仅传入当前用户自己的内容。暂不支持附件和函数工具。超时后先检查原请求，避免重复扣费。图片生成请使用独立的 GPT Image 插件。

[英文使用指南](README.md) · [API 规范](https://docs.acedata.cloud/openapi/openai.json) · [隐私说明](PRIVACY.md)
