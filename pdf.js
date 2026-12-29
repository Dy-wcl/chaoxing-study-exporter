// Zero-dependency Multi-Page A4 PDF Writer v3.2.0 (PDF 1.4, native DCTDecode JPEG embedding)
// Smart flow pagination: NEVER strands section dividers alone on a blank page, dynamically slices
// ultra-tall canvases into remaining page height, and supports clean section page breaks.
(function (global) {
  const A4_WIDTH_PT = 595.28;
  const A4_HEIGHT_PT = 841.89;
  const MARGIN_X_PT = 24;
  const MARGIN_Y_PT = 24;
  const CONTENT_W_PT = A4_WIDTH_PT - MARGIN_X_PT * 2;
  const CONTENT_H_PT = A4_HEIGHT_PT - MARGIN_Y_PT * 2;
  const MIN_SLICE_REMAINING_PT = 210;

  function toAsciiBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function concatByteArrays(parts) {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }

  function canvasToJpegBytes(canvas, quality = 0.92) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (!dataUrl || !dataUrl.startsWith("data:image/jpeg;base64,")) {
      throw new Error("JPEG 编码失败");
    }
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx < 0) throw new Error("JPEG 编码失败");
    const bin = atob(dataUrl.slice(commaIdx + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (bytes.length < 2 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      throw new Error("JPEG 数据头校验失败");
    }
    return { bytes, width: canvas.width, height: canvas.height };
  }

  function cropCanvasVertical(canvas, yPx, hPx) {
    const c = document.createElement("canvas");
    c.width = canvas.width;
    c.height = Math.max(1, Math.round(hPx));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(canvas, 0, Math.round(yPx), canvas.width, c.height, 0, 0, c.width, c.height);
    return c;
  }

  /**
   * Build a valid multi-page A4 PDF from an array of layout items.
   * Each item: { canvas: HTMLCanvasElement, gapAfterPt?: number, keepWithNext?: boolean, newPageBefore?: boolean }
   * Returns: { bytes: Uint8Array, blob: Blob, pageCount: number }
   */
  async function buildPdfFromCanvasItems(items, options = {}) {
    const quality = options.quality || 0.92;
    const defaultGap = options.gapPt != null ? options.gapPt : 10;

    const validItems = (items || [])
      .filter((it) => it && it.canvas && it.canvas.width > 0 && it.canvas.height > 0)
      .map((it) => {
        const drawW = Math.min(CONTENT_W_PT, it.maxWidthPt || CONTENT_W_PT);
        const drawH = (it.canvas.height / it.canvas.width) * drawW;
        return {
          canvas: it.canvas,
          drawW,
          drawH,
          gapAfterPt: it.gapAfterPt != null ? it.gapAfterPt : defaultGap,
          keepWithNext: Boolean(it.keepWithNext),
          newPageBefore: Boolean(it.newPageBefore)
        };
      });

    if (!validItems.length) throw new Error("没有可写入 PDF 的页面内容");

    // Step 1: Smart pagination with orphan-header prevention & dynamic tall-canvas slicing!
    const pages = []; // each page: [{ canvas, xPt, yTopPt, drawW, drawH, keepWithNext }]
    let curPage = [];
    let curY = MARGIN_Y_PT;

    const flushPage = () => {
      if (curPage.length) {
        pages.push(curPage);
        curPage = [];
      }
      curY = MARGIN_Y_PT;
    };

    const placeCanvasOnCurrentPage = (canvas, drawW, drawH, gapAfterPt, keepWithNext) => {
      const xPt = MARGIN_X_PT + (CONTENT_W_PT - drawW) / 2;
      curPage.push({ canvas, xPt, yTopPt: curY, drawW, drawH, keepWithNext });
      curY += drawH + gapAfterPt;
    };

    for (let i = 0; i < validItems.length; i++) {
      const it = validItems[i];
      if (it.newPageBefore && curPage.length > 0) {
        flushPage();
      }

      const remaining = () => A4_HEIGHT_PT - MARGIN_Y_PT - curY;

      // Keep section dividers attached to the following content item
      if (it.keepWithNext && i + 1 < validItems.length) {
        const nextIt = validItems[i + 1];
        const minNeeded = nextIt.drawH <= CONTENT_H_PT
          ? it.drawH + it.gapAfterPt + nextIt.drawH
          : it.drawH + it.gapAfterPt + MIN_SLICE_REMAINING_PT;
        if (curPage.length > 0 && minNeeded > remaining() + 0.5) {
          flushPage();
        }
        placeCanvasOnCurrentPage(it.canvas, it.drawW, it.drawH, it.gapAfterPt, true);
        continue;
      }

      // Case A: Fits on a single page (<= CONTENT_H_PT)
      if (it.drawH <= CONTENT_H_PT + 0.5) {
        if (curPage.length > 0 && it.drawH > remaining() + 0.5) {
          // If current page ONLY has trailing keepWithNext headers, carry them over so NO blank header page ever occurs!
          const trailingHeaders = [];
          while (curPage.length > 0 && curPage[curPage.length - 1].keepWithNext) {
            trailingHeaders.unshift(curPage.pop());
          }
          flushPage();
          for (const hdr of trailingHeaders) {
            placeCanvasOnCurrentPage(hdr.canvas, hdr.drawW, hdr.drawH, defaultGap, true);
          }
        }
        placeCanvasOnCurrentPage(it.canvas, it.drawW, it.drawH, it.gapAfterPt, false);
        continue;
      }

      // Case B: Ultra-tall item (> 1 full A4 page) — slice dynamically using actual remaining space!
      if (curPage.length > 0 && remaining() < MIN_SLICE_REMAINING_PT) {
        const trailingHeaders = [];
        while (curPage.length > 0 && curPage[curPage.length - 1].keepWithNext) {
          trailingHeaders.unshift(curPage.pop());
        }
        flushPage();
        for (const hdr of trailingHeaders) {
          placeCanvasOnCurrentPage(hdr.canvas, hdr.drawW, hdr.drawH, defaultGap, true);
        }
      }

      const pxPerPt = it.canvas.width / it.drawW;
      let yPx = 0;
      while (yPx < it.canvas.height - 1) {
        const availPt = Math.max(80, remaining());
        const slicePxH = Math.min(it.canvas.height - yPx, Math.max(1, Math.floor(availPt * pxPerPt)));
        const sliceCanvas = cropCanvasVertical(it.canvas, yPx, slicePxH);
        const sliceDrawH = (sliceCanvas.height / sliceCanvas.width) * it.drawW;
        const isLast = yPx + slicePxH >= it.canvas.height - 1;
        placeCanvasOnCurrentPage(sliceCanvas, it.drawW, sliceDrawH, isLast ? it.gapAfterPt : 0, false);
        yPx += slicePxH;
        if (!isLast) flushPage();
      }
    }
    flushPage();

    // Step 2: Encode JPEG streams and serialize PDF 1.4 binary with exact xref byte offsets
    const objects = [];
    const reserveObj = () => {
      objects.push(null);
      return objects.length;
    };

    const catalogId = reserveObj();
    const pagesId = reserveObj();
    const pageObjIds = [];

    for (const placements of pages) {
      const pageId = reserveObj();
      const contentId = reserveObj();
      pageObjIds.push(pageId);

      const xobjEntries = [];
      const streamLines = [];

      placements.forEach((pl, idx) => {
        const jpg = canvasToJpegBytes(pl.canvas, quality);
        const imgId = reserveObj();
        const imgName = `Im${idx + 1}`;
        xobjEntries.push(`/${imgName} ${imgId} 0 R`);

        const imgHeader = toAsciiBytes(
          `<< /Type /XObject /Subtype /Image /Width ${jpg.width} /Height ${jpg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.bytes.length} >>\nstream\n`
        );
        const imgFooter = toAsciiBytes(`\nendstream`);
        objects[imgId - 1] = concatByteArrays([imgHeader, jpg.bytes, imgFooter]);

        const yBottomPt = A4_HEIGHT_PT - pl.yTopPt - pl.drawH;
        streamLines.push(
          `q ${pl.drawW.toFixed(2)} 0 0 ${pl.drawH.toFixed(2)} ${pl.xPt.toFixed(2)} ${yBottomPt.toFixed(2)} cm /${imgName} Do Q`
        );
      });

      const contentBytes = toAsciiBytes(streamLines.join("\n") + "\n");
      objects[contentId - 1] = concatByteArrays([
        toAsciiBytes(`<< /Length ${contentBytes.length} >>\nstream\n`),
        contentBytes,
        toAsciiBytes(`endstream`)
      ]);

      objects[pageId - 1] = toAsciiBytes(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${A4_WIDTH_PT.toFixed(2)} ${A4_HEIGHT_PT.toFixed(2)}] ` +
          `/Resources << /XObject << ${xobjEntries.join(" ")} >> >> /Contents ${contentId} 0 R >>`
      );
    }

    objects[catalogId - 1] = toAsciiBytes(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    objects[pagesId - 1] = toAsciiBytes(
      `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>`
    );

    const fileParts = [];
    const header = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]);
    fileParts.push(header);
    let offset = header.length;

    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(offset);
      const pre = toAsciiBytes(`${i + 1} 0 obj\n`);
      const body = objects[i];
      const post = toAsciiBytes(`\nendobj\n`);
      fileParts.push(pre, body, post);
      offset += pre.length + body.length + post.length;
    }

    const xrefOffset = offset;
    const xrefLines = [`xref`, `0 ${objects.length + 1}`, `0000000000 65535 f `];
    for (let i = 1; i <= objects.length; i++) {
      xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n `);
    }
    const trailer =
      xrefLines.join("\r\n") +
      `\r\ntrailer\r\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\r\nstartxref\r\n${xrefOffset}\r\n%%EOF\r\n`;
    fileParts.push(toAsciiBytes(trailer));

    const bytes = concatByteArrays(fileParts);
    const blob = new Blob([bytes], { type: "application/pdf" });
    return { bytes, blob, pageCount: pageObjIds.length };
  }

  const api = { A4_WIDTH_PT, A4_HEIGHT_PT, CONTENT_W_PT, CONTENT_H_PT, buildPdfFromCanvasItems };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CxPhotoPdf = api;
})(typeof window !== "undefined" ? window : globalThis);
