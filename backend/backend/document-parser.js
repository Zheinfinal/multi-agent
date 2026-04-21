"use strict";

const path = require("node:path");
const zlib = require("node:zlib");

const DOCX_MIME_TYPES = new Set([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const PDF_MIME_TYPES = new Set(["application/pdf"]);
const TEXT_MIME_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "application/octet-stream",
]);
const MAX_DOCX_ENTRY_COUNT = 2048;
const MAX_DOCX_ENTRY_BYTES = 6 * 1024 * 1024;
const MAX_PDF_STREAM_INFLATE_BYTES = 6 * 1024 * 1024;
const MAX_EXTRACTED_TEXT_CHARS = 160 * 1024;

function createDocumentError(message, statusCode = 422) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.expose = true;
  return error;
}

function decodeTextBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    return "";
  }

  if (buffer.length >= 2) {
    const bomUtf16Le = buffer[0] === 0xff && buffer[1] === 0xfe;
    const bomUtf16Be = buffer[0] === 0xfe && buffer[1] === 0xff;
    if (bomUtf16Le || bomUtf16Be) {
      const content = buffer.subarray(2);
      if (bomUtf16Be) {
        return new TextDecoder("utf-16be").decode(content);
      }
      return content.toString("utf16le");
    }
  }

  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return buffer.subarray(3).toString("utf8");
  }

  let zeroBytes = 0;
  for (const value of buffer) {
    if (value === 0) {
      zeroBytes += 1;
    }
  }

  if (zeroBytes > 0 && zeroBytes / buffer.length > 0.2) {
    return buffer.toString("utf16le");
  }

  return buffer.toString("utf8");
}

function decodeXmlEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function collapseExtractedText(value) {
  return String(value || "")
    .replace(/\r/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isReadableExtractedText(value) {
  const text = collapseExtractedText(value);
  if (text.length < 8) {
    return false;
  }

  const meaningful = (text.match(/[A-Za-z0-9\u4e00-\u9fff]/g) || []).length;
  return meaningful >= Math.max(4, Math.floor(text.length * 0.18));
}

function buildTextPreview(value, maxLength = 180) {
  const compact = collapseExtractedText(value).replace(/\n+/g, " ").trim();
  if (!compact) {
    return "";
  }
  if (compact.length <= maxLength) {
    return compact;
  }
  return `${compact.slice(0, maxLength).trim()}…`;
}

function capExtractedText(value) {
  const normalized = collapseExtractedText(value);
  if (normalized.length <= MAX_EXTRACTED_TEXT_CHARS) {
    return normalized;
  }
  return collapseExtractedText(normalized.slice(0, MAX_EXTRACTED_TEXT_CHARS));
}

function findZipEndOfCentralDirectory(buffer) {
  const signature = 0x06054b50;
  const minimumLength = 22;
  for (let index = buffer.length - minimumLength; index >= 0; index -= 1) {
    if (buffer.readUInt32LE(index) === signature) {
      return index;
    }
  }
  return -1;
}

function readZipEntries(buffer) {
  const eocdOffset = findZipEndOfCentralDirectory(buffer);
  if (eocdOffset === -1) {
    throw createDocumentError("DOCX 文件结构无效，暂时无法解析");
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  if (totalEntries > MAX_DOCX_ENTRY_COUNT) {
    throw createDocumentError("DOCX 文件结构过于复杂，暂时无法解析");
  }
  const centralDirectoryOffset = buffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();
  let cursor = centralDirectoryOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) {
      break;
    }

    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const fileName = buffer
      .subarray(cursor + 46, cursor + 46 + fileNameLength)
      .toString("utf8");

    entries.set(fileName, {
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });

    cursor += 46 + fileNameLength + extraLength + commentLength;
  }

  return entries;
}

function extractZipEntry(buffer, entryName) {
  const entries = readZipEntries(buffer);
  const entry = entries.get(entryName);
  if (!entry) {
    return null;
  }

  const localHeaderOffset = entry.localHeaderOffset;
  if (
    localHeaderOffset + 30 > buffer.length ||
    buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50
  ) {
    return null;
  }

  const fileNameLength = buffer.readUInt16LE(localHeaderOffset + 26);
  const extraLength = buffer.readUInt16LE(localHeaderOffset + 28);
  const dataStart = localHeaderOffset + 30 + fileNameLength + extraLength;
  const dataEnd = dataStart + entry.compressedSize;
  const compressed = buffer.subarray(dataStart, dataEnd);
  if (
    entry.compressedSize > MAX_DOCX_ENTRY_BYTES ||
    entry.uncompressedSize > MAX_DOCX_ENTRY_BYTES
  ) {
    throw createDocumentError("DOCX 正文体积过大，暂时无法解析");
  }

  if (entry.compressionMethod === 0) {
    return compressed;
  }

  if (entry.compressionMethod === 8) {
    try {
      return zlib.inflateRawSync(compressed, { maxOutputLength: MAX_DOCX_ENTRY_BYTES });
    } catch (error) {
      try {
        return zlib.inflateSync(compressed, { maxOutputLength: MAX_DOCX_ENTRY_BYTES });
      } catch (fallbackError) {
        throw createDocumentError("DOCX 正文解压失败或超过安全限制，暂时无法解析");
      }
    }
  }

  throw createDocumentError("DOCX 使用了当前版本暂不支持的压缩方式");
}

function extractDocxText(buffer) {
  const documentXmlBuffer = extractZipEntry(buffer, "word/document.xml");
  if (!documentXmlBuffer) {
    throw createDocumentError("DOCX 中缺少正文内容，暂时无法解析");
  }

  const xml = decodeTextBuffer(documentXmlBuffer);
  const normalized = decodeXmlEntities(
    xml
      .replace(/<w:tab[^>]*\/>/gi, "\t")
      .replace(/<w:br[^>]*\/>/gi, "\n")
      .replace(/<w:cr[^>]*\/>/gi, "\n")
      .replace(/<\/w:p>/gi, "\n")
      .replace(/<\/w:tr>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  );

  return capExtractedText(normalized);
}

function decodePdfLiteralString(value) {
  let result = "";
  for (let index = 0; index < value.length; index += 1) {
    const current = value[index];
    if (current !== "\\") {
      result += current;
      continue;
    }

    const next = value[index + 1] || "";
    if (/[0-7]/.test(next)) {
      const octal = value.slice(index + 1, index + 4).match(/^[0-7]{1,3}/)?.[0] || "";
      if (octal) {
        result += String.fromCharCode(parseInt(octal, 8));
        index += octal.length;
        continue;
      }
    }

    const replacements = {
      n: "\n",
      r: "\r",
      t: "\t",
      b: "\b",
      f: "\f",
      "(": "(",
      ")": ")",
      "\\": "\\",
    };
    result += Object.prototype.hasOwnProperty.call(replacements, next) ? replacements[next] : next;
    index += 1;
  }
  return result;
}

function decodePdfHexString(value) {
  const normalized = String(value || "").replace(/\s+/g, "");
  if (!normalized) {
    return "";
  }

  const evenValue = normalized.length % 2 === 0 ? normalized : `${normalized}0`;
  const buffer = Buffer.from(evenValue, "hex");
  if (!buffer.length) {
    return "";
  }

  const looksUtf16Be =
    buffer.length >= 2 &&
    buffer.length % 2 === 0 &&
    buffer.subarray(0, Math.min(buffer.length, 12)).includes(0);
  if (looksUtf16Be) {
    try {
      return new TextDecoder("utf-16be").decode(buffer);
    } catch (error) {
      // Fall through to latin1.
    }
  }

  return buffer.toString("latin1");
}

function extractPdfStringsFromArray(arrayContent) {
  const fragments = [];
  const tokenPattern = /\((?:\\.|[^\\()])*\)|<[\da-fA-F\s]+>/g;
  let match;
  while ((match = tokenPattern.exec(arrayContent))) {
    const token = match[0];
    if (token.startsWith("(")) {
      fragments.push(decodePdfLiteralString(token.slice(1, -1)));
    } else {
      fragments.push(decodePdfHexString(token.slice(1, -1)));
    }
  }
  return fragments;
}

function extractPdfTextFromStream(text) {
  const fragments = [];
  const literalPattern = /\(((?:\\.|[^\\()])*)\)\s*(?:Tj|'|")/g;
  const hexPattern = /<([\da-fA-F\s]+)>\s*Tj/g;
  const arrayPattern = /\[(.*?)\]\s*TJ/gs;

  let match;
  while ((match = literalPattern.exec(text))) {
    fragments.push(decodePdfLiteralString(match[1]));
  }
  while ((match = hexPattern.exec(text))) {
    fragments.push(decodePdfHexString(match[1]));
  }
  while ((match = arrayPattern.exec(text))) {
    fragments.push(...extractPdfStringsFromArray(match[1]));
  }

  return fragments.join(" ");
}

function decodePdfStreamBuffer(streamBuffer, dictionaryText) {
  const flate = /\/Filter\s*(?:\[\s*)?\/FlateDecode\b/i.test(dictionaryText);
  if (!flate) {
    return streamBuffer;
  }

  const trimmed =
    streamBuffer.length >= 2 &&
    streamBuffer[streamBuffer.length - 2] === 0x0d &&
    streamBuffer[streamBuffer.length - 1] === 0x0a
      ? streamBuffer.subarray(0, streamBuffer.length - 2)
      : streamBuffer.length >= 1 && (streamBuffer[streamBuffer.length - 1] === 0x0a || streamBuffer[streamBuffer.length - 1] === 0x0d)
        ? streamBuffer.subarray(0, streamBuffer.length - 1)
        : streamBuffer;

  try {
    return zlib.inflateSync(trimmed, { maxOutputLength: MAX_PDF_STREAM_INFLATE_BYTES });
  } catch (error) {
    try {
      return zlib.inflateRawSync(trimmed, { maxOutputLength: MAX_PDF_STREAM_INFLATE_BYTES });
    } catch (fallbackError) {
      throw createDocumentError("PDF 内容流解压失败或超过安全限制，暂时无法解析");
    }
  }
}

function extractPdfText(buffer) {
  const raw = buffer.toString("latin1");
  const streamHeaderPattern = /<<(?:[\s\S]*?)>>\s*stream\r?\n/g;
  const chunks = [];
  let match;

  while ((match = streamHeaderPattern.exec(raw))) {
    const header = match[0];
    const streamStart = match.index + header.length;
    const streamEnd = raw.indexOf("endstream", streamStart);
    if (streamEnd === -1) {
      continue;
    }

    const dictionaryText = header.replace(/\s*stream\r?\n$/i, "");
    const streamBuffer = buffer.subarray(streamStart, streamEnd);
    let decodedBuffer;
    try {
      decodedBuffer = decodePdfStreamBuffer(streamBuffer, dictionaryText);
    } catch (error) {
      continue;
    }

    const streamText = decodedBuffer.toString("latin1");
    if (!/(?:Tj|TJ|'|")/.test(streamText)) {
      continue;
    }

    const extracted = extractPdfTextFromStream(streamText);
    if (extracted) {
      chunks.push(extracted);
    }
  }

  return capExtractedText(chunks.join("\n"));
}

function resolveDocumentKind(mimeType, fileName) {
  const normalizedMime = String(mimeType || "").trim().toLowerCase();
  const extension = path.extname(String(fileName || "")).toLowerCase();

  if (PDF_MIME_TYPES.has(normalizedMime) || extension === ".pdf") {
    return "pdf";
  }

  if (DOCX_MIME_TYPES.has(normalizedMime) || extension === ".docx") {
    return "docx";
  }

  if (TEXT_MIME_TYPES.has(normalizedMime) || extension === ".txt" || extension === ".md") {
    return extension === ".md" ? "md" : "txt";
  }

  return "";
}

function extractDocumentText({ buffer, mimeType, fileName }) {
  const kind = resolveDocumentKind(mimeType, fileName);
  if (!kind) {
    throw createDocumentError("当前仅支持文本型 PDF、DOCX、TXT 和 MD 文档");
  }

  let extractedText = "";
  if (kind === "pdf") {
    extractedText = extractPdfText(buffer);
    if (!isReadableExtractedText(extractedText)) {
      throw createDocumentError("这个 PDF 暂时无法提取可读文本，可能是扫描件或图片型 PDF");
    }
  } else if (kind === "docx") {
    extractedText = extractDocxText(buffer);
    if (!isReadableExtractedText(extractedText)) {
      throw createDocumentError("这个 DOCX 暂时无法提取可读正文，请确认文档内容不是空白或异常结构");
    }
  } else {
    extractedText = capExtractedText(decodeTextBuffer(buffer));
    if (!isReadableExtractedText(extractedText)) {
      throw createDocumentError("这个文档没有可用的正文内容");
    }
  }

  return {
    text: extractedText,
    textPreview: buildTextPreview(extractedText),
  };
}

module.exports = {
  DOCX_MIME_TYPES,
  PDF_MIME_TYPES,
  TEXT_MIME_TYPES,
  extractDocumentText,
};
