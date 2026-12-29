// Zero-dependency UTF-8 ZIP writer (Store mode, ideal for JPG/PNG photos & Chinese filenames)
(function (global) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c >>> 0;
  }

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function toUtf8(str) {
    return new TextEncoder().encode(String(str || ""));
  }

  function deduplicatePath(path, usedSet) {
    const rawSegs = String(path || "file")
      .replace(/[\x00-\x1f\x7f]+/g, "")
      .replace(/\\/g, "/")
      .split("/");
    const safeSegs = [];
    for (const seg of rawSegs) {
      let s = seg.replace(/[. ]+$/, "").trim();
      if (!s || s === "." || s === "..") continue;
      if (/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s)) s = `_${s}`;
      safeSegs.push(s);
    }
    const clean = safeSegs.length ? safeSegs.join("/") : "file";
    if (!usedSet.has(clean)) {
      usedSet.add(clean);
      return clean;
    }
    const dotIdx = clean.lastIndexOf(".");
    const slashIdx = clean.lastIndexOf("/");
    const hasExt = dotIdx > slashIdx + 1;
    const base = hasExt ? clean.slice(0, dotIdx) : clean;
    const ext = hasExt ? clean.slice(dotIdx) : "";
    let counter = 2;
    while (usedSet.has(`${base}_${counter}${ext}`)) counter++;
    const unique = `${base}_${counter}${ext}`;
    usedSet.add(unique);
    return unique;
  }

  function buildZipBlob(entries) {
    // entries: [{ name: "folder/file.jpg", content: string | Uint8Array }]
    if (!Array.isArray(entries)) throw new Error("ZIP 条目格式无效");
    if (entries.length > 65535) {
      throw new Error("ZIP 文件数量超过标准上限（65535），请分批导出");
    }
    const localParts = [];
    const centralParts = [];
    const usedNames = new Set();
    let offset = 0;

    const now = new Date();
    const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
    const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

    for (const entry of entries) {
      const uniqueName = deduplicatePath(entry.name, usedNames);
      const nameBytes = toUtf8(uniqueName);
      const dataBytes = entry.content instanceof Uint8Array ? entry.content : toUtf8(entry.content);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (30 bytes + name)
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);     // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true);      // store (no compression)
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, dataBytes);

      // Central directory header (46 bytes + name)
      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + dataBytes.length;
      if (offset > 0xffffffff) {
        throw new Error("ZIP 总大小超过 4GB（ZIP32 上限），请分批导出");
      }
    }

    const centralOffset = offset;
    let centralSize = 0;
    for (const c of centralParts) centralSize += c.length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, centralOffset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: "application/zip" });
  }

  const api = { buildZipBlob };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CxPhotoZip = api;
})(typeof window !== "undefined" ? window : globalThis);
