// Chaoxing (学习通 / 泛雅) Complete 19-Type DOM & HTML Parser v3.0.0
// Combines full visual HTML extraction (for 2x Retina PNG/PDF cards) with structured rich-content
// extraction (options, subQuestions, reference answers, explanations, teacher comments, wrong-question detection)
// inspired by suyu-ops/chaoxing-question-exporter.
(function (global) {
  const CATEGORY_META = {
    question: { key: "question", label: "完整题干", folder: "题目", short: "题目", accent: "#2563eb" },
    student: { key: "student", label: "我的作业", folder: "我的作业", short: "我的作业", accent: "#16a34a" },
    answer: { key: "answer", label: "参考答案", folder: "参考答案", short: "参考答案", accent: "#9333ea" },
    teacher: { key: "teacher", label: "批语与解析", folder: "批语与解析", short: "批语解析", accent: "#ea580c" },
    combined: { key: "combined", label: "整题复习卡", folder: "整题复习卡", short: "复习卡", accent: "#0f172a" }
  };

  const RICH_BLOCK_TAGS = new Set(["P", "DIV", "LI", "DD", "DT", "TR", "TABLE", "SECTION", "H1", "H2", "H3", "H4"]);
  const JUDGE_TRUE_RE = /^(?:√|✓|对|正确|true|t|yes|是|真)$/i;
  const JUDGE_FALSE_RE = /^(?:×|✕|✖|✗|错|错误|不正确|false|f|no|否|假)$/i;
  const EXPLANATION_LABEL_RE = /(?:答案\s*解析|试题\s*解析|题目\s*解析|解析|详解|分析)\s*[：:]/;
  const NOT_EXPLANATION_RE = /^\s*(?:难易度|知识点|得分|分值|本题得分)\s*[：:]/;

  function isAllowedChaoxingUrl(urlStr) {
    try {
      const u = new URL(String(urlStr || ""));
      if (u.protocol !== "https:" && u.protocol !== "http:") return false;
      return /(?:^|\.)(?:chaoxing\.com|cldisk\.com|xueyinonline\.com)$/i.test(u.hostname);
    } catch (e) {
      return false;
    }
  }

  function safeDecodeUri(str) {
    const raw = String(str == null ? "" : str);
    try {
      return decodeURIComponent(raw);
    } catch (e) {
      return raw;
    }
  }

  function sanitizeFilename(name, maxLen = 64) {
    let s = String(name || "未命名")
      .replace(/[\\/:*?"<>|\r\n\t\x00-\x1f\x7f]+/g, "_")
      .replace(/\s+/g, " ")
      .replace(/^\.+/, "")
      .replace(/[. ]+$/, "")
      .trim()
      .slice(0, maxLen)
      .replace(/[. ]+$/, "");
    if (!s || s === "." || s === "..") s = "未命名";
    if (/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s)) {
      s = `_${s}`;
    }
    return s;
  }

  function cleanText(str) {
    return String(str || "")
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function detectRateLimit(html, status) {
    if (status === 403 || status === 429) return `触发学习通限流 (HTTP ${status})`;
    const sample = String(html || "").slice(0, 6000);
    if (/passport2\.chaoxing\.com\/login|用户登录/i.test(sample) && !/questionLi|bottomList|fanyaMarking/i.test(sample)) {
      return "学习通登录状态已失效，请重新登录后重试";
    }
    if (/操作过于频繁|访问过于频繁|请输入验证码|安全验证|滑块验证/i.test(sample) && !/questionLi|fanyaMarking/i.test(sample)) {
      return "触发学习通频率限制或验证码，请在网页完成验证后再继续";
    }
    return "";
  }

  function resolveAbsoluteUrl(rawUrl, baseUrl) {
    const raw = String(rawUrl || "").trim();
    if (!raw) return "";
    if (/^(javascript:|blob:|about:|#)/i.test(raw)) return "";
    if (/^data:/i.test(raw)) {
      if (/^data:image\/(png|jpe?g|webp|bmp|gif|svg\+xml);base64,/i.test(raw) && raw.length > 140) {
        return raw;
      }
      return "";
    }
    try {
      if (raw.startsWith("//")) {
        const proto = baseUrl && /^http:/i.test(baseUrl) ? "http:" : "https:";
        return `${proto}${raw}`;
      }
      return new URL(raw, baseUrl || "https://mooc1.chaoxing.com/").href;
    } catch (e) {
      return "";
    }
  }

  function upgradeChaoxingHttps(url) {
    if (!url || !/^https?:\/\//i.test(url)) return url;
    try {
      const u = new URL(String(url));
      if (u.protocol === "http:" && /(?:^|\.)(?:chaoxing\.com|cldisk\.com)$/i.test(u.hostname)) {
        u.protocol = "https:";
        return u.href;
      }
    } catch (e) {}
    return String(url);
  }

  function upgradeChaoxingOriginalUrl(url) {
    if (!url || !/^https?:\/\//i.test(url)) return url;
    const upgraded = upgradeChaoxingHttps(url);
    const star4 = upgraded.replace(
      /(\/star4\/[a-zA-Z0-9_-]+\/)\d+_\d+[a-z]?(\.[a-z0-9]+)(\?.*)?$/i,
      "$1origin$2$3"
    );
    if (star4 !== upgraded) return star4;

    return upgraded.replace(
      /(\/star3\/)\d+_\d+[a-z]?(\/[^/?#]+\.[a-z0-9]+)(\?.*)?$/i,
      "$1origin$2$3"
    );
  }

  function isIgnoredUiImage(url, imgEl) {
    if (!url) return true;
    const lower = url.toLowerCase();
    const uiPatterns = [
      "/mooc2/images/",
      "/mooc-ans/mooc2/images/",
      "/images/insight.png",
      "/images/icon",
      "/ananas/images/",
      "/ananas/ueditor/themes/",
      "loading.gif",
      "spacer.gif",
      "blank.gif",
      "/static/images/"
    ];
    if (uiPatterns.some((p) => lower.includes(p))) return true;
    if (imgEl && typeof imgEl.getAttribute === "function") {
      const cls = String(imgEl.getAttribute("class") || "").toLowerCase();
      if (cls.includes("emoji") || cls.includes("face") || cls.includes("avatar")) return true;
    }
    return false;
  }

  function isFormulaImage(imgEl) {
    if (!imgEl || typeof imgEl.getAttribute !== "function") return false;
    const cls = String(imgEl.getAttribute("class") || "").toLowerCase();
    if (cls.includes("ans-latex-moudle") || cls.includes("ans-latex-module") || cls.includes("kfformula") || cls.includes("formula") || cls.includes("latex")) {
      return true;
    }
    const dataLatex = String(imgEl.getAttribute("data") || imgEl.getAttribute("data-latex") || "").trim();
    if (dataLatex && dataLatex.length >= 2) return true;
    const src = String(imgEl.getAttribute("src") || "").toLowerCase();
    if (/kfformula|latex|mathtype|codecogs|formula/.test(src)) return true;
    return false;
  }

  function readLiveImgDisplayBox(imgEl) {
    if (!imgEl || typeof imgEl.getBoundingClientRect !== "function") return null;
    try {
      const rect = imgEl.getBoundingClientRect();
      if (rect && rect.width > 2 && rect.height > 2) {
        return { displayWidth: Math.round(rect.width), displayHeight: Math.round(rect.height) };
      }
    } catch (e) {}
    return null;
  }

  function extractImageInfo(imgEl, baseUrl) {
    if (!imgEl || typeof imgEl.getAttribute !== "function") return null;
    const attrOrig =
      imgEl.getAttribute("data-original") ||
      imgEl.getAttribute("orisrc") ||
      imgEl.getAttribute("origin-src") ||
      imgEl.getAttribute("data-ori") ||
      imgEl.getAttribute("data-src") ||
      imgEl.getAttribute("data-lazy") ||
      "";
    const attrSrc = imgEl.getAttribute("src") || "";

    const resolvedOrigAttr = resolveAbsoluteUrl(attrOrig, baseUrl);
    const resolvedSrc = resolveAbsoluteUrl(attrSrc, baseUrl);
    const primaryRaw = resolvedOrigAttr || resolvedSrc;
    if (!primaryRaw || isIgnoredUiImage(primaryRaw, imgEl)) return null;

    const originalUrl = upgradeChaoxingOriginalUrl(primaryRaw);
    const thumbUrl = upgradeChaoxingHttps(resolvedSrc || originalUrl);
    const rawFallback =
      resolvedSrc && resolvedSrc !== originalUrl
        ? resolvedSrc
        : resolvedOrigAttr && resolvedOrigAttr !== originalUrl
        ? resolvedOrigAttr
        : "";
    const upgradedFallback = upgradeChaoxingHttps(rawFallback);
    const fallbackUrl = upgradedFallback && upgradedFallback !== originalUrl ? upgradedFallback : "";
    const liveBox = readLiveImgDisplayBox(imgEl);

    return {
      originalUrl,
      thumbUrl,
      fallbackUrl,
      isFormula: isFormulaImage(imgEl),
      alt: cleanText(imgEl.getAttribute("alt") || ""),
      displayWidth: liveBox ? liveBox.displayWidth : 0,
      displayHeight: liveBox ? liveBox.displayHeight : 0
    };
  }

  function extractImageLinks(container, baseUrl) {
    if (!container || typeof container.querySelectorAll !== "function") return [];
    const results = [];
    container.querySelectorAll("a[href]").forEach((a) => {
      const href = resolveAbsoluteUrl(a.getAttribute("href"), baseUrl);
      if (!href || isIgnoredUiImage(href, null)) return;
      if (/\.(jpe?g|png|webp|gif|bmp)(\?.*)?$/i.test(href)) {
        const httpsHref = upgradeChaoxingHttps(href);
        const upgraded = upgradeChaoxingOriginalUrl(httpsHref);
        results.push({
          originalUrl: upgraded,
          thumbUrl: httpsHref,
          fallbackUrl: upgraded !== httpsHref ? httpsHref : "",
          isFormula: false,
          alt: cleanText(a.textContent || ""),
          displayWidth: 0,
          displayHeight: 0
        });
      }
    });
    return results;
  }

  // ---- Structured Rich Content Extractor (for Word .docx & Markdown, preserves exact text/formula/image order!) ----
  function normalizeRichParts(parts) {
    const out = [];
    const pushText = (t) => {
      const v = String(t || "").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").replace(/\u00a0/g, " ").replace(/[ \t\r\f]+/g, " ");
      if (!v) return;
      const last = out[out.length - 1];
      if (last && last.type === "text") last.text += v;
      else out.push({ type: "text", text: v });
    };
    const pushBreak = () => {
      const last = out[out.length - 1];
      if (last && last.type !== "break") out.push({ type: "break" });
    };
    for (const p of parts || []) {
      if (!p) continue;
      if (p.type === "text") pushText(p.text);
      else if (p.type === "image" && p.url) out.push(p);
      else if (p.type === "break") pushBreak();
    }
    while (out[0] && (out[0].type === "break" || (out[0].type === "text" && !out[0].text.trim()))) out.shift();
    while (out.length && (out[out.length - 1].type === "break" || (out[out.length - 1].type === "text" && !out[out.length - 1].text.trim()))) out.pop();
    return out;
  }

  function extractRichParts(el, baseUrl) {
    if (!el) return [];
    const parts = [];
    const walk = (node) => {
      if (!node) return;
      if (node.nodeType === 3) {
        parts.push({ type: "text", text: node.nodeValue || "" });
        return;
      }
      if (node.nodeType !== 1 && node.nodeType !== 11) return;
      const tag = node.tagName || "";
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "BUTTON" || tag === "IFRAME") return;
      if (tag === "IMG") {
        const info = extractImageInfo(node, baseUrl);
        if (info) {
          parts.push({
            type: "image",
            url: info.originalUrl,
            fallbackUrl: info.fallbackUrl,
            isFormula: info.isFormula,
            displayWidth: info.displayWidth,
            alt: info.alt
          });
        }
        return;
      }
      if (tag === "BR") {
        parts.push({ type: "break" });
        return;
      }
      const before = parts.length;
      if (node.childNodes) node.childNodes.forEach(walk);
      if (RICH_BLOCK_TAGS.has(tag) && parts.length > before) parts.push({ type: "break" });
    };
    if (el.childNodes) el.childNodes.forEach(walk);
    else if (el.textContent) parts.push({ type: "text", text: el.textContent });
    return normalizeRichParts(parts);
  }

  function richPartsToPlainText(parts) {
    return (parts || [])
      .map((p) => (p.type === "text" ? p.text : p.type === "break" ? "\n" : ""))
      .join("")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function stripLeadingLabelInRich(parts, re) {
    const copy = (parts || []).map((p) => (p.type === "text" ? { ...p } : p));
    for (const p of copy) {
      if (p.type === "text" && p.text.trim()) {
        p.text = p.text.replace(re, "");
        break;
      }
    }
    return normalizeRichParts(copy);
  }

  // ---- Sanitized Visual HTML Extractor (for 2x Retina PNG & A4 PDF Rendering) ----
  const JUNK_IN_CLONE =
    "script, style, iframe, input, textarea, button, .aiBtn, .aiAnalysis, .aiExplain, .analysisCard, .mark_score, .totalScore, .insightBtn, .work-ai-feedback-heading, .piyuHead, [class*='aiBtn'], [class*='aiExplain'], [class*='insight']";

  const INLINE_WRAPPER_TAGS = new Set(["SPAN", "B", "I", "STRONG", "EM", "SUB", "SUP", "A", "FONT", "LABEL", "U", "SMALL"]);

  function hasAdjacentInlineText(imgEl) {
    if (!imgEl || !imgEl.parentNode) return false;
    const hasText = (node) => {
      if (!node) return false;
      if (node.nodeType === 3) return cleanText(node.textContent || "").length > 0;
      if (node.nodeType === 1 && INLINE_WRAPPER_TAGS.has(node.tagName)) {
        return cleanText(node.textContent || "").length > 0;
      }
      return false;
    };
    let cur = imgEl;
    for (let depth = 0; depth < 3 && cur && cur.parentNode; depth++) {
      if (hasText(cur.previousSibling) || hasText(cur.nextSibling)) return true;
      if (cur.parentNode.nodeType === 1 && INLINE_WRAPPER_TAGS.has(cur.parentNode.tagName)) {
        cur = cur.parentNode;
      } else {
        break;
      }
    }
    // Also check if parent <p>/<li>/<span> contains mixed inline text alongside this image
    const p = imgEl.parentNode;
    if (p && p.nodeType === 1 && ["P", "LI", "SPAN", "DD", "TD", "H3"].includes(p.tagName)) {
      if (cleanText(p.textContent || "").length > 0) return true;
    }
    return false;
  }

  const AI_NOISE_TEXT_RE = /^(?:AI\s*讲解|AI\s*讲题|AI\s*助教|智能分析|纠错|收藏|笔记|查看解析)$/i;

  function removeAiNoiseNodes(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== "function") return;
    // Remove Chaoxing "AI讲解" / "AI讲题" buttons/spans/links that appear inside questionLi
    Array.from(rootEl.querySelectorAll("a, span, i, em, div, p")).forEach((el) => {
      if (!el.parentNode) return;
      if (el.querySelector && el.querySelector("img")) return;
      const txt = cleanText(el.textContent || "");
      if (txt && AI_NOISE_TEXT_RE.test(txt)) {
        el.remove();
      }
    });
  }

  const DANGEROUS_TAGS_SEL =
    "script, iframe, object, embed, applet, base, link, meta, form, noscript, template, foreignObject, foreignobject, animate, animateTransform, animatetransform, animateMotion, animatemotion, set, handler, audio, video, source";

  function isUnsafeUriAttrValue(rawVal, tagUp, attrLower) {
    const compact = String(rawVal || "").replace(/[\x00-\x20\x7f]+/g, "").toLowerCase();
    if (!compact) return false;
    if (compact.startsWith("javascript:") || compact.startsWith("vbscript:")) return true;
    if (compact.startsWith("data:")) {
      if (tagUp === "IMG" && attrLower === "src") {
        return !/^data:image\/(?:png|jpe?g|webp|gif|bmp|svg\+xml);base64,/i.test(compact);
      }
      return true;
    }
    return false;
  }

  function scrubInlineStyleDanger(styleText) {
    const st = String(styleText || "");
    if (!st) return "";
    return st
      .replace(/expression\s*\([^)]*\)/gi, "")
      .replace(/@import[^;]*;?/gi, "")
      .replace(/url\s*\([^)]*\)/gi, "")
      .replace(/(?:javascript|vbscript)\s*:[^;]*/gi, "")
      .trim();
  }

  function sanitizeDangerousElementsAndAttrs(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== "function") return;
    Array.from(rootEl.querySelectorAll(DANGEROUS_TAGS_SEL)).forEach((el) => {
      if (el && el.parentNode) el.remove();
    });
    Array.from(rootEl.querySelectorAll("*")).forEach((el) => {
      const tagUp = String(el.tagName || "").toUpperCase();
      Array.from(el.attributes || []).forEach((attr) => {
        const n = attr.name.toLowerCase();
        if (n.startsWith("on") || n === "srcdoc" || n === "formaction") {
          el.removeAttribute(attr.name);
          return;
        }
        if (n === "href" || n === "xlink:href" || n === "src" || n === "action") {
          if (isUnsafeUriAttrValue(attr.value, tagUp, n)) {
            el.removeAttribute(attr.name);
          }
          return;
        }
        if (n === "style") {
          const scrubbed = scrubInlineStyleDanger(attr.value);
          if (scrubbed) el.setAttribute("style", scrubbed);
          else el.removeAttribute("style");
        }
      });
    });
  }

  function stripWordAndXmlJunk(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== "function") return;
    removeAiNoiseNodes(rootEl);
    sanitizeDangerousElementsAndAttrs(rootEl);
    Array.from(rootEl.querySelectorAll("*")).forEach((el) => {
      if (el.closest && el.closest("svg")) return;
      const tagUp = String(el.tagName || "").toUpperCase();
      if (tagUp === "SVG" || tagUp === "MJX-CONTAINER") return;
      if (el.tagName && el.tagName.includes(":")) {
        el.remove();
        return;
      }
      if (tagUp === "IMG") return;
      Array.from(el.attributes || []).forEach((attr) => {
        const n = attr.name.toLowerCase();
        if (n.includes(":") || n.startsWith("on") || n === "id" || n === "data" || n === "tabindex" || n === "aria-label") {
          el.removeAttribute(attr.name);
        }
      });
      const st = el.getAttribute("style") || "";
      if (st) {
        const cleaned = scrubInlineStyleDanger(
          st.replace(/\b(position|float|width|min-width|height|margin-left|margin-right|font-family|background|background-color|mso-[a-z-]+)\s*:[^;]+;?/gi, "")
        );
        if (cleaned) el.setAttribute("style", cleaned);
        else el.removeAttribute("style");
      }
    });
    formatLatexDelimitersInDom(rootEl);
  }

  // ---- Lightweight Zero-Dependency LaTeX-to-HTML Renderer (for raw MathJax exam HTML!) ----
  const LATEX_SYMBOLS = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η",
    theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
    pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", neq: "≠", ne: "≠", le: "≤", leq: "≤", ge: "≥", geq: "≥",
    approx: "≈", equiv: "≡", sim: "∼", simeq: "≃", propto: "∝", infty: "∞", partial: "∂", nabla: "∇",
    to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⇔", mapsto: "↦",
    in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", supset: "⊃", supseteq: "⊇", cup: "∪", cap: "∩", emptyset: "∅",
    forall: "∀", exists: "∃", neg: "¬", land: "∧", lor: "∨", perp: "⊥", parallel: "∥", angle: "∠",
    sum: "∑", prod: "∏", int: "∫", iint: "∬", oint: "∮",
    cdots: "⋯", ldots: "…", dots: "…", vdots: "⋮", ddots: "⋱",
    quad: " ", qquad: "  ", "," : " ", ";": " ", "!": "", " ": " ",
    "{": "{", "}": "}", "|": "‖", "%": "%", "_": "_", "&": "&"
  };

  function readBracedArg(str, pos) {
    let i = pos;
    while (i < str.length && /\s/.test(str[i])) i++;
    if (i >= str.length) return { content: "", next: i };
    if (str[i] !== "{") {
      if (str[i] === "\\") {
        const m = str.slice(i).match(/^\\(?:[a-zA-Z]+|.)/);
        if (m) return { content: m[0], next: i + m[0].length };
      }
      return { content: str[i], next: i + 1 };
    }
    let depth = 0;
    const start = i + 1;
    for (; i < str.length; i++) {
      if (str[i] === "\\" && i + 1 < str.length) { i++; continue; }
      if (str[i] === "{") depth++;
      else if (str[i] === "}") {
        depth--;
        if (depth === 0) return { content: str.slice(start, i), next: i + 1 };
      }
    }
    return { content: str.slice(start), next: str.length };
  }

  function renderLatexExprToHtml(expr, depth = 0) {
    if (!expr || depth > 16) return escapeHtml(expr || "");
    let s = String(expr).trim();
    if (!s) return "";

    // Matrix / determinant / cases / aligned environments (iterative loop handles 10+ matrices in one formula!)
    const envRe = /\\begin\{(vmatrix|Vmatrix|pmatrix|bmatrix|Bmatrix|matrix|array|cases|aligned|align\*?|gathered)\}(?:\{[^}]*\})?([\s\S]*?)\\end\{\1\}/;
    if (envRe.test(s)) {
      let result = "";
      let remaining = s;
      let envM;
      while ((envM = remaining.match(envRe)) !== null) {
        const before = remaining.slice(0, envM.index);
        if (before) result += renderLatexExprToHtml(before, depth + 1);
        const envName = envM[1];
        const rows = envM[2]
          .trim()
          .split(/\\\\(?:\s*\[[^\]]*\])?/)
          .map((r) => r.trim())
          .filter((r) => r.length > 0);
        const matClass =
          envName === "vmatrix" || envName === "Vmatrix"
            ? "cx-mat-v"
            : envName === "pmatrix"
            ? "cx-mat-p"
            : envName === "bmatrix"
            ? "cx-mat-b"
            : envName === "cases"
            ? "cx-mat-c"
            : "cx-mat-plain";
        const rowsHtml = rows
          .map((r) => {
            const cols = r.split("&").map((c) => `<td>${renderLatexExprToHtml(c, depth + 1)}</td>`).join("");
            return `<tr>${cols}</tr>`;
          })
          .join("");
        result += `<table class="cx-mat ${matClass}"><tbody>${rowsHtml}</tbody></table>`;
        remaining = remaining.slice(envM.index + envM[0].length);
      }
      if (remaining) result += renderLatexExprToHtml(remaining, depth + 1);
      return result;
    }

    let out = "";
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "\\") {
        // Explicit line break inside math
        if (s[i + 1] === "\\") {
          out += "<br />";
          i += 2;
          continue;
        }
        const m = s.slice(i + 1).match(/^([a-zA-Z]+|.)/);
        if (!m) { i++; continue; }
        const cmd = m[1];
        i += 1 + cmd.length;

        if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
          const a = readBracedArg(s, i);
          const b = readBracedArg(s, a.next);
          i = b.next;
          out += `<span class="cx-frac"><span class="cx-frac-num">${renderLatexExprToHtml(a.content, depth + 1)}</span><span class="cx-frac-den">${renderLatexExprToHtml(b.content, depth + 1)}</span></span>`;
          continue;
        }
        if (cmd === "sqrt") {
          let idxHtml = "";
          if (s[i] === "[") {
            const closeB = s.indexOf("]", i);
            if (closeB > i) {
              idxHtml = `<sup>${renderLatexExprToHtml(s.slice(i + 1, closeB), depth + 1)}</sup>`;
              i = closeB + 1;
            }
          }
          const arg = readBracedArg(s, i);
          i = arg.next;
          out += `${idxHtml}√<span class="cx-sqrt">${renderLatexExprToHtml(arg.content, depth + 1)}</span>`;
          continue;
        }
        if (["text", "textrm", "mathrm", "operatorname", "mbox"].includes(cmd)) {
          const arg = readBracedArg(s, i);
          i = arg.next;
          out += `<span class="cx-math-rm">${escapeHtml(arg.content)}</span>`;
          continue;
        }
        if (["mathbf", "boldsymbol", "bf", "bm"].includes(cmd)) {
          const arg = readBracedArg(s, i);
          i = arg.next;
          out += `<b>${renderLatexExprToHtml(arg.content, depth + 1)}</b>`;
          continue;
        }
        if (cmd === "overline" || cmd === "bar") {
          const arg = readBracedArg(s, i);
          i = arg.next;
          out += `<span style="text-decoration:overline">${renderLatexExprToHtml(arg.content, depth + 1)}</span>`;
          continue;
        }
        if (cmd === "left" || cmd === "right" || cmd === "big" || cmd === "Big" || cmd === "bigg" || cmd === "Bigg") {
          while (i < s.length && /\s/.test(s[i])) i++;
          if (i < s.length) {
            if (s[i] === ".") { i++; continue; }
            if (s[i] === "\\" && (s[i + 1] === "{" || s[i + 1] === "}" || s[i + 1] === "|")) {
              out += escapeHtml(s[i + 1] === "|" ? "‖" : s[i + 1]);
              i += 2;
              continue;
            }
            out += escapeHtml(s[i]);
            i++;
          }
          continue;
        }
        if (cmd === "limits" || cmd === "displaystyle" || cmd === "textstyle" || cmd === "scriptstyle") continue;
        if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
          out += escapeHtml(LATEX_SYMBOLS[cmd]);
          continue;
        }
        // Standard upright function names like \sin, \cos, \ln, \log, \lim, \det, \rank, \diag
        if (/^(?:sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|exp|lim|det|rank|diag|tr|max|min|sup|inf|mod|arg|Re|Im)$/.test(cmd)) {
          out += `<span class="cx-math-rm">${cmd}</span>`;
          continue;
        }
        out += escapeHtml(cmd);
        continue;
      }

      if (ch === "^" || ch === "_") {
        const tag = ch === "^" ? "sup" : "sub";
        const arg = readBracedArg(s, i + 1);
        i = arg.next;
        out += `<${tag}>${renderLatexExprToHtml(arg.content, depth + 1)}</${tag}>`;
        continue;
      }

      if (ch === "{" || ch === "}") {
        i++;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function formatLatexDelimitersInDom(rootEl) {
    if (!rootEl || !rootEl.ownerDocument) return;
    const rawCheck = rootEl.textContent || "";
    if (!/\\\(|\\\[|\$/.test(rawCheck)) return;

    const doc = rootEl.ownerDocument;
    const textNodes = [];
    const collect = (node) => {
      if (!node) return;
      if (node.nodeType === 3) {
        if (/\\\(|\\\[|\$/.test(node.nodeValue || "")) textNodes.push(node);
        return;
      }
      if (node.nodeType !== 1) return;
      const t = String(node.tagName || "").toUpperCase();
      if (t === "SCRIPT" || t === "STYLE" || t === "SVG" || t === "MJX-CONTAINER" || t === "CODE" || t === "PRE") return;
      if (node.childNodes) Array.from(node.childNodes).forEach(collect);
    };
    collect(rootEl);

    const DELIM_RE = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$)/g;
    const isLikelySingleDollarMath = (inner) => {
      const trimmed = String(inner || "").trim();
      if (!trimmed) return false;
      // Reject prose like "5 and the meal costs " between two currency symbols
      if (/[a-zA-Z]{3,}\s+[a-zA-Z]{3,}\s+[a-zA-Z]{3,}/.test(trimmed)) return false;
      if (/[\\^_=<>+\-*/{}()\[\]|]/.test(trimmed)) return true;
      return trimmed.length <= 24;
    };

    for (const tn of textNodes) {
      const val = tn.nodeValue || "";
      if (!DELIM_RE.test(val)) continue;
      DELIM_RE.lastIndex = 0;

      let lastIdx = 0;
      let replaced = false;
      const frag = doc.createDocumentFragment();
      let m;
      while ((m = DELIM_RE.exec(val)) !== null) {
        const token = m[0];
        let isDisplay = false;
        let inner = "";
        let isSingleDollar = false;
        if (token.startsWith("$$")) { isDisplay = true; inner = token.slice(2, -2); }
        else if (token.startsWith("\\[")) { isDisplay = true; inner = token.slice(2, -2); }
        else if (token.startsWith("\\(")) { inner = token.slice(2, -2); }
        else { isSingleDollar = true; inner = token.slice(1, -1); }

        if (isSingleDollar && !isLikelySingleDollarMath(inner)) {
          continue;
        }

        if (m.index > lastIdx) {
          frag.appendChild(doc.createTextNode(val.slice(lastIdx, m.index)));
        }
        const span = doc.createElement("span");
        span.setAttribute("class", isDisplay ? "cx-math cx-math-block" : "cx-math");
        span.innerHTML = renderLatexExprToHtml(inner);
        frag.appendChild(span);
        lastIdx = m.index + token.length;
        replaced = true;
      }
      if (replaced) {
        if (lastIdx < val.length) frag.appendChild(doc.createTextNode(val.slice(lastIdx)));
        if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
      }
    }
  }

  function normalizeImgsInClone(clone, baseUrl, collectedImages) {
    clone.querySelectorAll("img").forEach((img) => {
      const info = extractImageInfo(img, baseUrl);
      if (!info) {
        img.remove();
        return;
      }
      const dw = parseInt(img.getAttribute("data-cx-dw") || "0", 10);
      const dh = parseInt(img.getAttribute("data-cx-dh") || "0", 10);
      if (dw > 0) info.displayWidth = dw;
      if (dh > 0) info.displayHeight = dh;

      if (Array.isArray(collectedImages) && !collectedImages.some((x) => x.originalUrl === info.originalUrl)) {
        collectedImages.push(info);
      }

      const isInlineFormula =
        info.isFormula ||
        hasAdjacentInlineText(img) ||
        /vertical-align/i.test(img.getAttribute("style") || "") ||
        (dw > 0 && dw <= 480 && dh > 0 && dh <= 160);

      Array.from(img.attributes).forEach((attr) => {
        if (!["src", "alt", "class", "data-cx-orig", "data-cx-fallback", "data-cx-dw", "data-cx-dh"].includes(attr.name)) {
          img.removeAttribute(attr.name);
        }
      });
      img.setAttribute("src", info.originalUrl);
      img.setAttribute("data-cx-orig", info.originalUrl);
      if (info.fallbackUrl) img.setAttribute("data-cx-fallback", info.fallbackUrl);
      img.setAttribute("class", isInlineFormula ? "cx-r-formula" : "cx-r-photo");
      if (dw > 0 && dw <= 780) {
        img.setAttribute("style", `width:${dw}px;height:auto;max-width:100%;`);
      }
    });
  }

  function sanitizeRichNodeToHtml(sourceEl, baseUrl, collectedImages) {
    if (!sourceEl) return "";
    if (typeof sourceEl.cloneNode !== "function") {
      return escapeHtml(cleanText(sourceEl.textContent || ""));
    }
    const liveBoxes = new Map();
    if (typeof sourceEl.querySelectorAll === "function") {
      sourceEl.querySelectorAll("img").forEach((img, idx) => {
        const box = readLiveImgDisplayBox(img);
        if (box) liveBoxes.set(idx, box);
      });
    }
    const clone = sourceEl.cloneNode(true);
    if (typeof clone.querySelectorAll === "function") {
      clone.querySelectorAll("img").forEach((img, idx) => {
        const box = liveBoxes.get(idx);
        if (box) {
          img.setAttribute("data-cx-dw", String(box.displayWidth));
          img.setAttribute("data-cx-dh", String(box.displayHeight));
        }
      });
      clone.querySelectorAll(JUNK_IN_CLONE).forEach((el) => el.remove());
      normalizeImgsInClone(clone, baseUrl, collectedImages);
      stripWordAndXmlJunk(clone);
    }
    return (clone.innerHTML || "")
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
      .replace(/^(?:\s|<br\s*\/?>|<p>\s*(?:&nbsp;|\s|<br\s*\/?>)*<\/p>)+/i, "")
      .replace(/(?:\s|<br\s*\/?>|<p>\s*(?:&nbsp;|\s|<br\s*\/?>)*<\/p>)+$/i, "")
      .trim();
  }

  // ---- Battle-Tested Choice Option Extraction (all Chaoxing layouts from suyu-ops) ----
  function extractOptionsFromQuestion(qNode, baseUrl) {
    if (!qNode || typeof qNode.querySelectorAll !== "function") return [];
    // Skip matching questions' shared list here (handled in compound branch)
    if (qNode.querySelector(".B_stem .order_answer, .order_answer, dl.mark_sort p.B_daan")) return [];

    const options = [];
    const seenNodes = new Set();
    const byLetter = new Map();

    const addOpt = (letter, content) => {
      if (!letter || !/^[A-H]$/i.test(letter)) return;
      const L = letter.toUpperCase();
      const text = richPartsToPlainText(content);
      if (!text && !content.some((p) => p.type === "image")) return;
      if (!byLetter.has(L)) {
        const rec = { letter: L, text, content };
        byLetter.set(L, rec);
        options.push(rec);
      }
    };

    // 1. New chapter quiz: .Zy_ulTop > li.before-after
    qNode.querySelectorAll(".Zy_ulTop > li.before-after").forEach((li, idx) => {
      if (seenNodes.has(li)) return;
      seenNodes.add(li);
      const numEl = li.querySelector(".num_option, .num_option_dx");
      const afterEl = li.querySelector(".fl.after, .after");
      if (!numEl || !afterEl) return;
      const rawL = cleanText(numEl.textContent) || cleanText(numEl.getAttribute("data")) || String.fromCharCode(65 + idx);
      const m = rawL.match(/^([A-H])(?:[.、．)）])?$/i);
      addOpt(m ? m[1] : String.fromCharCode(65 + idx), extractRichParts(afterEl, baseUrl));
    });

    // 2. Modern work/dowork: .answerBg (.num_option + .num_option_dx + .answer_p)
    qNode.querySelectorAll(".answerBg, .answer_bg").forEach((bg, idx) => {
      if (seenNodes.has(bg) || (bg.closest && bg.closest(".mark_answer"))) return;
      seenNodes.add(bg);
      const numEl = bg.querySelector(".num_option, .num_option_dx, .option_letter");
      const ansP = bg.querySelector(".answer_p, .option_content");
      if (!numEl || !ansP) return;
      const rawL = cleanText(numEl.textContent) || cleanText(numEl.getAttribute("data")) || String.fromCharCode(65 + idx);
      const m = rawL.match(/^([A-H])(?:[.、．)）])?$/i);
      addOpt(m ? m[1] : String.fromCharCode(65 + idx), extractRichParts(ansP, baseUrl));
    });

    // 3. Modern work/view & exam review: ul.mark_letter > li, ul.Zy_ulTop > li
    qNode.querySelectorAll("ul.mark_letter > li, .mark_letter > li, .Zy_ulTop > li").forEach((li, idx) => {
      if (seenNodes.has(li) || (li.closest && li.closest(".mark_answer, .mark_read"))) return;
      seenNodes.add(li);
      let parts = extractRichParts(li, baseUrl);
      let letter = String.fromCharCode(65 + idx);
      for (const p of parts) {
        if (p.type === "text" && p.text.trim()) {
          const m = p.text.match(/^\s*([A-H])\s*[.、．)）:：]\s*/i);
          if (m) {
            letter = m[1].toUpperCase();
            p.text = p.text.slice(m[0].length);
          }
          break;
        }
      }
      addOpt(letter, normalizeRichParts(parts));
    });

    return options.sort((a, b) => a.letter.localeCompare(b.letter));
  }

  // ---- Compound Sub-Questions (Reading Comprehension & Matching) ----
  function extractSubQuestions(qNode, baseUrl) {
    if (!qNode || typeof qNode.querySelectorAll !== "function") return [];
    const subs = [];

    // 1. Reading comprehension (.mark_read > .mark_item)
    const readItems = Array.from(qNode.querySelectorAll(".mark_read > .mark_item"));
    if (readItems.length) {
      readItems.forEach((item, idx) => {
        const nameEl = item.querySelector("h3.mark_name, .mark_name");
        let stemRich = nameEl ? extractRichParts(nameEl, baseUrl) : [];
        stemRich = stripLeadingLabelInRich(stemRich, /^\s*[（(]?\d{1,3}[)）.\uFF0E、]\s*(?:[（(][^）)]{1,10}[)）]\s*)?/);
        const options = extractOptionsFromQuestion(item, baseUrl);
        subs.push({
          order: idx + 1,
          stemRich,
          stemText: richPartsToPlainText(stemRich),
          options
        });
      });
      return subs;
    }

    // 2. Matching (.B_stem .order_answer)
    const matchItems = Array.from(qNode.querySelectorAll(".B_stem .order_answer, .order_answer"));
    if (matchItems.length) {
      matchItems.forEach((node, idx) => {
        let stemRich = extractRichParts(node, baseUrl);
        stemRich = stripLeadingLabelInRich(stemRich, /^\s*[（(]?\d{1,3}[)）.\uFF0E、]\s*(?:[［\[（【(][^］\]）】)]{1,12}[］\]）】)]\s*)?/);
        subs.push({
          order: idx + 1,
          stemRich,
          stemText: richPartsToPlainText(stemRich),
          options: []
        });
      });
    }
    return subs;
  }

  // ---- Complete Question Stem HTML + Rich Parts Extractor ----
  function extractQuestionStem(qNode, baseUrl, stemImages) {
    if (typeof qNode.cloneNode !== "function") {
      const NON_Q =
        ".mark_answer, .stuAnswerContent, .rightAnswerContent, .piyu, .work-ai-feedback-host, .py, .teacherComment, .myAnswer, .stuAnswer, .Py_answer, .Py_tk, .mark_key, dl.mark_fill, dl[id^='qb'], .analysisDiv, .mark_score, .analysisCard, .aiBtn, .aiAnalysis, .aiExplain, [class*='insightBtn'], button";
      qNode.querySelectorAll("img").forEach((img) => {
        if (img.closest && img.closest(NON_Q)) return;
        const info = extractImageInfo(img, baseUrl);
        if (info && !stemImages.some((x) => x.originalUrl === info.originalUrl)) stemImages.push(info);
      });
      const markName = qNode.querySelector("h3.mark_name, .Zy_TItle, .mark_name");
      const text = cleanText(markName ? markName.textContent : "");
      return { stemHtml: escapeHtml(text), stemRich: text ? [{ type: "text", text }] : [] };
    }

    const liveBoxes = new Map();
    qNode.querySelectorAll("img").forEach((img, idx) => {
      const box = readLiveImgDisplayBox(img);
      if (box) liveBoxes.set(idx, box);
    });

    const clone = qNode.cloneNode(true);
    clone.querySelectorAll("img").forEach((img, idx) => {
      const box = liveBoxes.get(idx);
      if (box) {
        img.setAttribute("data-cx-dw", String(box.displayWidth));
        img.setAttribute("data-cx-dh", String(box.displayHeight));
      }
    });

    const REMOVE_FOR_STEM = [
      ".mark_answer",
      ".stuAnswerContent",
      ".rightAnswerContent",
      ".piyu",
      ".work-ai-feedback-host",
      ".py",
      ".teacherComment",
      ".myAnswer",
      ".stuAnswer",
      ".Py_answer",
      ".Py_tk",
      ".mark_key",
      "dl.mark_fill",
      "dl.mark_sort",
      "dl[id^='qb']",
      ".analysisDiv",
      ".answer_p",
      ".sub_answer",
      ".edui-editor",
      ".mark_score",
      ".totalScore",
      ".analysisCard",
      ".aiBtn",
      ".aiAnalysis",
      ".aiExplain",
      "[class*='aiBtn']",
      "[class*='aiExplain']",
      "[class*='insight']",
      "textarea",
      "input",
      "button",
      "script",
      "style",
      "iframe"
    ].join(", ");

    clone.querySelectorAll(REMOVE_FOR_STEM).forEach((el) => el.remove());
    removeAiNoiseNodes(clone);

    const h3 = clone.querySelector("h3.mark_name, .mark_name");
    if (h3) {
      const typeSpan = h3.querySelector("span.colorShallow");
      if (typeSpan) typeSpan.remove();
      if (h3.firstChild && h3.firstChild.nodeType === 3) {
        h3.firstChild.textContent = h3.firstChild.textContent.replace(/^\s*\d+\s*[\.．、)]\s*/, "");
      }
    }

    // Build stemRich BEFORE options are merged into visual clone (so Word DOCX doesn't duplicate options!)
    const stemOnlyClone = clone.cloneNode(true);
    stemOnlyClone.querySelectorAll("ul.mark_letter, .mark_letter, .Zy_ulTop, .answerBg, .answer_bg, .mark_read, .B_stem").forEach((el) => el.remove());
    const stemRich = extractRichParts(stemOnlyClone, baseUrl);

    clone.querySelectorAll("ul.mark_letter, .mark_letter, .Zy_ulTop").forEach((ul) => {
      ul.setAttribute("class", "cx-r-options");
    });

    normalizeImgsInClone(clone, baseUrl, stemImages);
    stripWordAndXmlJunk(clone);

    if (h3 && h3.parentNode) {
      const div = h3.ownerDocument.createElement("div");
      div.setAttribute("class", "cx-r-stem-block");
      div.innerHTML = h3.innerHTML;
      h3.parentNode.replaceChild(div, h3);
    }

    const stemHtml = (clone.innerHTML || "")
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
      .replace(/^(?:\s|<br\s*\/?>|<p>\s*(?:&nbsp;|\s|<br\s*\/?>)*<\/p>)+/i, "")
      .replace(/(?:\s|<br\s*\/?>|<p>\s*(?:&nbsp;|\s|<br\s*\/?>)*<\/p>)+$/i, "")
      .trim();

    return { stemHtml, stemRich };
  }

  // ---- Explanation Extraction (exact suyu-ops rules: skips fake 难易度 / 知识点 blocks!) ----
  function extractExplanation(qNode, baseUrl) {
    if (!qNode || typeof qNode.querySelectorAll !== "function") return { html: "", text: "" };
    const strictSelectors = [
      ".qtAnalysis",
      ".mark_analysis",
      ".markAnalysis",
      ".answerAnalysis",
      ".answer_analysis",
      ".explanation",
      ".newAnswerBx .analysisBx"
    ];
    for (const sel of strictSelectors) {
      for (const el of qNode.querySelectorAll(sel)) {
        const parts = stripLeadingLabelInRich(extractRichParts(el, baseUrl), EXPLANATION_LABEL_RE);
        const text = richPartsToPlainText(parts);
        if (text && !NOT_EXPLANATION_RE.test(text)) {
          return { html: sanitizeRichNodeToHtml(el, baseUrl, null), text };
        }
      }
    }
    for (const sel of [".analysisDiv > .analysis", ".analysis"]) {
      for (const el of qNode.querySelectorAll(sel)) {
        const raw = cleanText(el.textContent || "");
        if (!raw || NOT_EXPLANATION_RE.test(raw)) continue;
        const m = raw.match(EXPLANATION_LABEL_RE);
        if (!m) continue;
        const tail = raw.slice((m.index || 0) + m[0].length).trim();
        if (tail) return { html: `<p>${escapeHtml(tail)}</p>`, text: tail };
      }
    }
    return { html: "", text: "" };
  }

  // ---- Wrong-Question Detection (inspired by suyu-ops: half-credit is NOT marked wrong!) ----
  function detectIsWrong(qNode, qType, studentText, answerText) {
    if (!qNode || typeof qNode.querySelector !== "function") return false;
    if (qNode.querySelector(".marking_bandui, [class*='marking_bandui'], .icon-bandui")) return false;
    if (qNode.querySelector(".marking_dui, [class*='marking_dui'], .icon-dui, .rightIcon, .answerRight")) return false;
    if (qNode.querySelector(".marking_cuo, [class*='marking_cuo'], .icon-cuo, .wrongIcon, .answerWrong")) return true;

    // For short-answer questions with numeric score < full score, only mark wrong if explicitly 0分
    if (/简答|论述|计算|问答/.test(qType || "")) return false;
    const stu = cleanText(studentText);
    const ans = cleanText(answerText);
    if (!stu || !ans || /^未作答$/.test(stu)) return false;

    if (/判断/.test(qType || "")) {
      const normJ = (s) => (JUDGE_TRUE_RE.test(s) ? "T" : JUDGE_FALSE_RE.test(s) ? "F" : s.toLowerCase());
      return normJ(stu) !== normJ(ans);
    }
    if (/单选|多选|选择/.test(qType || "")) {
      const normC = (s) => [...new Set(s.replace(/[^a-hA-H]/g, "").toUpperCase().split(""))].sort().join("");
      const a = normC(stu);
      const b = normC(ans);
      if (a && b) return a !== b;
    }
    return false;
  }

  // ---- Homework List Parsing (supports modern mooc2, suyu-ops row selectors, and legacy list) ----
  function classifyStatus(statusText) {
    const s = cleanText(statusText);
    if (/待批阅|待批改|待互评/.test(s)) return { status: s || "待批阅", statusType: "pending" };
    if (/已完成|已批阅|已提交|已交/.test(s)) return { status: s || "已完成", statusType: "done" };
    if (/未完成|未交|待做|重做|进行中/.test(s)) return { status: s || "未完成", statusType: "todo" };
    if (/已过期|已截止|已结束/.test(s)) return { status: s || "已过期", statusType: "expired" };
    return { status: s || "未知", statusType: "other" };
  }

  function parseQueryParams(urlStr) {
    const out = {};
    try {
      new URL(urlStr).searchParams.forEach((v, k) => { out[k] = v; });
    } catch (e) {}
    return out;
  }

  function buildAltViewUrl(taskUrl, statusType) {
    if (!taskUrl || !/\/mooc2\/work\/task(\?|$)/i.test(taskUrl)) return "";
    try {
      const u = new URL(taskUrl);
      const ansId = u.searchParams.get("answerId") || "";
      if ((statusType === "done" || statusType === "pending") && ansId && ansId !== "0") {
        u.pathname = u.pathname.replace(/\/mooc2\/work\/task$/i, "/mooc2/work/view");
        return u.href;
      }
      if (statusType === "todo") {
        u.pathname = u.pathname.replace(/\/mooc2\/work\/task$/i, "/mooc2/work/dowork");
        return u.href;
      }
    } catch (e) {}
    return "";
  }

  function extractUrlFromRowNode(node, baseUrl) {
    const candidates = [];
    const pushVal = (v, depth = 0) => {
      if (depth > 4 || v == null) return;
      if (typeof v === "string") {
        const s = v.trim();
        if (!s) return;
        candidates.push(s);
        if (s.startsWith("{") || s.startsWith("[")) {
          try { pushVal(JSON.parse(s), depth + 1); } catch (e) {}
        }
      } else if (Array.isArray(v)) {
        v.forEach((x) => pushVal(x, depth + 1));
      } else if (typeof v === "object") {
        Object.values(v).forEach((x) => pushVal(x, depth + 1));
      }
    };
    pushVal(node.getAttribute("data"));
    pushVal(node.getAttribute("data-url"));
    const onclick = node.getAttribute("onclick") || "";
    const om = onclick.match(/['"](https?:\/\/[^'"]+|\/[^'"]*work[^'"]*)['"]/i);
    if (om) pushVal(om[1]);
    node.querySelectorAll("a[href], [data-url]").forEach((a) => {
      pushVal(a.getAttribute("href"));
      pushVal(a.getAttribute("data-url"));
    });

    for (const raw of candidates) {
      const resolved = resolveAbsoluteUrl(raw.replace(/&amp;/gi, "&"), baseUrl);
      if (resolved && !/stat2-ans\.chaoxing\.com|study-knowledge/i.test(resolved) && /\/work\//i.test(resolved)) {
        return resolved;
      }
    }
    return "";
  }

  function extractPaginationInfo(doc, baseUrl) {
    const pageNums = new Set([1]);
    let currentPage = 1;
    const pageRoot = doc.querySelector("#page, .pageDiv, .pagePosition");
    if (pageRoot) {
      for (const el of pageRoot.querySelectorAll("a, span, li, button")) {
        const txt = cleanText(el.textContent);
        if (/^\d+$/.test(txt)) {
          const n = parseInt(txt, 10);
          if (n >= 1 && n <= 100) {
            pageNums.add(n);
            const cls = String(el.getAttribute("class") || "").toLowerCase();
            if (cls.includes("active") || cls.includes("cur") || cls.includes("current") || cls.includes("xl-active")) {
              currentPage = n;
            }
          }
        }
      }
    }
    const maxPage = Math.max(...Array.from(pageNums));
    const extraPageUrls = [];
    if (maxPage > 1 && baseUrl) {
      try {
        for (let p = 1; p <= maxPage; p++) {
          if (p === currentPage) continue;
          const u = new URL(baseUrl);
          u.searchParams.set("pageNum", String(p));
          extraPageUrls.push({ pageNum: p, url: u.href });
        }
      } catch (e) {}
    }
    return { currentPage, totalPages: maxPage, extraPageUrls };
  }

  function parseWorkListDocument(doc, baseUrl) {
    const items = [];
    const seenKeys = new Set();

    const rows = doc.querySelectorAll(
      ".bottomList ul > li, .task-list .bottomList li, li[role='link'][data], li[data][onclick], .ulDiv > ul > li, .zy_list li"
    );
    rows.forEach((li, idx) => {
      const href = extractUrlFromRowNode(li, baseUrl);
      if (!href) return;
      const titleEl =
        li.querySelector(".right-content p.overHidden2") ||
        li.querySelector(".right-content p:first-child") ||
        li.querySelector("p.overHidden2") ||
        li.querySelector(".work-name") ||
        li.querySelector(".titTxt p a, .titTxt p") ||
        li.querySelector("a");
      const statusEl = li.querySelector("p.status, .status, .work-status, .titTxt span strong");
      const title = cleanText(titleEl ? titleEl.textContent : "") || `作业 ${idx + 1}`;
      const { status, statusType } = classifyStatus(statusEl ? statusEl.textContent : "");
      const qp = parseQueryParams(href);
      const workId = qp.workId || qp.workid || `idx_${idx + 1}`;
      const answerId = qp.answerId || qp.answerid || "";
      const dedupeKey = `${workId}_${answerId}_${title}`;
      if (seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);

      items.push({
        index: items.length,
        sourceType: "work",
        sourceLabel: "作业",
        workId,
        answerId,
        title,
        status,
        statusType,
        url: href,
        altViewUrl: buildAltViewUrl(href, statusType)
      });
    });

    return {
      classHeading: cleanText(doc.querySelector(".top-back h2")?.textContent || ""),
      progressText: cleanText(doc.querySelector(".work-progress-box")?.textContent || ""),
      items,
      pagination: extractPaginationInfo(doc, baseUrl),
      listUrl: baseUrl || ""
    };
  }

  function detectTaskRedirectUrl(doc, baseUrl) {
    const hasQuestions = Boolean(doc.querySelector(".questionLi, .singleQuesId, .TiMu, .stuAnswerContent"));
    if (hasQuestions) return "";
    for (const el of doc.querySelectorAll("a[href], [data], [onclick]")) {
      for (const val of [el.getAttribute("href"), el.getAttribute("data"), el.getAttribute("onclick")]) {
        if (!val) continue;
        const m = String(val).match(/(https?:\/\/[^'"\s)]+|\/[^'"\s)]*\/mooc2\/work\/(?:view|dowork)[^'"\s)]*)/i);
        if (m && /\/work\/(?:view|dowork)/i.test(m[1])) {
          const resolved = resolveAbsoluteUrl(m[1].replace(/&amp;/g, "&"), baseUrl);
          if (resolved && resolved !== baseUrl) return resolved;
        }
      }
    }
    return "";
  }

  function extractImgsFromHtmlFragment(htmlStr, baseUrl) {
    if (!htmlStr || !/<img/i.test(htmlStr)) return [];
    const results = [];
    if (typeof DOMParser !== "undefined") {
      try {
        const fragDoc = new DOMParser().parseFromString(`<div>${htmlStr}</div>`, "text/html");
        fragDoc.querySelectorAll("img").forEach((img) => {
          const info = extractImageInfo(img, baseUrl);
          if (info) results.push(info);
        });
        return results;
      } catch (e) {}
    }
    return results;
  }

  function parseWorkDetailDocument(doc, baseUrl, options = {}) {
    const redirectUrl = detectTaskRedirectUrl(doc, baseUrl);
    if (redirectUrl) {
      return { redirectUrl, workKey: "", title: "", score: "", meta: "", questions: [] };
    }

    const titleEl =
      doc.querySelector("h2.mark_title") ||
      doc.querySelector(".mark_title") ||
      doc.querySelector(".CyTop h2") ||
      doc.querySelector(".workTitle");
    let title = cleanText(titleEl ? titleEl.textContent : "");
    if (!title && options.fallbackTitle) title = cleanText(options.fallbackTitle);
    if (!title) {
      const docTitle = cleanText(doc.title || "");
      title = docTitle && docTitle !== "作业详情" ? docTitle : "未命名作业";
    }

    const score = cleanText(doc.querySelector("span.resultNum, .detailsHead .resultNum")?.textContent || "");
    const meta = cleanText(doc.querySelector(".detailsHead .infoHead")?.textContent || "");

    let qNodes = Array.from(doc.querySelectorAll(".questionLi"));
    if (!qNodes.length) qNodes = Array.from(doc.querySelectorAll(".singleQuesId"));
    if (!qNodes.length) qNodes = Array.from(doc.querySelectorAll(".TiMu"));

    const workKey = options.workKey || sanitizeFilename(title, 32);
    const questions = [];

    qNodes.forEach((qNode, idx) => {
      const qIndex = idx + 1;
      const qId = qNode.getAttribute("data") || qNode.getAttribute("id") || String(qIndex);
      const markName = qNode.querySelector("h3.mark_name, .Zy_TItle, .mark_name");
      const qType = cleanText(qNode.querySelector("h3.mark_name span.colorShallow, .colorShallow")?.textContent || "");
      const qScore = cleanText(qNode.querySelector(".totalScore")?.textContent || "");

      // 1. Complete Question Stem (HTML + Structured Rich + Options + SubQuestions + Images)
      const stemImages = [];
      const { stemHtml, stemRich } = extractQuestionStem(qNode, baseUrl, stemImages);
      const optionsList = extractOptionsFromQuestion(qNode, baseUrl);
      const subQuestions = extractSubQuestions(qNode, baseUrl);
      let stemText = richPartsToPlainText(stemRich) || cleanText(markName ? markName.textContent : "") || `第 ${qIndex} 题`;

      // 2. Student Uploaded Answer ("我的答案" & dowork draft & choice/judge)
      const studentContainers = [];
      qNode.querySelectorAll(".stuAnswerContent, dl[id^='qb'] dd, .myAnswer, .stuAnswer, .Py_answer, dl.mark_sort dd.colorDeep p.B_daan").forEach((el) => {
        if (!studentContainers.includes(el)) studentContainers.push(el);
      });
      // Choice/judge bare .mark_key .colorDeep when .stuAnswerContent is absent
      const markKeyDeep = qNode.querySelector(".mark_answer .mark_key .colorDeep");
      if (markKeyDeep && !markKeyDeep.querySelector(".stuAnswerContent") && !studentContainers.includes(markKeyDeep)) {
        studentContainers.push(markKeyDeep);
      }
      qNode.querySelectorAll("dl.mark_fill").forEach((dl) => {
        const dtText = cleanText(dl.querySelector("dt")?.textContent || "");
        if (/我的答案|学生答案|本人答案/.test(dtText) && !/正确答案|参考答案/.test(dtText)) {
          const dd = dl.querySelector("dd");
          if (dd && !studentContainers.includes(dd)) studentContainers.push(dd);
        }
      });

      const studentImages = [];
      const studentHtmlParts = [];
      const studentRichParts = [];
      let studentText = "";
      for (const c of studentContainers) {
        const parts = stripLeadingLabelInRich(extractRichParts(c, baseUrl), /^\s*(?:我的答案|学生答案)\s*[：:]\s*/);
        const t = richPartsToPlainText(parts);
        if (t) {
          if (!studentText) studentText = t;
          else if (!studentText.includes(t)) studentText = `${studentText}；${t}`;
        }
        if (parts.length) studentRichParts.push(...parts);
        const h = sanitizeRichNodeToHtml(c, baseUrl, studentImages);
        if (h) studentHtmlParts.push(h);
        if (typeof c.cloneNode !== "function") {
          c.querySelectorAll("img").forEach((img) => {
            const info = extractImageInfo(img, baseUrl);
            if (info && !studentImages.some((x) => x.originalUrl === info.originalUrl)) studentImages.push(info);
          });
        }
        extractImageLinks(c, baseUrl).forEach((info) => {
          if (!studentImages.some((x) => x.originalUrl === info.originalUrl)) studentImages.push(info);
        });
      }
      // Draft images in dowork page
      qNode.querySelectorAll("textarea[name^='answer'], textarea.ans-editor, .answer_p textarea, textarea[id^='answer']").forEach((ta) => {
        extractImgsFromHtmlFragment(ta.value || ta.textContent || "", baseUrl).forEach((info) => {
          if (!studentImages.some((x) => x.originalUrl === info.originalUrl)) studentImages.push(info);
        });
      });
      qNode.querySelectorAll("iframe[id^='ueditor_'], .edui-editor-iframeholder iframe").forEach((ifr) => {
        try {
          if (ifr.contentDocument) {
            ifr.contentDocument.querySelectorAll("img").forEach((img) => {
              const info = extractImageInfo(img, baseUrl);
              if (info && !studentImages.some((x) => x.originalUrl === info.originalUrl)) studentImages.push(info);
            });
          }
        } catch (e) {}
      });
      const studentHtml = studentHtmlParts.join("");
      const studentRich = normalizeRichParts(studentRichParts);

      // 3. Reference Answer ("正确答案")
      const answerContainers = [];
      qNode.querySelectorAll(".rightAnswerContent, dl.mark_fill.colorGreen dd, .rightAnswer, dl.mark_sort dd.colorGreen p.B_daan").forEach((el) => {
        if (!answerContainers.includes(el)) answerContainers.push(el);
      });
      const markKeyGreen = qNode.querySelector(".mark_answer .mark_key .colorGreen");
      if (markKeyGreen && !markKeyGreen.querySelector(".rightAnswerContent") && !answerContainers.includes(markKeyGreen)) {
        answerContainers.push(markKeyGreen);
      }
      qNode.querySelectorAll("dl.mark_fill").forEach((dl) => {
        const dtText = cleanText(dl.querySelector("dt")?.textContent || "");
        if (/正确答案|参考答案|标准答案/.test(dtText)) {
          const dd = dl.querySelector("dd");
          if (dd && !answerContainers.includes(dd)) answerContainers.push(dd);
        }
      });
      const answerImages = [];
      const answerHtmlParts = [];
      const answerRichParts = [];
      let answerText = "";
      for (const c of answerContainers) {
        if (c.closest && (c.closest(".stuAnswerContent") || c.closest("dl[id^='qb']"))) continue;
        const parts = stripLeadingLabelInRich(extractRichParts(c, baseUrl), /^\s*(?:正确答案|参考答案|标准答案)\s*[：:]\s*/);
        const t = richPartsToPlainText(parts);
        if (t) answerText = answerText ? `${answerText}；${t}` : t;
        if (parts.length) answerRichParts.push(...parts);
        const h = sanitizeRichNodeToHtml(c, baseUrl, answerImages);
        if (h) answerHtmlParts.push(h);
        if (typeof c.cloneNode !== "function") {
          c.querySelectorAll("img").forEach((img) => {
            const info = extractImageInfo(img, baseUrl);
            if (info && !answerImages.some((x) => x.originalUrl === info.originalUrl)) answerImages.push(info);
          });
        }
      }
      const answerHtml = answerHtmlParts.join("");
      const answerRich = normalizeRichParts(answerRichParts);

      // 4. Explanation ("答案解析") & Teacher Comment ("教师批语")
      const expl = extractExplanation(qNode, baseUrl);
      const teacherContainers = Array.from(
        qNode.querySelectorAll(".piyu .pcon, .work-ai-feedback-host .pcon, .py, .teacherComment")
      );
      const teacherImages = [];
      const teacherHtmlParts = [];
      const teacherRichParts = [];
      let teacherText = "";
      for (const c of teacherContainers) {
        const parts = extractRichParts(c, baseUrl);
        const t = richPartsToPlainText(parts);
        if (t) teacherText = teacherText ? `${teacherText}\n${t}` : t;
        if (parts.length) teacherRichParts.push(...parts);
        const h = sanitizeRichNodeToHtml(c, baseUrl, teacherImages);
        if (h) teacherHtmlParts.push(h);
        if (typeof c.cloneNode !== "function") {
          c.querySelectorAll("img").forEach((img) => {
            const info = extractImageInfo(img, baseUrl);
            if (info && !teacherImages.some((x) => x.originalUrl === info.originalUrl)) teacherImages.push(info);
          });
        }
      }
      const teacherHtml = teacherHtmlParts.join("");
      const teacherRich = normalizeRichParts(teacherRichParts);

      const hasQuestion = Boolean(stemHtml || stemText || stemImages.length);
      const hasStudent = Boolean(studentImages.length || (studentText && !/^未作答$|^无$/.test(studentText)));
      const hasAnswer = Boolean(answerHtml || answerText || answerImages.length);
      const hasTeacher = Boolean(teacherHtml || teacherText || teacherImages.length || expl.text || expl.html);
      const isWrong = detectIsWrong(qNode, qType, studentText, answerText);

      questions.push({
        id: `${workKey}_q${qIndex}`,
        workKey,
        workTitle: title,
        qIndex,
        qId,
        qType,
        qScore,
        isWrong,
        stemHtml,
        stemRich,
        stemText,
        stemImages,
        options: optionsList,
        subQuestions,
        studentHtml,
        studentRich,
        studentText,
        studentImages,
        answerHtml,
        answerRich,
        answerText,
        answerImages,
        explanationHtml: expl.html,
        explanationText: expl.text,
        teacherHtml,
        teacherRich,
        teacherText,
        teacherImages,
        hasQuestion,
        hasStudent,
        hasAnswer,
        hasTeacher
      });
    });

    return {
      redirectUrl: "",
      workKey,
      title,
      score,
      meta,
      url: baseUrl || "",
      questions
    };
  }

  function buildExportFilePath({ workTitle, workPrefix = "", qIndex, category, suffix, ext, layoutMode }) {
    const cleanExt = String(ext || "png").replace(/^\./, "").toLowerCase();
    const safeWork = sanitizeFilename(workTitle || "未命名作业", 48);
    const catFolder = (CATEGORY_META[category] && CATEGORY_META[category].folder) || "导出";
    const qStr = `第${String(qIndex || 1).padStart(2, "0")}题`;
    const suf = suffix ? `_${suffix}` : "";

    if (category === "combined") {
      return layoutMode === "byCategory"
        ? `整题复习卡/${workPrefix}${safeWork}_${qStr}${suf}.${cleanExt}`
        : `${workPrefix}${safeWork}/${qStr}_完整复习卡.${cleanExt}`;
    }
    if (layoutMode === "byCategory") {
      return `${catFolder}/${workPrefix}${safeWork}_${qStr}${suf}.${cleanExt}`;
    }
    return `${workPrefix}${safeWork}/${catFolder}/${qStr}${suf}.${cleanExt}`;
  }

  function buildMarkdownIndex(courseTitle, works, fileManifest) {
    const lines = [
      `# ${courseTitle || "学习通作业完整提取"}`,
      "",
      `> 导出时间：${new Date().toLocaleString("zh-CN")}  `,
      `> 作业数量：${works.length} 份  `,
      `> 导出图片总数：${fileManifest.length} 张`,
      "",
      "---",
      ""
    ];

    for (const w of works) {
      lines.push(`## ${w.title}${w.score ? `（${w.score}）` : ""}`);
      if (w.meta) lines.push(`> ${w.meta}`);
      lines.push("");

      for (const q of w.questions || []) {
        const qFiles = fileManifest.filter((f) => f.qUid === q.id);
        lines.push(`### 第 ${q.qIndex} 题 ${q.qType || ""}${q.qScore ? `（${q.qScore}）` : ""}${q.isWrong ? " [错题]" : ""}`);
        lines.push("");
        if (q.stemText) lines.push(`**题干：** ${q.stemText}`, "");
        if (q.options && q.options.length) {
          q.options.forEach((o) => lines.push(`- **${o.letter}.** ${o.text}`));
          lines.push("");
        }

        const groups = [
          { cat: "combined", label: "整题完整复习卡" },
          { cat: "question", label: "完整题干" },
          { cat: "student", label: "我的作业" },
          { cat: "answer", label: "参考答案" },
          { cat: "teacher", label: "批语与解析" }
        ];
        for (const g of groups) {
          const items = qFiles.filter((f) => f.category === g.cat);
          if (!items.length) continue;
          lines.push(`**${g.label}：**`, "");
          items.forEach((f, i) => {
            const encoded = f.relPath.split("/").map(encodeURIComponent).join("/");
            lines.push(`![${w.title}-第${q.qIndex}题-${g.label}${items.length > 1 ? `-${i + 1}` : ""}](./${encoded})`);
          });
          lines.push("");
        }

        if (q.answerText) lines.push(`> **参考答案**：${q.answerText}`, "");
        if (q.explanationText) lines.push(`> **答案解析**：${q.explanationText}`, "");
        if (q.teacherText) lines.push(`> **教师批语**：${q.teacherText}`, "");
      }
      lines.push("---", "");
    }
    return lines.join("\n");
  }

  function buildOfflineHtmlReport(courseTitle, works, fileManifest) {
    const sections = works
      .map((w) => {
        const qHtml = (w.questions || [])
          .map((q) => {
            const qFiles = fileManifest.filter((f) => f.qUid === q.id);
            const renderGroup = (cat, title, color) => {
              const items = qFiles.filter((f) => f.category === cat);
              if (!items.length) return "";
              const imgs = items
                .map((f) => {
                  const encoded = f.relPath.split("/").map(encodeURIComponent).join("/");
                  return `<div class="img-box"><img src="./${encoded}" alt="${escapeHtml(title)}" /></div>`;
                })
                .join("");
              return `<div class="block"><div class="block-tag" style="color:${color}">${escapeHtml(title)}</div>${imgs}</div>`;
            };

            return `
              <article class="q-card">
                <div class="q-head">
                  <span>第 ${q.qIndex} 题 ${escapeHtml(q.qType || "")}${q.isWrong ? ` <b style="color:#dc2626">[错题]</b>` : ""}</span>
                  ${q.qScore ? `<span class="score">${escapeHtml(q.qScore)}</span>` : ""}
                </div>
                ${renderGroup("combined", "整题复习卡", "#0f172a")}
                ${renderGroup("question", "完整题干", "#2563eb")}
                ${renderGroup("student", "我的作业", "#16a34a")}
                ${renderGroup("answer", "参考答案", "#9333ea")}
                ${renderGroup("teacher", "批语与解析", "#ea580c")}
              </article>
            `;
          })
          .join("");

        return `
          <section class="work-sec">
            <h2>${escapeHtml(w.title)}${w.score ? `<span class="work-score">${escapeHtml(w.score)}</span>` : ""}</h2>
            ${w.meta ? `<p class="work-meta">${escapeHtml(w.meta)}</p>` : ""}
            ${qHtml}
          </section>
        `;
      })
      .join("");

    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(courseTitle || "学习通作业整理")}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px 20px 60px; background: #f8fafc; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
  .wrap { max-width: 960px; margin: 0 auto; }
  .topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; padding-bottom: 14px; border-bottom: 2px solid #e2e8f0; }
  .topbar h1 { margin: 0; font-size: 22px; }
  .print-btn { border: none; background: #2563eb; color: #fff; padding: 9px 18px; border-radius: 10px; font-size: 13px; font-weight: 600; cursor: pointer; }
  .work-sec { margin-bottom: 32px; }
  .work-sec h2 { font-size: 18px; margin: 0 0 6px; display: flex; align-items: center; gap: 10px; }
  .work-score { font-size: 13px; background: #eff6ff; color: #2563eb; padding: 2px 10px; border-radius: 99px; }
  .work-meta { margin: 0 0 14px; font-size: 12.5px; color: #64748b; }
  .q-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px; margin-bottom: 18px; break-inside: avoid; }
  .q-head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 15px; padding-bottom: 10px; margin-bottom: 12px; border-bottom: 1px solid #f1f5f9; }
  .score { color: #16a34a; font-size: 13px; }
  .block { margin-bottom: 14px; }
  .block-tag { font-size: 12px; font-weight: 700; margin-bottom: 6px; }
  .img-box { margin-bottom: 8px; }
  .img-box img { max-width: 100%; height: auto; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; display: block; }
  @media print { body { background: #fff; padding: 0; } .print-btn { display: none; } .q-card { border-color: #cbd5e1; page-break-inside: avoid; } }
</style></head><body>
  <div class="wrap">
    <div class="topbar">
      <div><h1>${escapeHtml(courseTitle || "学习通作业完整提取")}</h1><div style="font-size:12.5px;color:#64748b;margin-top:4px">共 ${works.length} 份作业 · ${fileManifest.length} 张高清图片</div></div>
      <button class="print-btn" onclick="window.print()">打印 / 另存为 PDF</button>
    </div>
    ${sections}
  </div>
</body></html>`;
  }

  function safeJsonParse(raw) {
    if (!raw) return null;
    if (typeof raw === "object") return raw;
    try {
      return JSON.parse(String(raw));
    } catch (e) {
      return null;
    }
  }

  function classifyTaskStatus(userStatus, activeStatus) {
    const us = Number(userStatus || 0);
    const as = Number(activeStatus || 0);
    if (us === 1) return { status: "已完成", statusType: "done" };
    if (as === 1) return { status: "进行中", statusType: "todo" };
    if (as === 2) return { status: "已结束", statusType: "expired" };
    return { status: "任务", statusType: "other" };
  }

  function buildTaskItemFromRaw(raw, ctx = {}) {
    const activeType = Number(raw.activeType ?? raw.activetype ?? raw.type ?? 0);
    if (activeType !== 77 && activeType !== 42) return null;

    const activeId = String(raw.id ?? raw.activeId ?? raw.activeid ?? "").trim();
    const title = cleanText(raw.nameOne || raw.name || raw.title || "") || (activeType === 77 ? "AI实践作业" : "随堂练习");
    const { status, statusType } = classifyTaskStatus(raw.userStatus ?? raw.userstatus, raw.status ?? raw.activestatus);
    const courseId = String(raw.courseId || ctx.courseId || "").trim();
    const clazzId = String(raw.clazzId || raw.classId || ctx.clazzId || "").trim();
    const cpi = String(raw.cpi || ctx.cpi || "").trim();
    const fid = String(raw.fid || ctx.fid || "").trim();

    if (activeType === 77) {
      const contentObj = safeJsonParse(raw.content) || {};
      const sourceConfig = safeJsonParse(contentObj.sourceConfig) || {};
      const stuUrl = cleanText(raw.stuUrl || contentObj.stuUrl || "");
      const qp = parseQueryParams(stuUrl);
      const publishRelationUuid = String(
        sourceConfig.publishRelationUuid || qp.publishRelationUuid || raw.publishRelationUuid || ""
      ).trim();
      const publishUuid = String(qp.publishUuid || raw.publishUuid || "").trim();
      const effCourseId = String(sourceConfig.courseId || qp.courseid || courseId || "").trim();
      const effClazzId = String(sourceConfig.clazzId || qp.clazzid || clazzId || "").trim();
      const effCpi = String(qp.cpi || cpi || "").trim();
      const fallbackUrl =
        publishRelationUuid && effCourseId && effClazzId
          ? `https://mooc2-ans.chaoxing.com/mooc2-ans-vue/aiPracticeUploadWork?courseid=${encodeURIComponent(effCourseId)}&clazzid=${encodeURIComponent(effClazzId)}&cpi=${encodeURIComponent(effCpi)}&publishRelationUuid=${encodeURIComponent(publishRelationUuid)}`
          : "";

      return {
        index: 0,
        sourceType: "aiPractice",
        sourceLabel: "AI实践",
        activeType: 77,
        activeId,
        workId: `ai_${activeId || publishRelationUuid || sanitizeFilename(title, 20)}`,
        answerId: publishRelationUuid || publishUuid || "",
        publishRelationUuid,
        publishUuid,
        courseId: effCourseId,
        clazzId: effClazzId,
        cpi: effCpi,
        fid,
        title,
        status,
        statusType,
        url: stuUrl || fallbackUrl,
        altViewUrl: fallbackUrl
      };
    }

    // activeType === 42: 随堂练习 / 测验
    if (!activeId) return null;
    const quizUrl = `https://mobilelearn.chaoxing.com/page/quiz/stu/quizStudentQuestion?activeId=${encodeURIComponent(activeId)}&classId=${encodeURIComponent(clazzId)}&fid=${encodeURIComponent(fid)}&courseId=${encodeURIComponent(courseId)}&returnType=0&viewType=2&timetable=0`;
    return {
      index: 0,
      sourceType: "quiz",
      sourceLabel: "随堂练习",
      activeType: 42,
      activeId,
      workId: `quiz_${activeId}`,
      answerId: activeId,
      courseId,
      clazzId,
      cpi,
      fid,
      title,
      status,
      statusType,
      url: quizUrl,
      altViewUrl: ""
    };
  }

  function parseTaskActiveListJson(json, ctx = {}) {
    const list = (json && json.data && Array.isArray(json.data.activeList) ? json.data.activeList : []) || [];
    const items = [];
    const seen = new Set();
    for (const raw of list) {
      const built = buildTaskItemFromRaw(raw, ctx);
      if (!built) continue;
      const k = `${built.sourceType}_${built.activeId || built.publishRelationUuid || built.title}`;
      if (seen.has(k)) continue;
      seen.add(k);
      built.index = items.length;
      items.push(built);
    }
    return { items };
  }

  function parseTaskActiveListDocument(doc, baseUrl, ctx = {}) {
    const qp = parseQueryParams(baseUrl || "");
    const mergedCtx = {
      courseId: ctx.courseId || qp.courseid || qp.courseId || "",
      clazzId: ctx.clazzId || qp.clazzid || qp.classId || "",
      cpi: ctx.cpi || qp.cpi || "",
      fid: ctx.fid || qp.fid || ""
    };
    const items = [];
    const seen = new Set();
    doc.querySelectorAll("li[activetype='77'], li[activetype='42']").forEach((li) => {
      const activeType = Number(li.getAttribute("activetype") || 0);
      const activeId = li.getAttribute("activeid") || "";
      const titleEl = li.querySelector(".right-content p, p.overHidden2");
      const aiIcon = li.querySelector("[data-stuurl]");
      const built = buildTaskItemFromRaw(
        {
          activeType,
          id: activeId,
          nameOne: titleEl ? titleEl.textContent : "",
          status: li.getAttribute("activestatus"),
          userStatus: li.getAttribute("userstatus"),
          content: li.getAttribute("content") || "",
          stuUrl: aiIcon ? aiIcon.getAttribute("data-stuurl") : ""
        },
        mergedCtx
      );
      if (!built) return;
      const k = `${built.sourceType}_${built.activeId || built.publishRelationUuid || built.title}`;
      if (seen.has(k)) return;
      seen.add(k);
      built.index = items.length;
      items.push(built);
    });
    return { items };
  }

  function pickBestAiPracticeRecordUuid(data) {
    if (!data || typeof data !== "object") return "";
    const hasFiles = (Array.isArray(data.files) && data.files.length > 0) || Boolean(data.fileObjectId);
    const hasEval = Boolean(data.evaluateResult && typeof data.evaluateResult === "object");
    const records = Array.isArray(data.answerRecords) ? data.answerRecords.filter((r) => r && r.recordUuid) : [];
    if (!records.length) return "";
    if (hasFiles && (hasEval || !data.answerRecords.some((r) => Number(r.status) === 2))) return "";

    const targetScore = data.answerScore != null && data.answerScore !== "" ? Number(data.answerScore) : null;
    const scoreOf = (r) => (r.score != null && r.score !== "" && !Number.isNaN(Number(r.score)) ? Number(r.score) : -1);
    const timeOf = (r) => {
      if (typeof r.submitTime === "number") return r.submitTime;
      const n = Number(r.submitTime || r.count || 0);
      return Number.isNaN(n) ? 0 : n;
    };

    const sorted = [...records].sort((a, b) => {
      if (targetScore !== null) {
        const aMatch = scoreOf(a) === targetScore ? 1 : 0;
        const bMatch = scoreOf(b) === targetScore ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
      }
      const aDone = Number(a.status) === 2 ? 1 : 0;
      const bDone = Number(b.status) === 2 ? 1 : 0;
      if (aDone !== bDone) return bDone - aDone;
      const sDiff = scoreOf(b) - scoreOf(a);
      if (sDiff !== 0) return sDiff;
      return timeOf(b) - timeOf(a);
    });
    const best = sorted[0];
    if (!best || !best.recordUuid || best.recordUuid === data.recordUuid) return "";
    return String(best.recordUuid);
  }

  function parseHtmlFragmentSafe(htmlStr, baseUrl, outImages, opts = {}) {
    const raw = String(htmlStr || "").trim();
    if (!raw) return { html: "", rich: [], text: "" };
    if (typeof DOMParser !== "undefined") {
      try {
        const doc = new DOMParser().parseFromString(`<div>${raw}</div>`, "text/html");
        const container = doc.body.firstElementChild || doc.body;
        const rich = extractRichParts(container, baseUrl);
        let html = sanitizeRichNodeToHtml(container, baseUrl, outImages || null);
        if (opts && opts.inlineMode && html) {
          // Unwrap single/multiple <p> or <div> wrappers in choice options so "A. <text>" stays on one clean line
          const wrapDoc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
          const wrapRoot = wrapDoc.body.firstElementChild || wrapDoc.body;
          wrapRoot.querySelectorAll("img.cx-r-photo").forEach((img) => {
            img.setAttribute("class", "cx-r-formula");
          });
          // Replace block <p>/<div> wrappers with inline spans separated by space (or <br> only if multi-paragraph)
          const blocks = Array.from(wrapRoot.children);
          if (blocks.length > 0 && blocks.every((b) => b.tagName === "P" || b.tagName === "DIV")) {
            html = blocks
              .map((b) => (b.innerHTML || "").trim())
              .filter(Boolean)
              .join(" ");
          } else {
            html = (wrapRoot.innerHTML || "").trim();
          }
        }
        const text = richPartsToPlainText(rich) || cleanText(container.textContent || "");
        return { html, rich, text };
      } catch (e) {}
    }
    const text = cleanText(raw);
    return { html: opts && opts.inlineMode ? escapeHtml(text) : `<p>${escapeHtml(text)}</p>`, rich: text ? [{ type: "text", text }] : [], text };
  }

  function isLikelyImageAttachment(file) {
    if (!file || typeof file !== "object") return false;
    const ft = String(file.fileType || file.type || "").toLowerCase().replace(/^\./, "");
    if (["png", "jpg", "jpeg", "webp", "gif", "bmp", "image"].includes(ft)) return true;
    const name = String(file.name || file.fileName || "").toLowerCase();
    if (/\.(png|jpe?g|webp|gif|bmp)$/.test(name)) return true;
    const preview = String(file.panPreviewUrl || file.url || "");
    if (/[?&]type=1(?:&|$)/i.test(preview) || /\/star[34]\//i.test(preview)) return true;
    return false;
  }

  function parseAiPracticeJson(json, meta = {}) {
    const data = (json && json.data && typeof json.data === "object" ? json.data : json) || {};
    const baseOrigin = "https://mooc2-ans.chaoxing.com/";
    const title = cleanText(data.title || meta.fallbackTitle || "AI实践作业");
    const workKey = meta.workKey || `ai_${data.publishRelationUuid || sanitizeFilename(title, 24)}`;

    let score = "";
    if (data.recordScore != null && String(data.recordScore).trim() !== "") {
      score = `${String(data.recordScore).trim()}分`;
    } else if (data.answerScore != null && String(data.answerScore).trim() !== "") {
      score = `${Number(data.answerScore)}分`;
    } else if (data.evaluateResult && data.evaluateResult.totalScore != null && String(data.evaluateResult.totalScore).trim() !== "") {
      score = `${String(data.evaluateResult.totalScore).trim()}分`;
    }

    const metaParts = ["AI实践"];
    if (data.answerCount != null) metaParts.push(`作答次数：${data.answerCount}`);
    const metaText = metaParts.join(" · ");

    // 1. Question stem (requirement text + requirementFiles images/attachments)
    const stemImages = [];
    const stemHtmlParts = [];
    const stemRichParts = [];
    const reqRaw = String(data.requirement || "").trim();
    if (reqRaw) {
      if (/<[a-z][\s\S]*>/i.test(reqRaw)) {
        const parsed = parseHtmlFragmentSafe(reqRaw, baseOrigin, stemImages);
        if (parsed.html) stemHtmlParts.push(parsed.html);
        if (parsed.rich.length) stemRichParts.push(...parsed.rich, { type: "break" });
      } else {
        reqRaw.split(/\r?\n+/).forEach((line) => {
          const t = cleanText(line);
          if (!t) return;
          stemHtmlParts.push(`<p>${escapeHtml(t)}</p>`);
          stemRichParts.push({ type: "text", text: t }, { type: "break" });
        });
      }
    }

    const reqFiles = Array.isArray(data.requirementFiles) ? data.requirementFiles : [];
    for (const f of reqFiles) {
      if (!f || typeof f !== "object") continue;
      const objId = String(f.fileObjectId || f.objectId || "").trim();
      const fname = cleanText(f.name || f.fileName || "题目附图");
      const previewUrl = resolveAbsoluteUrl(f.panPreviewUrl || f.url || "", baseOrigin);
      const starUrl = objId ? `https://p.ananas.chaoxing.com/star3/origin/${encodeURIComponent(objId)}` : "";

      if (isLikelyImageAttachment(f) && (previewUrl || starUrl)) {
        const originalUrl = previewUrl || starUrl;
        const fallbackUrl = previewUrl && starUrl && previewUrl !== starUrl ? starUrl : "";
        const info = {
          originalUrl,
          thumbUrl: originalUrl,
          fallbackUrl,
          isFormula: false,
          alt: fname,
          displayWidth: 0,
          displayHeight: 0
        };
        if (!stemImages.some((x) => x.originalUrl === info.originalUrl)) stemImages.push(info);
        stemHtmlParts.push(
          `<img class="cx-r-photo" src="${escapeHtml(originalUrl)}" data-cx-orig="${escapeHtml(originalUrl)}"${fallbackUrl ? ` data-cx-fallback="${escapeHtml(fallbackUrl)}"` : ""} alt="${escapeHtml(fname)}" />`
        );
        stemRichParts.push({ type: "image", url: originalUrl, fallbackUrl, isFormula: false, displayWidth: 0, alt: fname }, { type: "break" });
      } else if (fname) {
        const note = `[题目附件：${fname}]`;
        stemHtmlParts.push(`<p style="color:#475569;font-size:13.5px">${escapeHtml(note)}</p>`);
        stemRichParts.push({ type: "text", text: note }, { type: "break" });
      }
    }

    if (!stemHtmlParts.length && title) {
      stemHtmlParts.push(`<p>${escapeHtml(title)}</p>`);
      stemRichParts.push({ type: "text", text: title });
    }
    const stemRich = normalizeRichParts(stemRichParts);
    const stemHtml = stemHtmlParts.join("");
    const stemText = richPartsToPlainText(stemRich) || title;

    // 2. Student Uploaded Files & Text Answer
    const studentImages = [];
    const studentHtmlParts = [];
    const studentRichParts = [];
    const rawTextAns = String(data.answerContent || data.textAnswer || data.studentAnswer || "").trim();
    if (rawTextAns) {
      const parsed = parseHtmlFragmentSafe(rawTextAns, baseOrigin, studentImages);
      if (parsed.html) studentHtmlParts.push(parsed.html);
      if (parsed.rich.length) studentRichParts.push(...parsed.rich, { type: "break" });
    }

    const stuFileCandidates = [];
    if (Array.isArray(data.files)) stuFileCandidates.push(...data.files);
    if (data.fileObjectId) {
      stuFileCandidates.push({
        fileName: data.fileName || "image.jpg",
        fileObjectId: data.fileObjectId,
        fileType: data.fileType || "jpg"
      });
    }
    const seenStuObj = new Set();
    for (const f of stuFileCandidates) {
      if (!f || typeof f !== "object") continue;
      const objId = String(f.fileObjectId || f.objectId || "").trim();
      const fname = cleanText(f.fileName || f.name || "我的作业");
      const dedupeId = objId || f.url || f.panPreviewUrl || fname;
      if (!dedupeId || seenStuObj.has(dedupeId)) continue;
      seenStuObj.add(dedupeId);

      const starUrl = objId ? `https://p.ananas.chaoxing.com/star3/origin/${encodeURIComponent(objId)}` : "";
      const screenUrl = objId
        ? `https://mooc2-ans.chaoxing.com/mooc2-ans/screen/file?objectid=${encodeURIComponent(objId)}&fn=${encodeURIComponent(fname || "image.jpg")}&type=1`
        : resolveAbsoluteUrl(f.panPreviewUrl || f.url || "", baseOrigin);

      if (isLikelyImageAttachment(f) && (starUrl || screenUrl)) {
        const originalUrl = starUrl || screenUrl;
        const fallbackUrl = starUrl && screenUrl && starUrl !== screenUrl ? screenUrl : "";
        const info = {
          originalUrl,
          thumbUrl: originalUrl,
          fallbackUrl,
          isFormula: false,
          alt: fname,
          displayWidth: 0,
          displayHeight: 0
        };
        if (!studentImages.some((x) => x.originalUrl === info.originalUrl)) studentImages.push(info);
        studentHtmlParts.push(
          `<img class="cx-r-photo" src="${escapeHtml(originalUrl)}" data-cx-orig="${escapeHtml(originalUrl)}"${fallbackUrl ? ` data-cx-fallback="${escapeHtml(fallbackUrl)}"` : ""} alt="${escapeHtml(fname)}" />`
        );
        studentRichParts.push({ type: "image", url: originalUrl, fallbackUrl, isFormula: false, displayWidth: 0, alt: fname }, { type: "break" });
      } else if (fname) {
        const note = `[已提交文件：${fname}]`;
        studentHtmlParts.push(`<p>${escapeHtml(note)}</p>`);
        studentRichParts.push({ type: "text", text: note }, { type: "break" });
      }
    }

    const studentRich = normalizeRichParts(studentRichParts);
    const studentHtml = studentHtmlParts.join("");
    const studentText = richPartsToPlainText(studentRich);

    // 3. AI Evaluation & Teacher Feedback (mapped into teacher / explanation)
    const teacherHtmlParts = [];
    const teacherRichParts = [];
    const pushTeacherLine = (label, body) => {
      const b = cleanText(body);
      if (!b) return;
      if (label) {
        teacherHtmlParts.push(`<p><b>${escapeHtml(label)}：</b>${escapeHtml(b)}</p>`);
        teacherRichParts.push({ type: "text", text: `${label}：${b}` }, { type: "break" });
      } else {
        teacherHtmlParts.push(`<p>${escapeHtml(b)}</p>`);
        teacherRichParts.push({ type: "text", text: b }, { type: "break" });
      }
    };

    if (data.teacherComment) pushTeacherLine("教师批语", data.teacherComment);
    const ev = data.evaluateResult && typeof data.evaluateResult === "object" ? data.evaluateResult : null;
    if (ev) {
      if (ev.summary) pushTeacherLine("AI 总体评价", ev.summary);
      if (Array.isArray(ev.points) && ev.points.length) {
        ev.points.forEach((pt) => {
          if (!pt) return;
          const ptTitle = `${cleanText(pt.name || "评分项")}${pt.score != null ? `（${pt.score}分）` : ""}`;
          pushTeacherLine(ptTitle, pt.desc || pt.comment || "");
        });
      }
      if (ev.analysis && typeof ev.analysis === "object") {
        if (ev.analysis.advantage) pushTeacherLine("亮点与优势", ev.analysis.advantage);
        if (ev.analysis.disadvantage || ev.analysis.shortcoming) {
          pushTeacherLine("待改进点", ev.analysis.disadvantage || ev.analysis.shortcoming);
        }
      }
      if (Array.isArray(ev.suggestions) && ev.suggestions.length) {
        pushTeacherLine("改进建议", ev.suggestions.map((s) => cleanText(typeof s === "string" ? s : s?.desc || s?.content || "")).filter(Boolean).join("；"));
      }
    }
    const teacherRich = normalizeRichParts(teacherRichParts);
    const teacherHtml = teacherHtmlParts.join("");
    const teacherText = richPartsToPlainText(teacherRich);

    const q = {
      id: `${workKey}_q1`,
      workKey,
      workTitle: title,
      qIndex: 1,
      qId: String(data.publishRelationUuid || "1"),
      qType: "(AI实践)",
      qScore: score,
      isWrong: false,
      stemHtml,
      stemRich,
      stemText,
      stemImages,
      options: [],
      subQuestions: [],
      studentHtml,
      studentRich,
      studentText,
      studentImages,
      answerHtml: "",
      answerRich: [],
      answerText: "",
      answerImages: [],
      explanationHtml: "",
      explanationText: "",
      teacherHtml,
      teacherRich,
      teacherText,
      teacherImages: [],
      hasQuestion: Boolean(stemHtml || stemText || stemImages.length),
      hasStudent: Boolean(studentImages.length || (studentText && !/^未作答$|^无$/.test(studentText))),
      hasAnswer: false,
      hasTeacher: Boolean(teacherHtml || teacherText)
    };

    return {
      redirectUrl: "",
      workKey,
      title,
      score,
      meta: metaText,
      url: meta.url || "",
      sourceType: "aiPractice",
      questions: [q]
    };
  }

  function parseQuizAnswerResultJson(json, meta = {}) {
    const rawData = json && json.data != null ? json.data : json;
    const isArrData = Array.isArray(rawData);
    const data = (!isArrData && rawData && typeof rawData === "object" ? rawData : {}) || {};
    const active = (data.active && typeof data.active === "object" ? data.active : {}) || {};
    const baseOrigin = "https://mobilelearn.chaoxing.com/";
    const title = cleanText(active.name || meta.fallbackTitle || "随堂练习");
    const workKey = meta.workKey || `quiz_${active.id || sanitizeFilename(title, 24)}`;
    const rawList = isArrData
      ? rawData.filter((x) => x && typeof x === "object")
      : Array.isArray(data.questionList)
      ? data.questionList.filter((x) => x && typeof x === "object")
      : [];
    // Respect Chaoxing's numeric sequence order (often 0-indexed: 0, 1, 2...) while guaranteeing unique 1-based qIndex!
    const qList = rawList
      .map((item, origIdx) => ({ item, origIdx, seq: item.sequence != null && item.sequence !== "" && !Number.isNaN(Number(item.sequence)) ? Number(item.sequence) : origIdx }))
      .sort((a, b) => (a.seq !== b.seq ? a.seq - b.seq : a.origIdx - b.origIdx))
      .map((x) => x.item);

    const TYPE_MAP = {
      0: "(单选题)",
      1: "(多选题)",
      2: "(填空题)",
      3: "(判断题)",
      4: "(简答题)",
      5: "(名词解释)",
      6: "(论述题)",
      7: "(计算题)",
      11: "(连线题)",
      14: "(完形填空)",
      15: "(阅读理解)"
    };

    let earnedScore = 0;
    let totalIntegral = 0;
    const questions = [];

    qList.forEach((rawQ, idx) => {
      const qIndex = idx + 1;
      const qTypeNum = Number(rawQ.type);
      const qType = TYPE_MAP[qTypeNum] || "(随堂练习)";
      const integral = rawQ.integral != null && !Number.isNaN(Number(rawQ.integral)) ? Number(rawQ.integral) : 0;
      const qGot = rawQ.score != null && !Number.isNaN(Number(rawQ.score)) ? Number(rawQ.score) : null;
      if (integral > 0) totalIntegral += integral;
      if (qGot !== null) earnedScore += qGot;
      const qScore = qGot !== null ? `${qGot}${integral ? `/${integral}` : ""}分` : integral ? `${integral}分` : "";

      // 1. Stem + Options
      const stemImages = [];
      const parsedStem = parseHtmlFragmentSafe(rawQ.content != null ? rawQ.content : (rawQ.title || ""), baseOrigin, stemImages);
      const rawOpts = Array.isArray(rawQ.answer)
        ? rawQ.answer
        : Array.isArray(safeJsonParse(rawQ.options))
        ? safeJsonParse(rawQ.options)
        : Array.isArray(safeJsonParse(rawQ.content))
        ? safeJsonParse(rawQ.content)
        : [];
      const options = [];
      const optHtmlItems = [];
      for (const o of rawOpts) {
        if (!o || typeof o !== "object") continue;
        const letter = cleanText(o.name || o.label || "").replace(/[.、:：]$/, "");
        const optParsed = parseHtmlFragmentSafe(o.content || o.text || "", baseOrigin, stemImages, { inlineMode: true });
        if (!letter && !optParsed.text && !optParsed.html) continue;
        options.push({ letter: letter || "", text: optParsed.text, content: optParsed.rich, rich: optParsed.rich });
        optHtmlItems.push(`<li>${letter ? `<b>${escapeHtml(letter)}.</b> ` : ""}${optParsed.html || escapeHtml(optParsed.text)}</li>`);
      }

      const stemHtml = `${parsedStem.html || `<p>${escapeHtml(parsedStem.text || `第 ${qIndex} 题`)}</p>`}${
        optHtmlItems.length ? `<ul class="cx-r-options">${optHtmlItems.join("")}</ul>` : ""
      }`;
      const stemRich = parsedStem.rich;
      const stemText = parsedStem.text || `第 ${qIndex} 题`;

      // 2. Student Answer (choice, judge, fill-in, or short-answer with photos)
      const studentImages = [];
      const studentHtmlParts = [];
      const studentRichParts = [];
      const pa = rawQ.personAnswer;
      let rawStuStr = "";
      if (typeof pa === "string") {
        rawStuStr = pa;
      } else if (pa && typeof pa === "object") {
        if (pa.myoption != null && String(pa.myoption).trim() !== "") rawStuStr = String(pa.myoption);
        else if (pa.content != null && String(pa.content).trim() !== "") rawStuStr = String(pa.content);
        else if (Array.isArray(pa.answer)) {
          rawStuStr = pa.answer.map((x) => (typeof x === "string" ? x : x?.content || x?.name || "")).filter(Boolean).join("；");
        }
        if (Array.isArray(pa.imgs)) {
          pa.imgs.forEach((u) => {
            const resolved = upgradeChaoxingOriginalUrl(resolveAbsoluteUrl(typeof u === "string" ? u : u?.url || "", baseOrigin));
            if (resolved && !studentImages.some((x) => x.originalUrl === resolved)) {
              studentImages.push({ originalUrl: resolved, thumbUrl: resolved, fallbackUrl: "", isFormula: false, alt: "", displayWidth: 0, displayHeight: 0 });
              studentHtmlParts.push(`<img class="cx-r-photo" src="${escapeHtml(resolved)}" alt="我的作答" />`);
              studentRichParts.push({ type: "image", url: resolved, fallbackUrl: "", isFormula: false, displayWidth: 0, alt: "" }, { type: "break" });
            }
          });
        }
      }
      if (!rawStuStr && rawQ.studentAnswer != null) {
        rawStuStr = typeof rawQ.studentAnswer === "string" ? rawQ.studentAnswer : JSON.stringify(rawQ.studentAnswer);
      }
      if (!rawStuStr && rawQ.userAnswer != null) {
        rawStuStr = typeof rawQ.userAnswer === "string" ? rawQ.userAnswer : JSON.stringify(rawQ.userAnswer);
      }
      if (qTypeNum === 3 && /^(?:1|true)$/i.test(cleanText(rawStuStr))) rawStuStr = "对";
      else if (qTypeNum === 3 && /^(?:0|false)$/i.test(cleanText(rawStuStr))) rawStuStr = "错";

      if (rawStuStr && rawStuStr.trim()) {
        if (/<[a-z][\s\S]*>/i.test(rawStuStr)) {
          const parsedStu = parseHtmlFragmentSafe(rawStuStr, baseOrigin, studentImages);
          if (parsedStu.html) studentHtmlParts.unshift(parsedStu.html);
          if (parsedStu.rich.length) studentRichParts.unshift(...parsedStu.rich, { type: "break" });
        } else {
          const t = cleanText(rawStuStr);
          if (t) {
            studentHtmlParts.unshift(`<p>${escapeHtml(t)}</p>`);
            studentRichParts.unshift({ type: "text", text: t }, { type: "break" });
          }
        }
      }
      const studentRich = normalizeRichParts(studentRichParts);
      const studentHtml = studentHtmlParts.join("");
      const studentText = richPartsToPlainText(studentRich);

      // 3. Reference Answer
      const answerImages = [];
      let rawAns = rawQ.rightAnswer != null ? String(rawQ.rightAnswer).trim() : "";
      if (qTypeNum === 3 && /^(?:1|true)$/i.test(rawAns)) rawAns = "对";
      else if (qTypeNum === 3 && /^(?:0|false)$/i.test(rawAns)) rawAns = "错";
      const parsedAns = parseHtmlFragmentSafe(rawAns, baseOrigin, answerImages);
      const answerHtml = parsedAns.html;
      const answerRich = parsedAns.rich;
      const answerText = parsedAns.text;

      // 4. Explanation
      const parsedExpl = parseHtmlFragmentSafe(rawQ.answerAnalysis || "", baseOrigin, null);
      const isWrong = rawQ.isTrue === 0 || rawQ.isTrue === false || rawQ.answerResult === 0 || rawQ.answerResult === false;

      questions.push({
        id: `${workKey}_q${qIndex}`,
        workKey,
        workTitle: title,
        qIndex,
        qId: String(rawQ.id || qIndex),
        qType,
        qScore,
        isWrong,
        stemHtml,
        stemRich,
        stemText,
        stemImages,
        options,
        subQuestions: [],
        studentHtml,
        studentRich,
        studentText,
        studentImages,
        answerHtml,
        answerRich,
        answerText,
        answerImages,
        explanationHtml: parsedExpl.html,
        explanationText: parsedExpl.text,
        teacherHtml: "",
        teacherRich: [],
        teacherText: "",
        teacherImages: [],
        hasQuestion: Boolean(stemHtml || stemText || stemImages.length),
        hasStudent: Boolean(studentImages.length || (studentText && !/^未作答$|^无$/.test(studentText))),
        hasAnswer: Boolean(answerHtml || answerText || answerImages.length),
        hasTeacher: Boolean(parsedExpl.html || parsedExpl.text)
      });
    });

    const scoreStr = totalIntegral > 0 ? `${earnedScore}/${totalIntegral}分` : earnedScore > 0 ? `${earnedScore}分` : "";
    const metaParts = ["随堂练习", `共 ${questions.length} 题`];
    if (active.starttimeStr) metaParts.push(cleanText(active.starttimeStr));

    return {
      redirectUrl: "",
      workKey,
      title,
      score: scoreStr,
      meta: metaParts.join(" · "),
      url: meta.url || "",
      sourceType: "quiz",
      questions
    };
  }

  function parseChineseTokenToInt(token) {
    const s = String(token || "").trim();
    if (!s) return null;
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    const map = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
    if (s === "十") return 10;
    let total = 0;
    let cur = 0;
    let matchedAny = false;
    for (const ch of s) {
      if (ch === "百") {
        total += (cur || 1) * 100;
        cur = 0;
        matchedAny = true;
      } else if (ch === "十") {
        total += (cur || 1) * 10;
        cur = 0;
        matchedAny = true;
      } else if (Object.prototype.hasOwnProperty.call(map, ch)) {
        cur = map[ch];
        matchedAny = true;
      }
    }
    return matchedAny ? total + cur : null;
  }

  function parseChineseOrArabicNum(str) {
    const s = String(str || "");
    // Priority 1: explicit ordinal like "第六次作业（2.5...）" or "作业七" / "HW3"
    const ord1 = s.match(/第\s*([零一二两三四五六七八九十百\d]+)\s*[次讲章节单元回套期轮课篇]/);
    if (ord1) {
      const n = parseChineseTokenToInt(ord1[1]);
      if (n !== null) return n;
    }
    const ord2 = s.match(/(?:作业|实验|测试|测验|练习|任务|Homework|HW)\s*([零一二两三四五六七八九十百\d]+)/i);
    if (ord2) {
      const n = parseChineseTokenToInt(ord2[1]);
      if (n !== null) return n;
    }
    const ar = s.match(/(\d+)/);
    if (ar) return parseInt(ar[1], 10);
    const cnMatch = s.match(/[零一二两三四五六七八九十百]+/);
    if (cnMatch) return parseChineseTokenToInt(cnMatch[0]);
    return null;
  }

  // ---- Personal Space Course List Parser (/visit/interaction & POST /mooc-ans/visit/courselistdata) ----
  function parseSpaceCourseListDocument(doc, baseUrl) {
    const items = [];
    const seen = new Set();
    const fallbackBase = baseUrl || "https://mooc1-1.chaoxing.com/visit/interaction";

    doc.querySelectorAll("ul#courseList > li.course, ul.course-list > li.course, li.course[courseid]").forEach((li) => {
      const linkEl = li.querySelector(".course-info h3 a[href], .course-cover a[href], a[href*='stucoursemiddle'], a[href*='mycourse/stu']");
      const rawHref = linkEl ? linkEl.getAttribute("href") : "";
      const resolvedUrl = resolveAbsoluteUrl(rawHref, fallbackBase);
      const qp = parseQueryParams(resolvedUrl);

      const courseId = String(li.getAttribute("courseid") || qp.courseid || qp.courseId || "").trim();
      const clazzId = String(li.getAttribute("clazzid") || qp.clazzid || qp.classId || "").trim();
      const cpi = String(li.getAttribute("personid") || qp.cpi || "").trim();
      if (!courseId && !resolvedUrl) return;

      const dedupeKey = `${courseId}_${clazzId || resolvedUrl}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      const nameEl = li.querySelector(".course-name, h3 a span, h3 a");
      const title =
        cleanText((nameEl && (nameEl.getAttribute("title") || nameEl.textContent)) || "") || `课程 ${courseId}`;
      const teacherEl = li.querySelector("p.line2:not(.margint10)");
      const teacher = cleanText(
        (teacherEl && (teacherEl.getAttribute("title") || teacherEl.textContent)) || ""
      );
      const coverEl = li.querySelector(".course-cover img");
      const coverUrl = resolveAbsoluteUrl(coverEl ? coverEl.getAttribute("src") : "", fallbackBase);
      const isEnded = Boolean(li.querySelector(".not-open-tip")) || /课程已结束|已结课/.test(li.textContent || "");

      const finalUrl =
        resolvedUrl ||
        `https://mooc1-1.chaoxing.com/mooc-ans/visit/stucoursemiddle?courseid=${encodeURIComponent(courseId)}&clazzid=${encodeURIComponent(clazzId)}&vc=1&cpi=${encodeURIComponent(cpi)}&ismooc2=1&v=2`;

      items.push({
        courseKey: `${courseId}_${clazzId}`,
        courseId,
        clazzId,
        cpi,
        title,
        teacher,
        coverUrl,
        isEnded,
        url: finalUrl
      });
    });

    const folders = [];
    doc.querySelectorAll("ul#fileList > li, li.file-item[fileid]").forEach((li) => {
      const folderId = String(li.getAttribute("fileid") || li.getAttribute("data-id") || "").trim();
      const name = cleanText(li.textContent || "");
      if (folderId && folderId !== "0") folders.push({ folderId, name });
    });

    return { items, folders };
  }

  // ---- Course Page Hidden Inputs & Navigation URLs Parser (works on live DOM OR fetched HTML!) ----
  function parseCourseContextFromDocument(doc, baseUrl) {
    const getVal = (id) => {
      if (!doc || typeof doc.querySelector !== "function") return "";
      const el = doc.getElementById?.(id) || doc.querySelector(`#${id}, input[name="${id}"]`);
      return el && el.value != null ? String(el.value).trim() : String(el?.getAttribute?.("value") || "").trim();
    };
    const qp = parseQueryParams(baseUrl || "");
    const workNav = doc.querySelector('li[dataname="zy"] a[data-url], li[dataname="zy"] a[data], a[dataname="zy"][data]');
    const taskNav = doc.querySelector('li[dataname="hd"] a[data-url], li[dataname="hd"] a[data], a[dataname="hd"][data]');
    const examNav = doc.querySelector('li[dataname="ks"] a[data-url], li[dataname="ks"] a[data], a[dataname="ks"][data]');
    const navHref = (el, fallback) => {
      const raw = el ? (el.getAttribute("data-url") || el.getAttribute("data") || "") : "";
      return resolveAbsoluteUrl(raw, baseUrl || "https://mooc1.chaoxing.com/") || fallback;
    };

    let courseTitle = "";
    for (const sel of [".nav_side .classDl > dd.textHidden.colorDeep", ".nav_side .classDl dd[title]", ".classDl dd", ".courseName", ".top-back h2"]) {
      const el = doc.querySelector(sel);
      if (el) {
        const t = cleanText(el.getAttribute("title") || el.textContent || "");
        if (t && t.length >= 2 && t !== "作业详情") { courseTitle = t; break; }
      }
    }

    return {
      courseTitle,
      courseId: getVal("courseid") || qp.courseid || qp.courseId || "",
      clazzId: getVal("clazzid") || qp.clazzid || qp.classId || "",
      cpi: getVal("cpi") || qp.cpi || "",
      ut: getVal("heardUt") || qp.ut || "s",
      fid: getVal("fid") || qp.fid || "",
      enc: getVal("enc") || qp.enc || "",
      enc2: getVal("enc2") || qp.enc2 || "",
      userId: getVal("userId") || qp.userId || "",
      openc: getVal("openc") || qp.openc || "",
      workEnc: getVal("workEnc") || "",
      examEnc: getVal("examEnc") || "",
      t: getVal("t") || qp.t || String(Date.now()),
      workListBaseUrl: navHref(workNav, "https://mooc1.chaoxing.com/mooc2/work/list"),
      taskListBaseUrl: navHref(taskNav, "https://mobilelearn.chaoxing.com/page/active/stuActiveList"),
      examListBaseUrl: navHref(examNav, "https://mooc1.chaoxing.com/exam-ans/mooc2/exam/exam-list")
    };
  }

  // ---- Exam List Parser (/exam-ans/mooc2/exam/exam-list) ----
  function parseExamListDocument(doc, baseUrl, ctx = {}) {
    const getInput = (id) => {
      const el = doc.getElementById?.(id) || doc.querySelector(`#${id}, input[name="${id}"]`);
      return el ? String(el.value || el.getAttribute("value") || "").trim() : "";
    };
    const qp = parseQueryParams(baseUrl || "");
    const courseId = getInput("courseId") || getInput("courseid") || ctx.courseId || qp.courseid || qp.courseId || "";
    const classId = getInput("classId") || getInput("clazzid") || ctx.clazzId || qp.clazzid || qp.classId || "";
    const cpi = getInput("cpi") || ctx.cpi || qp.cpi || "";
    const lookBase = resolveAbsoluteUrl("/exam-ans/exam/test/look", baseUrl || "https://mooc1.chaoxing.com/exam-ans/mooc2/exam/exam-list");

    const items = [];
    const seen = new Set();
    const rows = doc.querySelectorAll(".has-content > ul > li, .task-list .has-content li, .task-list ul > li, .bottomList ul > li");

    rows.forEach((li, idx) => {
      const titleEl = li.querySelector(".right-content p.overHidden2, p.overHidden2, .right-content p:first-child");
      const title = cleanText(titleEl ? titleEl.textContent : "");
      if (!title) return;

      const statusRaw = cleanText(li.querySelector(".right-content p.status, p.status")?.textContent || "");
      const scoreRaw = cleanText(li.querySelector(".numspan")?.textContent || "").replace(/\s+/g, "");
      const { status, statusType } = classifyStatus(statusRaw || "已完成");

      // ONLY read viewExamAnswer(examId, examAnswerId) — NEVER touch goTest()!
      const viewClickEl = li.matches("[onclick*='viewExamAnswer']") ? li : li.querySelector("[onclick*='viewExamAnswer']");
      const viewOnclick = viewClickEl ? viewClickEl.getAttribute("onclick") || "" : "";
      const vm = viewOnclick.match(/viewExamAnswer\(\s*['"]?(\d+)['"]?\s*,\s*['"]?(\d+)['"]?\s*\)/i);

      if (vm) {
        const examId = vm[1];
        const examAnswerId = vm[2];
        const dedupeKey = `exam_${examId}_${examAnswerId}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);

        const qs = new URLSearchParams();
        if (courseId) qs.set("courseId", courseId);
        if (classId) qs.set("classId", classId);
        qs.set("examId", examId);
        qs.set("examAnswerId", examAnswerId);
        if (cpi) qs.set("cpi", cpi);
        const lookUrl = `${lookBase}?${qs.toString()}`;

        items.push({
          index: items.length,
          sourceType: "exam",
          sourceLabel: "考试",
          workId: `exam_${examId}`,
          answerId: examAnswerId,
          examId,
          examAnswerId,
          courseId,
          clazzId: classId,
          cpi,
          title,
          status: scoreRaw ? `${status} ${scoreRaw}` : status,
          statusType,
          scoreText: scoreRaw,
          url: lookUrl,
          lookUrl,
          viewUrl: "",
          canCheckView: true,
          extractable: true,
          unviewableReason: ""
        });
      } else {
        // Unfinished exam (goTest only) — display transparently as non-extractable, never click/fetch
        const dedupeKey = `exam_todo_${idx}_${title}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);
        items.push({
          index: items.length,
          sourceType: "exam",
          sourceLabel: "考试",
          workId: `exam_unfin_${idx + 1}`,
          answerId: "",
          examId: "",
          examAnswerId: "",
          courseId,
          clazzId: classId,
          cpi,
          title,
          status: statusRaw || "未完成",
          statusType: "todo",
          scoreText: scoreRaw,
          url: "",
          lookUrl: "",
          viewUrl: "",
          canCheckView: false,
          extractable: false,
          unviewableReason: statusRaw ? `${statusRaw}（不可提取）` : "未交卷不可提取"
        });
      }
    });

    return {
      items,
      pagination: extractPaginationInfo(doc, baseUrl),
      listUrl: baseUrl || ""
    };
  }

  // ---- Exam Look Page Parser (/exam-ans/exam/test/look) -> detects viewable vs "考后不允许查看" ----
  function parseExamLookDocument(doc, baseUrl) {
    const bodyText = cleanText(doc.body ? doc.body.textContent : "");
    let score = "";
    const sm = bodyText.match(/本次成绩[^\d]{0,8}(\d+(?:\.\d+)?)\s*分/);
    if (sm) score = `${sm[1]}分`;

    // Already directly on paper mark content page?
    if (doc.querySelector(".questionLi, .singleQuesId, #fanyaMarking")) {
      return { extractable: true, viewUrl: baseUrl || "", score, reason: "" };
    }

    const links = Array.from(doc.querySelectorAll("a[href]"));
    for (const a of links) {
      const href = a.getAttribute("href") || "";
      const txt = cleanText(a.textContent || "");
      if (
        /查看试卷|查看详情|查看答卷/.test(txt) ||
        /reVersionPaperMarkContent/i.test(href) ||
        (/\/mycourse\/transfer/i.test(href) && /reVersionPaperMarkContent/i.test(safeDecodeUri(href)))
      ) {
        const resolved = resolveAbsoluteUrl(href.replace(/&amp;/g, "&"), baseUrl || "https://mooc1.chaoxing.com/");
        if (resolved) return { extractable: true, viewUrl: resolved, score, reason: "" };
      }
    }

    let reason = "考后不允许查看";
    if (/不允许查看|不可查看|暂不支持查看/.test(bodyText)) reason = "考后不允许查看";
    else if (/批阅中|待批阅|待批改/.test(bodyText)) reason = "待批阅暂不可看";
    else if (/未公布|暂未开放/.test(bodyText)) reason = "暂未开放查看";
    return { extractable: false, viewUrl: "", score, reason };
  }

  function extractWorkSortKey(item) {
    const title = String((item && item.title) || "");
    const src = (item && item.sourceType) || "work";
    // Group 1: Homework & AI Practice (merged cleanly into 1, 2, 3, 4, 5, 6...)
    // Group 2: Exams (段考1, 第一章单元测试, 第二章单元测试...)
    // Group 3: Classroom quizzes (1.1, 1.2, ..., 4.3)
    const group = src === "quiz" ? 3 : src === "exam" ? 2 : 1;

    // Explicit ordinal first (fixes "第六次作业（2.5矩阵的初等变换）" -> 6, "第一章单元测试" -> 1!)
    const ord1 = title.match(/第\s*([零一二两三四五六七八九十百\d]+)\s*[次讲章节单元回套期轮课篇]/);
    if (ord1) {
      const n = parseChineseTokenToInt(ord1[1]);
      if (n !== null) return { group, major: n, minor: 0 };
    }
    const ord2 = title.match(/(?:作业|实验|测试|测验|段考|期中|期末|考试|任务|Homework|HW)\s*([零一二两三四五六七八九十百\d]+)/i);
    if (ord2) {
      const n = parseChineseTokenToInt(ord2[1]);
      if (n !== null) return { group, major: n, minor: 0 };
    }

    // Decimal section numbers like "1.1随堂练习", "2.6随堂练习", "4.3随堂练习"
    const dec = title.match(/(\d+)\.(\d+)/);
    if (dec) {
      return { group, major: parseInt(dec[1], 10), minor: parseInt(dec[2], 10) };
    }

    const fallback = parseChineseOrArabicNum(title);
    if (fallback !== null) {
      return { group, major: fallback, minor: 0 };
    }
    return null;
  }

  function sortWorkItemsAscending(items) {
    // Reverse each source bucket first (Chaoxing lists newest-first within 作业, 考试, and 任务),
    // keeping 作业+AI实践 -> 考试 -> 随堂练习, then bubble-sort numbered items in natural ascending order!
    const list = [...(items || [])];
    const hwBucket = list.filter((x) => (x.sourceType || "work") === "work").reverse();
    const aiBucket = list.filter((x) => x.sourceType === "aiPractice").reverse();
    const examExtractable = list.filter((x) => x.sourceType === "exam" && x.extractable !== false).reverse();
    const examLocked = list.filter((x) => x.sourceType === "exam" && x.extractable === false).reverse();
    const quizBucket = list.filter((x) => x.sourceType === "quiz").reverse();
    const otherBucket = list.filter((x) => !["work", "aiPractice", "exam", "quiz"].includes(x.sourceType || "work")).reverse();
    const ordered = [...hwBucket, ...aiBucket, ...examExtractable, ...examLocked, ...otherBucket, ...quizBucket];

    const cmpKey = (a, b) => {
      if (a.major !== b.major) return a.major - b.major;
      return a.minor - b.minor;
    };

    for (let pass = 0; pass < ordered.length; pass++) {
      let swapped = false;
      for (let i = 0; i < ordered.length - 1; i++) {
        // Keep locked exams below extractable exams
        if (ordered[i].extractable === false || ordered[i + 1].extractable === false) continue;
        const ka = extractWorkSortKey(ordered[i]);
        const kb = extractWorkSortKey(ordered[i + 1]);
        if (ka && kb && ka.group === kb.group && cmpKey(ka, kb) > 0) {
          const tmp = ordered[i];
          ordered[i] = ordered[i + 1];
          ordered[i + 1] = tmp;
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    return ordered;
  }

  const api = {
    CATEGORY_META,
    isAllowedChaoxingUrl,
    safeDecodeUri,
    sanitizeFilename,
    cleanText,
    escapeHtml,
    detectRateLimit,
    parseChineseOrArabicNum,
    extractWorkSortKey,
    sortWorkItemsAscending,
    resolveAbsoluteUrl,
    upgradeChaoxingOriginalUrl,
    isIgnoredUiImage,
    isFormulaImage,
    extractImageInfo,
    renderLatexExprToHtml,
    parseSpaceCourseListDocument,
    parseCourseContextFromDocument,
    parseWorkListDocument,
    parseWorkDetailDocument,
    parseExamListDocument,
    parseExamLookDocument,
    parseTaskActiveListJson,
    parseTaskActiveListDocument,
    pickBestAiPracticeRecordUuid,
    parseAiPracticeJson,
    parseQuizAnswerResultJson,
    buildExportFilePath,
    buildMarkdownIndex,
    buildOfflineHtmlReport
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CxPhotoParser = api;
})(typeof window !== "undefined" ? window : globalThis);
