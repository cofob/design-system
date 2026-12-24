/**
 * QR code in byte mode with error correction level M, versions 1 to 6. That is up to 106 bytes, enough for the
 * address of a two-factor setup. The names follow ISO/IEC 18004.
 */
const versions = [
  { size: 21, ecc: 10, blocks: 1, words: 26 },
  { size: 25, ecc: 16, blocks: 1, words: 44 },
  { size: 29, ecc: 26, blocks: 1, words: 70 },
  { size: 33, ecc: 18, blocks: 2, words: 100 },
  { size: 37, ecc: 24, blocks: 2, words: 134 },
  { size: 41, ecc: 16, blocks: 4, words: 172 },
];

const masks: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Multiplies in the field GF(256) of the QR code. */
function multiply(left: number, right: number): number {
  let result = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((right >>> bit) & 1) * left;
  }
  return result;
}

function createDivisor(degree: number): number[] {
  const divisor = [...Array<number>(degree - 1).fill(0), 1];
  let root = 1;
  for (let step = 0; step < degree; step += 1) {
    for (let index = 0; index < degree; index += 1)
      divisor[index] = multiply(divisor[index]!, root) ^ (divisor[index + 1] ?? 0);
    root = multiply(root, 2);
  }
  return divisor;
}

/** Reed-Solomon error correction words of one block. */
function correct(data: readonly number[], divisor: readonly number[]): number[] {
  const rest = divisor.map(() => 0);
  for (const word of data) {
    const factor = word ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((value, index) => (rest[index]! ^= multiply(value, factor)));
  }
  return rest;
}

function createWords(text: string) {
  const bytes = [...new TextEncoder().encode(text)];
  const version = versions.find(({ words, ecc, blocks }) => words - ecc * blocks >= bytes.length + 2);
  if (!version) throw new RangeError("The text is too long for this QR code.");
  const { words, ecc, blocks } = version;
  const capacity = words - ecc * blocks;

  // Mode 0100, the length in 8 bits, the bytes, and the terminator 0000. The nibbles do not align with bytes.
  const nibbles = [
    4,
    bytes.length >> 4,
    bytes.length & 15,
    ...bytes.flatMap((byte) => [byte >> 4, byte & 15]),
    0,
  ];
  const data: number[] = [];
  for (let index = 0; index < nibbles.length; index += 2)
    data.push((nibbles[index]! << 4) | nibbles[index + 1]!);
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  const divisor = createDivisor(ecc);
  const long = capacity % blocks;
  const length = Math.floor(capacity / blocks);
  let offset = 0;
  const parts = Array.from({ length: blocks }, (_, index) => {
    const part = data.slice(offset, (offset += length + (index >= blocks - long ? 1 : 0)));
    return { part, correction: correct(part, divisor) };
  });
  // The blocks alternate word by word, so that a stain damages each block only a little.
  const interleave = (columns: readonly number[][]) =>
    Array.from({ length: Math.max(...columns.map((column) => column.length)) }, (_, index) =>
      columns.flatMap((column) => column[index] ?? []),
    ).flat();
  return {
    size: version.size,
    words: [
      ...interleave(parts.map(({ part }) => part)),
      ...interleave(parts.map(({ correction }) => correction)),
    ],
  };
}

type Grid = (boolean | undefined)[][];

function drawPatterns(size: number): Grid {
  const grid: Grid = Array.from({ length: size }, () => Array.from({ length: size }));
  const set = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) grid[y]![x] = dark;
  };
  const square = (centerX: number, centerY: number, radius: number, light: number) => {
    for (let y = -radius; y <= radius; y += 1)
      for (let x = -radius; x <= radius; x += 1) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        set(centerX + x, centerY + y, ring !== light && ring !== 4);
      }
  };
  for (let index = 8; index < size - 8; index += 1) {
    set(index, 6, index % 2 === 0);
    set(6, index, index % 2 === 0);
  }
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    square(x!, y!, 4, 2);
  if (size > 21) square(size - 7, size - 7, 2, 1);
  return grid;
}

/** Level M is 00, so the format holds only the mask. */
function drawFormat(grid: Grid, mask: number) {
  let rest = mask;
  for (let bit = 0; bit < 10; bit += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const bits = ((mask << 10) | rest) ^ 0x5412;
  const size = grid.length;
  for (let index = 0; index < 15; index += 1) {
    const dark = ((bits >>> index) & 1) === 1;
    const row = index < 6 ? index : index < 8 ? index + 1 : size - 15 + index;
    const column = index < 8 ? size - 1 - index : index === 8 ? 7 : 14 - index;
    grid[row]![8] = dark;
    grid[8]![column] = dark;
  }
  grid[size - 8]![8] = true;
}

/** Fills the free modules from the bottom right corner, in columns of two that go up and down. */
function drawWords(grid: Grid, words: readonly number[], mask: number) {
  const size = grid.length;
  let position = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const y = up ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (grid[y]![x] !== undefined) continue;
        const dark = (((words[position >> 3] ?? 0) >>> (7 - (position & 7))) & 1) === 1;
        grid[y]![x] = dark !== masks[mask]!(x, y);
        position += 1;
      }
    }
    up = !up;
  }
}

/** A low penalty means a pattern that is easy to scan. */
function getPenalty(grid: boolean[][]): number {
  const size = grid.length;
  const columns = grid.map((_, x) => grid.map((row) => row[x]!));
  let penalty = 0;
  for (const line of [...grid, ...columns]) {
    const text = line.map(Number).join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) penalty += run.length - 2;
    for (let index = 0; index <= size - 11; index += 1)
      if (/^(10111010000|00001011101)$/.test(text.slice(index, index + 11))) penalty += 40;
  }
  let dark = 0;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const module = grid[y]![x]!;
      dark += Number(module);
      if (
        x > 0 &&
        y > 0 &&
        [grid[y]![x - 1], grid[y - 1]![x], grid[y - 1]![x - 1]].every((one) => one === module)
      )
        penalty += 3;
    }
  return penalty + Math.floor(Math.abs((dark * 20) / size ** 2 - 10)) * 10;
}

/** Rows of modules. `true` is dark. */
export function createQrCode(text: string): boolean[][] {
  const { size, words } = createWords(text);
  const codes = masks.map((_, mask) => {
    const grid = drawPatterns(size);
    drawFormat(grid, mask);
    drawWords(grid, words, mask);
    return grid as boolean[][];
  });
  return codes.reduce((best, code) => (getPenalty(code) < getPenalty(best) ? code : best));
}
