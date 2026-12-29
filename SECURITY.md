# Security Policy（安全策略）

## 架构与隐私承诺

- 本扩展 **100% 在用户浏览器本地运行**，无需外部后端服务或 API Key。
- 不收集、不存储、不传输学习通账号密码或任何作业/试卷/图片数据到第三方服务。
- 仅在检测到超星加密字体（`font-cxsecret`）时，从 `https://cdn.ocsjs.com/resources/font/table.json` 拉取只读字体指纹映射表（不附带 Cookie，且缓存在本地 `chrome.storage.local`）。

## 已内置的安全防护

| 风险类别 | 防护措施 |
| --- | --- |
| **SSRF / 内网探测** | `background.js` 限制 HTML/JSON 请求仅允许 `chaoxing.com` / `cldisk.com` / `xueyinonline.com`（含重定向后复核）；图片与下载请求通过 `isSafePublicImageUrl` 拦截回环、私网、链路本地、云元数据、非规范 IPv4 及 IPv6 私网/映射地址。 |
| **凭据泄漏** | 第三方域名图片请求强制 `credentials: "omit"`；仅向受信任的学习通域名携带登录态。 |
| **XSS / SVG 注入** | `parser.js` 移除危险 HTML/SVG 标签、事件属性、`javascript:`/`vbscript:`/`data:text/html` 协议与危险内联样式。 |
| **跨站消息伪造** | `frame_bridge.js` 与 `content.js` 严格校验 `event.origin`，使用定向 `postMessage` 并过滤跨框架 URL 载荷。 |
| **Zip Slip / 保留文件名** | `zip.js`、`background.js`、`parser.js` 与文件夹写入逻辑统一清洗控制字符、`.`/`..` 遍历段、尾随点/空格，并为 Windows 保留名（`CON`、`PRN`、`AUX`、`NUL`、`COM1-9`、`LPT1-9`）加前缀。 |
| **表格公式注入 & XML 损坏** | `xlsx.js` 全程采用 `inlineStr`（不生成 `<f>` 公式节点）并截断至 32,767 字符内；`docx.js` 与 `xlsx.js` 均剥离非法 XML 控制字符与孤立 UTF-16 代理项。 |
| **混合内容 & 限流保护** | 学习通 `http://` 资源自动升级为 `https://`，内置超时控制、响应体上限与 `sender.id` 校验。 |

## 漏洞报告方式

如果你发现了安全漏洞，请**不要**在公开 Issue 中直接贴出可利用细节：

- 优先通过 GitHub 仓库的 **Security → Report a vulnerability**（Private Vulnerability Reporting）私密提交；
- 若该入口未开启，可先开一个不包含利用细节和敏感数据的 Issue 说明需要私密联系，维护者会及时跟进。

请勿提交任何真实账号凭据、Cookie 或他人隐私数据。
