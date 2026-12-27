// Custom vector-rendered PNG icons for PH Overtime & Holiday Pay (clock-crescent + peso emblem).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distSeg(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function sampleIcon(u, v) {
  // Normalized coordinates [-1, 1] inside the rounded-friendly icon canvas
  const rOuter = 0.64;
  const rDist = Math.hypot(u, v);
  const ring = Math.abs(rDist - rOuter) <= 0.068;

  // Clock hands (2:00 / overtime angle)
  const hand1 = distSeg(u, v, 0, 0, 0, -0.38) <= 0.062;
  const hand2 = distSeg(u, v, 0, 0, 0.28, 0.16) <= 0.058;
  const hub = rDist <= 0.09;

  // Subtle crescent accent at bottom-left inside ring (night differential cue)
  const moonAdd = Math.hypot(u + 0.24, v + 0.16) <= 0.15;
  const moonCut = Math.hypot(u + 0.18, v + 0.21) <= 0.13;
  const crescent = moonAdd && !moonCut;

  return ring || hand1 || hand2 || hub || crescent;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      // 2x2 supersampling for crisp anti-aliased edges
      let hits = 0;
      for (const sy of [0.25, 0.75]) {
        for (const sx of [0.25, 0.75]) {
          const u = ((x + sx) / n) * 2 - 1;
          const v = ((y + sy) / n) * 2 - 1;
          if (sampleIcon(u, v)) hits++;
        }
      }
      const alpha = hits / 4;
      const r = Math.round(0x24 * (1 - alpha) + 0xf5 * alpha);
      const g = Math.round(0x51 * (1 - alpha) + 0xf3 * alpha);
      const b = Math.round(0x43 * (1 - alpha) + 0xec * alpha);
      const idx = y * (n * 3 + 1) + 1 + x * 3;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
