import { randomInt } from 'node:crypto';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function uniqueSku(): string {
  const letters = Array.from({ length: 2 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
  return `Z${letters}-${String(randomInt(10_000)).padStart(4, '0')}`;
}
