import { timingSafeEqual } from "node:crypto";
export const PAIR_COOKIE = "grind_device";
export function sameToken(
  value: string | undefined,
  expected: string | undefined,
): boolean {
  if (
    !value ||
    !expected ||
    value.length !== expected.length ||
    value.length > 256
  )
    return false;
  const a = Buffer.from(value),
    b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
