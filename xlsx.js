// Zero-dependency Native OOXML Excel (.xlsx) Generator v4.1.0
// Produces standards-compliant SpreadsheetML workbooks with frozen header row, auto-filter,
// zebra striping, wrong-question highlighting, XML 1.0 + lone-surrogate sanitization,
// Excel 32,767-char cell truncation guard, and inline strings (immune to formula injection).
(function (global) {
  const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const MAX_CELL_TEXT_LEN = 32700;

  function stripInvalidXmlCharsAndSurrogates(str) {
    const src = String(str == null ? "" : str);
    let out = "";
    for (let i = 0; i < src.length; i++) {
      const code = src.charCodeAt(i);
      if (
        code <= 0x08 ||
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

  function sanitizeCellText(str) {
    const clean = stripInvalidXmlCharsAndSurrogates(str).replace(/\r\n?/g, "\n");
    if (clean.length <= MAX_CELL_TEXT_LEN) return clean;
    const suffix = "…（内容过长已截断）";
    let cut = MAX_CELL_TEXT_LEN - suffix.length;
    if (cut > 0) {
      const lastCode = clean.charCodeAt(cut - 1);
      if (lastCode >= 0xd800 && lastCode <= 0xdbff) cut--;
    }
    return clean.slice(0, cut) + suffix;
  }

  function colIndexToLetter(idx) {
    let n = idx + 1;
    let out = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out || "A";
  }

  function sanitizeSheetName(name, usedSet) {
    let base = stripInvalidXmlCharsAndSurrogates(name || "工作表")
      .replace(/[\\/?*[\]:]/g, "_")
      .trim();
    if (!base) base = "工作表";
    base = base.slice(0, 31).trim() || "工作表";
    if (!usedSet.has(base)) {
      usedSet.add(base);
      return base;
    }
    let counter = 2;
    while (counter < 1000) {
      const tag = `_${counter}`;
      const cand = `${base.slice(0, Math.max(1, 31 - tag.length))}${tag}`;
      if (!usedSet.has(cand)) {
        usedSet.add(cand);
        return cand;
      }
      counter++;
    }
    const fallback = `Sheet_${usedSet.size + 1}`.slice(0, 31);
    usedSet.add(fallback);
    return fallback;
  }

  function richPartsToFlatText(parts) {
    if (!Array.isArray(parts)) return "";
    return parts
      .map((p) => {
        if (!p) return "";
        if (p.type === "text") return p.text || "";
        if (p.type === "break") return "\n";
        return "";
      })
      .join("")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function optionToText(opt) {
    if (!opt || typeof opt !== "object") return "";
    const txt = String(opt.text || richPartsToFlatText(opt.content || opt.rich) || "").trim();
    const letter = String(opt.letter || "").trim();
    if (letter && txt) return `${letter}. ${txt}`;
    return txt || letter;
  }

  function formatOptionsAndSubs(q) {
    const lines = [];
    if (Array.isArray(q.options)) {
      for (const opt of q.options) {
        const line = optionToText(opt);
        if (line) lines.push(line);
      }
    }
    if (Array.isArray(q.subQuestions)) {
      q.subQuestions.forEach((sub, si) => {
        if (!sub) return;
        const subText = String(sub.stemText || richPartsToFlatText(sub.stemRich) || "").trim();
        if (subText) lines.push(`(${si + 1}) ${subText}`);
        if (Array.isArray(sub.options)) {
          for (const opt of sub.options) {
            const line = optionToText(opt);
            if (line) lines.push(`  ${line}`);
          }
        }
      });
    }
    return lines.join("\n");
  }

  function pushUniqueUrls(outLines, label, imgs) {
    const seen = new Set();
    for (const img of imgs || []) {
      const u = typeof img === "string" ? img : (img && (img.originalUrl || img.thumbUrl)) || "";
      if (!u || /^data:/i.test(u) || seen.has(u)) continue;
      seen.add(u);
      outLines.push(`[${label}] ${u}`);
    }
  }

  function formatImageUrls(q, cats, mode) {
    const lines = [];
    if (mode === "questionOnly") {
      pushUniqueUrls(lines, "题干图", q.stemImages);
      return lines.join("\n");
    }
    if (mode === "answerOnly") {
      if (cats.student) pushUniqueUrls(lines, "作业照", q.studentImages);
      if (cats.answer) pushUniqueUrls(lines, "答案图", q.answerImages);
      if (cats.teacher) pushUniqueUrls(lines, "批语图", q.teacherImages);
      return lines.join("\n");
    }
    if (cats.question) pushUniqueUrls(lines, "题干图", q.stemImages);
    if (cats.student) pushUniqueUrls(lines, "作业照", q.studentImages);
    if (cats.answer) pushUniqueUrls(lines, "答案图", q.answerImages);
    if (cats.teacher) pushUniqueUrls(lines, "批语图", q.teacherImages);
    return lines.join("\n");
  }

  function sourceLabelOf(work) {
    const src = (work && work.sourceType) || "work";
    if (src === "exam") return "考试";
    if (src === "aiPractice") return "AI实践";
    if (src === "quiz") return "随堂练习";
    return "作业";
  }

  function estimateVisualWidth(str) {
    let w = 0;
    for (let i = 0; i < str.length; i++) {
      w += str.charCodeAt(i) > 0x7f ? 2 : 1;
    }
    return w;
  }

  function estimateRowHeight(values, colWidths) {
    let maxLines = 1;
    for (let c = 0; c < values.length; c++) {
      const val = values[c];
      if (val == null || typeof val === "number") continue;
      const text = sanitizeCellText(val);
      if (!text) continue;
      const width = Math.max(8, Number(colWidths[c]) || 16);
      const cap = Math.max(6, Math.floor(width * 0.92));
      let lines = 0;
      const segs = text.split("\n");
      for (const seg of segs) {
        lines += Math.max(1, Math.ceil(estimateVisualWidth(seg) / cap));
        if (lines >= 20) break;
      }
      if (lines > maxLines) maxLines = lines;
    }
    return Math.min(260, Math.max(22, Math.round(maxLines * 15.5 + 8)));
  }

  function buildCellXml(ref, val, styleIdx) {
    if (typeof val === "number" && Number.isFinite(val)) {
      return `<c r="${ref}" s="${styleIdx}" t="n"><v>${val}</v></c>`;
    }
    const text = sanitizeCellText(val == null ? "" : val);
    return `<c r="${ref}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(text)}</t></is></c>`;
  }

  function buildWorksheetXml({ headers, rows, colWidths, headerStyleIdx = 1, centeredCols = [], rowIsWrong = [] }) {
    const colCount = headers.length;
    const lastColLetter = colIndexToLetter(Math.max(0, colCount - 1));
    const totalRows = rows.length + 1;
    const centeredSet = new Set(centeredCols);

    const colsXml = colWidths
      .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(6, Number(w) || 14)}" customWidth="1"/>`)
      .join("");

    const headerCells = headers
      .map((h, ci) => buildCellXml(`${colIndexToLetter(ci)}1`, h, headerStyleIdx))
      .join("");
    const sheetRows = [`<row r="1" ht="28" customHeight="1">${headerCells}</row>`];

    for (let ri = 0; ri < rows.length; ri++) {
      const rNum = ri + 2;
      const vals = rows[ri];
      const isWrong = Boolean(rowIsWrong[ri]);
      const isZebra = !isWrong && ri % 2 === 1;
      const ht = estimateRowHeight(vals, colWidths);
      const cells = headers
        .map((_, ci) => {
          const isCenter = centeredSet.has(ci);
          let styleIdx;
          if (isWrong) styleIdx = isCenter ? 8 : 5;
          else if (isZebra) styleIdx = isCenter ? 7 : 4;
          else styleIdx = isCenter ? 6 : 3;
          return buildCellXml(`${colIndexToLetter(ci)}${rNum}`, vals[ci], styleIdx);
        })
        .join("");
      sheetRows.push(`<row r="${rNum}" ht="${ht}" customHeight="1">${cells}</row>`);
    }

    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<dimension ref="A1:${lastColLetter}${totalRows}"/>` +
      `<sheetViews><sheetView workbookViewId="0">` +
      `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>` +
      `</sheetView></sheetViews>` +
      `<sheetFormatPr defaultRowHeight="22"/>` +
      `<cols>${colsXml}</cols>` +
      `<sheetData>${sheetRows.join("")}</sheetData>` +
      `<autoFilter ref="A1:${lastColLetter}${totalRows}"/>` +
      `<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>` +
      `</worksheet>`
    );
  }

  function buildStylesXml() {
    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<fonts count="4">` +
        `<font><sz val="11"/><color rgb="FF0F172A"/><name val="微软雅黑"/></font>` +
        `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="微软雅黑"/></font>` +
        `<font><b/><sz val="11"/><color rgb="FFDC2626"/><name val="微软雅黑"/></font>` +
        `<font><b/><sz val="11"/><color rgb="FF1E3A8A"/><name val="微软雅黑"/></font>` +
      `</fonts>` +
      `<fills count="7">` +
        `<fill><patternFill patternType="none"/></fill>` +
        `<fill><patternFill patternType="gray125"/></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/><bgColor indexed="64"/></patternFill></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FF15803D"/><bgColor indexed="64"/></patternFill></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FFFEF2F2"/><bgColor indexed="64"/></patternFill></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/><bgColor indexed="64"/></patternFill></fill>` +
      `</fills>` +
      `<borders count="2">` +
        `<border><left/><right/><top/><bottom/><diagonal/></border>` +
        `<border>` +
          `<left style="thin"><color rgb="FFCBD5E1"/></left>` +
          `<right style="thin"><color rgb="FFCBD5E1"/></right>` +
          `<top style="thin"><color rgb="FFCBD5E1"/></top>` +
          `<bottom style="thin"><color rgb="FFCBD5E1"/></bottom>` +
          `<diagonal/>` +
        `</border>` +
      `</borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="9">` +
        `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1" applyBorder="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>` +
        `<xf numFmtId="0" fontId="2" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>` +
      `</cellXfs>` +
      `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
      `</styleSheet>`
    );
  }

  function hasAnyAnswerSideContent(q, cats) {
    return Boolean(
      (cats.student && q.hasStudent) ||
        (cats.answer && q.hasAnswer) ||
        (cats.teacher && (q.hasTeacher || q.explanationText || q.teacherText))
    );
  }

  function buildSummarySheetSpec(works) {
    const headers = ["序号", "来源类型", "名称", "成绩/得分", "题目数", "错题数", "作业图数", "备注"];
    const colWidths = [8, 12, 34, 14, 10, 10, 10, 28];
    const rows = [];
    works.forEach((w, idx) => {
      const qs = w.questions || [];
      const wrongCnt = qs.filter((q) => q && q.isWrong).length;
      const stuImgCnt = qs.reduce((n, q) => n + ((q && Array.isArray(q.studentImages)) ? q.studentImages.length : 0), 0);
      rows.push([
        idx + 1,
        sourceLabelOf(w),
        w.title || "未命名",
        w.score || "",
        qs.length,
        wrongCnt,
        stuImgCnt,
        w.meta || ""
      ]);
    });
    return {
      name: "汇总总览",
      headers,
      rows,
      colWidths,
      headerStyleIdx: 1,
      centeredCols: [0, 1, 3, 4, 5, 6],
      rowIsWrong: []
    };
  }

  async function buildXlsxBlob({ courseTitle, works, categories, splitSections = false, pureOnly = false, onProgress, isCancelled }) {
    const Zip = global.CxPhotoZip;
    if (!Zip || typeof Zip.buildZipBlob !== "function") {
      throw new Error("ZIP 打包模块未加载");
    }
    const validWorks = Array.isArray(works) ? works.filter((w) => w && Array.isArray(w.questions) && w.questions.length > 0) : [];
    const totalQ = validWorks.reduce((n, w) => n + w.questions.length, 0);
    if (!totalQ) throw new Error("未选择任何题目可导出 Excel");

    const cats = {
      question: Boolean(categories && categories.question),
      student: Boolean(categories && categories.student),
      answer: Boolean(categories && categories.answer),
      teacher: Boolean(categories && categories.teacher)
    };
    const hasPartQ = cats.question;
    const hasPartA = cats.student || cats.answer || cats.teacher;
    const doSplit = Boolean(splitSections) && hasPartQ && hasPartA && !pureOnly;

    if (onProgress) onProgress(20, "正在整理 Excel 表格结构…");

    const usedNames = new Set();
    const sheetSpecs = [];
    let detailRowCount = 0;

    if (doSplit) {
      // Sheet 1: All Questions in Order
      const qHeaders = ["序号", "来源类型", "所属作业/试卷", "题号", "题型", "分值/得分", "完整题干", "选项与小题", "题干配图链接"];
      const qWidths = [8, 11, 28, 8, 13, 12, 54, 42, 42];
      const qRows = [];
      let seq = 0;
      for (const w of validWorks) {
        const srcLbl = sourceLabelOf(w);
        for (const q of w.questions) {
          if (isCancelled && isCancelled()) throw new Error("任务已取消");
          seq++;
          qRows.push([
            seq,
            srcLbl,
            w.title || "",
            q.qIndex != null ? q.qIndex : seq,
            q.qType || "",
            q.qScore || "",
            q.stemText || richPartsToFlatText(q.stemRich) || "",
            formatOptionsAndSubs(q),
            formatImageUrls(q, cats, "questionOnly")
          ]);
        }
      }
      sheetSpecs.push({
        name: sanitizeSheetName("全部题目", usedNames),
        headers: qHeaders,
        rows: qRows,
        colWidths: qWidths,
        headerStyleIdx: 1,
        centeredCols: [0, 1, 3, 4, 5],
        rowIsWrong: []
      });
      detailRowCount = qRows.length;

      // Sheet 2: My Answers, Reference Answers & Teacher Feedback (omit only if zero rows have any answer-side content)
      const aHeaders = ["序号", "来源类型", "所属作业/试卷", "题号", "题型", "分值/得分", "是否错题"];
      const aWidths = [8, 11, 28, 8, 13, 12, 10];
      if (cats.student) { aHeaders.push("我的作答"); aWidths.push(40); }
      if (cats.answer) { aHeaders.push("参考答案"); aWidths.push(36); }
      if (cats.teacher) {
        aHeaders.push("答案解析", "教师批语");
        aWidths.push(42, 34);
      }
      aHeaders.push("作答与解析图链接");
      aWidths.push(44);

      const aRows = [];
      const aWrongFlags = [];
      let aSeq = 0;
      for (const w of validWorks) {
        const srcLbl = sourceLabelOf(w);
        for (const q of w.questions) {
          if (isCancelled && isCancelled()) throw new Error("任务已取消");
          if (!hasAnyAnswerSideContent(q, cats)) continue;
          aSeq++;
          const row = [
            aSeq,
            srcLbl,
            w.title || "",
            q.qIndex != null ? q.qIndex : aSeq,
            q.qType || "",
            q.qScore || "",
            q.isWrong ? "错题" : ""
          ];
          if (cats.student) row.push(q.studentText || richPartsToFlatText(q.studentRich) || "");
          if (cats.answer) row.push(q.answerText || richPartsToFlatText(q.answerRich) || "");
          if (cats.teacher) {
            row.push(
              q.explanationText || "",
              q.teacherText || richPartsToFlatText(q.teacherRich) || ""
            );
          }
          row.push(formatImageUrls(q, cats, "answerOnly"));
          aRows.push(row);
          aWrongFlags.push(Boolean(q.isWrong));
        }
      }
      if (aRows.length > 0) {
        sheetSpecs.push({
          name: sanitizeSheetName("我的作答与答案", usedNames),
          headers: aHeaders,
          rows: aRows,
          colWidths: aWidths,
          headerStyleIdx: 2,
          centeredCols: [0, 1, 3, 4, 5, 6],
          rowIsWrong: aWrongFlags
        });
      }
    } else {
      // Unified / Pure-Questions Single Detail Sheet
      const isPure = Boolean(pureOnly) || (cats.question && !cats.student && !cats.answer && !cats.teacher);
      const headers = ["序号", "来源类型", "所属作业/试卷", "题号", "题型", "分值/得分"];
      const colWidths = [8, 11, 28, 8, 13, 12];
      const centeredCols = [0, 1, 3, 4, 5];
      if (!isPure) {
        headers.push("是否错题");
        colWidths.push(10);
        centeredCols.push(6);
      }
      if (cats.question) {
        headers.push("完整题干", "选项与小题");
        colWidths.push(52, 40);
      }
      if (cats.student && !pureOnly) {
        headers.push("我的作答");
        colWidths.push(38);
      }
      if (cats.answer) {
        headers.push("参考答案");
        colWidths.push(34);
      }
      if (cats.teacher) {
        headers.push("答案解析", "教师批语");
        colWidths.push(40, 32);
      }
      headers.push("配图原图链接");
      colWidths.push(44);

      const rows = [];
      const wrongFlags = [];
      let seq = 0;
      for (const w of validWorks) {
        const srcLbl = sourceLabelOf(w);
        for (const q of w.questions) {
          if (isCancelled && isCancelled()) throw new Error("任务已取消");
          seq++;
          const row = [
            seq,
            srcLbl,
            w.title || "",
            q.qIndex != null ? q.qIndex : seq,
            q.qType || "",
            q.qScore || ""
          ];
          if (!isPure) row.push(q.isWrong ? "错题" : "");
          if (cats.question) {
            row.push(q.stemText || richPartsToFlatText(q.stemRich) || "", formatOptionsAndSubs(q));
          }
          if (cats.student && !pureOnly) {
            row.push(q.studentText || richPartsToFlatText(q.studentRich) || "");
          }
          if (cats.answer) {
            row.push(q.answerText || richPartsToFlatText(q.answerRich) || "");
          }
          if (cats.teacher) {
            row.push(
              q.explanationText || "",
              q.teacherText || richPartsToFlatText(q.teacherRich) || ""
            );
          }
          row.push(formatImageUrls(q, pureOnly ? { question: true, student: false, answer: cats.answer, teacher: cats.teacher } : cats, "all"));
          rows.push(row);
          wrongFlags.push(!isPure && Boolean(q.isWrong));
        }
      }
      sheetSpecs.push({
        name: sanitizeSheetName(pureOnly ? "纯题总合" : "题目明细", usedNames),
        headers,
        rows,
        colWidths,
        headerStyleIdx: 1,
        centeredCols,
        rowIsWrong: wrongFlags
      });
      detailRowCount = rows.length;
    }

    // Final Summary Sheet
    const summarySpec = buildSummarySheetSpec(validWorks);
    summarySpec.name = sanitizeSheetName(summarySpec.name, usedNames);
    sheetSpecs.push(summarySpec);

    if (onProgress) onProgress(65, `正在生成 ${sheetSpecs.length} 个工作表…`);

    const now = new Date().toISOString();
    const contentTypes = [
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`,
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`,
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`,
      `<Default Extension="xml" ContentType="application/xml"/>`,
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`,
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`,
      `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>`,
      `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`
    ];
    const workbookSheets = [];
    const workbookRels = [
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`,
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    ];
    const sheetEntries = [];

    sheetSpecs.forEach((spec, idx) => {
      const sheetNum = idx + 1;
      const rId = `rId${sheetNum}`;
      contentTypes.push(
        `<Override PartName="/xl/worksheets/sheet${sheetNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      );
      workbookSheets.push(
        `<sheet name="${xmlEscape(spec.name)}" sheetId="${sheetNum}" r:id="${rId}"/>`
      );
      workbookRels.push(
        `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheetNum}.xml"/>`
      );
      sheetEntries.push({
        name: `xl/worksheets/sheet${sheetNum}.xml`,
        content: buildWorksheetXml(spec)
      });
    });

    const stylesRelId = `rId${sheetSpecs.length + 1}`;
    workbookRels.push(
      `<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
      `</Relationships>`
    );
    contentTypes.push(`</Types>`);

    const workbookXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets>${workbookSheets.join("")}</sheets>` +
      `</workbook>`;

    const entries = [
      { name: "[Content_Types].xml", content: contentTypes.join("") },
      {
        name: "_rels/.rels",
        content:
          `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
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
      { name: "xl/workbook.xml", content: workbookXml },
      { name: "xl/_rels/workbook.xml.rels", content: workbookRels.join("") },
      { name: "xl/styles.xml", content: buildStylesXml() },
      ...sheetEntries
    ];

    if (onProgress) onProgress(92, "正在封装标准 Excel (.xlsx) 文件…");
    const rawBlob = Zip.buildZipBlob(entries);
    const buf = await rawBlob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const blob = new Blob([bytes], { type: XLSX_MIME });
    return {
      bytes,
      blob,
      sheetCount: sheetSpecs.length,
      rowCount: detailRowCount,
      questionCount: totalQ
    };
  }

  const api = { buildXlsxBlob, XLSX_MIME };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CxPhotoXlsx = api;
})(typeof window !== "undefined" ? window : globalThis);
