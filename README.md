# Chaoxing Study Exporter（学习通作业完整提取助手）

[![Version](https://img.shields.io/badge/version-v4.1.0-2563eb)](https://github.com/Dy-wcl/chaoxing-study-exporter/releases/tag/v4.1.0)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0f172a)](./manifest.json)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-zero-16a34a)](#架构与文件说明)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b)](./LICENSE)

Zero-dependency Chrome / Edge Manifest V3 extension for **Chaoxing / 超星学习通（泛雅）**: pick courses directly from your Personal Space (`i.chaoxing.com/base`), automatically sync viewable exams, homework, AI practice & classroom quizzes, and export them to integrated **A4 PDF**, **long PNG**, **Word (`.docx`)**, **Excel (`.xlsx`)**, **ZIP**, or a **local folder** in one click.

> **合规与隐私声明**：本扩展 **100% 在浏览器本地运行**，不收集账号密码，无需任何 API Key，不向第三方服务器上传你的作业、试卷或照片。本工具**仅用于课后与考后复习归档**，只读取已完成作业/练习及教师允许查看的考后试卷（带「查看试卷详情」入口）；不会触碰未开始或进行中的考试，也不会绕过「本试卷考后不允许查看」等权限限制。

---

## 核心特性

### 1. 个人空间直选课程 + 四源自动同步
- 登录学习通「个人空间」页面（`https://i.chaoxing.com/base`）后，无需逐个打开课程标签页，直接在右下角悬浮面板中选择课程（支持搜索课程名/教师、筛选「进行中 / 已结课」、自动展开课程文件夹）。
- 点击任意课程后并行同步四个栏目：
  - **考试（Exam）**：自动检测每场已交卷考试是否允许查看试卷详情，灰显锁定「考后不允许查看 / 未完成」条目，绝不触发 `goTest`。
  - **作业（Homework）**：提取完整题干、公式、手写作业高清原图、参考答案、解析与教师批语。
  - **AI实践（AI Practice）**：自动选择已评估的最高分/最终作答记录及评分细则。
  - **随堂练习（Quiz）**：提取题干、选项、个人作答、标准答案与错题标记（兼容多种接口返回结构）。
- 支持面板顶栏「← 换课」无缝切换，已读取课程带绿色缓存圆点，再次点开秒级恢复。

### 2. 三种排版模式（预览与导出完全所见即所得）
| 模式 | 说明 | 适用场景 |
| --- | --- | --- |
| **先题后答**（默认） | 全部题目按顺序在前，作答/答案/批语按相同顺序在后（PDF/Word 自动换页；Excel 自动分双表；ZIP/文件夹分 `01_全部题目/` 与 `02_我的作业/`） | 考前模拟刷题 + 集中对答案 |
| **纯题总合** | 仅汇总全部选中题目，自动排除个人作答照片与记录 | 制作空白题卷、分享复习题集 |
| **每题合卡** | 每道题将题干与作答/答案拼在同一张卡片里 | 逐题复盘与错题对照 |

### 3. 六种零依赖导出格式
- **整合 A4 PDF**：原生 PDF 1.4 写入（`DCTDecode` JPEG），智能防断页、动态切分超长内容、自带封面与分隔条。
- **整合长图 PNG**：无缝拼接 2× 高清长图，超过 16,000px 自动按整题边界分卷打包 ZIP。
- **原生 Word（`.docx`）**：标准 OOXML 文档，自动内嵌公式与手写作业原图（绿=答案、蓝=解析、橙=批语）。
- **原生 Excel（`.xlsx`）**：标准 SpreadsheetML 工作簿，冻结首行、自动筛选（`autoFilter`）、斑马纹与错题浅红高亮，附带「汇总总览」表；所有文本使用 `inlineStr`（防公式注入）并安全截断至 32,767 字符上限内。
- **ZIP 打包**：原生 UTF-8 ZIP 归档，附带 Markdown 复习汇总与可打印的离线 HTML 浏览页。
- **真·一键存文件夹**：基于 File System Access API，只需选择 1 次目录，后续静默写入全部文件，告别反复「另存为」弹窗。

### 4. 全屏挑题工作台 + 排版增强 + 安全加固
- **预览挑题工作台**：按「全部题 / 仅错题 / 含作业图」筛选并逐题勾选，支持「先题后答」上下分区跳转与双向勾选同步；已拉取资源全程会话缓存，预览后导出任意格式无需重新加载。
- **离线公式与字体解密**：内置离线 LaTeX 数学/矩阵/分段函数渲染引擎，并集成 `font-cxsecret` 加密字体自动解密与请求限流保护。
- **自然正序排序**：支持切换「正序↑ / 原序↓」，智能识别「作业一～十一」「第一次～第六次作业」「第一章单元测试」「1.1～4.3 随堂练习」。
- **内置安全防护**：详见 [SECURITY.md](./SECURITY.md)。

---

## 安装教程

### 方式一：下载 Release 压缩包（推荐）
1. 前往 [Releases](https://github.com/Dy-wcl/chaoxing-study-exporter/releases/tag/v4.1.0) 下载最新版分享包并完整解压到固定目录（解压后请勿移动或删除该文件夹）。
2. 打开浏览器扩展管理页：
   - Chrome：`chrome://extensions/`
   - Edge：`edge://extensions/`
3. 开启右上角（Edge 为左侧）**开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择**直接包含 `manifest.json` 的那一层文件夹**。

### 方式二：Git 克隆
```bash
git clone https://github.com/Dy-wcl/chaoxing-study-exporter.git
```
同样在扩展管理页开启开发者模式后加载该仓库目录即可。

---

## 快速使用

1. 登录超星学习通网页版，停留在「个人空间」（`https://i.chaoxing.com/base`），新装/更新后先按 `F5` 刷新。
2. 点击右下角蓝色按钮 **学习通全能提取** 展开面板（按住顶栏可拖动位置）。
3. 点击目标课程，等待几秒自动同步可提取的考试、作业、AI实践与随堂练习。
4. 勾选要提取的条目、内容模块（完整题干 / 我的作答 / 参考答案 / 批语与解析）与排版模式，点击底部按钮直接导出或进入 **预览挑题工作台**。

更多细节与常见问题见 [插件使用说明.txt](./插件使用说明.txt)。

---

## 架构与文件说明

本项目无构建步骤、无 npm 运行时依赖，所有文件均直接由 Chrome/Edge Manifest V3 加载：

| 文件 | 职责 |
| --- | --- |
| `manifest.json` | Manifest V3 清单与内容脚本匹配规则 |
| `background.js` | 跨子域抓取服务（域名白名单、私网/元数据 IP SSRF 拦截、凭据隔离、超时与体积上限） |
| `content.js` | Shadow DOM 悬浮面板、个人空间选课、四源同步、全屏挑题工作台与导出调度 |
| `frame_bridge.js` | 课程/作业/任务/考试列表 iframe 通信桥（严格校验 `event.origin`） |
| `parser.js` | 多题型 DOM/JSON 解析、XSS/SVG 清洗、混合内容 `http→https` 升级与离线 LaTeX 渲染 |
| `renderer.js` | 2× Retina 完整卡片渲染、LRU 缓存与多卷高清长图合成 |
| `pdf.js` | 零依赖多页 A4 PDF 1.4 写入器 |
| `docx.js` | 零依赖原生 Word (`.docx`) OOXML 生成器 |
| `xlsx.js` | 零依赖原生 Excel (`.xlsx`) SpreadsheetML 生成器 |
| `zip.js` | 零依赖 UTF-8 Store 模式 ZIP 打包器（含 Zip Slip / Windows 保留名防护） |
| `font_cipher.js` | 超星 `font-cxsecret` 加密字体解密引擎 |
| `styles.js` | 隔离在 Shadow DOM 内的界面样式表 |
| `icon.png` | 扩展图标 |

---

## 开源致谢与第三方许可

- 加密字体解密思路及部分超星多题型 DOM 适配参考了 [suyu-ops/chaoxing-question-exporter](https://github.com/suyu-ops/chaoxing-question-exporter)（MIT License）。
- `font_cipher.js` 内嵌以下 MIT 许可开源代码：
  - [photopea/Typr.js](https://github.com/photopea/Typr.js) — Copyright (c) 2016 Photopea（MIT License）
  - [blueimp/JavaScript-MD5](https://github.com/blueimp/JavaScript-MD5) — Copyright (c) 2011 Sebastian Tschan（MIT License）

---

## 参与贡献与反馈

- 提交 Bug 或功能建议：请使用 [Issues](https://github.com/Dy-wcl/chaoxing-study-exporter/issues) 模板。
- 参与代码贡献：请先阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)（`main` 分支已启用保护规则，所有外部变更需通过 Fork → Pull Request 并经审核后合并）。
- 安全问题反馈：请查阅 [SECURITY.md](./SECURITY.md)。
- 版本变更记录：见 [CHANGELOG.md](./CHANGELOG.md)。

## 免责声明

本项目仅供学习交流与个人课后/考后资料归档使用，请遵守所在学校与平台的使用规范。作者不对因不当使用本工具导致的任何后果承担责任。

## License

[MIT License](./LICENSE) © 2026 Dy-wcl
