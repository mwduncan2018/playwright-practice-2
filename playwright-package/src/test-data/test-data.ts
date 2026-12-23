import { randomInt } from 'node:crypto';

export function uniqueSuffix(): string {
  const time = Date.now().toString(36);
  const random = randomInt(36 ** 3)
    .toString(36)
    .padStart(3, '0');
  return `${time}${random}`.toUpperCase();
}

export function dateFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
