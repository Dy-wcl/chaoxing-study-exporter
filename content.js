// 学习通作业完整提取助手 v4.1.1
// 个人空间一键选课 + 自动同步「考试 / 作业 / AI实践 / 随堂练习」四类内容
// + 2x 高清完整题干卡片渲染 / 离线 LaTeX 数学排版 / 整合 A4 PDF / 整合高清长图 / Word(.docx) / Excel(.xlsx) / 真·一键存文件夹 / 全程缓存
(function () {
  if (window !== window.top) return;
  if (window.__cxWorkPhotoExtInjected) return;
  window.__cxWorkPhotoExtInjected = true;

  const Parser = window.CxPhotoParser;
  const Zip = window.CxPhotoZip;
  const Pdf = window.CxPhotoPdf;
  const Docx = window.CxPhotoDocx;
  const Xlsx = window.CxPhotoXlsx;
  const FontCipher = window.CxFontCipher;
  const RendererMod = window.CxPhotoRenderer;
  const Styles = window.CxPhotoStyles;
  if (!Parser || !Zip || !Pdf || !Docx || !Xlsx || !RendererMod || !Styles) return;

  const STORAGE_KEY_PREFS = "cx_photo_prefs_v6";
  const STORAGE_KEY_COURSES = "cx_photo_course_names_v1";

  const DEFAULT_PREFS = {
    cardStyle: "split", // "split" (先题后答：题目按序在前，作业按序在后) | "pureMerged" (纯题总合：不含自己上传) | "combined" (每题合卡)
    workSortOrder: "asc", // "asc" (正序：作业一→作业十一) | "raw" (学习通页面原序)
    categories: {
      question: true,
      student: true,
      answer: false,
      teacher: false
    },
    layoutMode: "byWork", // "byWork" | "byCategory"
    includeMarkdown: true,
    includeOfflineHtml: true,
    includeRawQuestionImgs: false
  };

  const SVG = {
    photo: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="m21 15-5-5L5 21"/></svg>`,
    pdf: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    longImg: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="9" cy="8" r="1.5"/><path d="m20 14-4.5-4.5L7 18"/></svg>`,
    word: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m8 12 1.5 6 2-4 2 4L15 12"/></svg>`,
    excel: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/></svg>`,
    zip: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    downloadSm: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    eye: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    folder: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>`,
    layers: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    card: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>`,
    gear: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`,
    refresh: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    check: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    search: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`
  };

  let prefs = JSON.parse(JSON.stringify(DEFAULT_PREFS));
  let busy = false;
  let cancelRequested = false;
  let syncToken = 0;
  let lightboxReqId = 0;

  // Session caches (NEVER re-fetch already scanned courses/assignments or re-pick folder unless requested!)
  const parsedWorkCache = new Map();
  const courseBundleCache = new Map();
  let sessionDirHandle = null;

  // Space (个人空间选课) + Course / List state (unified across 考试 + 作业 + AI实践 + 随堂练习)
  let pageMode = detectPageMode(window.location.href);
  let spaceCourses = [];
  let spaceSearchKeyword = "";
  let spaceStatusFilter = "all"; // "all" | "active" | "ended"
  let activeSpaceCourse = null; // Currently selected course object when in Space mode
  let activeCourseCtx = null; // Parsed mycourse/stu hidden-input context (Space mode & Course mode)

  let courseTitle = "";
  let workItems = []; // Regular 作业 items from 作业栏目
  let taskItems = []; // AI实践 & 随堂练习 items from 任务栏目
  let examItems = []; // 考试 items from 考试栏目 (with automatic 可查看/不可查看 detection!)
  let workSourceFilter = "all"; // "all" | "exam" | "homework" | "work" | "aiPractice" | "quiz"
  let selectedWorkKeys = new Set();
  const seenWorkKeys = new Set();
  let workSearchKeyword = "";
  let workPagination = { currentPage: 1, totalPages: 1, extraPageUrls: [] };
  let loadedPages = new Set([1]);

  // Detail & Workbench state
  let currentDetailWork = null;
  let detailSelectedQIds = new Set();
  let modalWorks = [];
  let modalSelectedQIds = new Set();
  let modalFilter = "all"; // "all" | "wrong" | "hasStudentImg"

  let renderer = null;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const jitter = (minMs, maxMs) => sleep(minMs + Math.floor(Math.random() * Math.max(1, maxMs - minMs)));

  function detectDetailSubtype(urlStr) {
    const u = String(urlStr || "");
    if (/\/mooc2-ans-vue\/aiPractice|\/ai-evaluate\//i.test(u)) return "aiPractice";
    if (/\/page\/quiz\/stu\/quizStudentQuestion/i.test(u)) return "quiz";
    if (/\/exam\/test\/look/i.test(u)) return "examLook";
    if (
      /\/mooc2\/work\/(?:view|dowork|task)/i.test(u) ||
      /\/work\/(?:selectWorkQuestion|doHomeWork|view)/i.test(u) ||
      /\/mooc2\/exam\/(?!exam-list)|reVersionPaperMarkContent/i.test(u)
    ) {
      return "work";
    }
    return "";
  }

  function detectListSubtype(urlStr) {
    const u = String(urlStr || "");
    if (/\/page\/active\/stuActiveList/i.test(u)) return "task";
    if (/\/exam\/exam-list/i.test(u)) return "exam";
    if (/\/mooc2\/work\/list/i.test(u) || /\/work\/getAllWork/i.test(u)) return "work";
    return "";
  }

  function detectPageMode(urlStr) {
    const u = String(urlStr || "");
    if (/\/\/i\.chaoxing\.com\/base/i.test(u) || /\/visit\/interaction/i.test(u)) return "space";
    if (detectDetailSubtype(u)) return "detail";
    if (detectListSubtype(u)) return "list";
    return "course";
  }

  function getUrlCourseId() {
    try {
      const sp = new URL(window.location.href).searchParams;
      return sp.get("courseid") || sp.get("courseId") || "";
    } catch (e) {
      return "";
    }
  }

  function detectCourseTitleFromDom() {
    const selectors = [
      ".nav_side .classDl > dd.textHidden.colorDeep",
      ".nav_side .classDl dd[title]",
      ".classDl dd",
      ".courseName",
      ".header-title h1",
      ".top-back h2"
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) {
        const txt = Parser.cleanText(el.getAttribute("title") || el.textContent || "");
        if (txt && txt.length >= 2 && txt !== "作业详情") return txt;
      }
    }
    const dt = Parser.cleanText(document.title || "").replace(/\s*[-–|]\s*(超星|学习通|泛雅).*$/i, "").trim();
    if (dt && dt !== "作业详情" && dt !== "作业列表" && dt !== "个人空间" && dt !== "课程") return dt;
    return "";
  }

  function escapeHtml(str) {
    return Parser.escapeHtml(str);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function sendBgMessage(msg) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(msg, (resp) => {
          if (chrome.runtime.lastError) {
            const m = chrome.runtime.lastError.message || "";
            if (/context invalidated/i.test(m)) {
              return reject(new Error("插件刚刚更新，请先按 F5 刷新当前网页后再操作！"));
            }
            return reject(new Error(m));
          }
          resolve(resp || { ok: false, error: "后台无响应" });
        });
      } catch (e) {
        if (/context invalidated/i.test(e.message || "")) {
          return reject(new Error("插件刚刚更新，请先按 F5 刷新当前网页后再操作！"));
        }
        reject(e);
      }
    });
  }

  async function decodeSecretFontIfPresent(doc) {
    if (!FontCipher || typeof FontCipher.decodeDocument !== "function") return 0;
    try {
      return await FontCipher.decodeDocument(doc, () => sendBgMessage({ type: "CX_FETCH_FONT_TABLE" }));
    } catch (e) {
      return 0;
    }
  }

  async function loadPrefsAndCourseName() {
    try {
      const data = await chrome.storage.local.get([STORAGE_KEY_PREFS, STORAGE_KEY_COURSES]);
      if (data[STORAGE_KEY_PREFS] && typeof data[STORAGE_KEY_PREFS] === "object") {
        const saved = data[STORAGE_KEY_PREFS];
        const savedCats = saved.categories && typeof saved.categories === "object" ? saved.categories : {};
        prefs = {
          cardStyle: ["split", "pureMerged", "combined"].includes(saved.cardStyle) ? saved.cardStyle : DEFAULT_PREFS.cardStyle,
          workSortOrder: ["asc", "raw"].includes(saved.workSortOrder) ? saved.workSortOrder : DEFAULT_PREFS.workSortOrder,
          layoutMode: ["byWork", "byCategory"].includes(saved.layoutMode) ? saved.layoutMode : DEFAULT_PREFS.layoutMode,
          includeMarkdown: typeof saved.includeMarkdown === "boolean" ? saved.includeMarkdown : DEFAULT_PREFS.includeMarkdown,
          includeOfflineHtml: typeof saved.includeOfflineHtml === "boolean" ? saved.includeOfflineHtml : DEFAULT_PREFS.includeOfflineHtml,
          includeRawQuestionImgs: typeof saved.includeRawQuestionImgs === "boolean" ? saved.includeRawQuestionImgs : DEFAULT_PREFS.includeRawQuestionImgs,
          categories: {
            question: typeof savedCats.question === "boolean" ? savedCats.question : DEFAULT_PREFS.categories.question,
            student: typeof savedCats.student === "boolean" ? savedCats.student : DEFAULT_PREFS.categories.student,
            answer: typeof savedCats.answer === "boolean" ? savedCats.answer : DEFAULT_PREFS.categories.answer,
            teacher: typeof savedCats.teacher === "boolean" ? savedCats.teacher : DEFAULT_PREFS.categories.teacher
          }
        };
      }
      const domTitle = detectCourseTitleFromDom();
      const cid = getUrlCourseId();
      const map =
        data[STORAGE_KEY_COURSES] && typeof data[STORAGE_KEY_COURSES] === "object"
          ? { ...data[STORAGE_KEY_COURSES] }
          : {};
      if (domTitle) {
        courseTitle = domTitle;
        if (cid) {
          map[cid] = domTitle;
          chrome.storage.local.set({ [STORAGE_KEY_COURSES]: map }).catch(() => {});
        }
      } else if (cid && map[cid]) {
        courseTitle = map[cid];
      }
    } catch (e) {
      courseTitle = detectCourseTitleFromDom();
    }
  }

  function savePrefs() {
    try {
      chrome.storage.local.set({ [STORAGE_KEY_PREFS]: prefs }).catch(() => {});
    } catch (e) {}
  }

  function workUniqueKey(item) {
    const src = (item && item.sourceType) || "work";
    const cid = (item && item.courseId) || (activeCourseCtx && activeCourseCtx.courseId) || getUrlCourseId() || "";
    return `${src}_${cid}_${item.workId || ""}_${item.answerId || ""}_${item.title || ""}`;
  }

  function scopedWorkKey(workItem, fallbackId) {
    const cid = (workItem && workItem.courseId) || (activeCourseCtx && activeCourseCtx.courseId) || getUrlCourseId() || "";
    const base = (workItem && workItem.workId) || fallbackId || "item";
    return cid ? `${cid}_${base}` : String(base);
  }

  function isTrustedMessageOrigin(origin) {
    if (window.location.protocol === "file:" && (!origin || origin === "null")) return true;
    return /^https?:\/\/(?:[a-z0-9-]+\.)?chaoxing\.com(?::\d+)?$/i.test(String(origin || ""));
  }

  function resolveIframeTargetOrigin(ifr) {
    try {
      const src = ifr && (ifr.getAttribute("src") || ifr.src);
      if (src) {
        const o = new URL(src, window.location.href).origin;
        if (isTrustedMessageOrigin(o) && o !== "null") return o;
      }
    } catch (e) {}
    return window.location.protocol === "file:" ? "*" : "https://mooc1.chaoxing.com";
  }

  function filterPayloadUrls(items) {
    if (!Array.isArray(items)) return [];
    const checkUrl = (u) => (!u ? "" : Parser.isAllowedChaoxingUrl(u) ? u : "");
    return items.map((it) => {
      if (!it || typeof it !== "object") return it;
      const copy = { ...it };
      if ("url" in copy) copy.url = checkUrl(copy.url);
      if ("altViewUrl" in copy) copy.altViewUrl = checkUrl(copy.altViewUrl);
      if ("lookUrl" in copy) copy.lookUrl = checkUrl(copy.lookUrl);
      if ("viewUrl" in copy) copy.viewUrl = checkUrl(copy.viewUrl);
      if ("coverUrl" in copy) copy.coverUrl = checkUrl(copy.coverUrl);
      return copy;
    });
  }

  function getAllUnifiedItems() {
    const merged = [];
    const seen = new Set();
    for (const item of [...workItems, ...taskItems, ...examItems]) {
      if (!item) continue;
      const k = workUniqueKey(item);
      if (seen.has(k)) continue;
      seen.add(k);
      merged.push(item);
    }
    return merged;
  }

  function readCoursePageContext() {
    if (activeCourseCtx && (pageMode === "space" || !document.getElementById("courseid"))) {
      return activeCourseCtx;
    }
    const base = Parser.parseCourseContextFromDocument(document, window.location.href);
    const hdIfr = findTaskIframe();
    const hdSp = (() => {
      try {
        const src = hdIfr && (hdIfr.getAttribute("src") || hdIfr.src);
        return src ? new URL(src, window.location.href).searchParams : new URLSearchParams();
      } catch (e) { return new URLSearchParams(); }
    })();
    const zyIfr = findWorkIframe();
    const zySp = (() => {
      try {
        const src = zyIfr && (zyIfr.getAttribute("src") || zyIfr.src);
        return src ? new URL(src, window.location.href).searchParams : new URLSearchParams();
      } catch (e) { return new URLSearchParams(); }
    })();
    const ksIfr = findExamIframe();
    const ksSp = (() => {
      try {
        const src = ksIfr && (ksIfr.getAttribute("src") || ksIfr.src);
        return src ? new URL(src, window.location.href).searchParams : new URLSearchParams();
      } catch (e) { return new URLSearchParams(); }
    })();

    return {
      ...base,
      courseId: base.courseId || hdSp.get("courseid") || zySp.get("courseId") || ksSp.get("courseid") || (activeCourseCtx && activeCourseCtx.courseId) || "",
      clazzId: base.clazzId || hdSp.get("clazzid") || zySp.get("classId") || ksSp.get("clazzid") || (activeCourseCtx && activeCourseCtx.clazzId) || "",
      cpi: base.cpi || hdSp.get("cpi") || zySp.get("cpi") || ksSp.get("cpi") || (activeCourseCtx && activeCourseCtx.cpi) || "",
      ut: base.ut || hdSp.get("ut") || zySp.get("ut") || ksSp.get("ut") || "s",
      fid: base.fid || hdSp.get("fid") || (activeCourseCtx && activeCourseCtx.fid) || "",
      enc: base.enc || hdSp.get("stuenc") || zySp.get("stuenc") || ksSp.get("stuenc") || (activeCourseCtx && activeCourseCtx.enc) || "",
      enc2: base.enc2 || hdSp.get("enc2") || ksSp.get("enc2") || (activeCourseCtx && activeCourseCtx.enc2) || "",
      userId: base.userId || hdSp.get("userId") || ksSp.get("userId") || (activeCourseCtx && activeCourseCtx.userId) || "",
      openc: base.openc || ksSp.get("openc") || (activeCourseCtx && activeCourseCtx.openc) || "",
      workEnc: base.workEnc || zySp.get("enc") || (activeCourseCtx && activeCourseCtx.workEnc) || "",
      examEnc: base.examEnc || ksSp.get("enc") || (activeCourseCtx && activeCourseCtx.examEnc) || ""
    };
  }

  function filterWorksByQuestionIds(works, selectedQIdSet) {
    return works
      .map((w) => ({
        ...w,
        questions: (w.questions || []).filter((q) => !selectedQIdSet || selectedQIdSet.has(q.id))
      }))
      .filter((w) => w.questions.length > 0);
  }

  // ---- Gentle Concurrent Pool with Rate-Limit Protection (inspired by suyu-ops pacing!) ----
  async function runPacedPool(items, concurrency, workerFn) {
    const results = new Array(items.length);
    let nextIdx = 0;
    let fatalError = null;
    const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (nextIdx < items.length) {
        if (cancelRequested || fatalError) break;
        const cur = nextIdx++;
        try {
          results[cur] = await workerFn(items[cur], cur);
        } catch (e) {
          if (e && e.isRateLimit) {
            fatalError = e;
            break;
          }
          results[cur] = null;
        }
        if (nextIdx < items.length && !cancelRequested && !fatalError) {
          await jitter(120, 260);
        }
      }
    });
    await Promise.all(workers);
    if (fatalError) throw fatalError;
    return results;
  }

  // ---- Fetch & Parse AI实践 (activeType=77), 随堂练习 (activeType=42), and Regular 作业 ----
  async function fetchAndParseAiPracticeWork(workItem) {
    const ctx = readCoursePageContext();
    let courseId = workItem.courseId || ctx.courseId || "";
    let clazzId = workItem.clazzId || ctx.clazzId || "";
    let cpi = workItem.cpi || ctx.cpi || "";
    let publishRelationUuid = workItem.publishRelationUuid || "";
    const explicitRecordUuid = workItem.recordUuid || "";

    // Fallback: resolve redirect URL if publishRelationUuid wasn't embedded in sourceConfig
    if (!publishRelationUuid && workItem.url) {
      const redir = await sendBgMessage({ type: "CX_FETCH_HTML", url: workItem.url });
      if (redir && redir.finalUrl) {
        try {
          const sp = new URL(redir.finalUrl).searchParams;
          publishRelationUuid = sp.get("publishRelationUuid") || publishRelationUuid;
          courseId = sp.get("courseid") || sp.get("courseId") || courseId;
          clazzId = sp.get("clazzid") || sp.get("classId") || clazzId;
          cpi = sp.get("cpi") || cpi;
        } catch (e) {}
      }
    }

    if (!publishRelationUuid) {
      throw new Error(`无法获取「${workItem.title}」的 AI实践 参数，请尝试点开该作业后在详情页导出`);
    }

    const buildLoadUrl = (recUuid = "") => {
      const qs = new URLSearchParams();
      if (courseId) qs.set("courseid", courseId);
      if (cpi) qs.set("cpi", cpi);
      if (clazzId) qs.set("clazzid", clazzId);
      qs.set("publishRelationUuid", publishRelationUuid);
      if (recUuid) qs.set("recordUuid", recUuid);
      return `https://mooc2-ans.chaoxing.com/mooc2-ans/ai-evaluate/v2/answer/load-data?${qs.toString()}`;
    };

    const resp1 = await sendBgMessage({ type: "CX_FETCH_JSON", url: buildLoadUrl(explicitRecordUuid) });
    if (!resp1 || !resp1.ok || !resp1.json) {
      const rl = Parser.detectRateLimit(resp1 && resp1.text, resp1 && resp1.status);
      if (rl) { const err = new Error(rl); err.isRateLimit = true; throw err; }
      throw new Error((resp1 && resp1.error) || `读取 AI实践「${workItem.title}」失败`);
    }

    let finalJson = resp1.json;
    const data1 = (finalJson && finalJson.data) || finalJson || {};
    const bestRecUuid = !explicitRecordUuid ? Parser.pickBestAiPracticeRecordUuid(data1) : "";
    if (bestRecUuid) {
      const resp2 = await sendBgMessage({ type: "CX_FETCH_JSON", url: buildLoadUrl(bestRecUuid) });
      if (resp2 && resp2.ok && resp2.json) {
        finalJson = resp2.json;
      }
    }

    return Parser.parseAiPracticeJson(finalJson, {
      fallbackTitle: workItem.title,
      workKey: scopedWorkKey(workItem, `ai_${publishRelationUuid}`),
      url: workItem.url || buildLoadUrl(bestRecUuid || explicitRecordUuid)
    });
  }

  async function fetchAndParseQuizWork(workItem) {
    const activeId = String(workItem.activeId || workItem.answerId || "").trim();
    if (!activeId) throw new Error(`缺少随堂练习「${workItem.title}」的活动 ID`);
    const apiUrl = `https://mobilelearn.chaoxing.com/v2/apis/studentQuestion/getAnswerResult?activeId=${encodeURIComponent(activeId)}`;
    const resp = await sendBgMessage({ type: "CX_FETCH_JSON", url: apiUrl });
    if (!resp || !resp.ok || !resp.json) {
      const rl = Parser.detectRateLimit(resp && resp.text, resp && resp.status);
      if (rl) { const err = new Error(rl); err.isRateLimit = true; throw err; }
      throw new Error((resp && resp.error) || `读取随堂练习「${workItem.title}」失败`);
    }
    return Parser.parseQuizAnswerResultJson(resp.json, {
      fallbackTitle: workItem.title,
      workKey: scopedWorkKey(workItem, `quiz_${activeId}`),
      url: workItem.url || apiUrl
    });
  }

  async function fetchAndParseExamWork(examItem) {
    if (examItem.extractable === false) {
      throw new Error(`「${examItem.title}」${examItem.unviewableReason || "考后不允许查看"}`);
    }
    let targetViewUrl = examItem.viewUrl || "";
    if (!targetViewUrl && examItem.lookUrl) {
      const lookResp = await sendBgMessage({ type: "CX_FETCH_HTML", url: examItem.lookUrl });
      const rl = Parser.detectRateLimit(lookResp && lookResp.html, lookResp && lookResp.status);
      if (rl) { const err = new Error(rl); err.isRateLimit = true; throw err; }
      if (!lookResp || !lookResp.ok || !lookResp.html) {
        throw new Error(`读取考试「${examItem.title}」详情入口失败`);
      }
      const lookDoc = new DOMParser().parseFromString(lookResp.html, "text/html");
      const check = Parser.parseExamLookDocument(lookDoc, lookResp.finalUrl || examItem.lookUrl);
      if (!check.extractable || !check.viewUrl) {
        examItem.extractable = false;
        examItem.unviewableReason = check.reason || "考后不允许查看";
        examItem.status = check.reason || "考后不允许查看";
        examItem.statusType = "locked";
        throw new Error(`「${examItem.title}」${examItem.unviewableReason}`);
      }
      targetViewUrl = check.viewUrl;
      examItem.viewUrl = targetViewUrl;
      if (check.score && !examItem.scoreText) examItem.scoreText = check.score;
    }

    const paperUrl = targetViewUrl || examItem.url;
    if (!paperUrl) throw new Error(`「${examItem.title}」缺少试卷查看链接`);

    const resp = await sendBgMessage({ type: "CX_FETCH_HTML", url: paperUrl });
    const rl = Parser.detectRateLimit(resp && resp.html, resp && resp.status);
    if (rl) { const err = new Error(rl); err.isRateLimit = true; throw err; }
    if (!resp || !resp.ok || !resp.html) {
      throw new Error((resp && resp.error) || `读取考试「${examItem.title}」失败`);
    }
    const doc = new DOMParser().parseFromString(resp.html, "text/html");
    await decodeSecretFontIfPresent(doc);
    const parsed = Parser.parseWorkDetailDocument(doc, resp.finalUrl || paperUrl, {
      fallbackTitle: examItem.title,
      workKey: scopedWorkKey(examItem, `exam_${examItem.examId || Parser.sanitizeFilename(examItem.title, 20)}`)
    });
    if (!parsed.score && examItem.scoreText) parsed.score = examItem.scoreText;
    parsed.sourceType = "exam";
    return parsed;
  }

  async function fetchAndParseWork(workItem) {
    const key = workUniqueKey(workItem);
    if (parsedWorkCache.has(key)) return parsedWorkCache.get(key);

    if (workItem.sourceType === "exam") {
      const parsed = await fetchAndParseExamWork(workItem);
      parsedWorkCache.set(key, parsed);
      return parsed;
    }

    if (workItem.sourceType === "aiPractice") {
      const parsed = await fetchAndParseAiPracticeWork(workItem);
      parsedWorkCache.set(key, parsed);
      return parsed;
    }

    if (workItem.sourceType === "quiz") {
      const parsed = await fetchAndParseQuizWork(workItem);
      parsedWorkCache.set(key, parsed);
      return parsed;
    }

    const fetchOnce = async (targetUrl) => {
      const resp = await sendBgMessage({ type: "CX_FETCH_HTML", url: targetUrl });
      const rl = Parser.detectRateLimit(resp.html, resp.status);
      if (rl) {
        const err = new Error(rl);
        err.isRateLimit = true;
        throw err;
      }
      if (!resp.ok || !resp.html) {
        throw new Error(resp.error || `读取作业「${workItem.title}」失败`);
      }
      const doc = new DOMParser().parseFromString(resp.html, "text/html");
      // Automatically decrypt font-cxsecret if present (0ms overhead if not!)
      await decodeSecretFontIfPresent(doc);
      return Parser.parseWorkDetailDocument(doc, resp.finalUrl || targetUrl, {
        fallbackTitle: workItem.title,
        workKey: scopedWorkKey(workItem, Parser.sanitizeFilename(workItem.title, 24))
      });
    };

    let parsed = await fetchOnce(workItem.url);
    if (parsed.redirectUrl) {
      parsed = await fetchOnce(parsed.redirectUrl);
    }
    if (!parsed.questions.length && workItem.altViewUrl && workItem.altViewUrl !== workItem.url) {
      try {
        const altParsed = await fetchOnce(workItem.altViewUrl);
        if (altParsed.questions.length) parsed = altParsed;
      } catch (e) {
        if (e && e.isRateLimit) throw e;
      }
    }

    parsedWorkCache.set(key, parsed);
    return parsed;
  }

  function getOrderedWorkItems() {
    const all = getAllUnifiedItems();
    if (prefs.workSortOrder === "asc" && typeof Parser.sortWorkItemsAscending === "function") {
      return Parser.sortWorkItemsAscending(all);
    }
    return all;
  }

  function itemMatchesSourceFilter(w, filter = workSourceFilter) {
    const src = (w && w.sourceType) || "work";
    if (filter === "exam") return src === "exam";
    if (filter === "homework") return src === "work" || src === "aiPractice";
    if (filter === "work") return src === "work";
    if (filter === "aiPractice") return src === "aiPractice";
    if (filter === "quiz") return src === "quiz";
    return true;
  }

  function getSourceScopedWorkItems() {
    const ordered = getOrderedWorkItems();
    return workSourceFilter === "all"
      ? ordered
      : ordered.filter((w) => itemMatchesSourceFilter(w, workSourceFilter));
  }

  function getActiveExportTargets() {
    return getSourceScopedWorkItems().filter(
      (w) => w.extractable !== false && selectedWorkKeys.has(workUniqueKey(w))
    );
  }

  function formatMultiWorkTag(filteredWorks) {
    const n = (filteredWorks || []).length;
    const types = new Set((filteredWorks || []).map((w) => (w && w.sourceType) || "work"));
    if (types.size === 1 && types.has("exam")) return `${n}场考试`;
    if (types.size === 1 && types.has("quiz")) return `${n}份随堂练习`;
    if (types.has("exam") || types.has("quiz")) return `${n}项内容`;
    return `${n}份作业`;
  }

  function getVisibleFilteredWorkItems() {
    const kw = workSearchKeyword.trim().toLowerCase();
    return getSourceScopedWorkItems().filter((w) => {
      if (kw && !w.title.toLowerCase().includes(kw) && !w.status.toLowerCase().includes(kw) && !(w.sourceLabel || "").toLowerCase().includes(kw)) {
        return false;
      }
      return true;
    });
  }

  async function ensureSelectedWorksLoaded(onProgress) {
    const targets = getActiveExportTargets();
    if (!targets.length) throw new Error("请先勾选至少 1 项可提取的考试 / 作业 / 随堂练习！");

    const missing = targets.filter((w) => !parsedWorkCache.has(workUniqueKey(w)));
    let failed = 0;

    if (missing.length > 0) {
      let done = 0;
      onProgress(5, `正在并行读取 ${missing.length} 份作业（已缓存 ${targets.length - missing.length} 份）…`);
      await runPacedPool(missing, 3, async (w) => {
        try {
          await fetchAndParseWork(w);
        } catch (e) {
          if (e && e.isRateLimit) throw e;
          failed++;
        } finally {
          done++;
          onProgress(Math.round(5 + (done / missing.length) * 85), `读取作业 (${done}/${missing.length})：${w.title}`);
        }
      });
      if (cancelRequested) throw new Error("任务已取消");
    }

    const parsedWorks = targets.map((w) => parsedWorkCache.get(workUniqueKey(w))).filter(Boolean);
    if (!parsedWorks.length) {
      throw new Error("未能读取到所选作业的内容，请确认学习通登录状态正常后重试");
    }
    return { parsedWorks, failed, newlyFetched: missing.length };
  }

  // ---- File System Access API: Remembered 1-Click Local Folder Writer (ZERO Save-As Popups!) ----
  async function getOrPickLocalDirHandle(forceNew = false) {
    if (typeof window.showDirectoryPicker !== "function") return null;
    if (!forceNew && sessionDirHandle) {
      try {
        const perm = await sessionDirHandle.queryPermission({ mode: "readwrite" });
        if (perm === "granted") return sessionDirHandle;
        const req = await sessionDirHandle.requestPermission({ mode: "readwrite" });
        if (req === "granted") return sessionDirHandle;
      } catch (e) {
        sessionDirHandle = null;
      }
    }
    try {
      const handle = await window.showDirectoryPicker({ id: "cx-homework-export", mode: "readwrite" });
      sessionDirHandle = handle;
      return handle;
    } catch (e) {
      if (e && e.name === "AbortError") {
        const err = new Error("已取消选择文件夹");
        err.isCancel = true;
        throw err;
      }
      throw e;
    }
  }

  async function writeEntryToDirHandle(baseDirHandle, relPath, contentBytesOrString) {
    const segs = String(relPath || "file.png")
      .replace(/[\x00-\x1f\x7f]+/g, "")
      .split(/[\\/]+/)
      .map((s) => {
        if (!s || s === "." || s === "..") return "";
        return Parser.sanitizeFilename(s, 84);
      })
      .filter((s) => s && s !== "." && s !== "..");
    if (!segs.length) return;
    let curDir = baseDirHandle;
    for (let i = 0; i < segs.length - 1; i++) {
      curDir = await curDir.getDirectoryHandle(segs[i], { create: true });
    }
    const fileHandle = await curDir.getFileHandle(segs[segs.length - 1], { create: true });
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(contentBytesOrString);
      await writable.close();
    } catch (e) {
      try { await writable.abort(); } catch (abortErr) {}
      throw e;
    }
  }

  // ---- Build Individual / Per-Question Artifacts (for ZIP or 1-Click Folder) ----
  async function generateExportArtifacts(works, selectedQIdSet, onProgress) {
    const cats = getEffectiveCategories();
    if (!cats.question && !cats.student && !cats.answer && !cats.teacher) {
      throw new Error("请至少勾选 1 种要提取的内容类型！");
    }

    const filteredWorks = filterWorksByQuestionIds(works, selectedQIdSet);
    const pairs = [];
    const multiWork = filteredWorks.length > 1;
    filteredWorks.forEach((w, wIdx) => {
      const workPrefix = multiWork ? `${String(wIdx + 1).padStart(2, "0")}_` : "";
      for (const q of w.questions || []) pairs.push({ work: w, q, workPrefix });
    });

    if (!pairs.length) throw new Error("未选择任何题目，请先勾选需要导出的作业或题目");

    const artifacts = [];
    let failCount = 0;

    // In "split" (先题后答) mode, put ALL questions in `01_全部题目/` in order,
    // and ALL student uploaded photos in `02_我的作业/` in exact same order!
    const isSplitLayout = prefs.cardStyle === "split";
    const splitPath = (folder, workPrefix, workTitle, qIndex, suffix, ext) => {
      const safeWork = Parser.sanitizeFilename(workTitle || "未命名作业", 42);
      const qStr = `第${String(qIndex || 1).padStart(2, "0")}题`;
      return `${folder}/${workPrefix}${safeWork}_${qStr}_${suffix}.${String(ext || "png").replace(/^\./, "")}`;
    };

    for (let i = 0; i < pairs.length; i++) {
      if (cancelRequested) throw new Error("任务已取消");
      const { work, q, workPrefix } = pairs[i];
      onProgress(Math.round(10 + (i / pairs.length) * 82), `正在准备高清图 (${i + 1}/${pairs.length})：${work.title} · 第 ${q.qIndex} 题`);

      if (prefs.cardStyle === "combined") {
        try {
          const card = await renderer.renderCombinedReviewCard(work, q, cats);
          const relPath = Parser.buildExportFilePath({
            workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "combined", suffix: "完整复习卡", ext: "png", layoutMode: prefs.layoutMode
          });
          artifacts.push({ qUid: q.id, workTitle: work.title, category: "combined", relPath, bytes: card.bytes, dataUrl: card.dataUrl, ext: "png" });
        } catch (e) { failCount++; }
        continue;
      }

      if (cats.question && q.hasQuestion) {
        try {
          const card = await renderer.renderSectionCard(work, q, "question");
          const relPath = isSplitLayout
            ? splitPath("01_全部题目", workPrefix, work.title, q.qIndex, "完整题干", "png")
            : Parser.buildExportFilePath({
                workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "question", suffix: "完整题干", ext: "png", layoutMode: prefs.layoutMode
              });
          artifacts.push({ qUid: q.id, workTitle: work.title, category: "question", relPath, bytes: card.bytes, dataUrl: card.dataUrl, ext: "png" });
        } catch (e) { failCount++; }

        if (prefs.includeRawQuestionImgs && q.stemImages.length) {
          for (let k = 0; k < q.stemImages.length; k++) {
            const img = q.stemImages[k];
            const asset = await renderer.getAsset(img.originalUrl, img.fallbackUrl);
            if (asset && asset.ok) {
              const safeWork = Parser.sanitizeFilename(work.title, 48);
              const qStr = `第${String(q.qIndex).padStart(2, "0")}题`;
              const relPath =
                isSplitLayout || prefs.layoutMode === "byCategory"
                  ? `01_全部题目_原图/${workPrefix}${safeWork}_${qStr}_原图${String(k + 1).padStart(2, "0")}.${asset.ext}`
                  : `${workPrefix}${safeWork}/题目原图/${qStr}_原图${String(k + 1).padStart(2, "0")}.${asset.ext}`;
              artifacts.push({ qUid: q.id, workTitle: work.title, category: "question_raw", relPath, bytes: asset.bytes, dataUrl: asset.dataUrl, ext: asset.ext });
            }
          }
        }
      }

      if (cats.student && q.hasStudent) {
        if (q.studentImages.length) {
          for (let k = 0; k < q.studentImages.length; k++) {
            if (cancelRequested) throw new Error("任务已取消");
            const img = q.studentImages[k];
            const asset = await renderer.getAsset(img.originalUrl, img.fallbackUrl);
            if (asset && asset.ok) {
              const suf = q.studentImages.length > 1 ? `图${String(k + 1).padStart(2, "0")}` : "我的作业";
              const relPath = isSplitLayout
                ? splitPath("02_我的作业", workPrefix, work.title, q.qIndex, suf, asset.ext)
                : Parser.buildExportFilePath({
                    workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "student", suffix: suf, ext: asset.ext, layoutMode: prefs.layoutMode
                  });
              artifacts.push({ qUid: q.id, workTitle: work.title, category: "student", relPath, bytes: asset.bytes, dataUrl: asset.dataUrl, ext: asset.ext });
            } else failCount++;
          }
        } else if (q.studentText) {
          try {
            const card = await renderer.renderSectionCard(work, q, "student");
            const relPath = isSplitLayout
              ? splitPath("02_我的作业", workPrefix, work.title, q.qIndex, "文字作答", "png")
              : Parser.buildExportFilePath({
                  workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "student", suffix: "文字作答", ext: "png", layoutMode: prefs.layoutMode
                });
            artifacts.push({ qUid: q.id, workTitle: work.title, category: "student", relPath, bytes: card.bytes, dataUrl: card.dataUrl, ext: "png" });
          } catch (e) { failCount++; }
        }
      }

      if (cats.answer && q.hasAnswer) {
        const isPureSinglePhoto = !q.answerText && q.answerImages.length === 1;
        if (isPureSinglePhoto) {
          const img = q.answerImages[0];
          const asset = await renderer.getAsset(img.originalUrl, img.fallbackUrl);
          if (asset && asset.ok) {
            const relPath = isSplitLayout
              ? splitPath("03_参考答案", workPrefix, work.title, q.qIndex, "参考答案", asset.ext)
              : Parser.buildExportFilePath({
                  workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "answer", suffix: "参考答案", ext: asset.ext, layoutMode: prefs.layoutMode
                });
            artifacts.push({ qUid: q.id, workTitle: work.title, category: "answer", relPath, bytes: asset.bytes, dataUrl: asset.dataUrl, ext: asset.ext });
          } else failCount++;
        } else {
          try {
            const card = await renderer.renderSectionCard(work, q, "answer");
            const relPath = isSplitLayout
              ? splitPath("03_参考答案", workPrefix, work.title, q.qIndex, "参考答案", "png")
              : Parser.buildExportFilePath({
                  workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "answer", suffix: "参考答案", ext: "png", layoutMode: prefs.layoutMode
                });
            artifacts.push({ qUid: q.id, workTitle: work.title, category: "answer", relPath, bytes: card.bytes, dataUrl: card.dataUrl, ext: "png" });
          } catch (e) { failCount++; }
        }
      }

      if (cats.teacher && q.hasTeacher) {
        try {
          const card = await renderer.renderSectionCard(work, q, "teacher");
          const relPath = isSplitLayout
            ? splitPath("04_批语与解析", workPrefix, work.title, q.qIndex, "批语解析", "png")
            : Parser.buildExportFilePath({
                workTitle: work.title, workPrefix, qIndex: q.qIndex, category: "teacher", suffix: "批语解析", ext: "png", layoutMode: prefs.layoutMode
              });
          artifacts.push({ qUid: q.id, workTitle: work.title, category: "teacher", relPath, bytes: card.bytes, dataUrl: card.dataUrl, ext: "png" });
        } catch (e) { failCount++; }
      }
    }

    if (!artifacts.length) throw new Error("所选题目在当前勾选的分类下均为空");
    return { artifacts, filteredWorks, failCount };
  }

  function getEffectiveCategories() {
    if (prefs.cardStyle === "pureMerged") {
      return {
        question: true,
        student: false,
        answer: Boolean(prefs.categories.answer),
        teacher: Boolean(prefs.categories.teacher)
      };
    }
    return prefs.categories;
  }

  // ---- Export 1: Integrated Multi-Page A4 PDF ----
  async function exportMergedPdf(works, selectedQIdSet, onProgress) {
    const cats = getEffectiveCategories();
    if (!cats.question && !cats.student && !cats.answer && !cats.teacher) throw new Error("请至少勾选 1 种要整合的内容类型！");
    const filteredWorks = filterWorksByQuestionIds(works, selectedQIdSet);
    if (!filteredWorks.length) throw new Error("未选择任何题目");

    const splitSections = prefs.cardStyle === "split";
    const pdfItems = await renderer.renderPdfFlowItems(
      courseTitle,
      filteredWorks,
      cats,
      (pct, msg) => onProgress(Math.round(pct * 0.85), msg),
      () => cancelRequested,
      { splitSections }
    );

    onProgress(90, "正在生成 A4 分页高清 PDF…");
    const pdfRes = await Pdf.buildPdfFromCanvasItems(pdfItems, { quality: 0.92, gapPt: 10 });
    const pureTag = prefs.cardStyle === "pureMerged" ? "_纯题总合" : (splitSections ? "_先题后答" : "_整合");
    const baseName =
      filteredWorks.length === 1
        ? `${courseTitle ? Parser.sanitizeFilename(courseTitle, 24) + "_" : ""}${Parser.sanitizeFilename(filteredWorks[0].title, 32)}${pureTag}`
        : `${Parser.sanitizeFilename(courseTitle || "学习通作业", 32)}_${formatMultiWorkTag(filteredWorks)}${pureTag}`;
    const pdfName = `${baseName}.pdf`;
    downloadBlob(pdfRes.blob, pdfName);
    onProgress(100, "PDF 导出完成！");
    return { pdfName, pageCount: pdfRes.pageCount, sizeMb: (pdfRes.bytes.length / 1024 / 1024).toFixed(2) };
  }

  // ---- Export 2: Integrated Merged Long Image ----
  async function exportMergedLongImage(works, selectedQIdSet, onProgress) {
    const cats = getEffectiveCategories();
    if (!cats.question && !cats.student && !cats.answer && !cats.teacher) throw new Error("请至少勾选 1 种要整合的内容类型！");
    const filteredWorks = filterWorksByQuestionIds(works, selectedQIdSet);
    if (!filteredWorks.length) throw new Error("未选择任何题目");

    const splitSections = prefs.cardStyle === "split";
    const volumes = await renderer.renderMergedLongImages(
      courseTitle,
      filteredWorks,
      cats,
      onProgress,
      () => cancelRequested,
      { splitSections }
    );

    const pureTag = prefs.cardStyle === "pureMerged" ? "_纯题总合长图" : (splitSections ? "_先题后答长图" : "_整合长图");
    const baseName =
      filteredWorks.length === 1
        ? `${courseTitle ? Parser.sanitizeFilename(courseTitle, 24) + "_" : ""}${Parser.sanitizeFilename(filteredWorks[0].title, 32)}${pureTag}`
        : `${Parser.sanitizeFilename(courseTitle || "学习通作业", 32)}_${formatMultiWorkTag(filteredWorks)}${pureTag}`;

    if (volumes.length === 1) {
      const fname = `${baseName}.png`;
      downloadBlob(volumes[0].blob, fname);
      onProgress(100, "整合长图导出完成！");
      return { filename: fname, volumes: 1, w: volumes[0].width, h: volumes[0].height };
    }

    const entries = volumes.map((v) => ({
      name: `${baseName}_第${String(v.volumeIndex).padStart(2, "0")}卷.png`,
      content: v.bytes
    }));
    const zipBlob = Zip.buildZipBlob(entries);
    const zipName = `${baseName}_共${volumes.length}卷.zip`;
    downloadBlob(zipBlob, zipName);
    onProgress(100, "长图分卷打包完成！");
    return { filename: zipName, volumes: volumes.length };
  }

  // ---- Export 3: Native Editable Word (.docx) with Embedded Images ----
  async function exportNativeDocx(works, selectedQIdSet, onProgress) {
    const cats = getEffectiveCategories();
    if (!cats.question && !cats.student && !cats.answer && !cats.teacher) throw new Error("请至少勾选 1 种要导出的内容类型！");
    const filteredWorks = filterWorksByQuestionIds(works, selectedQIdSet);
    if (!filteredWorks.length) throw new Error("未选择任何题目");

    const splitSections = prefs.cardStyle === "split";
    const res = await Docx.buildDocxBlob({
      courseTitle: courseTitle || (filteredWorks.length === 1 ? filteredWorks[0].title : "学习通作业整理"),
      works: filteredWorks,
      categories: cats,
      splitSections,
      getAsset: (url, fb) => renderer.getAsset(url, fb),
      onProgress,
      isCancelled: () => cancelRequested
    });

    const pureTag = prefs.cardStyle === "pureMerged" ? "_纯题总合" : (splitSections ? "_先题后答" : "");
    const baseName =
      filteredWorks.length === 1
        ? `${courseTitle ? Parser.sanitizeFilename(courseTitle, 24) + "_" : ""}${Parser.sanitizeFilename(filteredWorks[0].title, 32)}${pureTag}`
        : `${Parser.sanitizeFilename(courseTitle || "学习通作业", 32)}_${formatMultiWorkTag(filteredWorks)}${pureTag}`;
    const docxName = `${baseName}.docx`;
    downloadBlob(res.blob, docxName);
    onProgress(100, "Word 导出完成！");
    return { docxName, imageCount: res.imageCount, questionCount: res.questionCount };
  }

  // ---- Export 3b: Native Excel (.xlsx) Workbook ----
  async function exportNativeXlsx(works, selectedQIdSet, onProgress) {
    const cats = getEffectiveCategories();
    if (!cats.question && !cats.student && !cats.answer && !cats.teacher) throw new Error("请至少勾选 1 种要导出的内容类型！");
    const filteredWorks = filterWorksByQuestionIds(works, selectedQIdSet);
    if (!filteredWorks.length) throw new Error("未选择任何题目");

    const splitSections = prefs.cardStyle === "split";
    const pureOnly = prefs.cardStyle === "pureMerged";
    const res = await Xlsx.buildXlsxBlob({
      courseTitle: courseTitle || (filteredWorks.length === 1 ? filteredWorks[0].title : "学习通作业整理"),
      works: filteredWorks,
      categories: cats,
      splitSections,
      pureOnly,
      onProgress,
      isCancelled: () => cancelRequested
    });

    const pureTag = pureOnly ? "_纯题总合" : (splitSections ? "_先题后答" : "");
    const baseName =
      filteredWorks.length === 1
        ? `${courseTitle ? Parser.sanitizeFilename(courseTitle, 24) + "_" : ""}${Parser.sanitizeFilename(filteredWorks[0].title, 32)}${pureTag}`
        : `${Parser.sanitizeFilename(courseTitle || "学习通作业", 32)}_${formatMultiWorkTag(filteredWorks)}${pureTag}`;
    const xlsxName = `${baseName}.xlsx`;
    downloadBlob(res.blob, xlsxName);
    onProgress(100, "Excel 导出完成！");
    return { xlsxName, sheetCount: res.sheetCount, questionCount: res.questionCount };
  }

  // ---- Pure-Questions Merged Bundle Helper (for ZIP & 1-Click Folder when cardStyle === "pureMerged") ----
  async function buildPureMergedBundle(works, selectedQIdSet, onProgress) {
    const cats = getEffectiveCategories();
    const filteredWorks = filterWorksByQuestionIds(works, selectedQIdSet);
    if (!filteredWorks.length) throw new Error("未选择任何题目");

    const baseName =
      filteredWorks.length === 1
        ? `${Parser.sanitizeFilename(filteredWorks[0].title, 32)}_纯题总合`
        : `${Parser.sanitizeFilename(courseTitle || "学习通作业", 32)}_${filteredWorks.length}份纯题总合`;

    const volumes = await renderer.renderMergedLongImages(
      courseTitle,
      filteredWorks,
      cats,
      (pct, msg) => onProgress(Math.round(pct * 0.65), msg),
      () => cancelRequested
    );

    const pdfItems = await renderer.renderPdfFlowItems(
      courseTitle,
      filteredWorks,
      cats,
      (pct, msg) => onProgress(Math.round(65 + pct * 0.15), msg),
      () => cancelRequested
    );
    onProgress(84, "正在生成纯题总合 A4 PDF…");
    const pdfRes = await Pdf.buildPdfFromCanvasItems(pdfItems, { quality: 0.92, gapPt: 10 });

    const files = [];
    if (volumes.length === 1) {
      files.push({ name: `${baseName}_长图.png`, content: volumes[0].bytes });
    } else {
      volumes.forEach((v) => {
        files.push({ name: `${baseName}_长图_第${String(v.volumeIndex).padStart(2, "0")}卷.png`, content: v.bytes });
      });
    }
    files.push({ name: `${baseName}.pdf`, content: pdfRes.bytes });

    if (prefs.includeMarkdown) {
      files.push({
        name: "00_纯题文字汇总.md",
        content: Parser.buildMarkdownIndex(courseTitle || "学习通纯题总合", filteredWorks, [])
      });
    }

    return { files, filteredWorks, baseName, pageCount: pdfRes.pageCount, longCount: volumes.length };
  }

  // ---- Export 4: ZIP Archive ----
  async function exportAsZip(works, selectedQIdSet, onProgress) {
    if (prefs.cardStyle === "pureMerged") {
      const bundle = await buildPureMergedBundle(works, selectedQIdSet, onProgress);
      onProgress(96, "正在打包纯题总合 ZIP…");
      const blob = Zip.buildZipBlob(bundle.files);
      const zipName = `${bundle.baseName}.zip`;
      downloadBlob(blob, zipName);
      onProgress(100, "打包完成！");
      return { okCount: bundle.files.length, failCount: 0, zipName, isPureMerged: true };
    }

    const { artifacts, filteredWorks, failCount } = await generateExportArtifacts(works, selectedQIdSet, onProgress);
    const zipEntries = artifacts.map((a) => ({ name: a.relPath, content: a.bytes }));
    const totalBytes = artifacts.reduce((acc, a) => acc + a.bytes.length, 0);

    if (prefs.includeMarkdown) {
      zipEntries.unshift({
        name: "00_作业汇总.md",
        content: Parser.buildMarkdownIndex(courseTitle || (filteredWorks.length === 1 ? filteredWorks[0].title : "学习通作业"), filteredWorks, artifacts)
      });
    }
    if (prefs.includeOfflineHtml) {
      zipEntries.unshift({
        name: "00_离线浏览与打印PDF.html",
        content: Parser.buildOfflineHtmlReport(courseTitle || (filteredWorks.length === 1 ? filteredWorks[0].title : "学习通作业"), filteredWorks, artifacts)
      });
    }

    onProgress(96, `正在打包 ZIP（${artifacts.length} 张图，约 ${(totalBytes / 1024 / 1024).toFixed(2)} MB）…`);
    const blob = Zip.buildZipBlob(zipEntries);
    const modeTag = prefs.cardStyle === "combined" ? "_每题合卡" : "_先题后答分存";
    const baseName =
      filteredWorks.length === 1
        ? `${courseTitle ? Parser.sanitizeFilename(courseTitle, 24) + "_" : ""}${Parser.sanitizeFilename(filteredWorks[0].title, 32)}${modeTag}`
        : `${Parser.sanitizeFilename(courseTitle || "学习通作业", 32)}_${formatMultiWorkTag(filteredWorks)}${modeTag}`;
    const zipName = `${baseName}.zip`;
    downloadBlob(blob, zipName);
    onProgress(100, "打包完成！");
    return { okCount: artifacts.length, failCount, zipName };
  }

  // ---- Export 5: True 1-Click Local Folder Write (ZERO Repeated Save-As Popups!) ----
  async function exportDirectToPickedFolder(pickedDir, works, selectedQIdSet, onProgress) {
    if (prefs.cardStyle === "pureMerged") {
      const bundle = await buildPureMergedBundle(works, selectedQIdSet, (pct, msg) => onProgress(Math.round(pct * 0.8), msg));
      const subFolderName = Parser.sanitizeFilename(
        courseTitle || (bundle.filteredWorks.length === 1 ? bundle.filteredWorks[0].title : "学习通纯题总合"),
        42
      );
      const targetRoot = await pickedDir.getDirectoryHandle(subFolderName, { create: true });
      for (let i = 0; i < bundle.files.length; i++) {
        const f = bundle.files[i];
        await writeEntryToDirHandle(targetRoot, f.name, f.content);
        onProgress(Math.round(80 + ((i + 1) / bundle.files.length) * 18), `一键写入纯题总合 (${i + 1}/${bundle.files.length})…`);
      }
      onProgress(100, "全部写入完成！");
      return { okCount: bundle.files.length, failCount: 0, folderLabel: `${pickedDir.name}/${subFolderName}`, isPureMerged: true };
    }

    const { artifacts, filteredWorks, failCount } = await generateExportArtifacts(works, selectedQIdSet, (pct, msg) =>
      onProgress(Math.round(pct * 0.72), msg)
    );

    const subFolderName = Parser.sanitizeFilename(
      courseTitle || (filteredWorks.length === 1 ? filteredWorks[0].title : "学习通作业"),
      42
    );
    const targetRoot = await pickedDir.getDirectoryHandle(subFolderName, { create: true });

    for (let i = 0; i < artifacts.length; i++) {
      if (cancelRequested) throw new Error("任务已取消");
      const a = artifacts[i];
      await writeEntryToDirHandle(targetRoot, a.relPath, a.bytes);
      onProgress(Math.round(72 + ((i + 1) / artifacts.length) * 24), `一键写入文件夹 (${i + 1}/${artifacts.length})…`);
    }

    if (prefs.includeMarkdown) {
      await writeEntryToDirHandle(targetRoot, "00_作业汇总.md", Parser.buildMarkdownIndex(courseTitle || "学习通作业", filteredWorks, artifacts));
    }
    if (prefs.includeOfflineHtml) {
      await writeEntryToDirHandle(targetRoot, "00_离线浏览与打印PDF.html", Parser.buildOfflineHtmlReport(courseTitle || "学习通作业", filteredWorks, artifacts));
    }

    onProgress(100, "全部写入完成！");
    return { okCount: artifacts.length, failCount, folderLabel: `${pickedDir.name}/${subFolderName}` };
  }

  // ---- Iframe & Direct API Synchronization (BOTH 作业栏目 AND 任务栏目!) ----
  function findWorkIframe() {
    return (
      document.querySelector("iframe#frame_content-zy") ||
      document.querySelector('iframe[name="frame_content-zy"]') ||
      document.querySelector('iframe[src*="/work/list"]') ||
      document.querySelector('iframe[src*="getAllWork"]')
    );
  }

  function findTaskIframe() {
    return (
      document.querySelector("iframe#frame_content-hd") ||
      document.querySelector('iframe[name="frame_content-hd"]') ||
      document.querySelector('iframe[src*="/page/active/stuActiveList"]')
    );
  }

  function findExamIframe() {
    return (
      document.querySelector("iframe#frame_content-ks") ||
      document.querySelector('iframe[name="frame_content-ks"]') ||
      document.querySelector('iframe[src*="/exam/exam-list"]')
    );
  }

  function findSpaceCourseIframe() {
    return (
      document.querySelector('iframe#frame_content[src*="visit/interaction"]') ||
      document.querySelector('iframe[src*="visit/interaction"]')
    );
  }

  function pingWorkIframe() {
    const ifr = findWorkIframe();
    if (ifr && ifr.contentWindow) {
      try { ifr.contentWindow.postMessage({ __cxPhotoExt: true, type: "CX_REQUEST_WORK_LIST" }, resolveIframeTargetOrigin(ifr)); } catch (e) {}
    }
    return ifr;
  }

  function pingTaskIframe() {
    const ifr = findTaskIframe();
    if (ifr && ifr.contentWindow) {
      try { ifr.contentWindow.postMessage({ __cxPhotoExt: true, type: "CX_REQUEST_TASK_LIST" }, resolveIframeTargetOrigin(ifr)); } catch (e) {}
    }
    return ifr;
  }

  function pingExamIframe() {
    const ifr = findExamIframe();
    if (ifr && ifr.contentWindow) {
      try { ifr.contentWindow.postMessage({ __cxPhotoExt: true, type: "CX_REQUEST_EXAM_LIST" }, resolveIframeTargetOrigin(ifr)); } catch (e) {}
    }
    return ifr;
  }

  function pingSpaceCourseIframe() {
    const ifr = findSpaceCourseIframe();
    if (ifr && ifr.contentWindow) {
      try { ifr.contentWindow.postMessage({ __cxPhotoExt: true, type: "CX_REQUEST_COURSE_LIST" }, resolveIframeTargetOrigin(ifr)); } catch (e) {}
    }
    return ifr;
  }

  function registerNewlyDiscoveredItems(incomingItems) {
    for (const item of incomingItems || []) {
      const k = workUniqueKey(item);
      if (item.extractable === false) {
        selectedWorkKeys.delete(k);
        seenWorkKeys.add(k);
        continue;
      }
      if (seenWorkKeys.has(k)) continue;
      seenWorkKeys.add(k);
      // By default, auto-check extractable regular 作业, AI实践, and 可提取考试!
      // (随堂练习 stays unchecked unless user picks it or there are no homework/exam items.)
      const src = item.sourceType || "work";
      if (src !== "quiz" && (item.statusType === "done" || item.statusType === "pending")) {
        selectedWorkKeys.add(k);
      }
    }
    // Prune stale or non-extractable keys
    const validSet = new Set(getAllUnifiedItems().filter((w) => w.extractable !== false).map(workUniqueKey));
    selectedWorkKeys = new Set(Array.from(selectedWorkKeys).filter((k) => validSet.has(k)));
  }

  function ensureNonEmptyDefaultSelectionIfFirstLoad() {
    const extractableAll = getAllUnifiedItems().filter((w) => w.extractable !== false);
    if (!extractableAll.length || selectedWorkKeys.size > 0) return;
    const hwOrExam = extractableAll.filter((w) => (w.sourceType || "work") !== "quiz");
    const pool = hwOrExam.length ? hwOrExam : extractableAll;
    const submitted = pool.filter((w) => w.statusType === "done" || w.statusType === "pending");
    (submitted.length ? submitted : pool).forEach((w) => selectedWorkKeys.add(workUniqueKey(w)));
  }

  function mergeWorkListData(parsed, isExtraPage = false) {
    if (!parsed) return;
    if (parsed.pagination && !isExtraPage) {
      workPagination = parsed.pagination;
      loadedPages.add(parsed.pagination.currentPage || 1);
    }
    const incoming = Array.isArray(parsed.items) ? parsed.items : [];
    if (!isExtraPage) {
      workItems = incoming;
    } else {
      const existingKeys = new Set(workItems.map(workUniqueKey));
      for (const item of incoming) {
        const k = workUniqueKey(item);
        if (!existingKeys.has(k)) {
          existingKeys.add(k);
          workItems.push(item);
        }
      }
    }
    registerNewlyDiscoveredItems(incoming);
  }

  function mergeTaskListData(parsed) {
    if (!parsed) return;
    const incoming = Array.isArray(parsed.items) ? parsed.items : [];
    taskItems = incoming;
    registerNewlyDiscoveredItems(incoming);
  }

  function mergeExamListData(parsed) {
    if (!parsed) return;
    const incoming = Array.isArray(parsed.items) ? parsed.items : [];
    examItems = incoming;
    registerNewlyDiscoveredItems(incoming);
  }

  function mergeSpaceCourses(incomingCourses) {
    if (!Array.isArray(incomingCourses) || !incomingCourses.length) return;
    const byKey = new Map(spaceCourses.map((c) => [c.courseKey, c]));
    for (const c of incomingCourses) {
      if (!c || !c.courseKey) continue;
      byKey.set(c.courseKey, { ...(byKey.get(c.courseKey) || {}), ...c });
    }
    spaceCourses = Array.from(byKey.values());
  }

  async function fetchSpaceCoursesAutomatically() {
    // 1. Standalone /visit/interaction page: parse DOM directly if already loaded
    if (/\/visit\/interaction/i.test(window.location.href)) {
      const direct = Parser.parseSpaceCourseListDocument(document, window.location.href);
      if (direct.items.length) {
        mergeSpaceCourses(direct.items);
        return true;
      }
    }

    // 2. Determine exact Chaoxing courses origin from Space left menu or #frame_content
    const originSet = new Set();
    const tryAddOrigin = (u) => {
      if (!u) return;
      try {
        const parsed = new URL(u, window.location.href);
        if (/^https?:$/i.test(parsed.protocol) && /chaoxing\.com$/i.test(parsed.hostname)) {
          originSet.add(parsed.origin);
        }
      } catch (e) {}
    };

    const ifr = findSpaceCourseIframe();
    if (ifr) tryAddOrigin(ifr.getAttribute("src") || ifr.src);
    document.querySelectorAll('[dataurl*="visit/interaction"], [name="课程"][dataurl], [data-name-cn="课程"][dataurl]').forEach((el) => {
      tryAddOrigin(el.getAttribute("dataurl"));
    });
    if (/\/visit\/interaction/i.test(window.location.href)) tryAddOrigin(window.location.href);
    ["https://mooc1-1.chaoxing.com", "https://mooc1.chaoxing.com", "https://mooc2-ans.chaoxing.com"].forEach((o) => originSet.add(o));

    const fetchFolderHtml = async (origin, folderId = "0") => {
      const body = `courseType=1&courseFolderId=${encodeURIComponent(folderId)}&baseEducation=0&superstarClass=0&courseFolderSize=0`;
      const resp = await sendBgMessage({
        type: "CX_FETCH_HTML",
        url: `${origin}/mooc-ans/visit/courselistdata`,
        method: "POST",
        body,
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" }
      });
      if (!resp || !resp.ok || !resp.html) return null;
      const doc = new DOMParser().parseFromString(resp.html, "text/html");
      return Parser.parseSpaceCourseListDocument(doc, `${origin}/visit/interaction`);
    };

    for (const origin of originSet) {
      const rootParsed = await fetchFolderHtml(origin, "0");
      if (rootParsed && (rootParsed.items.length || rootParsed.folders.length)) {
        mergeSpaceCourses(rootParsed.items);
        // Also expand user's course folders if present
        if (rootParsed.folders.length) {
          await runPacedPool(rootParsed.folders.slice(0, 12), 3, async (f) => {
            const sub = await fetchFolderHtml(origin, f.folderId);
            if (sub && sub.items.length) mergeSpaceCourses(sub.items);
          });
        }
        return spaceCourses.length > 0;
      }
    }
    return spaceCourses.length > 0;
  }

  async function fetchWorkListAutomatically(ctxOverride = null, expectedToken = null) {
    let targetUrl = "";
    if (!ctxOverride) {
      const ifr = findWorkIframe();
      if (ifr) {
        const src = ifr.getAttribute("src") || ifr.src || "";
        if (src && /^https?:\/\//i.test(src)) targetUrl = src;
      }
    }
    if (!targetUrl) {
      const ctx = ctxOverride || readCoursePageContext();
      if (ctx.courseId && ctx.clazzId) {
        try {
          const u = new URL(ctx.workListBaseUrl || "https://mooc1.chaoxing.com/mooc2/work/list", "https://mooc1.chaoxing.com/");
          u.searchParams.set("courseId", ctx.courseId);
          u.searchParams.set("classId", ctx.clazzId);
          if (ctx.cpi) u.searchParams.set("cpi", ctx.cpi);
          u.searchParams.set("ut", ctx.ut || "s");
          if (ctx.t) u.searchParams.set("t", ctx.t);
          if (ctx.enc) u.searchParams.set("stuenc", ctx.enc);
          if (ctx.workEnc) u.searchParams.set("enc", ctx.workEnc);
          targetUrl = u.href;
        } catch (e) {}
      }
    }
    if (!targetUrl) return false;
    const resp = await sendBgMessage({ type: "CX_FETCH_HTML", url: targetUrl });
    if (!resp || !resp.ok || !resp.html) return false;
    const doc = new DOMParser().parseFromString(resp.html, "text/html");
    const parsed = Parser.parseWorkListDocument(doc, resp.finalUrl || targetUrl);
    if (expectedToken !== null && expectedToken !== syncToken) return false;
    if (parsed.items.length) {
      mergeWorkListData(parsed, false);
      return true;
    }
    return false;
  }

  async function fetchTaskListAutomatically(ctxOverride = null, expectedToken = null) {
    const ctx = ctxOverride || readCoursePageContext();
    if (!ctx.courseId || !ctx.clazzId) return false;
    const qs = new URLSearchParams();
    if (ctx.fid) qs.set("fid", ctx.fid);
    qs.set("courseId", ctx.courseId);
    qs.set("classId", ctx.clazzId);
    qs.set("showNotStartedActive", "0");
    qs.set("_", String(Date.now()));
    const apiUrl = `https://mobilelearn.chaoxing.com/v2/apis/active/student/activelist?${qs.toString()}`;
    const resp = await sendBgMessage({ type: "CX_FETCH_JSON", url: apiUrl });
    if (!resp || !resp.ok || !resp.json) return false;
    if (expectedToken !== null && expectedToken !== syncToken) return false;
    const parsed = Parser.parseTaskActiveListJson(resp.json, ctx);
    mergeTaskListData(parsed);
    return parsed.items.length > 0;
  }

  async function verifyExamViewability(exams, onProgress) {
    const candidates = (exams || []).filter((e) => e && e.canCheckView && e.lookUrl && !e.viewUrl);
    if (!candidates.length) return;
    let done = 0;
    await runPacedPool(candidates, 3, async (exam) => {
      try {
        const resp = await sendBgMessage({ type: "CX_FETCH_HTML", url: exam.lookUrl });
        if (resp && resp.ok && resp.html) {
          const doc = new DOMParser().parseFromString(resp.html, "text/html");
          const check = Parser.parseExamLookDocument(doc, resp.finalUrl || exam.lookUrl);
          if (check.score && !exam.scoreText) exam.scoreText = check.score;
          if (check.extractable && check.viewUrl) {
            exam.extractable = true;
            exam.viewUrl = check.viewUrl;
            exam.url = check.viewUrl;
            exam.status = exam.scoreText ? `可提取 ${exam.scoreText}` : "可提取";
            exam.statusType = "done";
          } else {
            exam.extractable = false;
            exam.unviewableReason = check.reason || "考后不允许查看";
            exam.status = exam.unviewableReason;
            exam.statusType = "locked";
            exam.url = "";
          }
        }
      } catch (e) {
        if (e && e.isRateLimit) throw e;
      } finally {
        done++;
        if (onProgress) onProgress(done, candidates.length, exam.title);
      }
    });
  }

  async function fetchExamListAutomatically(ctxOverride = null, onProgress = null, expectedToken = null) {
    const ctx = ctxOverride || readCoursePageContext();
    let targetUrl = "";
    if (!ctxOverride) {
      const ifr = findExamIframe();
      if (ifr) {
        const src = ifr.getAttribute("src") || ifr.src || "";
        if (src && /^https?:\/\//i.test(src)) targetUrl = src;
      }
    }
    if (!targetUrl && ctx.courseId && ctx.clazzId) {
      try {
        const u = new URL(ctx.examListBaseUrl || "https://mooc1.chaoxing.com/exam-ans/mooc2/exam/exam-list", "https://mooc1.chaoxing.com/");
        u.searchParams.set("courseid", ctx.courseId);
        u.searchParams.set("clazzid", ctx.clazzId);
        if (ctx.cpi) u.searchParams.set("cpi", ctx.cpi);
        u.searchParams.set("ut", ctx.ut || "s");
        if (ctx.t) u.searchParams.set("t", ctx.t);
        if (ctx.userId) u.searchParams.set("userId", ctx.userId);
        if (ctx.enc2) u.searchParams.set("enc2", ctx.enc2);
        if (ctx.enc) u.searchParams.set("stuenc", ctx.enc);
        if (ctx.examEnc) u.searchParams.set("enc", ctx.examEnc);
        if (ctx.openc) u.searchParams.set("openc", ctx.openc);
        targetUrl = u.href;
      } catch (e) {}
    }
    if (!targetUrl) return false;

    const resp = await sendBgMessage({ type: "CX_FETCH_HTML", url: targetUrl });
    if (!resp || !resp.ok || !resp.html) return false;
    const doc = new DOMParser().parseFromString(resp.html, "text/html");
    const parsed = Parser.parseExamListDocument(doc, resp.finalUrl || targetUrl, ctx);
    const allExams = [...parsed.items];

    if (expectedToken !== null && expectedToken !== syncToken) return false;

    // Fetch extra exam-list pages if paginated
    if (parsed.pagination && parsed.pagination.extraPageUrls && parsed.pagination.extraPageUrls.length) {
      for (const pg of parsed.pagination.extraPageUrls.slice(0, 8)) {
        if (expectedToken !== null && expectedToken !== syncToken) return false;
        const r2 = await sendBgMessage({ type: "CX_FETCH_HTML", url: pg.url });
        if (r2 && r2.ok && r2.html) {
          const d2 = new DOMParser().parseFromString(r2.html, "text/html");
          const p2 = Parser.parseExamListDocument(d2, r2.finalUrl || pg.url, ctx);
          allExams.push(...p2.items);
        }
      }
    }

    // Deduplicate and verify which finished exams allow viewing paper details
    const seen = new Set();
    const deduped = [];
    for (const ex of allExams) {
      const k = workUniqueKey(ex);
      if (seen.has(k)) continue;
      seen.add(k);
      deduped.push(ex);
    }

    if (expectedToken !== null && expectedToken !== syncToken) return false;

    if (deduped.length) {
      await verifyExamViewability(deduped, onProgress);
    }
    if (expectedToken !== null && expectedToken !== syncToken) return false;
    mergeExamListData({ items: deduped });
    return deduped.length > 0;
  }

  function trySwitchToHomeworkTab() {
    const candidates = document.querySelectorAll(".nav_side a, .nav-content a, .leftmenu a, ul li a, [title='作业']");
    for (const el of candidates) {
      const txt = Parser.cleanText(el.getAttribute("title") || el.textContent || "");
      if (txt === "作业") { el.click(); return true; }
    }
    try {
      const u = new URL(window.location.href);
      if (/\/mycourse\/stu/i.test(u.pathname)) {
        u.searchParams.set("pageHeader", "8");
        window.location.href = u.href;
        return true;
      }
    } catch (e) {}
    return false;
  }

  // ---- Mount Isolated Shadow DOM UI ----
  function mountUi() {
    if (document.getElementById("cx-photo-ext-root")) return;

    const host = document.createElement("div");
    host.id = "cx-photo-ext-root";
    host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483640;pointer-events:none;";
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });
    const styleEl = document.createElement("style");
    styleEl.textContent = Styles;
    shadow.appendChild(styleEl);

    renderer = RendererMod.createRenderer(
      ({ originalUrl, fallbackUrl }) =>
        sendBgMessage({ type: "CX_FETCH_IMAGE", originalUrl, fallbackUrl }),
      shadow
    );

    const root = document.createElement("div");
    root.innerHTML = `
      <button class="cx-fab" id="cxFab" type="button">
        ${SVG.photo}
        <span>学习通全能提取</span>
        <span class="cx-fab-badge" id="cxFabBadge" style="display:none"></span>
      </button>

      <div class="cx-panel" id="cxPanel">
        <!-- Fixed Draggable Header -->
        <div class="cx-head" id="cxDragHandle" title="按住拖动面板位置">
          <div class="cx-head-left">
            <div class="cx-title-row">
              <span class="cx-logo-dot">${SVG.photo}</span>
              <span class="cx-title" id="cxHeaderTitle">学习通全能提取</span>
              <span class="cx-ver-tag">v4.1.1</span>
              <span class="cx-cache-pill" id="cxCachePill" style="display:none"></span>
            </div>
            <div class="cx-subtitle" id="cxHeaderSub">正在识别当前页面…</div>
          </div>
          <div class="cx-head-actions">
            <button class="cx-ico-btn" id="cxSettingsBtn" type="button" title="高级导出设置">${SVG.gear}</button>
            <button class="cx-ico-btn" id="cxRefreshBtn" type="button" title="清空缓存并重新读取">${SVG.refresh}</button>
            <button class="cx-ico-btn" id="cxCloseBtn" type="button" title="收起">${SVG.close}</button>
          </div>
        </div>

        <!-- Collapsible Advanced Settings Drawer -->
        <div class="cx-settings-drawer" id="cxSettingsDrawer">
          <div>
            <div class="cx-section-title" style="margin-bottom:5px">ZIP / 文件夹 导出目录结构</div>
            <div class="cx-seg" id="cxLayoutSeg">
              <button class="cx-seg-btn" type="button" data-layout="byWork">按作业分文件夹</button>
              <button class="cx-seg-btn" type="button" data-layout="byCategory">按类别汇总</button>
            </div>
          </div>
          <div class="cx-setting-row" id="cxRowMd">
            <span>附带 Markdown 复习汇总（含文字+本地图链）</span>
            <span class="cx-switch" id="cxSwMd"></span>
          </div>
          <div class="cx-setting-row" id="cxRowHtml">
            <span>附带离线浏览网页（双击可查看与打印）</span>
            <span class="cx-switch" id="cxSwHtml"></span>
          </div>
          <div class="cx-setting-row" id="cxRowRawQ">
            <span>分项模式下额外保留题干原始散图</span>
            <span class="cx-switch" id="cxSwRawQ"></span>
          </div>
          <div class="cx-setting-row" id="cxRowResetDir" style="display:none;padding-top:4px;border-top:1px solid #e2e8f0">
            <span id="cxSavedDirLabel" style="color:#15803d;font-weight:600">已记忆目录</span>
            <button class="cx-link-btn" id="cxChangeDirBtn" type="button">更换存放文件夹</button>
          </div>
        </div>

        <!-- Scrollable Middle Body -->
        <div class="cx-body" id="cxBody">
          <!-- Space Mode: Course Picker View (shown on i.chaoxing.com/base before picking a course) -->
          <div id="cxSpacePane" style="display:none;flex-direction:column;gap:8px">
            <div class="cx-section-head">
              <span class="cx-section-title" id="cxSpaceStat">点击任意课程，即可直接提取该课的考试、作业与随堂练习</span>
            </div>
            <div class="cx-src-tabs" id="cxSpaceStatusTabs"></div>
            <div class="cx-search-wrap" style="margin-bottom:0">
              <span class="cx-search-icon">${SVG.search}</span>
              <input class="cx-search-input" id="cxSpaceSearch" type="text" placeholder="搜索课程名称 / 授课教师…" />
            </div>
            <div class="cx-space-list" id="cxSpaceCourseList"></div>
            <div class="cx-empty-box" id="cxSpaceEmpty" style="display:none">
              暂未读取到课程列表，请确认左侧已处于登录状态或点右上角刷新重试。
            </div>
          </div>

          <!-- Export Config Area (Categories + Layout Style; hidden while picking a course in Space mode) -->
          <div id="cxExportConfigArea" style="display:flex;flex-direction:column;gap:11px">
            <!-- Content Categories -->
            <div>
              <div class="cx-section-head">
                <span class="cx-section-title">勾选整合内容（自动解密字体 + 完整题干文字/公式/配图）</span>
              </div>
              <div class="cx-cat-grid">
                <div class="cx-cat-chip" data-cat="question">
                  <span class="cx-chk">${SVG.check}</span>
                  <i class="cx-dot question"></i>
                  <span>完整题干</span>
                  <span class="cx-cat-count" id="cxCountQuestion" style="display:none">0</span>
                </div>
                <div class="cx-cat-chip" data-cat="student">
                  <span class="cx-chk">${SVG.check}</span>
                  <i class="cx-dot student"></i>
                  <span>我的作答</span>
                  <span class="cx-cat-count" id="cxCountStudent" style="display:none">0</span>
                </div>
                <div class="cx-cat-chip" data-cat="answer">
                  <span class="cx-chk">${SVG.check}</span>
                  <i class="cx-dot answer"></i>
                  <span>参考答案</span>
                  <span class="cx-cat-count" id="cxCountAnswer" style="display:none">0</span>
                </div>
                <div class="cx-cat-chip" data-cat="teacher">
                  <span class="cx-chk">${SVG.check}</span>
                  <i class="cx-dot teacher"></i>
                  <span>批语与解析</span>
                  <span class="cx-cat-count" id="cxCountTeacher" style="display:none">0</span>
                </div>
              </div>
            </div>

            <!-- Export / Layout Mode (3 crystal-clear choices + live explanation!) -->
            <div>
              <div class="cx-section-head">
                <span class="cx-section-title">整合 / 排版方式</span>
              </div>
              <div class="cx-seg cols3" id="cxStyleSeg">
                <button class="cx-seg-btn" type="button" data-style="split">${SVG.layers}<span>先题后答</span></button>
                <button class="cx-seg-btn" type="button" data-style="pureMerged">${SVG.longImg}<span>纯题总合</span></button>
                <button class="cx-seg-btn" type="button" data-style="combined">${SVG.card}<span>每题合卡</span></button>
              </div>
              <div class="cx-mode-hint" id="cxStyleHint"></div>
            </div>
          </div>

          <!-- Course / Work + Exam + Task Unified List Mode -->
          <div id="cxCoursePane" style="display:none;flex-direction:column">
            <div class="cx-active-course-bar" id="cxActiveCourseBar" style="display:none">
              <button class="cx-back-btn" id="cxBackToSpace" type="button">← 换课</button>
              <span class="cx-active-course-name" id="cxActiveCourseName"></span>
            </div>
            <div class="cx-section-head">
              <span class="cx-section-title" id="cxWorkSelStat">选择要整合/导出的考试、作业与随堂练习（0 / 0）</span>
              <div class="cx-text-actions">
                <button class="cx-link-btn" id="cxSortOrder" type="button" title="切换导出顺序：正序（一→十一）或学习通页面原序">正序↑</button>
                <button class="cx-link-btn" id="cxSelAll" type="button">全选</button>
                <button class="cx-link-btn" id="cxSelDone" type="button">已完成</button>
                <button class="cx-link-btn muted" id="cxSelNone" type="button">清空</button>
                <button class="cx-link-btn" id="cxLoadAllPages" type="button" style="display:none">加载全部页</button>
              </div>
            </div>
            <div class="cx-src-tabs" id="cxSrcTabs" style="display:none"></div>
            <div class="cx-search-wrap" id="cxSearchWrap" style="display:none">
              <span class="cx-search-icon">${SVG.search}</span>
              <input class="cx-search-input" id="cxWorkSearch" type="text" placeholder="搜索考试 / 作业 / AI实践 / 随堂练习…" />
            </div>
            <div class="cx-work-list" id="cxWorkList"></div>
            <div class="cx-empty-box" id="cxNoWorkBox" style="display:none">
              当前课程暂未检测到可提取的考试、作业或随堂练习。
              <div style="margin-top:9px" id="cxSwitchTabWrap">
                <button class="cx-btn primary" id="cxSwitchToWorkTab" type="button" style="height:34px;font-size:12px">
                  ${SVG.folder}<span>切换到「作业」栏目</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Detail Mode: Complete Questions Overview -->
          <div id="cxDetailPane" style="display:none;flex-direction:column">
            <div class="cx-section-head">
              <span class="cx-section-title" id="cxDetailSelStat">本页题目（0 / 0）</span>
              <div class="cx-text-actions">
                <button class="cx-link-btn" id="cxDetailSelAll" type="button">全选</button>
                <button class="cx-link-btn muted" id="cxDetailSelNone" type="button">清空</button>
              </div>
            </div>
            <div class="cx-q-list" id="cxDetailQList"></div>
            <div class="cx-empty-box" id="cxDetailEmpty" style="display:none">
              暂未检测到题目内容，请确认页面已加载完毕后点右上角刷新。
            </div>
          </div>
        </div>

        <!-- Pinned Bottom Export Bar (ALWAYS VISIBLE!) -->
        <div class="cx-footer">
          <div class="cx-prog-row" id="cxProgRow">
            <div class="cx-prog-top">
              <span class="cx-prog-text" id="cxProgText">正在处理…</span>
              <button class="cx-cancel-pill" id="cxStopBtn" type="button">取消</button>
            </div>
            <div class="cx-prog"><div class="cx-prog-bar" id="cxProgBar"></div></div>
          </div>
          <div class="cx-status" id="cxStatus"></div>

          <div id="cxFooterActionBtns" style="display:flex;flex-direction:column;gap:7px">
            <div class="cx-row2">
              <button class="cx-btn primary" id="cxBtnPdf" type="button" title="将勾选的所有考试、作业、随堂练习整合排版为一份 A4 多页高清 PDF">
                ${SVG.pdf}<span>导出整合 PDF</span>
              </button>
              <button class="cx-btn indigo" id="cxBtnLongImg" type="button" title="将勾选的所有内容无缝拼接为一张高清整合长图 PNG">
                ${SVG.longImg}<span>导出整合长图</span>
              </button>
            </div>
            <div class="cx-row3">
              <button class="cx-btn" id="cxBtnWord" type="button" title="生成可编辑原生 Word (.docx)，自动内嵌公式与手写作业照">${SVG.word}<span>Word</span></button>
              <button class="cx-btn emerald" id="cxBtnXlsx" type="button" title="生成结构化 Excel (.xlsx)，含筛选、冻结表头、错题高亮与汇总表">${SVG.excel}<span>Excel</span></button>
              <button class="cx-btn" id="cxBtnZip" type="button" title="打包所有高清图片、Markdown 汇总和离线网页">${SVG.zip}<span>ZIP</span></button>
            </div>
            <div class="cx-row2">
              <button class="cx-btn" id="cxBtnFolder" type="button" title="选 1 次目录直接写入全部文件，绝不反复弹窗">${SVG.folder}<span>一键存文件夹</span></button>
              <button class="cx-btn" id="cxBtnPreview" type="button" title="打开全屏预览工作台，按题筛选挑题并秒导">${SVG.eye}<span>预览挑题工作台</span></button>
            </div>
          </div>
        </div>
      </div>

      <!-- Full-Screen Pro Preview & Cherry-Pick Workbench Modal -->
      <div class="cx-modal" id="cxModal">
        <div class="cx-modal-card">
          <div class="cx-modal-head">
            <div>
              <div class="cx-modal-title" id="cxModalTitle">作业完整提取与挑题工作台</div>
              <div class="cx-modal-sub">已缓存在本地会话：自由按题勾选/筛选错题，点击下方任意导出按钮均秒级响应、绝不重复加载</div>
            </div>
            <button class="cx-ico-btn" id="cxModalClose" type="button" title="关闭">${SVG.close}</button>
          </div>
          <div class="cx-modal-bar">
            <div class="cx-modal-bar-group" id="cxModalCatBar">
              <button class="cx-pill-btn" type="button" data-mcat="question"><span class="cx-chk">${SVG.check}</span><i class="cx-dot question"></i>完整题干</button>
              <button class="cx-pill-btn" type="button" data-mcat="student"><span class="cx-chk">${SVG.check}</span><i class="cx-dot student"></i>我的作业</button>
              <button class="cx-pill-btn" type="button" data-mcat="answer"><span class="cx-chk">${SVG.check}</span><i class="cx-dot answer"></i>参考答案</button>
              <button class="cx-pill-btn" type="button" data-mcat="teacher"><span class="cx-chk">${SVG.check}</span><i class="cx-dot teacher"></i>批语与解析</button>
            </div>
            <div class="cx-modal-bar-group">
              <div class="cx-seg cols3" id="cxModalStyleSeg" style="width:270px">
                <button class="cx-seg-btn" type="button" data-style="split">先题后答</button>
                <button class="cx-seg-btn" type="button" data-style="pureMerged">纯题总合</button>
                <button class="cx-seg-btn" type="button" data-style="combined">每题合卡</button>
              </div>
              <button class="cx-pill-btn" type="button" data-mfilter="all">全部题</button>
              <button class="cx-pill-btn" type="button" data-mfilter="wrong">仅错题</button>
              <button class="cx-pill-btn" type="button" data-mfilter="hasStudentImg">含作业图</button>
              <button class="cx-pill-btn" id="cxModalSelAll" type="button">全选可见</button>
              <button class="cx-pill-btn" id="cxModalSelNone" type="button">取消全选</button>
            </div>
          </div>
          <div class="cx-modal-body" id="cxModalBody"></div>
          <div class="cx-modal-foot">
            <div style="font-size:13px;color:#334155;font-weight:600" id="cxModalCount">已选 0 道题</div>
            <div class="cx-modal-foot-btns">
              <button class="cx-btn primary" id="cxModalPdf" type="button">${SVG.pdf}<span>整合 PDF</span></button>
              <button class="cx-btn indigo" id="cxModalLongImg" type="button">${SVG.longImg}<span>整合长图</span></button>
              <button class="cx-btn" id="cxModalWord" type="button">${SVG.word}<span>Word</span></button>
              <button class="cx-btn emerald" id="cxModalXlsx" type="button">${SVG.excel}<span>Excel</span></button>
              <button class="cx-btn" id="cxModalFolder" type="button">${SVG.folder}<span>存文件夹</span></button>
              <button class="cx-btn" id="cxModalZip" type="button">${SVG.zip}<span>ZIP</span></button>
            </div>
          </div>
        </div>
      </div>

      <!-- High-Res Lightbox -->
      <div class="cx-lightbox" id="cxLightbox">
        <img id="cxLightboxImg" src="" alt="高清预览" />
        <div class="cx-lightbox-bar">
          <span id="cxLightboxCaption"></span>
          <button class="cx-btn primary" id="cxLightboxDownload" type="button">${SVG.downloadSm}<span>下载此高清图</span></button>
          <button class="cx-btn" id="cxLightboxClose" type="button" style="background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.2);color:#fff">关闭</button>
        </div>
      </div>
    `;
    shadow.appendChild(root);

    const $ = (sel) => shadow.querySelector(sel);
    const $$ = (sel) => Array.from(shadow.querySelectorAll(sel));

    const fab = $("#cxFab");
    const fabBadge = $("#cxFabBadge");
    const panel = $("#cxPanel");
    const dragHandle = $("#cxDragHandle");
    const headerTitle = $("#cxHeaderTitle");
    const headerSub = $("#cxHeaderSub");
    const cachePill = $("#cxCachePill");
    const settingsBtn = $("#cxSettingsBtn");
    const settingsDrawer = $("#cxSettingsDrawer");
    const styleHint = $("#cxStyleHint");
    const swMd = $("#cxSwMd");
    const swHtml = $("#cxSwHtml");
    const swRawQ = $("#cxSwRawQ");
    const rowResetDir = $("#cxRowResetDir");
    const savedDirLabel = $("#cxSavedDirLabel");
    const spacePane = $("#cxSpacePane");
    const spaceStat = $("#cxSpaceStat");
    const spaceStatusTabs = $("#cxSpaceStatusTabs");
    const spaceSearchEl = $("#cxSpaceSearch");
    const spaceCourseListEl = $("#cxSpaceCourseList");
    const spaceEmptyEl = $("#cxSpaceEmpty");
    const exportConfigArea = $("#cxExportConfigArea");
    const activeCourseBar = $("#cxActiveCourseBar");
    const activeCourseName = $("#cxActiveCourseName");
    const switchTabWrap = $("#cxSwitchTabWrap");
    const footerActionBtns = $("#cxFooterActionBtns");
    const coursePane = $("#cxCoursePane");
    const detailPane = $("#cxDetailPane");
    const workListEl = $("#cxWorkList");
    const srcTabsEl = $("#cxSrcTabs");
    const noWorkBox = $("#cxNoWorkBox");
    const workSelStat = $("#cxWorkSelStat");
    const searchWrap = $("#cxSearchWrap");
    const workSearchEl = $("#cxWorkSearch");
    const loadAllPagesBtn = $("#cxLoadAllPages");
    const detailQList = $("#cxDetailQList");
    const detailEmpty = $("#cxDetailEmpty");
    const detailSelStat = $("#cxDetailSelStat");
    const btnPdf = $("#cxBtnPdf");
    const btnLongImg = $("#cxBtnLongImg");
    const btnWord = $("#cxBtnWord");
    const btnXlsx = $("#cxBtnXlsx");
    const btnZip = $("#cxBtnZip");
    const btnFolder = $("#cxBtnFolder");
    const btnPreview = $("#cxBtnPreview");
    const progRow = $("#cxProgRow");
    const progText = $("#cxProgText");
    const progBar = $("#cxProgBar");
    const statusEl = $("#cxStatus");

    const modal = $("#cxModal");
    const modalBody = $("#cxModalBody");
    const modalCountEl = $("#cxModalCount");
    const modalTitleEl = $("#cxModalTitle");

    const lightbox = $("#cxLightbox");
    const lightboxImg = $("#cxLightboxImg");
    const lightboxCaption = $("#cxLightboxCaption");
    let lightboxSaveAction = null;

    // ---- Draggable Panel with Viewport Clamping (inspired by suyu-ops) ----
    let dragState = null;
    function clampPanelIntoViewport() {
      if (!panel.style.left || !panel.style.top) return;
      const rect = panel.getBoundingClientRect();
      const maxL = Math.max(8, window.innerWidth - rect.width - 8);
      const maxT = Math.max(8, window.innerHeight - rect.height - 8);
      const l = Math.min(Math.max(8, parseFloat(panel.style.left) || 8), maxL);
      const t = Math.min(Math.max(8, parseFloat(panel.style.top) || 8), maxT);
      panel.style.left = `${l}px`;
      panel.style.top = `${t}px`;
    }
    dragHandle.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      const rect = panel.getBoundingClientRect();
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = `${rect.left}px`;
      panel.style.top = `${rect.top}px`;
      dragState = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
      e.preventDefault();
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragState) return;
      panel.style.left = `${e.clientX - dragState.dx}px`;
      panel.style.top = `${e.clientY - dragState.dy}px`;
      clampPanelIntoViewport();
    });
    window.addEventListener("mouseup", () => { dragState = null; });
    window.addEventListener("resize", clampPanelIntoViewport);

    // ---- UI Helpers ----
    function setStatus(msg, kind = "info") {
      statusEl.textContent = msg;
      statusEl.className = "cx-status show" + (kind === "err" ? " err" : kind === "ok" ? " ok" : "");
    }
    function clearStatus() {
      statusEl.className = "cx-status";
      statusEl.textContent = "";
    }
    function setProgress(pct, msg) {
      statusEl.className = "cx-status";
      progRow.classList.add("show");
      progBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      if (msg) progText.textContent = msg;
    }
    function hideProgress() {
      progRow.classList.remove("show");
      progBar.style.width = "0%";
    }
    function setBusyUi(flag) {
      busy = flag;
      [btnPdf, btnLongImg, btnWord, btnXlsx, btnZip, btnFolder, btnPreview, $("#cxModalPdf"), $("#cxModalLongImg"), $("#cxModalWord"), $("#cxModalXlsx"), $("#cxModalFolder"), $("#cxModalZip")].forEach(
        (b) => { if (b) b.disabled = flag; }
      );
    }

    function updateSavedDirUi() {
      if (sessionDirHandle) {
        rowResetDir.style.display = "flex";
        savedDirLabel.textContent = `当前目录：${sessionDirHandle.name}`;
      } else {
        rowResetDir.style.display = "none";
      }
    }

    function openLightbox({ src, fallbackUrl = "", caption, onDownload }) {
      const reqId = ++lightboxReqId;
      lightboxSaveAction = onDownload || null;
      lightboxCaption.textContent = caption || "高清原图预览";
      lightbox.classList.add("open");

      let fallbackTried = false;
      const loadViaBgFallback = async () => {
        if (fallbackTried || !renderer || !src || /^data:/i.test(src)) return;
        fallbackTried = true;
        try {
          const asset = await renderer.getAsset(src, fallbackUrl);
          if (reqId === lightboxReqId && asset && asset.ok && asset.dataUrl) {
            lightboxImg.src = asset.dataUrl;
          }
        } catch (e) {}
      };
      lightboxImg.onerror = () => { loadViaBgFallback(); };

      if (window.location.protocol === "https:" && /^http:\/\//i.test(String(src || ""))) {
        lightboxImg.src = "";
        loadViaBgFallback();
      } else {
        lightboxImg.src = src || "";
      }
    }
    function closeLightbox() {
      lightboxReqId++;
      lightbox.classList.remove("open");
      lightboxImg.onerror = null;
      lightboxImg.src = "";
      lightboxSaveAction = null;
    }

    function syncPrefsToControls() {
      $$("#cxStyleSeg .cx-seg-btn, #cxModalStyleSeg .cx-seg-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-style") === prefs.cardStyle);
      });
      const hintMap = {
        split: "先题后答：全部题目按顺序排在前面，之后才是自己上传的作业按相同顺序排在后面（PDF/Word 自动换页分节；ZIP/文件夹分「01_全部题目/」「02_我的作业/」）",
        pureMerged: "纯题总合：只把全部选中题目按顺序汇总在一起，自动排除自己上传的作业照（空白刷题卷/纯题合集）",
        combined: "每题合卡：每道题把题干与自己上传的作业拼在同一张卡片里逐题对照"
      };
      if (styleHint) styleHint.textContent = hintMap[prefs.cardStyle] || hintMap.split;
      const sortBtn = $("#cxSortOrder");
      if (sortBtn) sortBtn.textContent = prefs.workSortOrder === "asc" ? "正序↑" : "原序↓";

      const effCats = getEffectiveCategories();
      $$(".cx-cat-chip").forEach((chip) => {
        const cat = chip.getAttribute("data-cat");
        const checked = Boolean(effCats[cat]);
        chip.classList.toggle("active", checked);
        chip.querySelector(".cx-chk").classList.toggle("checked", checked);
      });
      $$("#cxModalCatBar [data-mcat]").forEach((btn) => {
        const cat = btn.getAttribute("data-mcat");
        const checked = Boolean(effCats[cat]);
        btn.classList.toggle("active", checked);
        btn.querySelector(".cx-chk").classList.toggle("checked", checked);
      });
      $$("#cxLayoutSeg .cx-seg-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-layout") === (prefs.layoutMode || "byWork"));
      });
      swMd.classList.toggle("on", Boolean(prefs.includeMarkdown));
      swHtml.classList.toggle("on", Boolean(prefs.includeOfflineHtml));
      swRawQ.classList.toggle("on", Boolean(prefs.includeRawQuestionImgs));
      updateSavedDirUi();
    }

    function updateFabBadge(text) {
      if (text) { fabBadge.textContent = text; fabBadge.style.display = "inline-block"; }
      else fabBadge.style.display = "none";
    }

    function updateActionButtonsDisabled() {
      if (busy) return;
      const isPickingCourse = pageMode === "space" && !activeSpaceCourse;
      const disabled = isPickingCourse ? true : pageMode === "detail" ? detailSelectedQIds.size === 0 : getActiveExportTargets().length === 0;
      [btnPdf, btnLongImg, btnWord, btnXlsx, btnZip, btnFolder].forEach((b) => { b.disabled = disabled; });
      btnPreview.disabled = isPickingCourse
        ? true
        : pageMode === "detail"
        ? !(currentDetailWork && currentDetailWork.questions.length)
        : selectedWorkKeys.size === 0;
    }

    function renderHeader() {
      if (pageMode === "space" && !activeSpaceCourse) {
        const totalC = spaceCourses.length;
        const cachedC = spaceCourses.filter((c) => courseBundleCache.has(c.courseKey)).length;
        headerTitle.textContent = "选择要提取的课程";
        headerSub.innerHTML = totalC
          ? `共 <b>${totalC}</b> 门课程 · 点击任意课程读取「考试 / 作业 / 随堂练习」`
          : "正在读取个人空间课程列表…";
        if (cachedC > 0) {
          cachePill.textContent = `已缓存 ${cachedC} 门课`;
          cachePill.style.display = "inline-block";
        } else {
          cachePill.style.display = "none";
        }
        updateFabBadge(totalC ? `${totalC}门课` : "");
        return;
      }

      if (pageMode === "detail") {
        const title = (currentDetailWork && currentDetailWork.title) || "作业详情";
        const qs = (currentDetailWork && currentDetailWork.questions) || [];
        const stuImgs = qs.reduce((n, q) => n + q.studentImages.length, 0);
        const wrongCnt = qs.filter((q) => q.isWrong).length;
        const scoreStr = currentDetailWork && currentDetailWork.score ? ` · ${currentDetailWork.score}` : "";
        headerTitle.textContent = title;
        headerSub.innerHTML =
          (courseTitle ? `<b>${escapeHtml(courseTitle)}</b>${escapeHtml(scoreStr)} · ` : scoreStr ? `${escapeHtml(scoreStr.slice(3))} · ` : "") +
          `<b>${qs.length}</b> 道题 · <b>${stuImgs}</b> 张作业照${wrongCnt ? ` · <b style="color:#dc2626">${wrongCnt} 错题</b>` : ""}`;
        cachePill.style.display = "none";
        updateFabBadge(qs.length ? `${qs.length}题` : "");
      } else {
        const cName = courseTitle || (activeSpaceCourse && activeSpaceCourse.title) || "学习通课程";
        const all = getAllUnifiedItems();
        const extractableCount = all.filter((w) => w.extractable !== false).length;
        const total = all.length;
        const sel = getActiveExportTargets().length;
        const cachedCnt = all.filter((w) => parsedWorkCache.has(workUniqueKey(w))).length;
        const nExamOk = all.filter((w) => w.sourceType === "exam" && w.extractable !== false).length;
        const nWork = all.filter((w) => (w.sourceType || "work") === "work").length;
        const nAi = all.filter((w) => w.sourceType === "aiPractice").length;
        const nQuiz = all.filter((w) => w.sourceType === "quiz").length;
        const breakdown = [
          nExamOk ? `可提考试 ${nExamOk}` : "",
          nWork ? `作业 ${nWork}` : "",
          nAi ? `AI实践 ${nAi}` : "",
          nQuiz ? `随堂练习 ${nQuiz}` : ""
        ]
          .filter(Boolean)
          .join(" · ");
        headerTitle.textContent = cName;
        headerSub.innerHTML = total
          ? `可提取 <b>${extractableCount}</b> 项${breakdown ? `（${breakdown}）` : ""} · 已勾选 <b>${sel}</b> 项`
          : "正在自动同步「考试 + 作业 + 任务」栏目…";
        if (cachedCnt > 0) {
          cachePill.textContent = `已缓存 ${cachedCnt} 项`;
          cachePill.style.display = "inline-block";
        } else {
          cachePill.style.display = "none";
        }
        updateFabBadge(extractableCount ? `${extractableCount}项` : "");
      }
    }

    function updatePanelPaneVisibility() {
      const isSpacePicker = pageMode === "space" && !activeSpaceCourse;
      const isDetail = pageMode === "detail";
      spacePane.style.display = isSpacePicker ? "flex" : "none";
      exportConfigArea.style.display = isSpacePicker ? "none" : "flex";
      footerActionBtns.style.display = isSpacePicker ? "none" : "flex";
      coursePane.style.display = !isSpacePicker && !isDetail ? "flex" : "none";
      detailPane.style.display = isDetail ? "flex" : "none";
      activeCourseBar.style.display = pageMode === "space" && activeSpaceCourse ? "flex" : "none";
      if (activeSpaceCourse) activeCourseName.textContent = activeSpaceCourse.title || "";
      switchTabWrap.style.display = pageMode === "course" ? "block" : "none";
    }

    function saveCurrentCourseBundleToCache() {
      if (!activeSpaceCourse || !activeSpaceCourse.courseKey) return;
      courseBundleCache.set(activeSpaceCourse.courseKey, {
        ctx: activeCourseCtx,
        workItems: [...workItems],
        taskItems: [...taskItems],
        examItems: [...examItems],
        workPagination: { ...workPagination },
        loadedPages: new Set(loadedPages),
        selectedWorkKeys: new Set(selectedWorkKeys),
        seenWorkKeys: new Set(seenWorkKeys)
      });
    }

    async function selectSpaceCourse(course, forceReload = false) {
      if (!course || busy) return;
      saveCurrentCourseBundleToCache();
      const myToken = ++syncToken;
      activeSpaceCourse = course;
      courseTitle = course.title || "学习通课程";
      workSourceFilter = "all";
      workSearchKeyword = "";
      workSearchEl.value = "";
      updatePanelPaneVisibility();

      if (!forceReload && courseBundleCache.has(course.courseKey)) {
        const cached = courseBundleCache.get(course.courseKey);
        activeCourseCtx = cached.ctx;
        workItems = [...cached.workItems];
        taskItems = [...cached.taskItems];
        examItems = [...cached.examItems];
        workPagination = { ...cached.workPagination };
        loadedPages = new Set(cached.loadedPages);
        selectedWorkKeys = new Set(cached.selectedWorkKeys);
        seenWorkKeys.clear();
        cached.seenWorkKeys.forEach((k) => seenWorkKeys.add(k));
        renderWorkList();
        setStatus(`命中缓存，秒开「${course.title}」！`, "ok");
        return;
      }

      workItems = [];
      taskItems = [];
      examItems = [];
      selectedWorkKeys.clear();
      seenWorkKeys.clear();
      workPagination = { currentPage: 1, totalPages: 1, extraPageUrls: [] };
      loadedPages = new Set([1]);
      renderWorkList();

      await runTask(async () => {
        const ensureActive = () => {
          if (cancelRequested) {
            activeSpaceCourse = null;
            const err = new Error("已取消加载课程");
            err.isCancel = true;
            throw err;
          }
          if (myToken !== syncToken) {
            const err = new Error("已切换课程");
            err.isCancel = true;
            throw err;
          }
        };

        setProgress(15, `正在进入课程「${course.title}」获取权限参数…`);
        const stuResp = await sendBgMessage({ type: "CX_FETCH_HTML", url: course.url });
        ensureActive();
        const rl = Parser.detectRateLimit(stuResp && stuResp.html, stuResp && stuResp.status);
        if (rl) {
          activeSpaceCourse = null;
          throw new Error(rl);
        }
        if (!stuResp || !stuResp.ok || !stuResp.html) {
          activeSpaceCourse = null;
          throw new Error((stuResp && stuResp.error) || `无法打开课程「${course.title}」`);
        }
        const stuDoc = new DOMParser().parseFromString(stuResp.html, "text/html");
        const ctx = Parser.parseCourseContextFromDocument(stuDoc, stuResp.finalUrl || course.url);
        if (!ctx.courseId) ctx.courseId = course.courseId;
        if (!ctx.clazzId) ctx.clazzId = course.clazzId;
        if (!ctx.cpi) ctx.cpi = course.cpi;
        activeCourseCtx = ctx;
        if (ctx.courseTitle) courseTitle = ctx.courseTitle;

        setProgress(45, `正在并行同步「${courseTitle}」的考试、作业与随堂练习…`);
        await Promise.all([
          fetchWorkListAutomatically(ctx, myToken).catch(() => false),
          fetchTaskListAutomatically(ctx, myToken).catch(() => false),
          fetchExamListAutomatically(ctx, (done, tot, name) => {
            if (myToken === syncToken && !cancelRequested) {
              setProgress(Math.round(55 + (done / Math.max(1, tot)) * 40), `检测可提取考试 (${done}/${tot})：${name}`);
            }
          }, myToken).catch(() => false)
        ]);
        ensureActive();

        ensureNonEmptyDefaultSelectionIfFirstLoad();
        saveCurrentCourseBundleToCache();
        hideProgress();
        renderWorkList();

        const nExOk = examItems.filter((e) => e.extractable !== false).length;
        const nExLock = examItems.filter((e) => e.extractable === false).length;
        const nAi = taskItems.filter((t) => t.sourceType === "aiPractice").length;
        const nQuiz = taskItems.filter((t) => t.sourceType === "quiz").length;
        const summary = [
          nExOk ? `可提考试 ${nExOk} 场` : "",
          nExLock ? `不可看考试 ${nExLock} 场` : "",
          workItems.length ? `作业 ${workItems.length} 份` : "",
          nAi ? `AI实践 ${nAi} 份` : "",
          nQuiz ? `随堂练习 ${nQuiz} 份` : ""
        ]
          .filter(Boolean)
          .join(" · ");
        setStatus(
          summary ? `「${courseTitle}」同步完成：${summary}` : `「${courseTitle}」暂无可提取的考试、作业或随堂练习`,
          summary ? "ok" : "info"
        );
      });
    }

    function renderSpaceCourseList() {
      if (pageMode !== "space" || activeSpaceCourse) return;
      updatePanelPaneVisibility();
      const activeCount = spaceCourses.filter((c) => !c.isEnded).length;
      const endedCount = spaceCourses.filter((c) => c.isEnded).length;
      const tabs = [{ id: "all", label: `全部 ${spaceCourses.length}` }];
      if (activeCount > 0 && endedCount > 0) {
        tabs.push({ id: "active", label: `进行中 ${activeCount}` });
        tabs.push({ id: "ended", label: `已结课 ${endedCount}` });
      }
      if (!tabs.some((t) => t.id === spaceStatusFilter)) spaceStatusFilter = "all";

      spaceStatusTabs.style.display = tabs.length > 1 ? "flex" : "none";
      spaceStatusTabs.innerHTML = tabs
        .map(
          (t) =>
            `<button class="cx-src-tab ${spaceStatusFilter === t.id ? "active" : ""}" type="button" data-spacetab="${t.id}">${escapeHtml(t.label)}</button>`
        )
        .join("");
      spaceStatusTabs.querySelectorAll("[data-spacetab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          spaceStatusFilter = btn.getAttribute("data-spacetab") || "all";
          renderSpaceCourseList();
        });
      });

      const kw = spaceSearchKeyword.trim().toLowerCase();
      const filtered = spaceCourses.filter((c) => {
        if (spaceStatusFilter === "active" && c.isEnded) return false;
        if (spaceStatusFilter === "ended" && !c.isEnded) return false;
        if (kw && !c.title.toLowerCase().includes(kw) && !(c.teacher || "").toLowerCase().includes(kw)) return false;
        return true;
      });

      spaceStat.textContent = spaceCourses.length
        ? `点击任意课程进入提取（${filtered.length} / ${spaceCourses.length} 门）`
        : "正在读取个人空间课程列表…";

      if (!spaceCourses.length) {
        spaceCourseListEl.style.display = "none";
        spaceEmptyEl.style.display = "block";
        renderHeader();
        return;
      }

      spaceEmptyEl.style.display = "none";
      spaceCourseListEl.style.display = "flex";
      spaceCourseListEl.innerHTML = filtered.length
        ? filtered
            .map((c) => {
              const isCached = courseBundleCache.has(c.courseKey);
              const firstChar = (c.title || "课").slice(0, 1);
              const thumbHtml = c.coverUrl
                ? `<img class="cx-course-thumb" src="${escapeHtml(c.coverUrl)}" alt="" loading="lazy" />`
                : `<span class="cx-course-thumb-ph">${escapeHtml(firstChar)}</span>`;
              return `
                <div class="cx-course-card" data-ckey="${escapeHtml(c.courseKey)}" title="点击读取「${escapeHtml(c.title)}」中的考试、作业与随堂练习">
                  ${thumbHtml}
                  <div class="cx-course-meta">
                    <div class="cx-course-title">${escapeHtml(c.title)}</div>
                    <div class="cx-course-teacher">${escapeHtml(c.teacher || "点击进入提取")}</div>
                  </div>
                  ${isCached ? `<i class="cx-cached-dot" title="已缓存，点击秒开"></i>` : ""}
                  <span class="cx-badge ${c.isEnded ? "expired" : "done"}">${c.isEnded ? "已结课" : "进行中"}</span>
                  <span class="cx-course-arrow">›</span>
                </div>
              `;
            })
            .join("")
        : `<div class="cx-empty-box" style="border:none;padding:14px">未找到包含「${escapeHtml(spaceSearchKeyword)}」的课程</div>`;

      const courseMap = new Map(spaceCourses.map((c) => [c.courseKey, c]));
      spaceCourseListEl.querySelectorAll(".cx-course-card[data-ckey]").forEach((el) => {
        el.addEventListener("click", () => {
          const c = courseMap.get(el.getAttribute("data-ckey"));
          if (c) selectSpaceCourse(c, false);
        });
      });

      updateActionButtonsDisabled();
      renderHeader();
    }

    function updateDetailCategoryCounts() {
      const qs = (currentDetailWork && currentDetailWork.questions) || [];
      const setCount = (id, val) => {
        const el = $(id);
        if (pageMode === "detail") { el.textContent = String(val); el.style.display = "inline-block"; }
        else el.style.display = "none";
      };
      setCount("#cxCountQuestion", qs.filter((q) => q.hasQuestion).length);
      setCount("#cxCountStudent", qs.reduce((n, q) => n + (q.studentImages.length || (q.hasStudent ? 1 : 0)), 0));
      setCount("#cxCountAnswer", qs.filter((q) => q.hasAnswer).length);
      setCount("#cxCountTeacher", qs.filter((q) => q.hasTeacher).length);
    }

    function renderSourceTabs(allItems) {
      const nExam = allItems.filter((w) => w.sourceType === "exam").length;
      const nExamOk = allItems.filter((w) => w.sourceType === "exam" && w.extractable !== false).length;
      const nWork = allItems.filter((w) => (w.sourceType || "work") === "work").length;
      const nAi = allItems.filter((w) => w.sourceType === "aiPractice").length;
      const nQuiz = allItems.filter((w) => w.sourceType === "quiz").length;
      const activeTypeCount = [nExam > 0, nWork > 0, nAi > 0, nQuiz > 0].filter(Boolean).length;

      if (activeTypeCount <= 1 && nExam === 0) {
        workSourceFilter = "all";
        srcTabsEl.style.display = "none";
        return;
      }

      const tabs = [{ id: "all", label: `全部 ${allItems.length}` }];
      if (nExam > 0) tabs.push({ id: "exam", label: nExamOk < nExam ? `考试 ${nExamOk}/${nExam}` : `考试 ${nExam}` });
      if (nWork + nAi > 0 && (nQuiz > 0 || nExam > 0)) tabs.push({ id: "homework", label: `仅作业 ${nWork + nAi}` });
      if (nWork > 0 && (nAi > 0 || nExam > 0 || nQuiz > 0)) tabs.push({ id: "work", label: `作业栏 ${nWork}` });
      if (nAi > 0) tabs.push({ id: "aiPractice", label: `AI实践 ${nAi}` });
      if (nQuiz > 0) tabs.push({ id: "quiz", label: `随堂练习 ${nQuiz}` });

      if (!tabs.some((t) => t.id === workSourceFilter)) workSourceFilter = "all";

      srcTabsEl.style.display = "flex";
      srcTabsEl.innerHTML = tabs
        .map(
          (t) =>
            `<button class="cx-src-tab ${workSourceFilter === t.id ? "active" : ""}" type="button" data-srctab="${t.id}">${escapeHtml(t.label)}</button>`
        )
        .join("");

      srcTabsEl.querySelectorAll("[data-srctab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          workSourceFilter = btn.getAttribute("data-srctab") || "all";
          renderWorkList();
        });
      });
    }

    function updateWorkSelectionStat() {
      const tabExtractableTotal = getSourceScopedWorkItems().filter((w) => w.extractable !== false).length;
      const activeSel = getActiveExportTargets().length;
      workSelStat.textContent =
        workSourceFilter === "all"
          ? `选择要整合/导出的内容（已选 ${activeSel} / 可提 ${tabExtractableTotal}）`
          : `当前分类已选 ${activeSel} / 可提 ${tabExtractableTotal}（仅导出本栏已选项）`;
    }

    function renderWorkList() {
      if (pageMode === "detail") return;
      if (pageMode === "space" && !activeSpaceCourse) {
        renderSpaceCourseList();
        return;
      }
      updatePanelPaneVisibility();
      const allItems = getAllUnifiedItems();
      renderSourceTabs(allItems);
      const filtered = getVisibleFilteredWorkItems();
      const showSrcBadge = allItems.some((w) => w.sourceType === "exam" || w.sourceType === "aiPractice" || w.sourceType === "quiz");

      updateWorkSelectionStat();
      searchWrap.style.display = allItems.length > 5 ? "block" : "none";
      if (workPagination.totalPages > 1 && loadedPages.size < workPagination.totalPages) {
        loadAllPagesBtn.style.display = "inline-block";
        loadAllPagesBtn.textContent = `加载全部 ${workPagination.totalPages} 页`;
      } else {
        loadAllPagesBtn.style.display = "none";
      }

      if (!allItems.length) {
        workListEl.style.display = "none";
        noWorkBox.style.display = "block";
        updateActionButtonsDisabled();
        renderHeader();
        return;
      }

      noWorkBox.style.display = "none";
      workListEl.style.display = "flex";
      workListEl.innerHTML = filtered.length
        ? filtered
            .map((w) => {
              const key = workUniqueKey(w);
              const isLocked = w.extractable === false;
              const checked = !isLocked && selectedWorkKeys.has(key);
              const isCached = !isLocked && parsedWorkCache.has(key);
              const src = w.sourceType || "work";
              const srcLabel =
                w.sourceLabel || (src === "exam" ? "考试" : src === "aiPractice" ? "AI实践" : src === "quiz" ? "随堂练习" : "作业");
              const tip = isLocked
                ? `[${srcLabel}] ${w.title}（${w.unviewableReason || w.status || "不可查看"}）`
                : `[${srcLabel}] ${w.title}（${w.status}）${isCached ? " · 已缓存" : ""}`;
              return `
                <div class="cx-work-item ${checked ? "checked" : ""} ${isLocked ? "disabled" : ""}" data-wkey="${escapeHtml(key)}" data-locked="${isLocked ? "1" : "0"}" title="${escapeHtml(tip)}">
                  <span class="cx-chk ${checked ? "checked" : ""}">${SVG.check}</span>
                  ${showSrcBadge ? `<span class="cx-src-tag ${escapeHtml(src)}">${escapeHtml(srcLabel)}</span>` : ""}
                  <span class="cx-work-name">${escapeHtml(w.title)}</span>
                  ${isCached ? `<i class="cx-cached-dot" title="已缓存，免重复加载"></i>` : ""}
                  <span class="cx-badge ${escapeHtml(isLocked ? "locked" : w.statusType)}">${escapeHtml(w.status)}</span>
                </div>
              `;
            })
            .join("")
        : `<div class="cx-empty-box" style="border:none;padding:12px">当前筛选下没有匹配的条目</div>`;

      workListEl.querySelectorAll(".cx-work-item[data-wkey]").forEach((row) => {
        row.addEventListener("click", () => {
          if (row.getAttribute("data-locked") === "1") return;
          const k = row.getAttribute("data-wkey");
          const next = !selectedWorkKeys.has(k);
          if (next) selectedWorkKeys.add(k);
          else selectedWorkKeys.delete(k);
          row.classList.toggle("checked", next);
          row.querySelector(".cx-chk").classList.toggle("checked", next);
          updateWorkSelectionStat();
          updateActionButtonsDisabled();
          renderHeader();
        });
      });

      updateActionButtonsDisabled();
      renderHeader();
    }

    async function previewAndSaveSingleRenderedCard(work, q, modeOrCat) {
      const labelMap = {
        question: "完整题干",
        student: "我的作业",
        answer: "参考答案",
        teacher: "批语与解析",
        combined: "整题复习卡"
      };
      const lbl = labelMap[modeOrCat] || "高清卡片";
      setProgress(55, `正在渲染高清「${lbl}」：第 ${q.qIndex} 题…`);
      const card =
        modeOrCat === "combined"
          ? await renderer.renderCombinedReviewCard(work, q, getEffectiveCategories())
          : await renderer.renderSectionCard(work, q, modeOrCat);
      hideProgress();
      const fname = `${Parser.sanitizeFilename(work.title, 32)}_第${String(q.qIndex).padStart(2, "0")}题_${lbl}.png`;
      openLightbox({
        src: card.dataUrl,
        caption: `${work.title} · 第 ${q.qIndex} 题 · ${lbl}（${card.width}×${card.height}px）`,
        onDownload: async () => { downloadBlob(card.blob, fname); }
      });
    }

    function renderDetailQuestionList(resetSelection = false) {
      if (pageMode !== "detail") return;
      updateDetailCategoryCounts();
      const qs = (currentDetailWork && currentDetailWork.questions) || [];

      if (resetSelection) {
        detailSelectedQIds = new Set(qs.map((q) => q.id));
      } else {
        const validIds = new Set(qs.map((q) => q.id));
        detailSelectedQIds = new Set(Array.from(detailSelectedQIds).filter((id) => validIds.has(id)));
      }

      detailSelStat.textContent = `本页题目（已选 ${detailSelectedQIds.size} / ${qs.length}）`;

      if (!qs.length) {
        detailQList.style.display = "none";
        detailEmpty.style.display = "block";
        updateActionButtonsDisabled();
        renderHeader();
        return;
      }

      detailEmpty.style.display = "none";
      detailQList.style.display = "flex";
      detailQList.innerHTML = qs
        .map((q) => {
          const checked = detailSelectedQIds.has(q.id);
          const tags = [
            q.isWrong ? `<span class="cx-badge wrong">错题</span>` : "",
            q.hasQuestion ? `<span class="cx-mini-tag q">完整题干</span>` : "",
            q.studentImages.length
              ? `<span class="cx-mini-tag s">作业图×${q.studentImages.length}</span>`
              : q.hasStudent
              ? `<span class="cx-mini-tag s">文字答</span>`
              : "",
            q.hasAnswer ? `<span class="cx-mini-tag a">答案</span>` : "",
            q.hasTeacher ? `<span class="cx-mini-tag t">批语/解析</span>` : ""
          ]
            .filter(Boolean)
            .join("");

          return `
            <div class="cx-q-mini ${checked ? "checked" : ""}" data-qid="${escapeHtml(q.id)}">
              <div class="cx-q-mini-head" data-toggle-q="${escapeHtml(q.id)}">
                <span class="cx-chk ${checked ? "checked" : ""}">${SVG.check}</span>
                <span class="cx-q-mini-title">第 ${q.qIndex} 题 ${escapeHtml(q.qType || "")}${q.qScore ? ` · ${escapeHtml(q.qScore)}` : ""}</span>
                <div class="cx-q-mini-tags">${tags}</div>
              </div>
              <div class="cx-q-mini-snippet" data-open-card="${escapeHtml(q.id)}" title="点击查看高清完整题干">
                ${q.stemHtml || escapeHtml(q.stemText)}
              </div>
              <div class="cx-q-mini-actions">
                <button class="cx-tiny-btn" type="button" data-qact="question" data-qid="${escapeHtml(q.id)}">${SVG.eye}<span>完整题干图</span></button>
                <button class="cx-tiny-btn" type="button" data-qact="combined" data-qid="${escapeHtml(q.id)}">${SVG.card}<span>整题复合图</span></button>
              </div>
            </div>
          `;
        })
        .join("");

      const qMap = new Map(qs.map((q) => [q.id, q]));
      detailQList.querySelectorAll("[data-toggle-q]").forEach((head) => {
        head.addEventListener("click", () => {
          const qid = head.getAttribute("data-toggle-q");
          const next = !detailSelectedQIds.has(qid);
          if (next) detailSelectedQIds.add(qid);
          else detailSelectedQIds.delete(qid);
          head.closest(".cx-q-mini").classList.toggle("checked", next);
          head.querySelector(".cx-chk").classList.toggle("checked", next);
          detailSelStat.textContent = `本页题目（已选 ${detailSelectedQIds.size} / ${qs.length}）`;
          updateActionButtonsDisabled();
        });
      });

      detailQList.querySelectorAll("[data-open-card]").forEach((el) => {
        el.addEventListener("click", () => {
          const q = qMap.get(el.getAttribute("data-open-card"));
          if (q) runTask(() => previewAndSaveSingleRenderedCard(currentDetailWork, q, "question"));
        });
      });

      detailQList.querySelectorAll("[data-qact]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const q = qMap.get(btn.getAttribute("data-qid"));
          const act = btn.getAttribute("data-qact");
          if (q) runTask(() => previewAndSaveSingleRenderedCard(currentDetailWork, q, act));
        });
      });

      updateActionButtonsDisabled();
      renderHeader();
    }

    // ---- Pro Preview Workbench Modal ----
    function questionPassesModalFilter(q) {
      if (modalFilter === "wrong") return Boolean(q.isWrong);
      if (modalFilter === "hasStudentImg") return (q.studentImages || []).length > 0;
      return true;
    }

    function updateModalFooter() {
      const totalQ = modalWorks.reduce((n, w) => n + (w.questions || []).length, 0);
      modalCountEl.textContent = `已选 ${modalSelectedQIds.size} / ${totalQ} 道题（${modalWorks.length} 份作业已缓存）`;
      const none = modalSelectedQIds.size === 0;
      ["#cxModalPdf", "#cxModalLongImg", "#cxModalWord", "#cxModalXlsx", "#cxModalFolder", "#cxModalZip"].forEach((id) => {
        $(id).disabled = busy || none;
      });
    }

    function renderModalWorkbench() {
      syncPrefsToControls();
      $$("[data-mfilter]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-mfilter") === modalFilter);
      });

      const qLookup = new Map();
      const workLookup = new Map();
      const effCats = getEffectiveCategories();
      const hasPartQ = Boolean(effCats.question);
      const hasPartA = Boolean(effCats.student || effCats.answer || effCats.teacher);
      const doSplitPreview = prefs.cardStyle === "split" && hasPartQ && hasPartA;

      const buildStemBlock = (q) =>
        effCats.question && q.hasQuestion
          ? `<div class="cx-wb-block">
              <div class="cx-wb-block-head" style="color:#1d4ed8">
                <span style="display:inline-flex;align-items:center;gap:6px"><i class="cx-dot question"></i>完整题干</span>
                <button class="cx-tiny-btn" type="button" data-wb-render="question" data-qid="${escapeHtml(q.id)}">${SVG.eye}<span>预览/存题干 PNG</span></button>
              </div>
              <div class="cx-wb-block-content">${q.stemHtml || escapeHtml(q.stemText)}</div>
            </div>`
          : "";

      const buildStuBlock = (w, q) => {
        if (!effCats.student || !q.hasStudent) return "";
        const stuGallery = (q.studentImages || [])
          .map(
            (img, idx) => `
              <div class="cx-wb-stu-photo">
                <img src="${escapeHtml(img.thumbUrl)}" data-wb-raw-img="${escapeHtml(img.originalUrl)}" data-wb-raw-fb="${escapeHtml(img.fallbackUrl || "")}" data-wb-raw-cap="${escapeHtml(`${w.title} · 第${q.qIndex}题 · 我的作业 图${idx + 1}`)}" loading="lazy" />
                <div class="cx-wb-stu-photo-bar">
                  <span>我的作业 · 图${idx + 1}</span>
                  <button class="cx-tiny-btn" type="button" data-wb-dl-raw="${escapeHtml(img.originalUrl)}" data-wb-dl-fb="${escapeHtml(img.fallbackUrl || "")}" data-wb-dl-name="${escapeHtml(`${w.title}_第${String(q.qIndex).padStart(2, "0")}题_我的作业_图${idx + 1}`)}">${SVG.downloadSm}<span>原图</span></button>
                </div>
              </div>
            `
          )
          .join("");
        return `<div class="cx-wb-block">
          <div class="cx-wb-block-head" style="color:#15803d">
            <span style="display:inline-flex;align-items:center;gap:6px"><i class="cx-dot student"></i>我的作业（${q.studentImages.length ? `共 ${q.studentImages.length} 张原图` : "文字作答"}）</span>
          </div>
          <div class="cx-wb-block-content">
            ${q.studentText && !/^未作答$/.test(q.studentText) ? `<div style="margin-bottom:8px">${escapeHtml(q.studentText)}</div>` : ""}
            ${stuGallery ? `<div class="cx-wb-stu-gallery">${stuGallery}</div>` : ""}
          </div>
        </div>`;
      };

      const buildAnsBlock = (q) =>
        effCats.answer && q.hasAnswer
          ? `<div class="cx-wb-block">
              <div class="cx-wb-block-head" style="color:#7e22ce">
                <span style="display:inline-flex;align-items:center;gap:6px"><i class="cx-dot answer"></i>参考答案</span>
                <button class="cx-tiny-btn" type="button" data-wb-render="answer" data-qid="${escapeHtml(q.id)}">${SVG.eye}<span>预览/存答案 PNG</span></button>
              </div>
              <div class="cx-wb-block-content">${q.answerHtml || escapeHtml(q.answerText)}</div>
            </div>`
          : "";

      const buildTeaBlock = (q) =>
        effCats.teacher && q.hasTeacher
          ? `<div class="cx-wb-block">
              <div class="cx-wb-block-head" style="color:#c2410c">
                <span style="display:inline-flex;align-items:center;gap:6px"><i class="cx-dot teacher"></i>批语与解析</span>
                <button class="cx-tiny-btn" type="button" data-wb-render="teacher" data-qid="${escapeHtml(q.id)}">${SVG.eye}<span>预览/存批语 PNG</span></button>
              </div>
              <div class="cx-wb-block-content">
                ${q.explanationHtml ? `<div style="margin-bottom:8px"><b style="color:#2563eb">答案解析：</b>${q.explanationHtml}</div>` : ""}
                ${q.teacherHtml || (q.teacherText ? escapeHtml(q.teacherText) : "")}
              </div>
            </div>`
          : "";

      const htmlParts = [];

      if (doSplitPreview) {
        const visibleWorkCount = modalWorks.filter((w) => (w.questions || []).some(questionPassesModalFilter)).length;
        const visibleQCount = modalWorks.reduce((n, w) => n + (w.questions || []).filter(questionPassesModalFilter).length, 0);

        if (visibleQCount > 0) {
          // ---- PART 1: ALL QUESTIONS IN ORDER FIRST ----
          htmlParts.push(`
            <div class="cx-wb-part-banner part-q" id="cxWbPartQ">
              <div>
                <div class="cx-wb-part-title">第一部分 · 作业题目合集（按顺序排列）</div>
                <div class="cx-wb-part-sub">共 ${visibleWorkCount} 份作业 · ${visibleQCount} 道题 · 勾选状态与下方「我的作业」自动同步</div>
              </div>
              <button class="cx-wb-jump-btn" type="button" id="cxJumpToPartA">跳到第二部分（我的作业）↓</button>
            </div>
          `);

          modalWorks.forEach((w, wIdx) => {
            const visibleQs = (w.questions || []).filter(questionPassesModalFilter);
            if (!visibleQs.length) return;
            const qCards = visibleQs
              .map((q) => {
                qLookup.set(q.id, q);
                workLookup.set(q.id, w);
                const sel = modalSelectedQIds.has(q.id);
                const stemBlock = buildStemBlock(q);
                return `
                  <div class="cx-wb-qcard ${sel ? "selected" : ""}" data-wb-qcard="${escapeHtml(q.id)}">
                    <div class="cx-wb-qhead">
                      <div class="cx-wb-qhead-left" data-wb-toggle-q="${escapeHtml(q.id)}">
                        <span class="cx-chk ${sel ? "checked" : ""}">${SVG.check}</span>
                        <b>${String(wIdx + 1).padStart(2, "0")} · ${escapeHtml(w.title)} · 第 ${q.qIndex} 题 ${escapeHtml(q.qType || "")}</b>
                        ${q.isWrong ? `<span class="cx-badge wrong">错题</span>` : ""}
                      </div>
                    </div>
                    <div class="cx-wb-qbody">${stemBlock || `<div class="cx-empty-box" style="padding:10px">本题无题干内容</div>`}</div>
                  </div>
                `;
              })
              .join("");

            htmlParts.push(`
              <div class="cx-wb-work-sec">
                <div class="cx-wb-work-head">
                  <h3>${String(wIdx + 1).padStart(2, "0")} · ${escapeHtml(w.title)}</h3>
                  <button class="cx-pill-btn" type="button" data-wb-toggle-work="${wIdx}">本作业全选/反选</button>
                </div>
                ${qCards}
              </div>
            `);
          });

          // ---- PART 2: ALL STUDENT ANSWERS IN EXACT SAME ORDER AFTER ----
          const p2Title = [effCats.student && "我的作业", effCats.answer && "参考答案", effCats.teacher && "批语与解析"]
            .filter(Boolean)
            .join(" + ");
          htmlParts.push(`
            <div class="cx-wb-part-banner part-a" id="cxWbPartA">
              <div>
                <div class="cx-wb-part-title">第二部分 · ${escapeHtml(p2Title)}合集</div>
                <div class="cx-wb-part-sub">与第一部分题目严格按相同顺序一一对应（导出 PDF / Word 时自动另起新页）</div>
              </div>
              <button class="cx-wb-jump-btn" type="button" id="cxJumpToPartQ">回到第一部分（题目）↑</button>
            </div>
          `);

          modalWorks.forEach((w, wIdx) => {
            const visibleQs = (w.questions || []).filter(questionPassesModalFilter);
            if (!visibleQs.length) return;
            const aCards = visibleQs
              .map((q) => {
                qLookup.set(q.id, q);
                workLookup.set(q.id, w);
                const sel = modalSelectedQIds.has(q.id);
                const stuBlock = buildStuBlock(w, q);
                const ansBlock = buildAnsBlock(q);
                const teaBlock = buildTeaBlock(q);
                return `
                  <div class="cx-wb-qcard ${sel ? "selected" : ""}" data-wb-qcard="${escapeHtml(q.id)}">
                    <div class="cx-wb-qhead">
                      <div class="cx-wb-qhead-left" data-wb-toggle-q="${escapeHtml(q.id)}">
                        <span class="cx-chk ${sel ? "checked" : ""}">${SVG.check}</span>
                        <b>${String(wIdx + 1).padStart(2, "0")} · ${escapeHtml(w.title)} · 第 ${q.qIndex} 题</b>
                        ${q.qScore ? `<span class="cx-badge done">${escapeHtml(q.qScore)}</span>` : ""}
                      </div>
                    </div>
                    <div class="cx-wb-qbody">
                      ${stuBlock}${ansBlock}${teaBlock}
                      ${!stuBlock && !ansBlock && !teaBlock ? `<div class="cx-empty-box" style="padding:10px">本题暂无已作答或解析内容</div>` : ""}
                    </div>
                  </div>
                `;
              })
              .join("");

            htmlParts.push(`
              <div class="cx-wb-work-sec">
                <div class="cx-wb-work-head">
                  <h3 style="color:#15803d">${String(wIdx + 1).padStart(2, "0")} · ${escapeHtml(w.title)}（作答）${w.score ? `<span class="cx-badge done">${escapeHtml(w.score)}</span>` : ""}</h3>
                  <button class="cx-pill-btn" type="button" data-wb-toggle-work="${wIdx}">本作业全选/反选</button>
                </div>
                ${aCards}
              </div>
            `);
          });
        }
      } else {
        // Pure-questions-only OR interleaved card-by-card preview
        modalWorks.forEach((w, wIdx) => {
          const visibleQs = (w.questions || []).filter(questionPassesModalFilter);
          if (!visibleQs.length) return;

          const qCards = visibleQs
            .map((q) => {
              qLookup.set(q.id, q);
              workLookup.set(q.id, w);
              const sel = modalSelectedQIds.has(q.id);
              const stemBlock = buildStemBlock(q);
              const stuBlock = buildStuBlock(w, q);
              const ansBlock = buildAnsBlock(q);
              const teaBlock = buildTeaBlock(q);

              return `
                <div class="cx-wb-qcard ${sel ? "selected" : ""}" data-wb-qcard="${escapeHtml(q.id)}">
                  <div class="cx-wb-qhead">
                    <div class="cx-wb-qhead-left" data-wb-toggle-q="${escapeHtml(q.id)}">
                      <span class="cx-chk ${sel ? "checked" : ""}">${SVG.check}</span>
                      <b>第 ${q.qIndex} 题 ${escapeHtml(q.qType || "")}</b>
                      ${q.isWrong ? `<span class="cx-badge wrong">错题</span>` : ""}
                      ${q.qScore ? `<span class="cx-badge done">${escapeHtml(q.qScore)}</span>` : ""}
                    </div>
                    <div class="cx-wb-qhead-actions">
                      <button class="cx-tiny-btn" type="button" data-wb-render="combined" data-qid="${escapeHtml(q.id)}">${SVG.card}<span>预览此题复合长图</span></button>
                    </div>
                  </div>
                  <div class="cx-wb-qbody">
                    ${stemBlock}${stuBlock}${ansBlock}${teaBlock}
                    ${!stemBlock && !stuBlock && !ansBlock && !teaBlock ? `<div class="cx-empty-box" style="padding:10px">当前勾选的内容分类在本题中为空，请在上方勾选其他分类。</div>` : ""}
                  </div>
                </div>
              `;
            })
            .join("");

          htmlParts.push(`
            <div class="cx-wb-work-sec">
              <div class="cx-wb-work-head">
                <h3>${String(wIdx + 1).padStart(2, "0")} · ${escapeHtml(w.title)}${w.score ? `<span class="cx-badge pending">${escapeHtml(w.score)}</span>` : ""}</h3>
                <button class="cx-pill-btn" type="button" data-wb-toggle-work="${wIdx}">本作业全选/反选</button>
              </div>
              ${qCards}
            </div>
          `);
        });
      }

      modalBody.innerHTML = htmlParts.join("") || `<div class="cx-empty-box" style="margin:30px 0">当前筛选条件下没有匹配的题目</div>`;

      // Quick jump buttons between Part 1 (Questions) & Part 2 (My Homework)
      const jumpToA = modalBody.querySelector("#cxJumpToPartA");
      const jumpToQ = modalBody.querySelector("#cxJumpToPartQ");
      if (jumpToA) {
        jumpToA.addEventListener("click", () => {
          const el = modalBody.querySelector("#cxWbPartA");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      if (jumpToQ) {
        jumpToQ.addEventListener("click", () => {
          const el = modalBody.querySelector("#cxWbPartQ");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }

      // Sync checkbox across BOTH Part 1 and Part 2 cards when toggled!
      modalBody.querySelectorAll("[data-wb-toggle-q]").forEach((el) => {
        el.addEventListener("click", () => {
          const qid = el.getAttribute("data-wb-toggle-q");
          const next = !modalSelectedQIds.has(qid);
          if (next) modalSelectedQIds.add(qid);
          else modalSelectedQIds.delete(qid);
          modalBody.querySelectorAll(`[data-wb-qcard="${CSS.escape(qid)}"]`).forEach((card) => {
            card.classList.toggle("selected", next);
            const chk = card.querySelector("[data-wb-toggle-q] .cx-chk");
            if (chk) chk.classList.toggle("checked", next);
          });
          updateModalFooter();
        });
      });

      modalBody.querySelectorAll("[data-wb-toggle-work]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const w = modalWorks[parseInt(btn.getAttribute("data-wb-toggle-work"), 10)];
          if (!w) return;
          const vis = w.questions.filter(questionPassesModalFilter);
          const allSel = vis.every((q) => modalSelectedQIds.has(q.id));
          vis.forEach((q) => {
            const next = !allSel;
            if (next) modalSelectedQIds.add(q.id);
            else modalSelectedQIds.delete(q.id);
            modalBody.querySelectorAll(`[data-wb-qcard="${CSS.escape(q.id)}"]`).forEach((card) => {
              card.classList.toggle("selected", next);
              const chk = card.querySelector("[data-wb-toggle-q] .cx-chk");
              if (chk) chk.classList.toggle("checked", next);
            });
          });
          updateModalFooter();
        });
      });

      modalBody.querySelectorAll("[data-wb-render]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.getAttribute("data-qid");
          const kind = btn.getAttribute("data-wb-render");
          const q = qLookup.get(qid);
          const w = workLookup.get(qid);
          if (q && w) runTask(() => previewAndSaveSingleRenderedCard(w, q, kind));
        });
      });

      modalBody.querySelectorAll("[data-wb-raw-img]").forEach((img) => {
        img.addEventListener("click", () => {
          const orig = img.getAttribute("data-wb-raw-img");
          const fb = img.getAttribute("data-wb-raw-fb") || "";
          const cap = img.getAttribute("data-wb-raw-cap") || "高清原图";
          openLightbox({
            src: orig,
            fallbackUrl: fb,
            caption: cap,
            onDownload: async () => {
              const asset = await renderer.getAsset(orig, fb);
              if (!asset || !asset.ok) throw new Error("原图获取失败");
              downloadBlob(new Blob([asset.bytes], { type: asset.mimeType }), `${Parser.sanitizeFilename(cap, 48)}.${asset.ext}`);
            }
          });
        });
      });

      modalBody.querySelectorAll("[data-wb-dl-raw]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const orig = btn.getAttribute("data-wb-dl-raw");
          const fb = btn.getAttribute("data-wb-dl-fb") || "";
          const name = btn.getAttribute("data-wb-dl-name") || "photo";
          btn.disabled = true;
          try {
            const asset = await renderer.getAsset(orig, fb);
            if (!asset || !asset.ok) throw new Error("原图获取失败");
            downloadBlob(new Blob([asset.bytes], { type: asset.mimeType }), `${Parser.sanitizeFilename(name, 56)}.${asset.ext}`);
            btn.style.color = "#15803d";
            setTimeout(() => { btn.style.color = ""; btn.disabled = false; }, 1200);
          } catch (e) { btn.disabled = false; }
        });
      });

      updateModalFooter();
    }

    function openWorkbenchModal(works, preselectedQIds) {
      const newAllQIds = new Set();
      works.forEach((w) => (w.questions || []).forEach((q) => newAllQIds.add(q.id)));

      if (preselectedQIds) {
        modalSelectedQIds = new Set(preselectedQIds);
      } else {
        const hadOverlap = modalWorks.length > 0 && Array.from(modalSelectedQIds).some((id) => newAllQIds.has(id));
        if (hadOverlap) {
          const prevKnown = new Set();
          modalWorks.forEach((w) => (w.questions || []).forEach((q) => prevKnown.add(q.id)));
          const nextSet = new Set();
          newAllQIds.forEach((id) => {
            if (!prevKnown.has(id) || modalSelectedQIds.has(id)) nextSet.add(id);
          });
          modalSelectedQIds = nextSet;
        } else {
          modalSelectedQIds = new Set(newAllQIds);
        }
      }

      modalWorks = works;
      modalFilter = "all";
      modalTitleEl.textContent = `作业完整提取与挑题工作台（${works.length} 份作业 · 共 ${newAllQIds.size} 道题）`;
      renderModalWorkbench();
      modal.classList.add("open");
    }

    // ---- Page Refresh (Auto-decodes font-cxsecret, Syncs BOTH 作业 & 任务, & Preserves Cache!) ----
    async function parseCurrentDetailPage(forceClear = false) {
      if (forceClear) renderer.clearCache();
      if (!forceClear && currentDetailWork) {
        renderDetailQuestionList(false);
        return;
      }

      const subtype = detectDetailSubtype(window.location.href);
      const sp = new URLSearchParams(window.location.search);

      if (subtype === "aiPractice") {
        try {
          currentDetailWork = await fetchAndParseAiPracticeWork({
            sourceType: "aiPractice",
            title: Parser.cleanText(document.querySelector(".task-detail h3")?.textContent || "") || "AI实践作业",
            courseId: sp.get("courseid") || sp.get("courseId") || "",
            clazzId: sp.get("clazzid") || sp.get("classId") || "",
            cpi: sp.get("cpi") || "",
            publishRelationUuid: sp.get("publishRelationUuid") || "",
            recordUuid: sp.get("recordUuid") || "",
            url: window.location.href
          });
        } catch (e) {
          setStatus(e.message || "读取 AI实践 数据失败", "err");
          currentDetailWork = { workKey: "ai_current", title: "AI实践作业", score: "", meta: "", url: window.location.href, questions: [] };
        }
        renderDetailQuestionList(true);
        return;
      }

      if (subtype === "quiz") {
        try {
          currentDetailWork = await fetchAndParseQuizWork({
            sourceType: "quiz",
            title: Parser.cleanText(document.querySelector("h3.item-name")?.textContent || "") || "随堂练习",
            activeId: sp.get("activeId") || sp.get("activeid") || "",
            url: window.location.href
          });
        } catch (e) {
          setStatus(e.message || "读取随堂练习数据失败", "err");
          currentDetailWork = { workKey: "quiz_current", title: "随堂练习", score: "", meta: "", url: window.location.href, questions: [] };
        }
        renderDetailQuestionList(true);
        return;
      }

      if (subtype === "examLook") {
        const check = Parser.parseExamLookDocument(document, window.location.href);
        if (!check.extractable || !check.viewUrl) {
          setStatus(check.reason || "本试卷考后不允许查看", "err");
          currentDetailWork = { workKey: "exam_look", title: "考试试卷", score: check.score || "", meta: "", url: window.location.href, questions: [] };
        } else {
          try {
            currentDetailWork = await fetchAndParseExamWork({
              sourceType: "exam",
              title: "考试试卷",
              viewUrl: check.viewUrl,
              scoreText: check.score || "",
              workId: `exam_${sp.get("examId") || "cur"}`
            });
          } catch (e) {
            setStatus(e.message || "读取考试试卷失败", "err");
            currentDetailWork = { workKey: "exam_look", title: "考试试卷", score: "", meta: "", url: window.location.href, questions: [] };
          }
        }
        renderDetailQuestionList(true);
        return;
      }

      await decodeSecretFontIfPresent(document);
      currentDetailWork = Parser.parseWorkDetailDocument(document, window.location.href, {
        workKey: sp.get("workId") || sp.get("id") || "current"
      });
      renderDetailQuestionList(true);
    }

    async function refreshPageData(forceReload = false) {
      pageMode = detectPageMode(window.location.href);
      const myToken = forceReload ? ++syncToken : syncToken;
      if (pageMode !== "space") {
        const domCourse = detectCourseTitleFromDom();
        if (domCourse) courseTitle = domCourse;
      }

      // Space mode (i.chaoxing.com/base or /visit/interaction)
      if (pageMode === "space") {
        if (activeSpaceCourse) {
          if (forceReload) {
            courseBundleCache.delete(activeSpaceCourse.courseKey);
            await selectSpaceCourse(activeSpaceCourse, true);
          } else {
            renderWorkList();
          }
          return;
        }
        updatePanelPaneVisibility();
        if (forceReload) {
          spaceCourses = [];
          courseBundleCache.clear();
          parsedWorkCache.clear();
          renderer.clearCache();
        }
        if (forceReload || !spaceCourses.length) {
          pingSpaceCourseIframe();
          if (!spaceCourses.length) {
            await fetchSpaceCoursesAutomatically().catch(() => false);
            if (myToken !== syncToken) return;
          }
        }
        renderSpaceCourseList();
        if (forceReload) {
          setStatus(
            spaceCourses.length ? `已刷新课程列表，共 ${spaceCourses.length} 门课程` : "未检测到课程，请确认学习通登录状态后重试",
            spaceCourses.length ? "ok" : "err"
          );
        }
        return;
      }

      if (forceReload) {
        parsedWorkCache.clear();
        renderer.clearCache();
        seenWorkKeys.clear();
        selectedWorkKeys.clear();
        workItems = [];
        taskItems = [];
        examItems = [];
        currentDetailWork = null;
      }

      updatePanelPaneVisibility();

      if (pageMode === "detail") {
        await parseCurrentDetailPage(forceReload);
        if (myToken !== syncToken) return;
        if (forceReload) {
          setStatus(`已清空缓存并重新扫描：识别到 ${(currentDetailWork && currentDetailWork.questions.length) || 0} 道题`, "ok");
        }
        return;
      }

      updateDetailCategoryCounts();

      if (pageMode === "list") {
        const listSubtype = detectListSubtype(window.location.href);
        if (listSubtype === "task") {
          if (forceReload || !taskItems.length) {
            const ok = await fetchTaskListAutomatically();
            if (myToken !== syncToken) return;
            if (!ok) mergeTaskListData(Parser.parseTaskActiveListDocument(document, window.location.href));
            ensureNonEmptyDefaultSelectionIfFirstLoad();
          }
        } else if (listSubtype === "exam") {
          if (forceReload || !examItems.length) {
            const parsed = Parser.parseExamListDocument(document, window.location.href, readCoursePageContext());
            if (parsed.items.length) await verifyExamViewability(parsed.items);
            if (myToken !== syncToken) return;
            mergeExamListData(parsed);
            ensureNonEmptyDefaultSelectionIfFirstLoad();
          }
        } else if (forceReload || !workItems.length) {
          mergeWorkListData(Parser.parseWorkListDocument(document, window.location.href), false);
          ensureNonEmptyDefaultSelectionIfFirstLoad();
        }
        renderWorkList();
        const total = getAllUnifiedItems().length;
        if (forceReload) setStatus(`已清空缓存并刷新列表，共 ${total} 项`, "ok");
        return;
      }

      // Course page (mooc2-ans/mycourse/stu): auto-sync ALL 3 channels (作业 + 任务 + 考试) in parallel!
      if (forceReload || (!workItems.length && !taskItems.length && !examItems.length)) {
        pingWorkIframe();
        pingTaskIframe();
        pingExamIframe();
        const tasks = [];
        if (forceReload || !workItems.length) tasks.push(fetchWorkListAutomatically().catch(() => false));
        if (forceReload || !taskItems.length) tasks.push(fetchTaskListAutomatically().catch(() => false));
        if (forceReload || !examItems.length) tasks.push(fetchExamListAutomatically().catch(() => false));
        if (tasks.length) await Promise.all(tasks);
        if (myToken !== syncToken) return;
        ensureNonEmptyDefaultSelectionIfFirstLoad();
      }
      renderWorkList();
      const total = getAllUnifiedItems().length;
      if (forceReload) {
        const nExOk = examItems.filter((e) => e.extractable !== false).length;
        setStatus(
          total
            ? `已同步「考试 + 作业 + 任务」：可提考试 ${nExOk} · 作业 ${workItems.length} · 任务 ${taskItems.length}`
            : "未检测到考试、作业或任务列表，请确认课程已加载完毕后重试",
          total ? "ok" : "err"
        );
      }
    }

    async function runTask(fn) {
      if (busy) return;
      cancelRequested = false;
      clearStatus();
      setBusyUi(true);
      try {
        await fn();
      } catch (e) {
        hideProgress();
        if (e && e.isCancel) setStatus(e.message, "info");
        else setStatus(e.message || "操作失败", "err");
      } finally {
        setBusyUi(false);
        if (pageMode === "space" && !activeSpaceCourse) renderSpaceCourseList();
        else if (pageMode === "detail") renderDetailQuestionList(false);
        else renderWorkList();
        if (modal.classList.contains("open")) updateModalFooter();
      }
    }

    async function resolvePanelWorksAndQIds(onProgress) {
      if (pageMode === "detail") {
        if (!currentDetailWork) await parseCurrentDetailPage(false);
        return { works: [currentDetailWork], qIds: detailSelectedQIds };
      }
      const { parsedWorks } = await ensureSelectedWorksLoaded(onProgress);
      renderWorkList();
      return { works: parsedWorks, qIds: null };
    }

    async function triggerFolderExportFlow(fromModal, forcePickNew = false) {
      if (busy) return;
      let pickedDir;
      try {
        pickedDir = await getOrPickLocalDirHandle(forcePickNew);
      } catch (e) {
        if (e && e.isCancel) { setStatus("已取消选择文件夹", "info"); return; }
        setStatus(`无法打开目录选择器：${e.message || e}`, "err");
        return;
      }
      if (!pickedDir) {
        setStatus("当前浏览器不支持直接写入文件夹，请使用「ZIP」一键下载！", "err");
        return;
      }
      updateSavedDirUi();

      if (fromModal) {
        modal.classList.remove("open");
        panel.classList.add("open");
      }

      await runTask(async () => {
        let works, qIds;
        if (fromModal) {
          works = modalWorks;
          qIds = modalSelectedQIds;
        } else {
          const res = await resolvePanelWorksAndQIds((pct, msg) => setProgress(Math.round(pct * 0.25), msg));
          works = res.works;
          qIds = res.qIds;
        }
        const r = await exportDirectToPickedFolder(pickedDir, works, qIds, (pct, msg) =>
          setProgress(fromModal ? pct : Math.round(25 + pct * 0.75), msg)
        );
        hideProgress();
        setStatus(`一键存放完成！静默写入 ${r.okCount} 张图与索引 → 「${r.folderLabel}」`, "ok");
      });
    }

    // ---- Event Bindings ----
    fab.addEventListener("click", () => {
      panel.classList.toggle("open");
      if (panel.classList.contains("open") && !busy) refreshPageData(false);
    });
    $("#cxCloseBtn").addEventListener("click", () => panel.classList.remove("open"));
    $("#cxRefreshBtn").addEventListener("click", () => {
      if (busy) return;
      refreshPageData(true);
    });
    settingsBtn.addEventListener("click", () => {
      const open = settingsDrawer.classList.toggle("open");
      settingsBtn.classList.toggle("active", open);
    });
    $("#cxStopBtn").addEventListener("click", () => {
      cancelRequested = true;
      progText.textContent = "正在取消…";
    });
    $("#cxChangeDirBtn").addEventListener("click", async () => {
      try {
        await getOrPickLocalDirHandle(true);
        updateSavedDirUi();
        setStatus(`已切换存放文件夹为「${sessionDirHandle.name}」`, "ok");
      } catch (e) {}
    });

    const setCardStyle = (nextStyle) => {
      const prevStyle = prefs.cardStyle;
      prefs.cardStyle = nextStyle || "split";
      if (prefs.cardStyle === "pureMerged") {
        prefs.categories.question = true;
        prefs.categories.student = false;
      } else if (prevStyle === "pureMerged") {
        prefs.categories.student = true;
      }
      savePrefs();
      syncPrefsToControls();
      if (modal.classList.contains("open")) renderModalWorkbench();
    };

    $$("#cxStyleSeg .cx-seg-btn, #cxModalStyleSeg .cx-seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => setCardStyle(btn.getAttribute("data-style")));
    });

    const toggleCategory = (cat) => {
      const eff = getEffectiveCategories();
      const next = !eff[cat];
      prefs.categories[cat] = next;
      if (cat === "student" && next && prefs.cardStyle === "pureMerged") {
        prefs.cardStyle = "split";
      }
      savePrefs();
      syncPrefsToControls();
      if (modal.classList.contains("open")) renderModalWorkbench();
    };
    $$(".cx-cat-chip").forEach((chip) => chip.addEventListener("click", () => toggleCategory(chip.getAttribute("data-cat"))));
    $$("#cxModalCatBar [data-mcat]").forEach((btn) => btn.addEventListener("click", () => toggleCategory(btn.getAttribute("data-mcat"))));

    $$("#cxLayoutSeg .cx-seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => { prefs.layoutMode = btn.getAttribute("data-layout") || "byWork"; savePrefs(); syncPrefsToControls(); });
    });
    $("#cxRowMd").addEventListener("click", () => { prefs.includeMarkdown = !prefs.includeMarkdown; savePrefs(); syncPrefsToControls(); });
    $("#cxRowHtml").addEventListener("click", () => { prefs.includeOfflineHtml = !prefs.includeOfflineHtml; savePrefs(); syncPrefsToControls(); });
    $("#cxRowRawQ").addEventListener("click", () => { prefs.includeRawQuestionImgs = !prefs.includeRawQuestionImgs; savePrefs(); syncPrefsToControls(); });

    $("#cxBackToSpace").addEventListener("click", () => {
      if (busy) return;
      syncToken++;
      saveCurrentCourseBundleToCache();
      activeSpaceCourse = null;
      clearStatus();
      renderSpaceCourseList();
    });
    spaceSearchEl.addEventListener("input", () => {
      spaceSearchKeyword = spaceSearchEl.value || "";
      renderSpaceCourseList();
    });

    $("#cxSortOrder").addEventListener("click", () => {
      prefs.workSortOrder = prefs.workSortOrder === "asc" ? "raw" : "asc";
      savePrefs();
      syncPrefsToControls();
      renderWorkList();
    });
    $("#cxSelAll").addEventListener("click", () => {
      getVisibleFilteredWorkItems()
        .filter((w) => w.extractable !== false)
        .forEach((w) => selectedWorkKeys.add(workUniqueKey(w)));
      renderWorkList();
    });
    $("#cxSelNone").addEventListener("click", () => {
      if (workSourceFilter === "all" && !workSearchKeyword.trim()) selectedWorkKeys.clear();
      else getVisibleFilteredWorkItems().forEach((w) => selectedWorkKeys.delete(workUniqueKey(w)));
      renderWorkList();
    });
    $("#cxSelDone").addEventListener("click", () => {
      const vis = getVisibleFilteredWorkItems().filter((w) => w.extractable !== false);
      if (workSourceFilter === "all" && !workSearchKeyword.trim()) selectedWorkKeys.clear();
      else vis.forEach((w) => selectedWorkKeys.delete(workUniqueKey(w)));
      vis.filter((w) => w.statusType === "done" || w.statusType === "pending").forEach((w) => selectedWorkKeys.add(workUniqueKey(w)));
      renderWorkList();
    });
    workSearchEl.addEventListener("input", () => { workSearchKeyword = workSearchEl.value || ""; renderWorkList(); });
    $("#cxSwitchToWorkTab").addEventListener("click", () => {
      if (trySwitchToHomeworkTab()) {
        setStatus("正在切换到「作业」栏目，请稍候…", "info");
        setTimeout(() => refreshPageData(false), 1200);
        setTimeout(() => refreshPageData(false), 2600);
      } else setStatus("请手动点击左侧「作业」栏目后再点右上角刷新", "err");
    });
    loadAllPagesBtn.addEventListener("click", () => {
      runTask(async () => {
        const extra = workPagination.extraPageUrls || [];
        for (let i = 0; i < extra.length; i++) {
          if (cancelRequested) break;
          const item = extra[i];
          if (loadedPages.has(item.pageNum)) continue;
          setProgress(Math.round(((i + 1) / extra.length) * 100), `正在加载第 ${item.pageNum} 页…`);
          const resp = await sendBgMessage({ type: "CX_FETCH_HTML", url: item.url });
          if (resp.ok && resp.html) {
            const doc = new DOMParser().parseFromString(resp.html, "text/html");
            mergeWorkListData(Parser.parseWorkListDocument(doc, resp.finalUrl || item.url), true);
            loadedPages.add(item.pageNum);
          }
        }
        if (pageMode === "space" && activeSpaceCourse) saveCurrentCourseBundleToCache();
        renderWorkList();
        hideProgress();
        setStatus(`已加载全部作业与任务，共 ${getAllUnifiedItems().length} 项`, "ok");
      });
    });

    $("#cxDetailSelAll").addEventListener("click", () => {
      if (currentDetailWork) { currentDetailWork.questions.forEach((q) => detailSelectedQIds.add(q.id)); renderDetailQuestionList(false); }
    });
    $("#cxDetailSelNone").addEventListener("click", () => { detailSelectedQIds.clear(); renderDetailQuestionList(false); });

    // ---- Main Panel 6 Action Buttons ----
    btnPdf.addEventListener("click", () => {
      runTask(async () => {
        const { works, qIds } = await resolvePanelWorksAndQIds((pct, msg) => setProgress(Math.round(pct * 0.25), msg));
        const r = await exportMergedPdf(works, qIds, (pct, msg) => setProgress(Math.round(25 + pct * 0.75), msg));
        hideProgress();
        setStatus(`整合 PDF 导出成功！共 ${r.pageCount} 页（${r.sizeMb} MB）→ ${r.pdfName}`, "ok");
      });
    });

    btnLongImg.addEventListener("click", () => {
      runTask(async () => {
        const { works, qIds } = await resolvePanelWorksAndQIds((pct, msg) => setProgress(Math.round(pct * 0.25), msg));
        const r = await exportMergedLongImage(works, qIds, (pct, msg) => setProgress(Math.round(25 + pct * 0.75), msg));
        hideProgress();
        setStatus(
          r.volumes === 1 ? `整合长图导出成功！（${r.w}×${r.h}px）→ ${r.filename}` : `长图已自动分 ${r.volumes} 卷打包 → ${r.filename}`,
          "ok"
        );
      });
    });

    btnWord.addEventListener("click", () => {
      runTask(async () => {
        const { works, qIds } = await resolvePanelWorksAndQIds((pct, msg) => setProgress(Math.round(pct * 0.25), msg));
        const r = await exportNativeDocx(works, qIds, (pct, msg) => setProgress(Math.round(25 + pct * 0.75), msg));
        hideProgress();
        setStatus(`Word 导出成功！含 ${r.questionCount} 道题、${r.imageCount} 张内嵌图 → ${r.docxName}`, "ok");
      });
    });

    btnXlsx.addEventListener("click", () => {
      runTask(async () => {
        const { works, qIds } = await resolvePanelWorksAndQIds((pct, msg) => setProgress(Math.round(pct * 0.25), msg));
        const r = await exportNativeXlsx(works, qIds, (pct, msg) => setProgress(Math.round(25 + pct * 0.75), msg));
        hideProgress();
        setStatus(`Excel 导出成功！含 ${r.sheetCount} 个工作表、${r.questionCount} 道题 → ${r.xlsxName}`, "ok");
      });
    });

    btnZip.addEventListener("click", () => {
      runTask(async () => {
        const { works, qIds } = await resolvePanelWorksAndQIds((pct, msg) => setProgress(Math.round(pct * 0.25), msg));
        const r = await exportAsZip(works, qIds, (pct, msg) => setProgress(Math.round(25 + pct * 0.75), msg));
        hideProgress();
        setStatus(
          r.isPureMerged
            ? `纯题总合打包完成（长图+PDF，不含个人作业）→ ${r.zipName}`
            : `打包完成！共导出 ${r.okCount} 张图 → ${r.zipName}`,
          "ok"
        );
      });
    });

    btnFolder.addEventListener("click", () => triggerFolderExportFlow(false));

    btnPreview.addEventListener("click", () => {
      runTask(async () => {
        if (pageMode === "detail") {
          if (!currentDetailWork) await parseCurrentDetailPage(false);
          openWorkbenchModal([currentDetailWork], detailSelectedQIds);
          return;
        }
        const { parsedWorks, newlyFetched } = await ensureSelectedWorksLoaded(setProgress);
        hideProgress();
        renderWorkList();
        if (newlyFetched === 0) setStatus(`命中本地缓存，秒开 ${parsedWorks.length} 份作业！`, "ok");
        openWorkbenchModal(parsedWorks, null);
      });
    });

    // ---- Modal Actions (ZERO Reloading!) ----
    $("#cxModalClose").addEventListener("click", () => modal.classList.remove("open"));
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });
    $$("[data-mfilter]").forEach((btn) => {
      btn.addEventListener("click", () => { modalFilter = btn.getAttribute("data-mfilter") || "all"; renderModalWorkbench(); });
    });
    $("#cxModalSelAll").addEventListener("click", () => {
      modalWorks.forEach((w) => (w.questions || []).filter(questionPassesModalFilter).forEach((q) => modalSelectedQIds.add(q.id)));
      renderModalWorkbench();
    });
    $("#cxModalSelNone").addEventListener("click", () => {
      modalWorks.forEach((w) => (w.questions || []).filter(questionPassesModalFilter).forEach((q) => modalSelectedQIds.delete(q.id)));
      renderModalWorkbench();
    });

    $("#cxModalPdf").addEventListener("click", () => {
      modal.classList.remove("open");
      panel.classList.add("open");
      runTask(async () => {
        const r = await exportMergedPdf(modalWorks, modalSelectedQIds, setProgress);
        hideProgress();
        setStatus(`整合 PDF 导出成功！共 ${r.pageCount} 页（${r.sizeMb} MB）→ ${r.pdfName}`, "ok");
      });
    });

    $("#cxModalLongImg").addEventListener("click", () => {
      modal.classList.remove("open");
      panel.classList.add("open");
      runTask(async () => {
        const r = await exportMergedLongImage(modalWorks, modalSelectedQIds, setProgress);
        hideProgress();
        setStatus(
          r.volumes === 1 ? `整合长图导出成功！（${r.w}×${r.h}px）→ ${r.filename}` : `长图已自动分 ${r.volumes} 卷打包 → ${r.filename}`,
          "ok"
        );
      });
    });

    $("#cxModalWord").addEventListener("click", () => {
      modal.classList.remove("open");
      panel.classList.add("open");
      runTask(async () => {
        const r = await exportNativeDocx(modalWorks, modalSelectedQIds, setProgress);
        hideProgress();
        setStatus(`Word 导出成功！含 ${r.questionCount} 道题、${r.imageCount} 张内嵌图 → ${r.docxName}`, "ok");
      });
    });

    $("#cxModalXlsx").addEventListener("click", () => {
      modal.classList.remove("open");
      panel.classList.add("open");
      runTask(async () => {
        const r = await exportNativeXlsx(modalWorks, modalSelectedQIds, setProgress);
        hideProgress();
        setStatus(`Excel 导出成功！含 ${r.sheetCount} 个工作表、${r.questionCount} 道题 → ${r.xlsxName}`, "ok");
      });
    });

    $("#cxModalFolder").addEventListener("click", () => triggerFolderExportFlow(true));

    $("#cxModalZip").addEventListener("click", () => {
      modal.classList.remove("open");
      panel.classList.add("open");
      runTask(async () => {
        const r = await exportAsZip(modalWorks, modalSelectedQIds, setProgress);
        hideProgress();
        setStatus(
          r.isPureMerged
            ? `纯题总合打包完成（长图+PDF，不含个人作业）→ ${r.zipName}`
            : `打包完成！共导出 ${r.okCount} 张图 → ${r.zipName}`,
          "ok"
        );
      });
    });

    // Lightbox
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
    $("#cxLightboxClose").addEventListener("click", closeLightbox);
    $("#cxLightboxDownload").addEventListener("click", async () => {
      if (!lightboxSaveAction) return;
      const btn = $("#cxLightboxDownload");
      const origHtml = btn.innerHTML;
      btn.textContent = "正在保存…";
      btn.disabled = true;
      try {
        await lightboxSaveAction();
        btn.textContent = "已触发下载";
      } catch (e) { btn.textContent = `失败：${e.message}`; }
      finally { setTimeout(() => { btn.innerHTML = origHtml; btn.disabled = false; }, 1400); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (lightbox.classList.contains("open")) closeLightbox();
        else if (modal.classList.contains("open")) modal.classList.remove("open");
      }
    });

    // Iframe bridge (strict origin validation; syncs Space course list + Work/Task/Exam iframes)
    window.addEventListener("message", (event) => {
      if (!isTrustedMessageOrigin(event.origin)) return;
      const data = event.data;
      if (!data || !data.__cxPhotoExt || !data.payload) return;
      const safeItems = filterPayloadUrls(data.payload.items);
      if (data.type === "CX_COURSE_LIST_DATA") {
        if (pageMode !== "space") return;
        if (safeItems.length) {
          mergeSpaceCourses(safeItems);
          if (!activeSpaceCourse) renderSpaceCourseList();
        }
      } else if (data.type === "CX_WORK_LIST_DATA") {
        if (pageMode === "space") return;
        mergeWorkListData({ ...data.payload, items: safeItems }, false);
        ensureNonEmptyDefaultSelectionIfFirstLoad();
        renderWorkList();
      } else if (data.type === "CX_TASK_LIST_DATA") {
        if (pageMode === "space") return;
        mergeTaskListData({ ...data.payload, items: safeItems });
        ensureNonEmptyDefaultSelectionIfFirstLoad();
        renderWorkList();
      } else if (data.type === "CX_EXAM_LIST_DATA") {
        if (pageMode === "space") return;
        if (safeItems.length && !examItems.length) {
          const myToken = syncToken;
          verifyExamViewability(safeItems).then(() => {
            if (myToken !== syncToken) return;
            mergeExamListData({ items: safeItems });
            ensureNonEmptyDefaultSelectionIfFirstLoad();
            renderWorkList();
          }).catch(() => {});
        }
      }
    });

    function hookCourseIframesIfPresent() {
      if (pageMode === "space") {
        const spIfr = findSpaceCourseIframe();
        if (spIfr && !spIfr.__cxHooked) {
          spIfr.__cxHooked = true;
          spIfr.addEventListener("load", () => {
            setTimeout(() => { pingSpaceCourseIframe(); }, 500);
          });
          setTimeout(pingSpaceCourseIframe, 400);
        }
        return;
      }
      const zy = findWorkIframe();
      if (zy && !zy.__cxHooked) {
        zy.__cxHooked = true;
        zy.addEventListener("load", () => {
          const myToken = syncToken;
          setTimeout(() => {
            if (myToken !== syncToken) return;
            pingWorkIframe();
            fetchWorkListAutomatically().then((ok) => {
              if (ok && myToken === syncToken) { ensureNonEmptyDefaultSelectionIfFirstLoad(); renderWorkList(); }
            });
          }, 500);
        });
        setTimeout(pingWorkIframe, 400);
      }
      const hd = findTaskIframe();
      if (hd && !hd.__cxHooked) {
        hd.__cxHooked = true;
        hd.addEventListener("load", () => {
          const myToken = syncToken;
          setTimeout(() => {
            if (myToken !== syncToken) return;
            pingTaskIframe();
            if (!taskItems.length) {
              fetchTaskListAutomatically().then((ok) => {
                if (ok && myToken === syncToken) { ensureNonEmptyDefaultSelectionIfFirstLoad(); renderWorkList(); }
              });
            }
          }, 500);
        });
        setTimeout(pingTaskIframe, 400);
      }
      const ks = findExamIframe();
      if (ks && !ks.__cxHooked) {
        ks.__cxHooked = true;
        ks.addEventListener("load", () => {
          const myToken = syncToken;
          setTimeout(() => {
            if (myToken !== syncToken) return;
            pingExamIframe();
            if (!examItems.length) {
              fetchExamListAutomatically().then((ok) => {
                if (ok && myToken === syncToken) { ensureNonEmptyDefaultSelectionIfFirstLoad(); renderWorkList(); }
              });
            }
          }, 500);
        });
        setTimeout(pingExamIframe, 400);
      }
    }
    if (pageMode === "course" || pageMode === "space") {
      hookCourseIframesIfPresent();
      const obs = new MutationObserver(hookCourseIframesIfPresent);
      obs.observe(document.body, { childList: true, subtree: true });
    }

    loadPrefsAndCourseName().then(() => {
      syncPrefsToControls();
      refreshPageData(false);
    });
  }

  mountUi();
})();
