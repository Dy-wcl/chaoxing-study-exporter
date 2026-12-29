# Changelog

All notable changes to **Chaoxing Study Exporter (学习通作业完整提取助手)** are documented in this file.

## [v4.1.1] - 2026-12-29

### Fixed
- **Active-tab export scope**: Switching to a filtered source tab (e.g. `仅作业`, `考试`, `随堂练习`) now strictly scopes exports, Preview Workbench loading, selection counts, and disabled button states to items matching the active tab (`getActiveExportTargets()`), preventing hidden checked items from other tabs (such as an auto-selected viewable exam) from silently sneaking into the exported file.
- **Accurate multi-item filename units**: Multi-item export filenames now label counts accurately as `N场考试`, `N份随堂练习`, `N项内容`, or `N份作业` depending on the exported types.

## [v4.1.0] - 2026-12-29

### Added
- Native zero-dependency **Excel (`.xlsx`)** export via `xlsx.js` (SpreadsheetML):
  - Integrated into both the main panel (balanced 3-row footer layout with emerald Excel button) and the full-screen Preview Workbench.
  - Supports `先题后答` dual detail sheets (`全部题目` + `我的作答与答案`, omitting empty answer sheet automatically), `纯题总合` (`纯题总合`, excluding personal answers), and unified `题目明细` sheet, each accompanied by a `汇总总览` summary sheet.
  - Frozen header row, `autoFilter`, zebra striping, wrong-question soft red highlight, dynamic row height & column width, XML 1.0 + lone-surrogate sanitization, `inlineStr` formula-injection safety, and 32,767-char cell truncation guard.
- Open-source repository scaffolding: `README.md`, `LICENSE` (MIT), `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, issue/PR templates, and GitHub Actions CI workflow.

### Fixed
- Upgraded `thumbUrl` and `fallbackUrl` from `http://` to `https://` for `chaoxing.com` / `cldisk.com` assets so Preview Workbench thumbnails load cleanly on `https://i.chaoxing.com/base`.
- Merged multiple distinct fill-in-the-blank `studentText` containers (`；` separator) instead of dropping blanks after the first container.
- Resolved relative and `a[data]` navigation URLs (`zy` / `hd` / `ks`) in `parseCourseContextFromDocument`.
- Added compatibility for array-shaped `json.data` and `title` / `userAnswer` / `answerResult` fields in `parseQuizAnswerResultJson`.
- Re-rendered the Space course picker in `runTask`'s `finally` block when cancelling or failing while no course is active.

## [v4.0.1] - 2026-12-29

### Security & Stability Hardening
- **SSRF & Credential Isolation (`background.js`)**: Enforced Chaoxing domain allowlist + post-redirect check on HTML/JSON fetches; added `isSafePublicImageUrl` blocking loopback, private, link-local, cloud metadata, non-canonical IPv4, and IPv6 private/mapped addresses (before fetch, after redirect, and on unverified downloads); isolated third-party image requests with `credentials: "omit"`; added timeouts, response header allowlist (CRLF-safe), `sender.id` guard, and body size caps.
- **XSS / SVG / Mixed Content (`parser.js`, `content.js`)**: Scrubbed dangerous HTML/SVG tags (`script`, `iframe`, `foreignObject`, `animate*`, `object`, `embed`, etc.), event handlers, unsafe URI schemes, and dangerous inline CSS; guarded currency `$` text in LaTeX detection; switched matrix/cases/aligned rendering to iterative loop; added mixed-content lightbox fallback.
- **Cross-Frame Isolation (`frame_bridge.js`, `content.js`)**: Strict `event.origin` validation, targeted `postMessage` origins, URL payload filtering (including `coverUrl`), and Space-mode vs course-mode message isolation.
- **Archive & Filename Safety (`zip.js`, `background.js`, `parser.js`)**: Neutralized Zip Slip segments, control characters, trailing dots/spaces, and Windows reserved filenames (`CON`, `PRN`, `AUX`, `NUL`, `COM1-9`, `LPT1-9`); added 65,535 entry cap.
- **Race Conditions & Crash Guards (`content.js`, `pdf.js`, `docx.js`, `renderer.js`, `parser.js`)**: Added `syncToken` / `expectedToken` guards across async course sync and iframe events; reset `activeSpaceCourse` safely on cancel; replaced raw `decodeURIComponent` with `safeDecodeUri`; validated JPEG SOI and prevented infinite slicing in `pdf.js`; stripped invalid XML chars / lone surrogates in `docx.js`; added bounded LRU caches and 16,000px long-image cap in `renderer.js`.

## [v4.0.0] - 2026-12-29

### Added
- Direct Personal Space (`i.chaoxing.com/base`) course picker with search, active/ended filtering, folder expansion, `← 换课`, and instant course caching.
- Unified four-source sync across viewable **Exams**, **Homework**, **AI Practice**, and **Classroom Quizzes**.
- Automatic exam viewability detection (allows only papers with `查看试卷详情`; skips `考后不允许查看` and unfinished `goTest` entries).
- Zero-dependency offline LaTeX math, matrix, determinant, `cases`, and `aligned` renderer.

## [v3.x] - 2026-12-25 ~ 2026-12-28

### Added
- Unified **Homework + AI Practice (`activeType=77`) + Classroom Quiz (`activeType=42`)** extraction with smart ordinal sorting.
- Three export/preview layouts: `先题后答`, `纯题总合`, and `每题合卡`.
- Full-screen WYSIWYG Preview & Cherry-Pick Workbench with bidirectional split-section checkbox sync and session caching.
- Native Word (`.docx`) generator, multi-page A4 PDF generator, multi-volume long PNG exporter, and 1-click local folder writer.
- `font-cxsecret` encrypted font decoder (`Typr.js` + `blueimp-md5`).
