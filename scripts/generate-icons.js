import fs from "fs";
import zlib from "zlib";

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const crcTable = makeCrcTable();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function writeChunk(type, data) {
  const len = data ? data.length : 0;
  const buf = Buffer.alloc(8 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, "ascii");
  if (data) data.copy(buf, 8);
  const toCrc = buf.subarray(4, 8 + len);
  buf.writeUInt32BE(crc32(toCrc), 8 + len);
  return buf;
}

function generatePng(size, isMaskable = false) {
  // Emerald brand: #0d9488 / rgb(13, 148, 136)
  // Accent amber: #f59e0b / rgb(245, 158, 11)
  const width = size;
  const height = size;
  const rowBytes = 1 + width * 4;
  const raw = Buffer.alloc(rowBytes * height);

  const cx = width / 2;
  const cy = height / 2;
  const r = width * (isMaskable ? 0.38 : 0.44);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowBytes;
    raw[rowOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Background: emerald teal gradient
      const bgR = 13 + Math.floor((10 * y) / height);
      const bgG = 148 + Math.floor((20 * y) / height);
      const bgB = 136 + Math.floor((30 * x) / width);

      if (dist <= r) {
        // Inner badge/circle or character
        if (Math.abs(dx) < r * 0.55 && Math.abs(dy) < r * 0.55) {
          // Warm amber center "B" shape / shopping basket silhouette
          const isBBar = dx >= -r * 0.35 && dx <= -r * 0.15 && Math.abs(dy) <= r * 0.4;
          const isBLoop1 =
            dx >= -r * 0.2 &&
            dx <= r * 0.25 &&
            dy >= -r * 0.38 &&
            dy <= -r * 0.02 &&
            (Math.abs(dx - r * 0.05) > r * 0.12 || Math.abs(dy + r * 0.2) > r * 0.1);
          const isBLoop2 =
            dx >= -r * 0.2 &&
            dx <= r * 0.32 &&
            dy >= 0 &&
            dy <= r * 0.4 &&
            (Math.abs(dx - r * 0.08) > r * 0.14 || Math.abs(dy - r * 0.2) > r * 0.1);

          if (isBBar || isBLoop1 || isBLoop2) {
            raw[pxOffset] = 255; // White letter
            raw[pxOffset + 1] = 255;
            raw[pxOffset + 2] = 255;
            raw[pxOffset + 3] = 255;
            continue;
          }
        }
        // Amber badge background
        raw[pxOffset] = 245;
        raw[pxOffset + 1] = 158;
        raw[pxOffset + 2] = 11;
        raw[pxOffset + 3] = 255;
      } else {
        raw[pxOffset] = bgR;
        raw[pxOffset + 1] = bgG;
        raw[pxOffset + 2] = bgB;
        raw[pxOffset + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits per sample
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // no interlace

  const idatData = zlib.deflateSync(raw);

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = writeChunk("IHDR", ihdr);
  const idatChunk = writeChunk("IDAT", idatData);
  const iendChunk = writeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

if (!fs.existsSync("public")) fs.mkdirSync("public", { recursive: true });

fs.writeFileSync("public/pwa-192x192.png", generatePng(192));
fs.writeFileSync("public/pwa-512x512.png", generatePng(512));
fs.writeFileSync("public/pwa-maskable-512x512.png", generatePng(512, true));
fs.writeFileSync("public/apple-touch-icon.png", generatePng(180));
console.log("PWA PNG icons generated successfully in public/");
