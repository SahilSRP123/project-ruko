/**
 * Minimal deterministic QR Code Version 5-L (37x37 modules, up to 106 UTF-8 bytes)
 * encoder used to render real scannable QR images for sample payment requests.
 */

const VERSION_5_SIZE = 37;
const DATA_CODEWORDS = 108;
const EC_CODEWORDS = 26;
const MAX_BYTE_LENGTH = 106;

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

const RS_GENERATOR = buildGeneratorPoly(EC_CODEWORDS);

export interface QrMatrix {
  size: number;
  modules: Uint8Array;
}

export function encodeQrMatrix(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MAX_BYTE_LENGTH) {
    throw new Error(`QR payload exceeds ${MAX_BYTE_LENGTH} bytes.`);
  }

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode (0100), 8-bit character count, payload bytes
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) {
    pushBits(b, 8);
  }
  for (let i = 0; i < 4 && bits.length < DATA_CODEWORDS * 8; i++) {
    bits.push(0);
  }
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCW: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) {
      val = (val << 1) | bits[i + j];
    }
    dataCW.push(val);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCW.length < DATA_CODEWORDS) {
    dataCW.push(padBytes[padIdx++ % 2]);
  }

  // Reed-Solomon error correction
  const ec = new Array<number>(EC_CODEWORDS).fill(0);
  for (const d of dataCW) {
    const factor = d ^ (ec.shift() ?? 0);
    ec.push(0);
    for (let i = 0; i < EC_CODEWORDS; i++) {
      ec[i] ^= gfMul(RS_GENERATOR[i + 1], factor);
    }
  }

  const allBits: number[] = [];
  for (const cw of [...dataCW, ...ec]) {
    for (let i = 7; i >= 0; i--) {
      allBits.push((cw >> i) & 1);
    }
  }
  for (let i = 0; i < 7; i++) {
    allBits.push(0);
  }

  const N = VERSION_5_SIZE;
  const modules = new Uint8Array(N * N);
  const isFunc = new Uint8Array(N * N);

  const setMod = (r: number, c: number, val: number, func = true) => {
    if (r < 0 || c < 0 || r >= N || c >= N) return;
    modules[r * N + c] = val ? 1 : 0;
    if (func) isFunc[r * N + c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || c < 0 || r >= N || c >= N) continue;
        const on =
          dr >= 0 &&
          dr <= 6 &&
          dc >= 0 &&
          dc <= 6 &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setMod(r, c, on ? 1 : 0, true);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Version 5 alignment pattern centered at (30, 30)
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setMod(30 + dr, 30 + dc, on ? 1 : 0, true);
    }
  }

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    setMod(6, i, i % 2 === 0 ? 1 : 0, true);
    setMod(i, 6, i % 2 === 0 ? 1 : 0, true);
  }

  // Dark module at (4*version + 9, 8) = (29, 8)
  setMod(29, 8, 1, true);

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunc[8 * N + i] = 1;
      isFunc[i * N + 8] = 1;
    }
  }
  for (let i = N - 8; i < N; i++) {
    isFunc[8 * N + i] = 1;
    isFunc[i * N + 8] = 1;
  }

  // Place data bits with mask 0: (r + c) % 2 === 0
  let bitIdx = 0;
  let upward = true;
  for (let col = N - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < N; i++) {
      const r = upward ? N - 1 - i : i;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (isFunc[r * N + c]) continue;
        let bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        if ((r + c) % 2 === 0) bit ^= 1;
        modules[r * N + c] = bit;
      }
    }
    upward = !upward;
  }

  // Format bits for EC level L (01) and Mask 0 (000)
  const fmtData = 0b01000;
  let rem = fmtData << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= 0b10100110111 << (i - 10);
    }
  }
  const fmt = ((fmtData << 10) | rem) ^ 0b101010000010010;
  const fmtBit = (i: number) => (fmt >> i) & 1;

  const coords1: Array<[number, number]> = [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
    [8, 4],
    [8, 5],
    [8, 7],
    [8, 8],
    [7, 8],
    [5, 8],
    [4, 8],
    [3, 8],
    [2, 8],
    [1, 8],
    [0, 8],
  ];
  const coords2: Array<[number, number]> = [
    [N - 1, 8],
    [N - 2, 8],
    [N - 3, 8],
    [N - 4, 8],
    [N - 5, 8],
    [N - 6, 8],
    [N - 7, 8],
    [8, N - 8],
    [8, N - 7],
    [8, N - 6],
    [8, N - 5],
    [8, N - 4],
    [8, N - 3],
    [8, N - 2],
    [8, N - 1],
  ];

  for (let i = 0; i < 15; i++) {
    const bit = fmtBit(14 - i);
    modules[coords1[i][0] * N + coords1[i][1]] = bit;
    modules[coords2[i][0] * N + coords2[i][1]] = bit;
  }

  return { size: N, modules };
}

export function renderQrToRgba(
  text: string,
  scale = 8,
  quietZone = 4
): { width: number; height: number; data: Uint8ClampedArray } {
  const { size, modules } = encodeQrMatrix(text);
  const dim = (size + quietZone * 2) * scale;
  const data = new Uint8ClampedArray(dim * dim * 4);
  data.fill(255);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r * size + c] === 1) {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const y = (r + quietZone) * scale + dy;
            const x = (c + quietZone) * scale + dx;
            const idx = (y * dim + x) * 4;
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 255;
          }
        }
      }
    }
  }

  return { width: dim, height: dim, data };
}

export async function createQrImageFile(text: string, fileName: string): Promise<File> {
  const { width, height, data } = renderQrToRgba(text, 8, 4);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas to build QR image.');
  }
  const imageData = new ImageData(new Uint8ClampedArray(data), width, height);
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error('Could not encode QR PNG image.'));
      }
    }, 'image/png');
  });

  return new File([blob], fileName, { type: 'image/png' });
}
