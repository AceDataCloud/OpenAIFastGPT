# Privacy

The plugin sends the confirmed prompt, any explicitly supplied prior text turns, and the application key to `api.acedata.cloud` over HTTPS. It requests `store: false` and adds no separate telemetry or persistent storage. The workflow must supply the correct user's history; the plugin does not isolate histories on its behalf.

Store the application key through the FastGPT plugin secret. Application records follow the [Ace Data Cloud privacy terms](https://platform.acedata.cloud/privacy).
