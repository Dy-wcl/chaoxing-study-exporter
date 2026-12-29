// High-DPI Complete Question, Merged Long-Image & PDF Flow Renderer v2.1.0
// Full in-memory caching for assets, section cards, and combined question cards — zero redundant re-rendering!
(function (global) {
  const CARD_WIDTH = 880;
  const DEFAULT_SCALE = 2;
  const MAX_CANVAS_HEIGHT = 14000;
  const MAX_LONG_IMG_PX_HEIGHT = 16000;
  const MAX_ASSET_CACHE_SIZE = 400;
  const MAX_CARD_CACHE_SIZE = 250;

  const CARD_CSS = `
    .cx-rcard {
      box-sizing: border-box;
      width: ${CARD_WIDTH}px;
      background: #ffffff;
      color: #0f172a;
      font-family: "PingFang SC", "Microsoft YaHei", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 17px;
      line-height: 1.85;
      padding: 0;
      margin: 0;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow: hidden;
    }
    .cx-rcard * { box-sizing: border-box; }
    .cx-rcard p, .cx-rcard ul, .cx-rcard ol, .cx-rcard li, .cx-rcard h1, .cx-rcard h2, .cx-rcard h3, .cx-rcard h4, .cx-rcard figure, .cx-rcard blockquote {
      margin: 0;
      padding: 0;
    }
    .cx-rcard-accent { height: 5px; width: 100%; }
    .cx-rcard-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 24px 12px 24px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }
    .cx-rcard-head-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      min-width: 0;
    }
    .cx-rcard-qnum { font-size: 16px; font-weight: 700; color: #0f172a; }
    .cx-rcard-work { font-size: 13.5px; color: #64748b; font-weight: 500; }
    .cx-rcard-head-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .cx-rcard-pill {
      font-size: 12.5px;
      font-weight: 700;
      padding: 2px 10px;
      border-radius: 999px;
      color: #ffffff;
    }
    .cx-rcard-score {
      font-size: 13px;
      font-weight: 700;
      color: #15803d;
      background: #dcfce7;
      padding: 2px 10px;
      border-radius: 999px;
    }
    .cx-rcard-body {
      padding: 18px 24px 20px 24px;
      word-break: break-word;
      overflow-wrap: break-word;
    }
    .cx-rcard-body p { margin: 0 0 8px 0; }
    .cx-rcard-body p:last-child { margin-bottom: 0; }
    .cx-rcard-body div { max-width: 100%; }
    .cx-rcard-body img.cx-r-formula {
      display: inline-block;
      vertical-align: middle;
      margin: 1px 3px;
      max-width: 100%;
      height: auto;
    }
    .cx-rcard-body img.cx-r-photo {
      display: block;
      margin: 10px 0;
      max-width: 100%;
      height: auto;
      border-radius: 6px;
    }
    .cx-rcard-body img { max-width: 100%; height: auto; }
    .cx-rcard-body .cx-r-options { margin: 10px 0 0 0; padding: 0; list-style: none; }
    .cx-rcard-body .cx-r-options li {
      margin: 5px 0;
      padding: 5px 12px;
      line-height: 1.65;
      background: #f8fafc;
      border-radius: 8px;
      border: 1px solid #eef2f7;
    }
    .cx-rcard-body .cx-r-options li p,
    .cx-rcard-body .cx-r-options li div {
      display: inline;
      margin: 0;
      padding: 0;
    }
    .cx-rcard-body table { border-collapse: collapse; margin: 10px 0; max-width: 100%; }
    .cx-rcard-body td, .cx-rcard-body th { border: 1px solid #cbd5e1; padding: 6px 10px; }
    .cx-rcard-body sub, .cx-rcard-body sup { font-size: 75%; line-height: 0; }
    .cx-rcard-body mjx-container { display: inline-block; vertical-align: middle; margin: 0 2px; }
    .cx-rcard-body mjx-container svg { display: inline-block; vertical-align: middle; max-width: 100%; }
    .cx-rcard-body .cx-math {
      font-family: "Cambria Math", "Times New Roman", "STIX Two Math", Georgia, serif;
      font-size: 1.04em;
      padding: 0 2px;
      color: #0f172a;
    }
    .cx-rcard-body .cx-math-block { display: block; text-align: center; margin: 8px 0; }
    .cx-rcard-body .cx-math-rm { font-style: normal; font-family: "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 0.94em; }
    .cx-rcard-body .cx-frac {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      vertical-align: middle;
      margin: 0 3px;
      line-height: 1.15;
      font-size: 0.88em;
    }
    .cx-rcard-body .cx-frac-num { border-bottom: 1.2px solid #0f172a; padding: 0 4px 1px 4px; }
    .cx-rcard-body .cx-frac-den { padding: 1px 4px 0 4px; }
    .cx-rcard-body .cx-sqrt { border-top: 1.2px solid #0f172a; padding: 0 3px; margin-left: 1px; }
    .cx-rcard-body table.cx-mat {
      display: inline-table;
      vertical-align: middle;
      border-collapse: collapse;
      margin: 2px 5px;
      padding: 2px 5px;
    }
    .cx-rcard-body table.cx-mat td {
      border: none;
      padding: 1px 7px;
      text-align: center;
      line-height: 1.35;
    }
    .cx-rcard-body table.cx-mat-v { border-left: 1.6px solid #0f172a; border-right: 1.6px solid #0f172a; }
    .cx-rcard-body table.cx-mat-p { border-left: 1.8px solid #0f172a; border-right: 1.8px solid #0f172a; border-radius: 10px; }
    .cx-rcard-body table.cx-mat-b { border-left: 2px solid #0f172a; border-right: 2px solid #0f172a; border-radius: 2px; }
    .cx-rcard-body table.cx-mat-c { border-left: 2px solid #0f172a; }
    .cx-rcard-section-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 24px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 14px;
      font-weight: 700;
    }
    .cx-rcard-section-dot { width: 9px; height: 9px; border-radius: 99px; display: inline-block; }

    /* Course Title and Assignment Section Banners */
    .cx-banner {
      box-sizing: border-box;
      width: ${CARD_WIDTH}px;
      background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
      color: #ffffff;
      border-radius: 14px;
      padding: 24px 28px;
      font-family: "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
    }
    .cx-banner.part-q {
      background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%);
      padding: 16px 24px;
    }
    .cx-banner.part-a {
      background: linear-gradient(135deg, #15803d 0%, #16a34a 100%);
      padding: 16px 24px;
    }
    .cx-banner-title { font-size: 24px; font-weight: 800; line-height: 1.3; }
    .cx-banner.part-q .cx-banner-title,
    .cx-banner.part-a .cx-banner-title { font-size: 20px; }
    .cx-banner-sub { margin-top: 6px; font-size: 13.5px; opacity: 0.92; line-height: 1.4; }

    .cx-divider {
      box-sizing: border-box;
      width: ${CARD_WIDTH}px;
      background: #eff6ff;
      border-left: 5px solid #2563eb;
      border-radius: 10px;
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
    }
    .cx-divider.ans {
      background: #f0fdf4;
      border-left-color: #16a34a;
    }
    .cx-divider-title { font-size: 18px; font-weight: 800; color: #0f172a; }
    .cx-divider-meta { font-size: 13px; font-weight: 600; color: #2563eb; }
    .cx-divider.ans .cx-divider-meta { color: #15803d; }
  `;

  function escapeXmlText(str) {
    return String(str || "")
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bytesToBase64(bytes) {
    const CHUNK = 0x8000;
    let bin = "";
    for (let i = 0; i < bytes.length; i += CHUNK) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + CHUNK, bytes.length)));
    }
    return btoa(bin);
  }

  function base64ToUint8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function utf8ToBase64(str) {
    return bytesToBase64(new TextEncoder().encode(str));
  }

  function decodeDataUrl(dataUrl) {
    const m = String(dataUrl || "").match(/^data:(image\/[a-z0-9+.-]+);base64,(.+)$/i);
    if (!m) return null;
    const mimeType = m[1].toLowerCase();
    const rawExt = mimeType.split("/")[1] || "png";
    const ext = rawExt === "jpeg" ? "jpg" : rawExt.includes("svg") ? "svg" : rawExt;
    const bytes = base64ToUint8(m[2]);
    return { ok: true, bytes, base64: m[2], mimeType, ext, dataUrl, size: bytes.length };
  }

  function loadImageElement(src, timeoutMs = 12000) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          reject(new Error("图片加载超时"));
        }
      }, timeoutMs);
      img.onload = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(img);
        }
      };
      img.onerror = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          reject(new Error("图片解码失败"));
        }
      };
      img.src = src;
    });
  }

  function canvasToPngResult(canvas) {
    const dataUrl = canvas.toDataURL("image/png");
    if (!dataUrl || !dataUrl.startsWith("data:image/png;base64,")) {
      throw new Error("PNG 导出失败");
    }
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx < 0) throw new Error("PNG 导出失败");
    const bytes = base64ToUint8(dataUrl.slice(commaIdx + 1));
    const blob = new Blob([bytes], { type: "image/png" });
    return Promise.resolve({
      canvas,
      bytes,
      blob,
      dataUrl,
      ext: "png",
      mimeType: "image/png",
      width: canvas.width,
      height: canvas.height,
      size: bytes.length
    });
  }

  function lruGet(map, key) {
    if (!map.has(key)) return undefined;
    const val = map.get(key);
    map.delete(key);
    map.set(key, val);
    return val;
  }

  function lruSet(map, key, val, maxSize) {
    if (map.has(key)) map.delete(key);
    map.set(key, val);
    while (map.size > maxSize) {
      const oldestKey = map.keys().next().value;
      if (oldestKey === undefined) break;
      map.delete(oldestKey);
    }
  }

  function collectMathJaxDefsForSvg(domEl) {
    if (!domEl || typeof document === "undefined" || !domEl.querySelector("mjx-container svg use")) return "";
    const usedIds = new Set();
    domEl.querySelectorAll("mjx-container svg use").forEach((u) => {
      const ref = (u.getAttribute("href") || u.getAttribute("xlink:href") || "").trim();
      if (ref.startsWith("#")) usedIds.add(ref.slice(1));
    });
    if (!usedIds.size) return "";

    const ALLOWED_DEF_TAGS = new Set(["PATH", "G", "RECT", "LINE", "POLYGON", "POLYLINE", "CIRCLE", "ELLIPSE"]);
    const parts = [];
    const seen = new Set();
    document.querySelectorAll("svg defs [id]").forEach((node) => {
      const id = node.getAttribute("id") || "";
      if (!usedIds.has(id) || seen.has(id)) return;
      if (!ALLOWED_DEF_TAGS.has(String(node.tagName || "").toUpperCase())) return;
      seen.add(id);
      const clone = node.cloneNode(true);
      clone.querySelectorAll("script, foreignObject, animate, set, handler").forEach((x) => x.remove());
      clone.querySelectorAll("*").forEach((el) => {
        Array.from(el.attributes || []).forEach((attr) => {
          if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
        });
      });
      parts.push(new XMLSerializer().serializeToString(clone));
    });
    if (!parts.length) return "";
    return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none;width:0;height:0;position:absolute;"><defs>${parts.join("")}</defs></svg>`;
  }

  function createRenderer(fetchImageViaBg, mountRoot) {
    const assetCache = new Map();
    const cardCache = new Map();

    async function getAsset(originalUrl, fallbackUrl = "") {
      if (!originalUrl) return { ok: false, error: "空图片链接" };
      const cached = lruGet(assetCache, originalUrl);
      if (cached) return cached;

      let result;
      if (/^data:image\//i.test(originalUrl)) {
        result = decodeDataUrl(originalUrl) || { ok: false, error: "无效 dataUrl" };
      } else {
        const resp = await fetchImageViaBg({ originalUrl, fallbackUrl });
        if (!resp || !resp.ok || !resp.base64) {
          result = { ok: false, error: (resp && resp.error) || "图片拉取失败" };
        } else {
          const mimeType = resp.mimeType || "image/jpeg";
          const bytes = base64ToUint8(resp.base64);
          result = {
            ok: true,
            bytes,
            base64: resp.base64,
            ext: resp.ext || "jpg",
            mimeType,
            dataUrl: `data:${mimeType};base64,${resp.base64}`,
            size: bytes.length
          };
        }
      }

      if (result.ok) {
        try {
          const im = await loadImageElement(result.dataUrl, 8000);
          result.width = im.naturalWidth || im.width || 0;
          result.height = im.naturalHeight || im.height || 0;
        } catch (e) {
          result.width = 0;
          result.height = 0;
        }
        lruSet(assetCache, originalUrl, result, MAX_ASSET_CACHE_SIZE);
      }
      return result;
    }

    async function inlineImagesInElement(containerEl) {
      const imgs = Array.from(containerEl.querySelectorAll("img"));
      await Promise.all(
        imgs.map(async (img) => {
          const orig = img.getAttribute("data-cx-orig") || img.getAttribute("src") || "";
          const fb = img.getAttribute("data-cx-fallback") || "";
          const asset = await getAsset(orig, fb);
          if (asset && asset.ok && asset.dataUrl) {
            img.setAttribute("src", asset.dataUrl);
            img.removeAttribute("data-cx-orig");
            img.removeAttribute("data-cx-fallback");

            // Refine inline-formula vs block-photo classification using real decoded dimensions
            const inOption = Boolean(img.closest && img.closest(".cx-r-options"));
            const cls = img.getAttribute("class") || "";
            if (asset.width > 0 && asset.height > 0) {
              if (inOption) {
                if (asset.width > 540 || asset.height > 180) img.setAttribute("class", "cx-r-photo");
                else img.setAttribute("class", "cx-r-formula");
              } else if (cls.includes("cx-r-photo") && asset.height <= 96 && asset.width <= 460) {
                img.setAttribute("class", "cx-r-formula");
              }
            }

            if (!img.getAttribute("style") && asset.width > 0) {
              const maxW = CARD_WIDTH - 56;
              if (asset.width > maxW) {
                img.setAttribute("style", `width:${maxW}px;height:auto;`);
              } else {
                img.setAttribute("style", `width:${asset.width}px;height:auto;max-width:100%;`);
              }
            }
          } else {
            img.remove();
          }
        })
      );
    }

    async function renderDomToCanvas(domEl, scale = DEFAULT_SCALE, bgColor = "#ffffff") {
      const host = mountRoot || document.body;
      const sandbox = document.createElement("div");
      sandbox.style.cssText =
        `all:initial;display:block;position:fixed;left:-20000px;top:0;width:${CARD_WIDTH}px;visibility:hidden;pointer-events:none;z-index:-1;background:${bgColor};`;
      const styleTag = document.createElement("style");
      styleTag.textContent = CARD_CSS;
      sandbox.appendChild(styleTag);
      sandbox.appendChild(domEl);
      host.appendChild(sandbox);

      let measuredH = 60;
      try {
        const imgs = Array.from(domEl.querySelectorAll("img"));
        await Promise.all(
          imgs.map((img) =>
            img.complete && img.naturalWidth > 0
              ? Promise.resolve()
              : new Promise((res) => {
                  const t = setTimeout(res, 2500);
                  img.onload = () => { clearTimeout(t); res(); };
                  img.onerror = () => { clearTimeout(t); res(); };
                })
          )
        );
        const rect = domEl.getBoundingClientRect();
        measuredH = Math.max(44, Math.ceil(Math.max(rect.height, domEl.scrollHeight || 0)) + 10);
      } finally {
        sandbox.remove();
      }

      const mjxDefsXml = collectMathJaxDefsForSvg(domEl);
      const xhtml = new XMLSerializer()
        .serializeToString(domEl)
        .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");

      const svgXml =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${measuredH}" viewBox="0 0 ${CARD_WIDTH} ${measuredH}">` +
        `<foreignObject x="0" y="0" width="${CARD_WIDTH}" height="${measuredH}">` +
        `<div xmlns="http://www.w3.org/1999/xhtml" style="margin:0;padding:0;background:${bgColor};">` +
        `<style>${CARD_CSS}</style>` +
        mjxDefsXml +
        xhtml +
        `</div></foreignObject></svg>`;

      const svgDataUrl = `data:image/svg+xml;base64,${utf8ToBase64(svgXml)}`;
      const svgImg = await loadImageElement(svgDataUrl, 15000);

      let actualScale = scale;
      if (measuredH * actualScale > MAX_CANVAS_HEIGHT) {
        actualScale = Math.max(1, Math.floor((MAX_CANVAS_HEIGHT / measuredH) * 10) / 10);
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(CARD_WIDTH * actualScale);
      canvas.height = Math.round(measuredH * actualScale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(actualScale, actualScale);
      ctx.drawImage(svgImg, 0, 0, CARD_WIDTH, measuredH);
      return canvas;
    }

    async function fallbackRenderCanvas({ headerTitle, badgeLabel, accent, plainText, imageInfos }) {
      const W = CARD_WIDTH;
      const PAD = 26;
      const contentW = W - PAD * 2;
      const scale = 2;

      const loadedImgs = [];
      for (const info of imageInfos || []) {
        const asset = await getAsset(info.originalUrl, info.fallbackUrl);
        if (asset && asset.ok && asset.dataUrl) {
          try {
            loadedImgs.push(await loadImageElement(asset.dataUrl, 8000));
          } catch (e) {}
        }
      }

      const mctx = document.createElement("canvas").getContext("2d");
      mctx.font = '17px "Microsoft YaHei", "PingFang SC", sans-serif';
      const lines = [];
      for (const para of String(plainText || "").split(/\r?\n/)) {
        let cur = "";
        for (const ch of para) {
          if (mctx.measureText(cur + ch).width > contentW && cur) {
            lines.push(cur);
            cur = ch;
          } else cur += ch;
        }
        if (cur) lines.push(cur);
      }

      const headerH = 56;
      const lineH = 30;
      const textH = lines.length ? lines.length * lineH + 16 : 0;
      let imgsH = 0;
      const imgRects = loadedImgs.map((im) => {
        const dw = Math.min(contentW, im.naturalWidth || contentW);
        const dh = im.naturalWidth ? Math.round((im.naturalHeight * dw) / im.naturalWidth) : 200;
        imgsH += dh + 14;
        return { im, dw, dh };
      });
      const totalH = Math.max(120, headerH + PAD + textH + imgsH + PAD);
      const actualScale = totalH * scale > MAX_CANVAS_HEIGHT ? 1 : scale;

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(W * actualScale);
      canvas.height = Math.round(totalH * actualScale);
      const ctx = canvas.getContext("2d");
      ctx.scale(actualScale, actualScale);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, totalH);
      ctx.fillStyle = accent || "#2563eb";
      ctx.fillRect(0, 0, W, 5);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 5, W, headerH - 5);
      ctx.fillStyle = "#0f172a";
      ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(`${headerTitle}  [${badgeLabel}]`, PAD, 37);

      let y = headerH + PAD;
      ctx.fillStyle = "#0f172a";
      ctx.font = '17px "Microsoft YaHei", "PingFang SC", sans-serif';
      for (const ln of lines) {
        ctx.fillText(ln, PAD, y + 18);
        y += lineH;
      }
      if (lines.length) y += 10;
      for (const r of imgRects) {
        ctx.drawImage(r.im, PAD, y, r.dw, r.dh);
        y += r.dh + 14;
      }
      return canvas;
    }

    async function renderCourseBannerCanvas(title, subtitle, variant = "") {
      const key = `banner::${variant}::${title}::${subtitle}`;
      const hit = lruGet(cardCache, key);
      if (hit) return hit;
      const el = document.createElement("div");
      el.setAttribute("class", variant ? `cx-banner ${variant}` : "cx-banner");
      el.innerHTML =
        `<div class="cx-banner-title">${escapeXmlText(title || "学习通作业整合")}</div>` +
        `<div class="cx-banner-sub">${escapeXmlText(subtitle || "")}</div>`;
      const canvas = await renderDomToCanvas(el, DEFAULT_SCALE, "#ffffff");
      lruSet(cardCache, key, canvas, MAX_CARD_CACHE_SIZE);
      return canvas;
    }

    async function renderWorkDividerCanvas(idxNum, workTitle, scoreText, theme = "") {
      const key = `div::${theme}::${idxNum}::${workTitle}::${scoreText || ""}`;
      const hit = lruGet(cardCache, key);
      if (hit) return hit;
      const el = document.createElement("div");
      el.setAttribute("class", theme ? `cx-divider ${theme}` : "cx-divider");
      const prefix = idxNum ? `${String(idxNum).padStart(2, "0")} · ` : "";
      el.innerHTML =
        `<div class="cx-divider-title">${escapeXmlText(prefix + workTitle)}</div>` +
        (scoreText ? `<div class="cx-divider-meta">${escapeXmlText(scoreText)}</div>` : `<div class="cx-divider-meta"></div>`);
      const canvas = await renderDomToCanvas(el, DEFAULT_SCALE, "#ffffff");
      lruSet(cardCache, key, canvas, MAX_CARD_CACHE_SIZE);
      return canvas;
    }

    function buildSingleCardDom({ workTitle, qIndex, qType, qScore, badgeLabel, accent, bodyHtml }) {
      const card = document.createElement("div");
      card.setAttribute("class", "cx-rcard");
      card.innerHTML =
        `<div class="cx-rcard-accent" style="background:${accent}"></div>` +
        `<div class="cx-rcard-head">` +
          `<div class="cx-rcard-head-left">` +
            `<span class="cx-rcard-qnum">第 ${qIndex} 题 ${escapeXmlText(qType || "")}</span>` +
            `<span class="cx-rcard-work">${escapeXmlText(workTitle || "")}</span>` +
          `</div>` +
          `<div class="cx-rcard-head-right">` +
            (qScore ? `<span class="cx-rcard-score">${escapeXmlText(qScore)}</span>` : "") +
            `<span class="cx-rcard-pill" style="background:${accent}">${escapeXmlText(badgeLabel)}</span>` +
          `</div>` +
        `</div>` +
        `<div class="cx-rcard-body">${bodyHtml || "<div>（无内容）</div>"}</div>`;
      return card;
    }

    async function renderSectionCard(work, q, category) {
      const cacheKey = `sec::${q.id}::${category}`;
      const hit = lruGet(cardCache, cacheKey);
      if (hit) return hit;

      const bothExplAndTea = Boolean(q.explanationHtml && q.teacherHtml);
      const teacherCombinedHtml = [
        q.explanationHtml ? `<div${bothExplAndTea ? ' style="margin-bottom:10px;"' : ""}>${bothExplAndTea ? '<div style="font-size:13px;font-weight:700;color:#2563eb;margin-bottom:4px;">答案解析</div>' : ""}${q.explanationHtml}</div>` : "",
        q.teacherHtml ? `<div>${bothExplAndTea ? '<div style="font-size:13px;font-weight:700;color:#c2410c;margin-bottom:4px;">教师批语</div>' : ""}${q.teacherHtml}</div>` : ""
      ].filter(Boolean).join("") || `<div>${escapeXmlText([q.explanationText, q.teacherText].filter(Boolean).join("\n"))}</div>`;

      const map = {
        question: {
          label: "完整题干",
          accent: "#2563eb",
          html: q.stemHtml || `<div>${escapeXmlText(q.stemText || "")}</div>`,
          text: q.stemText,
          imgs: q.stemImages
        },
        student: {
          label: "我的作业",
          accent: "#16a34a",
          html: q.studentHtml || `<div>${escapeXmlText(q.studentText || "")}</div>`,
          text: q.studentText,
          imgs: q.studentImages
        },
        answer: {
          label: "参考答案",
          accent: "#9333ea",
          html: q.answerHtml || `<div>${escapeXmlText(q.answerText || "")}</div>`,
          text: q.answerText,
          imgs: q.answerImages
        },
        teacher: {
          label: "批语与解析",
          accent: "#ea580c",
          html: teacherCombinedHtml,
          text: [q.explanationText, q.teacherText].filter(Boolean).join("\n"),
          imgs: q.teacherImages
        }
      };
      const spec = map[category];
      if (!spec) throw new Error(`未知卡片分类：${category}`);

      let canvas;
      try {
        const cardEl = buildSingleCardDom({
          workTitle: work.title || q.workTitle,
          qIndex: q.qIndex,
          qType: q.qType,
          qScore: category === "question" ? q.qScore : "",
          badgeLabel: spec.label,
          accent: spec.accent,
          bodyHtml: spec.html
        });
        await inlineImagesInElement(cardEl);
        canvas = await renderDomToCanvas(cardEl, DEFAULT_SCALE);
      } catch (e) {
        canvas = await fallbackRenderCanvas({
          headerTitle: `${work.title || q.workTitle} · 第 ${q.qIndex} 题 ${q.qType || ""}`,
          badgeLabel: spec.label,
          accent: spec.accent,
          plainText: spec.text,
          imageInfos: spec.imgs
        });
      }

      const res = await canvasToPngResult(canvas);
      lruSet(cardCache, cacheKey, res, MAX_CARD_CACHE_SIZE);
      return res;
    }

    async function renderCombinedReviewCard(work, q, categories) {
      const activeCats = ["question", "student", "answer", "teacher"].filter((c) => categories && categories[c]);
      const cacheKey = `comb::${q.id}::${activeCats.join(",")}`;
      const hit = lruGet(cardCache, cacheKey);
      if (hit) return hit;

      const blocks = [];

      const renderBlock = async (title, dotColor, html, plainText, imgInfos, isFirst) => {
        const el = document.createElement("div");
        el.setAttribute("class", "cx-rcard");
        el.setAttribute("style", "border:none;border-radius:0;");
        if (isFirst) {
          el.innerHTML =
            `<div class="cx-rcard-accent" style="background:#0f172a"></div>` +
            `<div class="cx-rcard-head">` +
              `<div class="cx-rcard-head-left">` +
                `<span class="cx-rcard-qnum">第 ${q.qIndex} 题 ${escapeXmlText(q.qType || "")}</span>` +
                `<span class="cx-rcard-work">${escapeXmlText(work.title || q.workTitle || "")}</span>` +
              `</div>` +
              `<div class="cx-rcard-head-right">` +
                (q.qScore ? `<span class="cx-rcard-score">${escapeXmlText(q.qScore)}</span>` : "") +
                `<span class="cx-rcard-pill" style="background:${dotColor}">${escapeXmlText(title)}</span>` +
              `</div>` +
            `</div>` +
            `<div class="cx-rcard-body">${html}</div>`;
        } else {
          el.innerHTML =
            `<div class="cx-rcard-section-bar" style="color:${dotColor}">` +
              `<span class="cx-rcard-section-dot" style="background:${dotColor}"></span>` +
              `<span>${escapeXmlText(title)}</span>` +
            `</div>` +
            `<div class="cx-rcard-body">${html}</div>`;
        }
        try {
          await inlineImagesInElement(el);
          return await renderDomToCanvas(el, DEFAULT_SCALE);
        } catch (e) {
          return await fallbackRenderCanvas({
            headerTitle: `${work.title || q.workTitle} · 第 ${q.qIndex} 题`,
            badgeLabel: title,
            accent: dotColor,
            plainText,
            imageInfos: imgInfos
          });
        }
      };

      if (categories.question && q.hasQuestion) {
        const c = await renderBlock(
          "完整题干",
          "#2563eb",
          q.stemHtml || `<div>${escapeXmlText(q.stemText)}</div>`,
          q.stemText,
          q.stemImages,
          blocks.length === 0
        );
        blocks.push({ kind: "canvas", canvas: c, logicalH: Math.round((c.height * CARD_WIDTH) / c.width) });
      }

      if (categories.student && q.hasStudent) {
        const stuHeaderHtml = q.studentText && !/^未作答$/.test(q.studentText) ? `<div>${escapeXmlText(q.studentText)}</div>` : "";
        if (blocks.length === 0 || stuHeaderHtml || q.studentImages.length) {
          const barEl = document.createElement("div");
          barEl.setAttribute("class", "cx-rcard");
          barEl.setAttribute("style", "border:none;border-radius:0;");
          barEl.innerHTML =
            (blocks.length === 0
              ? `<div class="cx-rcard-accent" style="background:#16a34a"></div>` +
                `<div class="cx-rcard-head"><div class="cx-rcard-head-left"><span class="cx-rcard-qnum">第 ${q.qIndex} 题 ${escapeXmlText(q.qType || "")}</span><span class="cx-rcard-work">${escapeXmlText(work.title || q.workTitle || "")}</span></div><div class="cx-rcard-head-right"><span class="cx-rcard-pill" style="background:#16a34a">我的作业</span></div></div>`
              : `<div class="cx-rcard-section-bar" style="color:#15803d"><span class="cx-rcard-section-dot" style="background:#16a34a"></span><span>我的作业</span></div>`) +
            (stuHeaderHtml ? `<div class="cx-rcard-body" style="padding-bottom:10px;">${stuHeaderHtml}</div>` : "");
          const barC = await renderDomToCanvas(barEl, DEFAULT_SCALE);
          blocks.push({ kind: "canvas", canvas: barC, logicalH: Math.round((barC.height * CARD_WIDTH) / barC.width) });
        }

        for (const imgInfo of q.studentImages || []) {
          const asset = await getAsset(imgInfo.originalUrl, imgInfo.fallbackUrl);
          if (asset && asset.ok && asset.dataUrl) {
            try {
              const im = await loadImageElement(asset.dataUrl, 10000);
              const maxW = CARD_WIDTH - 52;
              const drawW = Math.min(maxW, im.naturalWidth || maxW);
              const drawH = im.naturalWidth ? Math.round((im.naturalHeight * drawW) / im.naturalWidth) : 400;
              blocks.push({ kind: "photo", img: im, drawW, drawH, logicalH: drawH + 22 });
            } catch (e) {}
          }
        }
      }

      if (categories.answer && q.hasAnswer) {
        const c = await renderBlock(
          "参考答案",
          "#9333ea",
          q.answerHtml || `<div>${escapeXmlText(q.answerText)}</div>`,
          q.answerText,
          q.answerImages,
          blocks.length === 0
        );
        blocks.push({ kind: "canvas", canvas: c, logicalH: Math.round((c.height * CARD_WIDTH) / c.width) });
      }

      if (categories.teacher && q.hasTeacher) {
        const bothExplAndTea = Boolean(q.explanationHtml && q.teacherHtml);
        const teaHtml = [
          q.explanationHtml ? `<div${bothExplAndTea ? ' style="margin-bottom:8px;"' : ""}>${bothExplAndTea ? '<div style="font-size:13px;font-weight:700;color:#2563eb;margin-bottom:4px;">答案解析</div>' : ""}${q.explanationHtml}</div>` : "",
          q.teacherHtml ? `<div>${bothExplAndTea ? '<div style="font-size:13px;font-weight:700;color:#c2410c;margin-bottom:4px;">教师批语</div>' : ""}${q.teacherHtml}</div>` : ""
        ].filter(Boolean).join("") || `<div>${escapeXmlText([q.explanationText, q.teacherText].filter(Boolean).join("\n"))}</div>`;
        const c = await renderBlock(
          q.explanationHtml && !q.teacherHtml ? "答案解析" : (q.teacherHtml && !q.explanationHtml ? "教师批语" : "批语与解析"),
          q.explanationHtml && !q.teacherHtml ? "#2563eb" : "#ea580c",
          teaHtml,
          [q.explanationText, q.teacherText].filter(Boolean).join("\n"),
          q.teacherImages,
          blocks.length === 0
        );
        blocks.push({ kind: "canvas", canvas: c, logicalH: Math.round((c.height * CARD_WIDTH) / c.width) });
      }

      if (!blocks.length) {
        throw new Error("本题暂无可合成的选中内容");
      }

      const totalLogicalH = blocks.reduce((acc, b) => acc + b.logicalH, 0) + 12;
      let scale = DEFAULT_SCALE;
      if (totalLogicalH * scale > MAX_CANVAS_HEIGHT) {
        scale = Math.max(1, Math.floor((MAX_CANVAS_HEIGHT / totalLogicalH) * 10) / 10);
      }

      const finalCanvas = document.createElement("canvas");
      finalCanvas.width = Math.round(CARD_WIDTH * scale);
      finalCanvas.height = Math.round(totalLogicalH * scale);
      const ctx = finalCanvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

      let y = 0;
      for (const b of blocks) {
        if (b.kind === "canvas") {
          ctx.drawImage(b.canvas, 0, Math.round(y * scale), finalCanvas.width, Math.round(b.logicalH * scale));
        } else if (b.kind === "photo") {
          const px = Math.round(((CARD_WIDTH - b.drawW) / 2) * scale);
          const py = Math.round((y + 10) * scale);
          ctx.drawImage(b.img, px, py, Math.round(b.drawW * scale), Math.round(b.drawH * scale));
        }
        y += b.logicalH;
      }

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = Math.max(1, scale);
      ctx.strokeRect(0.5, 0.5, finalCanvas.width - 1, finalCanvas.height - 1);

      const res = await canvasToPngResult(finalCanvas);
      lruSet(cardCache, cacheKey, res, MAX_CARD_CACHE_SIZE);
      return res;
    }

    // Build all canvas items for Merged Long Image OR Multi-Page A4 PDF!
    // Supports splitSections=true ("先题后答": ALL questions in order FIRST, then ALL my uploaded homework in order AFTER!)
    async function collectMergedCanvases(courseTitle, filteredWorks, categories, onProgress, isCancelledFn, options = {}) {
      const totalQ = filteredWorks.reduce((n, w) => n + (w.questions || []).length, 0);
      if (!totalQ) throw new Error("未选择任何题目");

      const hasPartQ = Boolean(categories.question);
      const hasPartA = Boolean(categories.student || categories.answer || categories.teacher);
      const splitSections = Boolean(options.splitSections) && hasPartQ && hasPartA;

      const catLabels = [
        categories.question && "完整题干",
        categories.student && "我的作业",
        categories.answer && "参考答案",
        categories.teacher && "批语与解析"
      ]
        .filter(Boolean)
        .join(" + ");

      const layoutTag = splitSections ? " · 排版：先题目后作业" : "";
      const items = [];
      const bannerCanvas = await renderCourseBannerCanvas(
        courseTitle || (filteredWorks.length === 1 ? filteredWorks[0].title : "学习通作业整合"),
        `共 ${filteredWorks.length} 份作业 · ${totalQ} 道题 · 包含：${catLabels}${layoutTag} · 导出于 ${new Date().toLocaleDateString("zh-CN")}`
      );
      items.push({
        canvas: bannerCanvas,
        logicalH: Math.round((bannerCanvas.height * CARD_WIDTH) / bannerCanvas.width),
        gapAfter: 18,
        keepWithNext: true,
        newPageBefore: false,
        kind: "banner"
      });

      const multiWork = filteredWorks.length > 1;

      if (splitSections) {
        const ansCats = {
          question: false,
          student: Boolean(categories.student),
          answer: Boolean(categories.answer),
          teacher: Boolean(categories.teacher)
        };
        const anyPart1 = filteredWorks.some((w) => (w.questions || []).some((q) => q.hasQuestion));
        const anyPart2 = filteredWorks.some((w) =>
          (w.questions || []).some(
            (q) => (ansCats.student && q.hasStudent) || (ansCats.answer && q.hasAnswer) || (ansCats.teacher && q.hasTeacher)
          )
        );
        const totalSteps = (anyPart1 ? totalQ : 0) + (anyPart2 ? totalQ : 0) || totalQ;
        let doneSteps = 0;

        if (anyPart1) {
          // ---- PART 1: ALL QUESTIONS IN ORDER FIRST ----
          const p1Banner = await renderCourseBannerCanvas(
            "第一部分 · 作业题目合集",
            `共 ${filteredWorks.length} 份作业 · ${totalQ} 道完整题目（按顺序排列）`,
            "part-q"
          );
          items.push({
            canvas: p1Banner,
            logicalH: Math.round((p1Banner.height * CARD_WIDTH) / p1Banner.width),
            gapAfter: 14,
            keepWithNext: true,
            newPageBefore: false,
            kind: "part-banner"
          });

          for (let wIdx = 0; wIdx < filteredWorks.length; wIdx++) {
            const w = filteredWorks[wIdx];
            if (!w.questions || !w.questions.length) continue;
            const qValid = w.questions.filter((q) => q.hasQuestion);
            if (!qValid.length) continue;

            if (multiWork) {
              const divC = await renderWorkDividerCanvas(wIdx + 1, w.title, `共 ${qValid.length} 题`);
              items.push({
                canvas: divC,
                logicalH: Math.round((divC.height * CARD_WIDTH) / divC.width),
                gapAfter: 12,
                keepWithNext: true,
                newPageBefore: false,
                kind: "divider"
              });
            }
            for (const q of qValid) {
              if (isCancelledFn && isCancelledFn()) throw new Error("任务已取消");
              doneSteps++;
              if (onProgress) {
                onProgress(Math.round(8 + (doneSteps / totalSteps) * 76), `排版题目 (${doneSteps}/${totalSteps})：${w.title} · 第 ${q.qIndex} 题`);
              }
              try {
                const card = await renderSectionCard(w, q, "question");
                items.push({
                  canvas: card.canvas,
                  logicalH: Math.round((card.canvas.height * CARD_WIDTH) / card.canvas.width),
                  gapAfter: 16,
                  keepWithNext: false,
                  newPageBefore: false,
                  kind: "question"
                });
              } catch (e) {}
            }
          }
        }

        if (anyPart2) {
          // ---- PART 2: ALL STUDENT UPLOADED HOMEWORK (& ANSWERS/COMMENTS) IN EXACT SAME ORDER AFTER ----
          const part2Label = [
            ansCats.student && "我的作业",
            ansCats.answer && "参考答案",
            ansCats.teacher && "批语与解析"
          ].filter(Boolean).join(" + ");

          const p2Banner = await renderCourseBannerCanvas(
            `第二部分 · ${part2Label}合集`,
            `与第一部分题目严格一一对应（按相同顺序排列）`,
            "part-a"
          );
          items.push({
            canvas: p2Banner,
            logicalH: Math.round((p2Banner.height * CARD_WIDTH) / p2Banner.width),
            gapAfter: 14,
            keepWithNext: true,
            newPageBefore: anyPart1,
            kind: "part-banner"
          });

          for (let wIdx = 0; wIdx < filteredWorks.length; wIdx++) {
            const w = filteredWorks[wIdx];
            if (!w.questions || !w.questions.length) continue;
            const aValid = w.questions.filter(
              (q) => (ansCats.student && q.hasStudent) || (ansCats.answer && q.hasAnswer) || (ansCats.teacher && q.hasTeacher)
            );
            if (!aValid.length) continue;

            if (multiWork) {
              const divC = await renderWorkDividerCanvas(
                wIdx + 1,
                `${w.title}（作答）`,
                w.score ? `得分 ${w.score}` : `共 ${aValid.length} 题`,
                "ans"
              );
              items.push({
                canvas: divC,
                logicalH: Math.round((divC.height * CARD_WIDTH) / divC.width),
                gapAfter: 12,
                keepWithNext: true,
                newPageBefore: false,
                kind: "divider"
              });
            }
            for (const q of aValid) {
              if (isCancelledFn && isCancelledFn()) throw new Error("任务已取消");
              doneSteps++;
              if (onProgress) {
                onProgress(Math.round(8 + (doneSteps / totalSteps) * 76), `排版我的作业 (${doneSteps}/${totalSteps})：${w.title} · 第 ${q.qIndex} 题`);
              }
              try {
                const card = await renderCombinedReviewCard(w, q, ansCats);
                items.push({
                  canvas: card.canvas,
                  logicalH: Math.round((card.canvas.height * CARD_WIDTH) / card.canvas.width),
                  gapAfter: 16,
                  keepWithNext: false,
                  newPageBefore: false,
                  kind: "answer"
                });
              } catch (e) {}
            }
          }
        }
      } else {
        // Interleaved or pure-questions-only mode
        let doneQ = 0;
        for (let wIdx = 0; wIdx < filteredWorks.length; wIdx++) {
          const w = filteredWorks[wIdx];
          if (!w.questions || !w.questions.length) continue;

          if (multiWork) {
            const divCanvas = await renderWorkDividerCanvas(wIdx + 1, w.title, w.score ? `得分 ${w.score}` : "");
            items.push({
              canvas: divCanvas,
              logicalH: Math.round((divCanvas.height * CARD_WIDTH) / divCanvas.width),
              gapAfter: 12,
              keepWithNext: true,
              newPageBefore: false,
              kind: "divider"
            });
          }

          for (const q of w.questions) {
            if (isCancelledFn && isCancelledFn()) throw new Error("任务已取消");
            doneQ++;
            if (onProgress) {
              onProgress(Math.round(10 + (doneQ / totalQ) * 75), `正在排版整合 (${doneQ}/${totalQ})：${w.title} · 第 ${q.qIndex} 题`);
            }
            try {
              const card = await renderCombinedReviewCard(w, q, categories);
              items.push({
                canvas: card.canvas,
                logicalH: Math.round((card.canvas.height * CARD_WIDTH) / card.canvas.width),
                gapAfter: 18,
                keepWithNext: false,
                newPageBefore: false,
                kind: "question"
              });
            } catch (e) {}
          }
        }
      }

      if (items.length <= 1) {
        throw new Error("所选题目在当前勾选的内容分类下均为空");
      }
      return items;
    }

    async function renderMergedLongImages(courseTitle, filteredWorks, categories, onProgress, isCancelledFn, options = {}) {
      const items = await collectMergedCanvases(courseTitle, filteredWorks, categories, onProgress, isCancelledFn, options);

      const PAD = 24;
      const FULL_W = CARD_WIDTH + PAD * 2;
      const totalLogicalH = PAD + items.reduce((acc, it) => acc + it.logicalH + it.gapAfter, 0) + PAD;

      let scale = 2;
      if (totalLogicalH * 2 > MAX_LONG_IMG_PX_HEIGHT) {
        if (totalLogicalH * 1.5 <= MAX_LONG_IMG_PX_HEIGHT) scale = 1.5;
        else if (totalLogicalH * 1.2 <= MAX_LONG_IMG_PX_HEIGHT) scale = 1.2;
        else scale = 1;
      }

      const maxLogicalPerVol = Math.floor(MAX_LONG_IMG_PX_HEIGHT / scale) - PAD * 2;
      const volumes = [];
      let curVol = [];
      let curH = 0;

      for (const it of items) {
        // If total height needs splitting and we hit Part 2 banner, split cleanly right at Part 1 / Part 2 boundary!
        const forcePartBreak = totalLogicalH > maxLogicalPerVol && it.newPageBefore && curVol.length > 0;
        if (forcePartBreak || (curVol.length > 0 && curH + it.logicalH + it.gapAfter > maxLogicalPerVol)) {
          volumes.push({ items: curVol, logicalH: curH });
          curVol = [];
          curH = 0;
        }
        curVol.push(it);
        curH += it.logicalH + it.gapAfter;
      }
      if (curVol.length) volumes.push({ items: curVol, logicalH: curH });

      const outputs = [];
      for (let v = 0; v < volumes.length; v++) {
        if (onProgress) {
          onProgress(
            Math.round(86 + ((v + 1) / volumes.length) * 12),
            volumes.length > 1 ? `正在合成高清长图（第 ${v + 1}/${volumes.length} 卷）…` : "正在合成高清整合作业长图…"
          );
        }
        const vol = volumes[v];
        const volScale = Math.min(scale, MAX_LONG_IMG_PX_HEIGHT / Math.max(1, vol.logicalH + PAD * 2));
        const canvasH = Math.round((vol.logicalH + PAD * 2) * volScale);
        const canvasW = Math.round(FULL_W * volScale);
        const canvas = document.createElement("canvas");
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(0, 0, canvasW, canvasH);

        let y = PAD;
        for (const it of vol.items) {
          ctx.drawImage(
            it.canvas,
            Math.round(PAD * volScale),
            Math.round(y * volScale),
            Math.round(CARD_WIDTH * volScale),
            Math.round(it.logicalH * volScale)
          );
          y += it.logicalH + it.gapAfter;
        }
        const pngRes = await canvasToPngResult(canvas);
        outputs.push({ ...pngRes, volumeIndex: v + 1, totalVolumes: volumes.length });
      }
      return outputs;
    }

    async function renderPdfFlowItems(courseTitle, filteredWorks, categories, onProgress, isCancelledFn, options = {}) {
      const items = await collectMergedCanvases(courseTitle, filteredWorks, categories, onProgress, isCancelledFn, options);
      return items.map((it) => ({
        canvas: it.canvas,
        gapAfterPt: it.kind === "divider" ? 8 : 12,
        keepWithNext: it.keepWithNext,
        newPageBefore: Boolean(it.newPageBefore)
      }));
    }

    function clearCache() {
      cardCache.clear();
    }

    return {
      CARD_CSS,
      getAsset,
      renderSectionCard,
      renderCombinedReviewCard,
      renderMergedLongImages,
      renderPdfFlowItems,
      clearCache
    };
  }

  global.CxPhotoRenderer = { createRenderer, CARD_CSS, CARD_WIDTH };
})(typeof window !== "undefined" ? window : globalThis);
