const UNIT_TO_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
} as const;

export const DURATION_REGEX = /^(\d+)([smhd])$/;

/**
 * Переводит строку длительности ("15m", "7d", "12h", "30s") в миллисекунды.
 * Формат совпадает с тем, что понимает jsonwebtoken в `expiresIn`,
 * поэтому TTL cookie / записи в БД всегда совпадает с TTL самого JWT.
 */
export function durationToMs(value: string): number {
  const match = DURATION_REGEX.exec(value);
  if (!match) {
    throw new Error(`Invalid duration "${value}". Expected format like "15m", "7d"`);
  }
  const amount = Number(match[1]);
  const unit = match[2] as keyof typeof UNIT_TO_MS;
  return amount * UNIT_TO_MS[unit];
}
