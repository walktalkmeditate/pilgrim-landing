// The pixels of a PNG screenshot, and the WCAG contrast between two colors,
// for checks that must read what is actually painted.
import { inflateSync } from 'node:zlib';

const PAETH = (a, b, c) => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

// Decodes an 8-bit RGB or RGBA PNG (what Chrome's screenshots are).
export function readPng(buf) {
  let off = 8, w = 0, h = 0, kind = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8), data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); kind = data[9]; }
    if (type === 'IDAT') idat.push(data);
    off += 12 + len;
  }
  if (kind !== 2 && kind !== 6) throw new Error('readPng: only RGB and RGBA PNGs, got color type ' + kind);
  const bpp = kind === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      const add = filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? PAETH(a, b, c) : 0;
      px[y * stride + x] = (line[x] + add) & 255;
    }
  }
  const at = (x, y) => [0, 1, 2].map((k) => px[y * stride + x * bpp + k]);
  return { w, h, at };
}

function luminance(rgb) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

export function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
