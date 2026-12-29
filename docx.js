// Zero-dependency Native OOXML Word (.docx) Generator v3.0.0
// Inspired by suyu-ops/chaoxing-question-exporter native OOXML writer; enhanced with
// complete question stem rich runs, options, full-res student uploaded homework photos,
// reference answers (green), explanations (blue), and teacher grading comments (orange).
(function (global) {
  const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  function stripInvalidXmlCharsAndSurrogates(str) {
    const src = String(str == null ? "" : str);
    let out = "";
    for (let i = 0; i < src.length; i++) {
      const code = src.charCodeAt(i);
      if (
        (code <= 0x08) ||
        code === 0x0b ||
        code === 0x0c ||
        (code >= 0x0e && code <= 0x1f) ||
        code === 0x7f ||
        code === 0xfffe ||
        code === 0xffff
      ) {
        continue;
      }
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = i + 1 < src.length ? src.charCodeAt(i + 1) : 0;
        if (next >= 0xdc00 && next <= 0xdfff) {
          out += src[i] + src[i + 1];
          i++;
        }
        continue;
      }
      if (code >= 0xdc00 && code <= 0xdfff) continue;
      out += src[i];
    }
    return out;
  }

  function xmlEscape(value) {
    return stripInvalidXmlCharsAndSurrogates(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function runProps(opts = {}) {
    const font = xmlEscape(opts.font || "微软雅黑");
    const size = Math.max(2, Number(opts.size) || 22);
    let xml = `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>`;
    if (opts.bold) xml += "<w:b/><w:bCs/>";
    if (opts.italic) xml += "<w:i/><w:iCs/>";
    if (opts.color) xml += `<w:color w:val="${xmlEscape(opts.color)}"/>`;
    xml += `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr>`;
    return xml;
  }

  function textRun(text, opts = {}) {
    const src = String(text == null ? "" : text).replace(/\r\n?/g, "\n");
    const segs = src.split(/(\t|\n)/);
    let body = "";
    for (const seg of segs) {
      if (!seg) continue;
      if (seg === "\t") body += "<w:tab/>";
      else if (seg === "\n") body += "<w:br/>";
      else body += `<w:t xml:space="preserve">${xmlEscape(seg)}</w:t>`;
    }
    if (!body) body = "<w:t/>";
    return `<w:r>${runProps(opts)}${body}</w:r>`;
  }

  function breakRun(type) {
    return `<w:r><w:br${type ? ` w:type="${type}"` : ""}/></w:r>`;
  }

  function paragraph(runs, opts = {}) {
    const props = [];
    if (opts.alignment) props.push(`<w:jc w:val="${opts.alignment}"/>`);
    if (typeof opts.before === "number" || typeof opts.after === "number" || typeof opts.line === "number") {
      const attrs = [];
      if (typeof opts.before === "number") attrs.push(`w:before="${Math.max(0, Math.round(opts.before))}"`);
      if (typeof opts.after === "number") attrs.push(`w:after="${Math.max(0, Math.round(opts.after))}"`);
      if (typeof opts.line === "number") attrs.push(`w:line="${Math.max(120, Math.round(opts.line))}" w:lineRule="auto"`);
      props.push(`<w:spacing ${attrs.join(" ")}/>`);
    }
    if (typeof opts.leftIndent === "number") {
      props.push(`<w:ind w:left="${Math.max(0, Math.round(opts.leftIndent))}"/>`);
    }
    if (opts.shading) {
      props.push(`<w:shd w:val="clear" w:color="auto" w:fill="${xmlEscape(opts.shading)}"/>`);
    }
    if (opts.bottomBorder) {
      props.push(`<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${xmlEscape(opts.bottomBorder)}"/></w:pBdr>`);
    }
    const pPr = props.length ? `<w:pPr>${props.join("")}</w:pPr>` : "";
    const body = runs && runs.length ? runs.join("") : "<w:r/>";
    return `<w:p>${pPr}${body}</w:p>`;
  }

  function imageRun(media, drawingId) {
    const width = Math.max(1, Math.round(media.width || 300));
    const height = Math.max(1, Math.round(media.height || 200));
    const cx = width * 9525;
    const cy = height * 9525;
    const name = xmlEscape(`Image ${drawingId}`);
    return (
      `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">` +
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
      `<wp:docPr id="${drawingId}" name="${name}"/>` +
      `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
      `<pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${media.relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr bwMode="auto"><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
      `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
    );
  }

  function convertWebpOrUnsupportedToPngBytes(asset) {
    return new Promise((resolve) => {
      if (!asset || !asset.dataUrl || typeof document === "undefined") return resolve(null);
      const img = new Image();
      const timer = setTimeout(() => resolve(null), 10000);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const c = document.createElement("canvas");
          c.width = img.naturalWidth || 300;
          c.height = img.naturalHeight || 200;
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0);
          const dataUrl = c.toDataURL("image/png");
          if (!dataUrl || !dataUrl.startsWith("data:image/png;base64,")) return resolve(null);
          const bin = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          resolve({ bytes, ext: "png", width: c.width, height: c.height });
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = asset.dataUrl;
    });
  }

  async function buildDocxBlob({ courseTitle, works, categories, splitSections = false, getAsset, onProgress, isCancelled }) {
    const Zip = global.CxPhotoZip;
    if (!Zip || typeof Zip.buildZipBlob !== "function") {
      throw new Error("ZIP 打包模块未加载");
    }

    const media = [];
    const mediaMap = new Map();
    let nextMediaId = 1;
    let drawingId = 1;

    async function ensureMedia(url, fallbackUrl, maxWidthPx = 560, maxHeightPx = 520) {
      if (!url) return null;
      const key = `${url}::${maxWidthPx}`;
      if (mediaMap.has(key)) return mediaMap.get(key);

      const asset = await getAsset(url, fallbackUrl || "");
      if (!asset || !asset.ok || !asset.bytes) {
        mediaMap.set(key, null);
        return null;
      }

      let ext = String(asset.ext || "jpg").toLowerCase();
      if (ext === "jpeg") ext = "jpg";
      let bytes = asset.bytes;
      let rawW = asset.width || 300;
      let rawH = asset.height || 200;

      if (!["png", "jpg", "gif", "bmp"].includes(ext)) {
        const conv = await convertWebpOrUnsupportedToPngBytes(asset);
        if (!conv) {
          mediaMap.set(key, null);
          return null;
        }
        bytes = conv.bytes;
        ext = "png";
        rawW = conv.width;
        rawH = conv.height;
      }

      const ratio = Math.min(1, maxWidthPx / Math.max(1, rawW), maxHeightPx / Math.max(1, rawH));
      const id = nextMediaId++;
      const item = {
        id,
        relId: `rId${id + 1}`,
        fileName: `image${id}.${ext}`,
        ext,
        bytes,
        width: Math.max(16, Math.round(rawW * ratio)),
        height: Math.max(12, Math.round(rawH * ratio))
      };
      media.push(item);
      mediaMap.set(key, item);
      return item;
    }

    async function richPartsToRuns(parts, prefix = "", opts = {}, imgMaxW = 540) {
      const runs = [];
      if (prefix) runs.push(textRun(prefix, { ...opts, bold: true }));
      for (const part of parts || []) {
        if (!part) continue;
        if (part.type === "text" && part.text) {
          runs.push(textRun(part.text, opts));
        } else if (part.type === "break") {
          runs.push(breakRun());
        } else if (part.type === "image" && part.url) {
          const maxW = part.isFormula ? Math.min(460, part.displayWidth || 380) : imgMaxW;
          const maxH = part.isFormula ? 180 : 540;
          const m = await ensureMedia(part.url, part.fallbackUrl || "", maxW, maxH);
          if (m) {
            if (runs.length) runs.push(textRun(" ", opts));
            runs.push(imageRun(m, drawingId++));
            runs.push(textRun(" ", opts));
          }
        }
      }
      return runs;
    }

    const totalQ = works.reduce((n, w) => n + (w.questions || []).length, 0);
    if (!totalQ) throw new Error("未选择任何题目可导出 Word");

    const paragraphs = [];
    const multiWork = works.length > 1;
    const doSplit = Boolean(splitSections) && Boolean(categories.question) && Boolean(categories.student || categories.answer || categories.teacher);

    // Document Title Banner
    paragraphs.push(
      paragraph([textRun(courseTitle || (works.length === 1 ? works[0].title : "学习通作业完整整理"), { size: 34, bold: true, color: "0F172A" })], {
        alignment: "center",
        after: 80
      })
    );
    const metaLine = `共 ${works.length} 份作业 · ${totalQ} 道题${doSplit ? " · 排版：全部题目在前，我的作业在后" : ""} · 导出时间：${new Date().toLocaleString("zh-CN")}`;
    paragraphs.push(
      paragraph([textRun(metaLine, { size: 19, color: "64748B" })], {
        alignment: "center",
        after: 220,
        bottomBorder: "CBD5E1"
      })
    );

    const writeQuestionStemPart = async (q) => {
      if (!q.hasQuestion) return;
      const stemRuns =
        q.stemRich && q.stemRich.length
          ? await richPartsToRuns(q.stemRich, "", { size: 22, color: "0F172A" }, 540)
          : [textRun(q.stemText || "", { size: 22, color: "0F172A" })];
      if (stemRuns.length) paragraphs.push(paragraph(stemRuns, { after: 80, line: 320 }));
      for (const opt of q.options || []) {
        const optRich = opt.content || opt.rich;
        const optRuns =
          optRich && optRich.length
            ? await richPartsToRuns(optRich, `${opt.letter}. `, { size: 21, color: "1E293B" }, 480)
            : [textRun(`${opt.letter}. ${opt.text || ""}`, { size: 21, color: "1E293B" })];
        paragraphs.push(paragraph(optRuns, { leftIndent: 360, after: 40 }));
      }
      for (let si = 0; si < (q.subQuestions || []).length; si++) {
        const sub = q.subQuestions[si];
        const subRuns =
          sub.stemRich && sub.stemRich.length
            ? await richPartsToRuns(sub.stemRich, `(${si + 1}) `, { size: 21, color: "1E293B" }, 500)
            : [textRun(`(${si + 1}) ${sub.stemText || ""}`, { size: 21, color: "1E293B" })];
        paragraphs.push(paragraph(subRuns, { leftIndent: 280, after: 40 }));
        for (const opt of sub.options || []) {
          const subOptRich = opt.content || opt.rich;
          const oRuns =
            subOptRich && subOptRich.length
              ? await richPartsToRuns(subOptRich, `${opt.letter}. `, { size: 20, color: "334155" }, 460)
              : [textRun(`${opt.letter}. ${opt.text || ""}`, { size: 20, color: "334155" })];
          paragraphs.push(paragraph(oRuns, { leftIndent: 560, after: 30 }));
        }
      }
    };

    const writeAnswerParts = async (q) => {
      if (categories.student && q.hasStudent) {
        const stuHead = [textRun("我的作业：", { size: 21, bold: true, color: "15803D" })];
        if (q.studentText && !/^未作答$/.test(q.studentText)) {
          stuHead.push(textRun(q.studentText, { size: 21, color: "1E293B" }));
        }
        paragraphs.push(paragraph(stuHead, { before: 60, after: 50 }));
        for (const img of q.studentImages || []) {
          const m = await ensureMedia(img.originalUrl, img.fallbackUrl || "", 560, 620);
          if (m) paragraphs.push(paragraph([imageRun(m, drawingId++)], { alignment: "center", after: 80 }));
        }
      }
      if (categories.answer && q.hasAnswer) {
        const ansRuns =
          q.answerRich && q.answerRich.length
            ? await richPartsToRuns(q.answerRich, "参考答案：", { size: 21, color: "15803D" }, 540)
            : [textRun("参考答案：", { size: 21, bold: true, color: "15803D" }), textRun(q.answerText || "", { size: 21, color: "15803D" })];
        paragraphs.push(paragraph(ansRuns, { before: 50, after: 60, shading: "F0FDF4" }));
      }
      if (categories.teacher) {
        if (q.explanationText) {
          paragraphs.push(
            paragraph(
              [textRun("答案解析：", { size: 20, bold: true, color: "2563EB" }), textRun(q.explanationText, { size: 20, color: "1E40AF" })],
              { before: 40, after: 50, shading: "EFF6FF" }
            )
          );
        }
        if (q.hasTeacher && (q.teacherText || (q.teacherRich && q.teacherRich.length))) {
          const teaRuns =
            q.teacherRich && q.teacherRich.length
              ? await richPartsToRuns(q.teacherRich, "教师批语：", { size: 20, color: "C2410C" }, 520)
              : [textRun("教师批语：", { size: 20, bold: true, color: "C2410C" }), textRun(q.teacherText || "", { size: 20, color: "9A3412" })];
          paragraphs.push(paragraph(teaRuns, { before: 40, after: 80, shading: "FFF7ED" }));
        }
      }
    };

    const writeQuestionHeader = (q, showScore = true) => {
      const qHeadParts = [textRun(`第 ${q.qIndex} 题`, { size: 24, bold: true, color: "0F172A" })];
      if (q.qType) qHeadParts.push(textRun(` ${q.qType}`, { size: 21, color: "2563EB" }));
      if (showScore && q.qScore) qHeadParts.push(textRun(`  [${q.qScore}]`, { size: 20, bold: true, color: "15803D" }));
      if (showScore && q.isWrong) qHeadParts.push(textRun(`  [错题]`, { size: 20, bold: true, color: "DC2626" }));
      paragraphs.push(paragraph(qHeadParts, { before: 140, after: 70, shading: "F8FAFC" }));
    };

    if (doSplit) {
      const hasAnyPart2 = works.some((w) =>
        (w.questions || []).some(
          (q) =>
            (categories.student && q.hasStudent) ||
            (categories.answer && q.hasAnswer) ||
            (categories.teacher && (q.hasTeacher || q.explanationText))
        )
      );
      let step = 0;
      const totalSteps = hasAnyPart2 ? totalQ * 2 : totalQ;
      // PART 1: ALL QUESTIONS IN ORDER
      paragraphs.push(
        paragraph([textRun("第一部分：作业题目合集（按顺序排列）", { size: 30, bold: true, color: "1D4ED8" })], {
          before: 120, after: 140, shading: "EFF6FF", bottomBorder: "2563EB"
        })
      );
      for (let wIdx = 0; wIdx < works.length; wIdx++) {
        const w = works[wIdx];
        if (!w.questions || !w.questions.length) continue;
        if (multiWork) {
          paragraphs.push(
            paragraph([textRun(`${String(wIdx + 1).padStart(2, "0")}、${w.title}`, { size: 26, bold: true, color: "1E3A8A" })], {
              before: 180, after: 100, bottomBorder: "93C5FD"
            })
          );
        }
        for (const q of w.questions) {
          if (isCancelled && isCancelled()) throw new Error("任务已取消");
          step++;
          if (onProgress) onProgress(Math.round(10 + (step / totalSteps) * 80), `写入 Word 题目 (${step}/${totalSteps})：${w.title}`);
          writeQuestionHeader(q, false);
          await writeQuestionStemPart(q);
          paragraphs.push(paragraph([], { after: 50, bottomBorder: "E2E8F0" }));
        }
      }

      if (hasAnyPart2) {
        // PAGE BREAK BEFORE PART 2
        paragraphs.push(paragraph([breakRun("page")], { after: 0 }));

        // PART 2: ALL STUDENT ANSWERS IN EXACT SAME ORDER
        paragraphs.push(
          paragraph([textRun("第二部分：我的作业合集（与题目顺序一一对应）", { size: 30, bold: true, color: "15803D" })], {
            before: 60, after: 140, shading: "F0FDF4", bottomBorder: "16A34A"
          })
        );
        for (let wIdx = 0; wIdx < works.length; wIdx++) {
          const w = works[wIdx];
          const aQs = (w.questions || []).filter(
            (q) =>
              (categories.student && q.hasStudent) ||
              (categories.answer && q.hasAnswer) ||
              (categories.teacher && (q.hasTeacher || q.explanationText))
          );
          if (!aQs.length) continue;
          if (multiWork) {
            paragraphs.push(
              paragraph([textRun(`${String(wIdx + 1).padStart(2, "0")}、${w.title}${w.score ? `（得分：${w.score}）` : ""}`, { size: 26, bold: true, color: "15803D" })], {
                before: 180, after: 100, bottomBorder: "86EFAC"
              })
            );
          }
          for (const q of aQs) {
            if (isCancelled && isCancelled()) throw new Error("任务已取消");
            step++;
            if (onProgress) onProgress(Math.round(10 + (step / totalSteps) * 80), `写入 Word 作业 (${step}/${totalSteps})：${w.title}`);
            writeQuestionHeader(q, true);
            await writeAnswerParts(q);
            paragraphs.push(paragraph([], { after: 50, bottomBorder: "E2E8F0" }));
          }
        }
      }
    } else {
      let doneQ = 0;
      for (let wIdx = 0; wIdx < works.length; wIdx++) {
        const w = works[wIdx];
        if (!w.questions || !w.questions.length) continue;

        if (multiWork) {
          const wHeading = `${String(wIdx + 1).padStart(2, "0")}、${w.title}${w.score ? `（得分：${w.score}）` : ""}`;
          paragraphs.push(
            paragraph([textRun(wHeading, { size: 28, bold: true, color: "1D4ED8" })], {
              before: 200, after: 120, shading: "EFF6FF", bottomBorder: "93C5FD"
            })
          );
        }

        for (const q of w.questions) {
          if (isCancelled && isCancelled()) throw new Error("任务已取消");
          doneQ++;
          if (onProgress) onProgress(Math.round(10 + (doneQ / totalQ) * 80), `正在生成 Word (${doneQ}/${totalQ})：${w.title} · 第 ${q.qIndex} 题`);
          writeQuestionHeader(q, true);
          if (categories.question) await writeQuestionStemPart(q);
          await writeAnswerParts(q);
          paragraphs.push(paragraph([], { after: 60, bottomBorder: "E2E8F0" }));
        }
      }
    }

    if (onProgress) onProgress(95, "正在封装标准 Word (.docx) 文件…");

    const now = new Date().toISOString();
    const documentXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
      `xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ` +
      `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
      `xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
      `<w:body>${paragraphs.join("")}` +
      `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>` +
      `</w:body></w:document>`;

    const contentTypes = [
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`,
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`,
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`,
      `<Default Extension="xml" ContentType="application/xml"/>`
    ];
    for (const ext of new Set(media.map((m) => m.ext))) {
      const mime = { png: "image/png", jpg: "image/jpeg", gif: "image/gif", bmp: "image/bmp" }[ext];
      if (mime) contentTypes.push(`<Default Extension="${ext}" ContentType="${mime}"/>`);
    }
    contentTypes.push(
      `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>`,
      `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>`,
      `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>`,
      `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`,
      `</Types>`
    );

    const docRels = [
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`,
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`,
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
    ];
    for (const m of media) {
      docRels.push(
        `<Relationship Id="${m.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.fileName}"/>`
      );
    }
    docRels.push(`</Relationships>`);

    const entries = [
      { name: "[Content_Types].xml", content: contentTypes.join("") },
      {
        name: "_rels/.rels",
        content:
          `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
          `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
          `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>` +
          `</Relationships>`
      },
      {
        name: "docProps/core.xml",
        content:
          `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
          `<dc:title>${xmlEscape(courseTitle || "学习通作业完整整理")}</dc:title>` +
          `<dc:creator>学习通作业完整提取助手</dc:creator>` +
          `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>` +
          `<dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>` +
          `</cp:coreProperties>`
      },
      {
        name: "docProps/app.xml",
        content:
          `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">` +
          `<Application>学习通作业完整提取助手</Application></Properties>`
      },
      { name: "word/document.xml", content: documentXml },
      {
        name: "word/styles.xml",
        content:
          `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
          `<w:docDefaults><w:rPrDefault><w:rPr>` +
          `<w:rFonts w:ascii="微软雅黑" w:hAnsi="微软雅黑" w:eastAsia="微软雅黑"/>` +
          `<w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="zh-CN" w:eastAsia="zh-CN"/>` +
          `</w:rPr></w:rPrDefault></w:docDefaults>` +
          `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>` +
          `</w:styles>`
      },
      { name: "word/_rels/document.xml.rels", content: docRels.join("") },
      ...media.map((m) => ({ name: `word/media/${m.fileName}`, content: m.bytes }))
    ];

    const rawBlob = Zip.buildZipBlob(entries);
    const buf = await rawBlob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const blob = new Blob([bytes], { type: DOCX_MIME });
    return { bytes, blob, imageCount: media.length, questionCount: totalQ };
  }

  const api = { buildDocxBlob, DOCX_MIME };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CxPhotoDocx = api;
})(typeof window !== "undefined" ? window : globalThis);
