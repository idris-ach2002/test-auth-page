export const CODE_LENGTH = 6;
export const emptyCode = () => Array<string>(CODE_LENGTH).fill("");

function numeric(value: string) { return value.replace(/\D/g, "").slice(0, CODE_LENGTH); }

export function editCode(digits: readonly string[], index: number, value: string) {
  const clean = numeric(value);
  if (clean.length === CODE_LENGTH) return { digits: clean.split(""), focus: CODE_LENGTH - 1 };
  const next = [...digits];
  next[index] = clean.slice(-1);
  return { digits: next, focus: Math.min(CODE_LENGTH - 1, index + (clean ? 1 : 0)) };
}

export function pasteCode(digits: readonly string[], index: number, value: string) {
  const clean = numeric(value);
  if (!clean) return null;
  if (clean.length === CODE_LENGTH) return { digits: clean.split(""), focus: CODE_LENGTH - 1 };
  const next = [...digits];
  [...clean].forEach((digit, offset) => { if (index + offset < CODE_LENGTH) next[index + offset] = digit; });
  return { digits: next, focus: Math.min(CODE_LENGTH - 1, index + clean.length) };
}
