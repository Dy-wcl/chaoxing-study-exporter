// Iframe Bridge v4.0.1 — runs inside Chaoxing:
//   - Course list iframe (/visit/interaction) on i.chaoxing.com/base
//   - Work list iframe (#frame_content-zy)
//   - Task/active list iframe (#frame_content-hd)
//   - Exam list iframe (#frame_content-ks)
// Reads live rendered items across cross-subdomain origin and syncs them to window.top
// with strict origin validation and targeted postMessage.
(function () {
  if (window === window.top) return;
  if (window.__cxPhotoFrameBridgeInjected) return;
  window.__cxPhotoFrameBridgeInjected = true;

  let debounceTimer = null;
  const href = window.location.href;
  const frameKind = /\/visit\/interaction/i.test(href)
    ? "courseList"
    : /\/page\/active\/stuActiveList/i.test(href)
    ? "taskList"
    : /\/exam\/exam-list/i.test(href)
    ? "examList"
    : "workList";

  function isTrustedChaoxingOrigin(origin) {
    if (window.location.protocol === "file:" && (!origin || origin === "null")) return true;
    return /^https?:\/\/(?:[a-z0-9-]+\.)?chaoxing\.com(?::\d+)?$/i.test(String(origin || ""));
  }

  function resolveTargetTopOrigin() {
    try {
      if (document.referrer) {
        const refOrigin = new URL(document.referrer).origin;
        if (isTrustedChaoxingOrigin(refOrigin)) return refOrigin;
      }
    } catch (e) {}
    if (window.location.protocol === "file:") return "*";
    return frameKind === "courseList" ? "https://i.chaoxing.com" : "https://mooc2-ans.chaoxing.com";
  }

  function pushListToTop() {
    if (!window.CxPhotoParser) return;
    const targetOrigin = resolveTargetTopOrigin();
    try {
      if (frameKind === "courseList") {
        if (typeof window.CxPhotoParser.parseSpaceCourseListDocument !== "function") return;
        const parsed = window.CxPhotoParser.parseSpaceCourseListDocument(document, href);
        window.top.postMessage({ __cxPhotoExt: true, type: "CX_COURSE_LIST_DATA", payload: parsed }, targetOrigin);
      } else if (frameKind === "taskList") {
        if (typeof window.CxPhotoParser.parseTaskActiveListDocument !== "function") return;
        const parsed = window.CxPhotoParser.parseTaskActiveListDocument(document, href);
        window.top.postMessage({ __cxPhotoExt: true, type: "CX_TASK_LIST_DATA", payload: parsed }, targetOrigin);
      } else if (frameKind === "examList") {
        if (typeof window.CxPhotoParser.parseExamListDocument !== "function") return;
        const parsed = window.CxPhotoParser.parseExamListDocument(document, href);
        window.top.postMessage({ __cxPhotoExt: true, type: "CX_EXAM_LIST_DATA", payload: parsed }, targetOrigin);
      } else {
        const parsed = window.CxPhotoParser.parseWorkListDocument(document, href);
        window.top.postMessage({ __cxPhotoExt: true, type: "CX_WORK_LIST_DATA", payload: parsed }, targetOrigin);
      }
    } catch (e) {}
  }

  function schedulePush(delay = 220) {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(pushListToTop, delay);
  }

  window.addEventListener("message", (event) => {
    if (!isTrustedChaoxingOrigin(event.origin)) return;
    const data = event.data;
    if (!data || !data.__cxPhotoExt) return;
    if (
      data.type === "CX_REQUEST_WORK_LIST" ||
      data.type === "CX_REQUEST_TASK_LIST" ||
      data.type === "CX_REQUEST_EXAM_LIST" ||
      data.type === "CX_REQUEST_COURSE_LIST"
    ) {
      pushListToTop();
    }
  });

  pushListToTop();
  setTimeout(pushListToTop, 600);
  setTimeout(pushListToTop, 1600);

  const observer = new MutationObserver(() => schedulePush(250));
  const target = document.querySelector("#courselistArea, #courseList, .main.task-list, .bottomList, #main, body");
  if (target) {
    observer.observe(target, { childList: true, subtree: true });
  }
})();
