// Background Service Worker v4.0.1 for 学习通作业完整提取助手
// Handles cross-subdomain Chaoxing HTML/JSON fetches (SSRF-guarded, timed, size-capped),
// credential-isolated high-res image downloads, and path-safe chrome.downloads saves.

const MAX_HTML_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
const DEFAULT_FETCH_TIMEOUT_MS = 25000;

function isAllowedChaoxingUrl(urlStr) {
  try {
    const u = new URL(String(urlStr || ""));
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    return /(?:^|\.)(?:chaoxing\.com|cldisk\.com|xueyinonline\.com)$/i.test(u.hostname);
  } catch (e) {
    return false;
  }
}

function isSafePublicImageUrl(urlStr) {
  try {
    const u = new URL(String(urlStr || ""));
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
    if (!host) return false;
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    // Reject non-canonical single-integer, hex, or octal IPv4 forms
    if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) return false;
    if (host.includes(":")) {
      if (
        host === "::" ||
        host === "::1" ||
        /^(?:0*:){0,7}0*1?$/i.test(host) ||
        /^(?:fc|fd|fe[89ab]|ff)/i.test(host) ||
        /^::ffff:/i.test(host)
      ) {
        return false;
      }
      return true;
    }
    const parts = host.split(".");
    if (parts.length === 4 && parts.every((p) => /^(?:0x[0-9a-f]+|\d+)$/i.test(p))) {
      if (parts.some((p) => /^0x/i.test(p) || (p.length > 1 && p.startsWith("0")))) {
        return false;
      }
      const [a, b, c, d] = parts.map((p) => Number(p));
      if ([a, b, c, d].some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127) ||
        a >= 224
      ) {
        return false;
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (e) {
    if (e && e.name === "AbortError") {
      throw new Error(`请求超时（>${Math.round(timeoutMs / 1000)}秒）`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeSafeHeaders(rawHeaders) {
  if (!rawHeaders || typeof rawHeaders !== "object" || Array.isArray(rawHeaders)) return undefined;
  const ALLOWED = new Set(["content-type", "x-requested-with", "accept"]);
  const out = {};
  let hasAny = false;
  for (const [k, v] of Object.entries(rawHeaders)) {
    if (ALLOWED.has(String(k).toLowerCase()) && typeof v === "string" && !/[\r\n]/.test(v)) {
      out[k] = v;
      hasAny = true;
    }
  }
  return hasAny ? out : undefined;
}

function uint8ToBase64(bytes) {
  const CHUNK = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

function detectImageFormat(bytes, contentType, url) {
  if (bytes && bytes.length >= 12) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return { ext: "png", mime: "image/png" };
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { ext: "jpg", mime: "image/jpeg" };
    }
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
      return { ext: "gif", mime: "image/gif" };
    }
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return { ext: "webp", mime: "image/webp" };
    }
    if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
      return { ext: "bmp", mime: "image/bmp" };
    }
  }

  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("png")) return { ext: "png", mime: "image/png" };
  if (ct.includes("webp")) return { ext: "webp", mime: "image/webp" };
  if (ct.includes("gif")) return { ext: "gif", mime: "image/gif" };
  if (ct.includes("bmp")) return { ext: "bmp", mime: "image/bmp" };
  if (ct.includes("svg")) return { ext: "svg", mime: "image/svg+xml" };
  if (ct.includes("jpeg") || ct.includes("jpg")) return { ext: "jpg", mime: "image/jpeg" };

  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const m = pathname.match(/\.(png|jpe?g|webp|gif|bmp|svg)$/);
    if (m) {
      const ext = m[1] === "jpeg" ? "jpg" : m[1];
      const mimeMap = {
        jpg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
        gif: "image/gif",
        bmp: "image/bmp",
        svg: "image/svg+xml"
      };
      return { ext, mime: mimeMap[ext] || "image/jpeg" };
    }
  } catch (e) {}

  return { ext: "jpg", mime: "image/jpeg" };
}

function looksLikeHtmlOrJsonDocument(bytes, contentType) {
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("text/html") || ct.includes("application/json") || ct.includes("text/plain")) return true;
  if (!bytes || bytes.length < 12) return false;
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, 64)).trim().toLowerCase();
  return (
    head.startsWith("<!doctype html") ||
    head.startsWith("<html") ||
    head.startsWith("<head") ||
    head.startsWith("<script") ||
    (head.startsWith("{") && (head.includes('"status"') || head.includes('"result"') || head.includes('"msg"') || head.includes('"error"')))
  );
}

function extractJsRedirectUrl(html, baseUrl) {
  if (!html || html.length > 40000) return "";
  if (/questionLi|stuAnswerContent|bottomList|mark_title|fanyaMarking|course-list|courseList|viewExamAnswer|workEnc|examEnc/i.test(html)) {
    return "";
  }
  const patterns = [
    /(?:window\.|top\.|self\.)?location\.replace\(\s*['"]([^'"]+)['"]\s*\)/i,
    /(?:window\.|top\.|self\.)?location(?:\.href)?\s*=\s*['"]([^'"]+)['"]/i,
    /<meta[^>]+http-equiv=["']refresh["'][^>]+content=["'][^"']*url=([^"'\s;]+)/i
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) {
      try {
        const resolved = new URL(m[1].replace(/&amp;/g, "&"), baseUrl).href;
        if (isAllowedChaoxingUrl(resolved)) return resolved;
      } catch (e) {}
    }
  }
  return "";
}

async function fetchHtmlWithRedirects(url, options = {}, maxHops = 3) {
  if (!isAllowedChaoxingUrl(url)) {
    return { ok: false, status: 0, finalUrl: url, error: "已拦截非学习通域名的网页请求" };
  }
  let currentUrl = url;
  const rawMethod = String(options.method || "GET").toUpperCase();
  const initMethod = rawMethod === "POST" ? "POST" : "GET";
  const initBody = options.body != null ? String(options.body) : undefined;
  const initHeaders = sanitizeSafeHeaders(options.headers);

  for (let hop = 0; hop <= maxHops; hop++) {
    if (!isAllowedChaoxingUrl(currentUrl)) {
      return { ok: false, status: 0, finalUrl: currentUrl, error: "已拦截跳转到非学习通域名" };
    }
    const fetchOpts = {
      method: hop === 0 ? initMethod : "GET",
      credentials: "include",
      redirect: "follow"
    };
    if (hop === 0 && initMethod === "POST") {
      if (initBody !== undefined) fetchOpts.body = initBody;
      fetchOpts.headers = initHeaders || { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" };
    } else if (hop === 0 && initHeaders) {
      fetchOpts.headers = initHeaders;
    }

    const res = await fetchWithTimeout(currentUrl, fetchOpts);
    const finalUrl = res.url || currentUrl;
    if (!isAllowedChaoxingUrl(finalUrl)) {
      return { ok: false, status: res.status, finalUrl, error: "已拦截非学习通域名的重定向响应" };
    }
    const cl = Number(res.headers.get("content-length") || "0");
    if (cl > MAX_HTML_BYTES) {
      return { ok: false, status: res.status, finalUrl, error: "页面体积超过安全上限（12MB）" };
    }
    const html = await res.text();
    if (html.length > MAX_HTML_BYTES) {
      return { ok: false, status: res.status, finalUrl, error: "页面体积超过安全上限（12MB）" };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, finalUrl, error: `HTTP ${res.status}`, html };
    }
    const jsNext = hop === 0 && initMethod !== "GET" ? "" : extractJsRedirectUrl(html, finalUrl);
    if (jsNext && jsNext !== finalUrl && hop < maxHops) {
      currentUrl = jsNext;
      continue;
    }
    return { ok: true, status: res.status, finalUrl, html };
  }
  return { ok: false, status: 0, finalUrl: currentUrl, error: "页面跳转次数过多" };
}

async function tryFetchImageUrl(url, includeCreds = true) {
  if (!isSafePublicImageUrl(url)) {
    return { ok: false, status: 0, error: "已拦截内网或无效图片地址" };
  }
  const allowCreds = Boolean(includeCreds) && isAllowedChaoxingUrl(url);
  const res = await fetchWithTimeout(url, {
    method: "GET",
    credentials: allowCreds ? "include" : "omit",
    redirect: "follow"
  });
  if (!isSafePublicImageUrl(res.url || url)) {
    return { ok: false, status: res.status, error: "已拦截重定向到内网的图片地址" };
  }
  if (!res.ok) {
    return { ok: false, status: res.status, error: `HTTP ${res.status}` };
  }
  const cl = Number(res.headers.get("content-length") || "0");
  if (cl > MAX_IMAGE_BYTES) {
    return { ok: false, status: res.status, error: "图片体积超过安全上限（30MB）" };
  }
  const contentType = res.headers.get("content-type") || "";
  const arrBuf = await res.arrayBuffer();
  if (arrBuf.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, status: res.status, error: "图片体积超过安全上限（30MB）" };
  }
  const bytes = new Uint8Array(arrBuf);
  if (!bytes.length) {
    return { ok: false, status: res.status, error: "图片内容为空" };
  }
  if (looksLikeHtmlOrJsonDocument(bytes, contentType)) {
    return { ok: false, status: res.status, error: "返回了非图片文本内容" };
  }
  const fmt = detectImageFormat(bytes, contentType, res.url || url);
  return {
    ok: true,
    status: res.status,
    bytes,
    ext: fmt.ext,
    mimeType: fmt.mime,
    size: bytes.length,
    usedUrl: res.url || url
  };
}

async function fetchBestImage(urls) {
  const uniqueUrls = Array.from(new Set((urls || []).filter((u) => typeof u === "string" && /^https?:\/\//i.test(u))));
  let lastError = "无可用图片链接";
  for (const u of uniqueUrls) {
    try {
      const trusted = isAllowedChaoxingUrl(u);
      const r1 = await tryFetchImageUrl(u, trusted);
      if (r1.ok) return r1;
      lastError = r1.error || `HTTP ${r1.status}`;
      if (trusted) {
        const r2 = await tryFetchImageUrl(u, false);
        if (r2.ok) return r2;
        lastError = r2.error || lastError;
      }
    } catch (e) {
      lastError = e.message || "网络请求失败";
    }
  }
  return { ok: false, error: lastError };
}

function sanitizeDownloadPath(pathStr) {
  const segs = String(pathStr || "file.png")
    .replace(/[\x00-\x1f\x7f]+/g, "")
    .split(/[\\/]+/)
    .map((seg) => {
      let s = seg
        .replace(/[<>:"|?*\x00-\x1f\x7f]+/g, "_")
        .replace(/^\.+/, "")
        .replace(/[. ]+$/, "")
        .trim()
        .slice(0, 84);
      if (!s || s === "." || s === "..") return "";
      if (/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s)) s = `_${s}`;
      return s;
    })
    .filter(Boolean);
  return segs.length ? segs.join("/") : "file.png";
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!sender || sender.id !== chrome.runtime.id) return;
  if (!msg || !msg.type) return;

  if (msg.type === "CX_FETCH_FONT_TABLE") {
    (async () => {
      try {
        const CACHE_KEY = "cx_secret_font_table_v1";
        const cached = await chrome.storage.local.get(CACHE_KEY).catch(() => ({}));
        const entry = cached[CACHE_KEY];
        if (entry && entry.table && typeof entry.table === "object" && !Array.isArray(entry.table) && Date.now() - (entry.ts || 0) < 7 * 24 * 3600 * 1000) {
          return sendResponse({ ok: true, table: entry.table, fromCache: true });
        }
        const res = await fetchWithTimeout("https://cdn.ocsjs.com/resources/font/table.json", { credentials: "omit" }, 15000);
        if (!res.ok) return sendResponse({ ok: false, error: `HTTP ${res.status}` });
        const table = await res.json();
        if (table && typeof table === "object" && !Array.isArray(table)) {
          chrome.storage.local.set({ [CACHE_KEY]: { ts: Date.now(), table } }).catch(() => {});
          return sendResponse({ ok: true, table, fromCache: false });
        }
        sendResponse({ ok: false, error: "字体映射表格式异常" });
      } catch (e) {
        sendResponse({ ok: false, error: e.message || "字体映射表请求失败" });
      }
    })();
    return true;
  }

  if (msg.type === "CX_FETCH_JSON") {
    (async () => {
      try {
        if (!msg.url || !isAllowedChaoxingUrl(msg.url)) {
          return sendResponse({ ok: false, status: 0, error: "已拦截非学习通域名的接口请求" });
        }
        const method = String(msg.method || "GET").toUpperCase() === "POST" ? "POST" : "GET";
        const res = await fetchWithTimeout(msg.url, {
          method,
          credentials: "include",
          redirect: "follow",
          headers: sanitizeSafeHeaders(msg.headers)
        });
        const finalUrl = res.url || msg.url;
        if (!isAllowedChaoxingUrl(finalUrl)) {
          return sendResponse({ ok: false, status: res.status, finalUrl, error: "已拦截非学习通域名的接口重定向" });
        }
        const cl = Number(res.headers.get("content-length") || "0");
        if (cl > MAX_HTML_BYTES) {
          return sendResponse({ ok: false, status: res.status, finalUrl, error: "接口响应超过安全上限（12MB）" });
        }
        const text = await res.text();
        if (text.length > MAX_HTML_BYTES) {
          return sendResponse({ ok: false, status: res.status, finalUrl, error: "接口响应超过安全上限（12MB）" });
        }
        if (!res.ok) {
          return sendResponse({ ok: false, status: res.status, finalUrl, text, error: `HTTP ${res.status}` });
        }
        try {
          const json = JSON.parse(text);
          return sendResponse({ ok: true, status: res.status, finalUrl, json, text });
        } catch (e) {
          return sendResponse({ ok: false, status: res.status, finalUrl, text, error: "接口返回非 JSON 内容" });
        }
      } catch (e) {
        sendResponse({ ok: false, status: 0, error: e.message || "接口请求失败" });
      }
    })();
    return true;
  }

  if (msg.type === "CX_FETCH_HTML") {
    (async () => {
      try {
        if (!msg.url || !isAllowedChaoxingUrl(msg.url)) {
          return sendResponse({ ok: false, status: 0, error: "已拦截非学习通域名的网页请求" });
        }
        const result = await fetchHtmlWithRedirects(msg.url, {
          method: msg.method || "GET",
          body: msg.body,
          headers: msg.headers
        });
        sendResponse(result);
      } catch (e) {
        sendResponse({ ok: false, status: 0, error: e.message || "获取页面失败" });
      }
    })();
    return true;
  }

  if (msg.type === "CX_FETCH_IMAGE") {
    (async () => {
      try {
        const candidates = [];
        if (msg.originalUrl) candidates.push(msg.originalUrl);
        if (msg.fallbackUrl) candidates.push(msg.fallbackUrl);
        if (Array.isArray(msg.urls)) candidates.push(...msg.urls);

        const res = await fetchBestImage(candidates);
        if (!res.ok) {
          return sendResponse({ ok: false, error: res.error || "下载图片失败" });
        }
        sendResponse({
          ok: true,
          base64: uint8ToBase64(res.bytes),
          ext: res.ext,
          mimeType: res.mimeType,
          size: res.size,
          usedUrl: res.usedUrl
        });
      } catch (e) {
        sendResponse({ ok: false, error: e.message || "下载图片异常" });
      }
    })();
    return true;
  }

  if (msg.type === "CX_DOWNLOAD_DATA_URL") {
    (async () => {
      try {
        if (!msg.dataUrl || !/^data:/i.test(msg.dataUrl)) {
          return sendResponse({ ok: false, error: "无效的数据链接" });
        }
        const filename = sanitizeDownloadPath(msg.filename || "export.png");
        chrome.downloads.download(
          {
            url: msg.dataUrl,
            filename,
            conflictAction: "uniquify",
            saveAs: Boolean(msg.saveAs)
          },
          (downloadId) => {
            if (chrome.runtime.lastError) {
              return sendResponse({ ok: false, error: chrome.runtime.lastError.message || "保存失败" });
            }
            sendResponse({ ok: true, downloadId, filename });
          }
        );
      } catch (e) {
        sendResponse({ ok: false, error: e.message || "保存文件异常" });
      }
    })();
    return true;
  }

  if (msg.type === "CX_DOWNLOAD_FILE") {
    (async () => {
      try {
        const candidates = [];
        if (msg.originalUrl) candidates.push(msg.originalUrl);
        if (msg.fallbackUrl) candidates.push(msg.fallbackUrl);
        if (Array.isArray(msg.urls)) candidates.push(...msg.urls);

        let downloadUrl = candidates[0] || "";
        let ext = msg.ext || "";
        let size = 0;

        if (msg.verifyBytes !== false && !/^data:/i.test(downloadUrl)) {
          const imgRes = await fetchBestImage(candidates);
          if (!imgRes.ok) {
            return sendResponse({ ok: false, error: imgRes.error || "下载图片失败" });
          }
          ext = imgRes.ext;
          size = imgRes.size;
          downloadUrl = `data:${imgRes.mimeType};base64,${uint8ToBase64(imgRes.bytes)}`;
        } else if (!/^data:/i.test(downloadUrl) && !isSafePublicImageUrl(downloadUrl)) {
          return sendResponse({ ok: false, error: "已拦截内网或无效下载地址" });
        }

        let filename = sanitizeDownloadPath(msg.filename || `photo.${ext || "jpg"}`);
        if (ext && !/\.[a-z0-9]{2,5}$/i.test(filename)) {
          filename = `${filename}.${ext}`;
        } else if (ext && msg.replaceExt !== false) {
          filename = filename.replace(/\.[a-z0-9]{2,5}$/i, `.${ext}`);
        }

        chrome.downloads.download(
          {
            url: downloadUrl,
            filename,
            conflictAction: "uniquify",
            saveAs: Boolean(msg.saveAs)
          },
          (downloadId) => {
            if (chrome.runtime.lastError) {
              return sendResponse({ ok: false, error: chrome.runtime.lastError.message || "触发下载失败" });
            }
            sendResponse({ ok: true, downloadId, filename, ext, size });
          }
        );
      } catch (e) {
        sendResponse({ ok: false, error: e.message || "保存文件异常" });
      }
    })();
    return true;
  }

  if (msg.type === "CX_DOWNLOAD_TEXT_FILE") {
    (async () => {
      try {
        const filename = sanitizeDownloadPath(msg.filename || "index.md");
        const mime = msg.mime || (filename.endsWith(".html") ? "text/html" : "text/markdown");
        const bytes = new TextEncoder().encode(String(msg.content || ""));
        const dataUrl = `data:${mime};charset=utf-8;base64,${uint8ToBase64(bytes)}`;
        chrome.downloads.download(
          {
            url: dataUrl,
            filename,
            conflictAction: "uniquify",
            saveAs: false
          },
          (downloadId) => {
            if (chrome.runtime.lastError) {
              return sendResponse({ ok: false, error: chrome.runtime.lastError.message || "保存文档失败" });
            }
            sendResponse({ ok: true, downloadId, filename });
          }
        );
      } catch (e) {
        sendResponse({ ok: false, error: e.message || "保存文档异常" });
      }
    })();
    return true;
  }
});
