# 中文发布校对 · Local Proofreader ZH

Windows x64 + Chrome 的免费中文校对扩展。输入停顿后自动检查，也可手动重新检查。红线标出疑似错字，点击建议才会替换。适用于普通输入框及标准富文本编辑器。特定网站、自定义编辑器和专有名词的效果可能不同。

## 安装
1. 下载本项目 ZIP，解压到长期保留的位置。安装 Python 3.12 x64，勾选 Add python.exe to PATH。
2. 双击 install.cmd。首次安装需要连接 PyPI 和 Hugging Face，下载依赖和约 474 MB 的模型，并校验模型和词表。
3. 双击 start.cmd，保留窗口。第一次启动会在 extension 文件夹生成本机专用连接密钥。
4. 在 Chrome 打开 chrome://extensions，启用开发者模式，选择“加载已解压的扩展程序”，选本项目的 extension 文件夹，刷新要使用的网页。
5. 在描述框输入“欢迎大家关住我们”，稍等后点击“住 → 注”。以后每次使用时运行 start.cmd 即可。如显示服务错误，查看启动窗口；如端口已占用，请先关闭之前启动的校对服务。

日常推理仅使用本机 CPU，文案只发送到 127.0.0.1:18743。扩展请求网页访问权限以识别输入区域，跳过密码框。可以在 Chrome 的扩展详情中限制允许访问的站点。模型可能误报或漏报，请逐条确认。

## English
Free offline Chinese spelling suggestions for Chrome on 64-bit Windows. Install Python 3.12 x64 with PATH enabled, extract the project, run install.cmd once (internet required), then run start.cmd and leave it open. At chrome://extensions enable Developer mode and load the extension folder. Refresh the page and type Chinese in an editable field. Suggestions run on your computer. English proofreading, macOS, Safari and other browsers are outside this initial release.

## Licenses and feedback
Project code: MIT (LICENSE). The installer fetches [MacBERT4CSC](https://huggingface.co/shibing624/macbert4csc-base-chinese) separately under its Apache-2.0 license. See also [Pycorrector](https://github.com/shibing624/pycorrector). Runtime packages retain their upstream licenses.

反馈请附浏览器版本、输入框类型、可公开的示例句、预期与实际结果。请勿上传个人文案或本机密钥。
