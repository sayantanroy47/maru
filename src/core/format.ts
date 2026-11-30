/**
 * Numbers written into SVG paths and transforms, every frame: rounded to two
 * or three decimals and turned into text.
 *
 * `(Math.round(v * 100) / 100).toString()` is what these replace, and they
 * give exactly the same text (`format.test.ts` checks millions of values). The
 * original goes through the general number-to-text conversion, which has to
 * find the shortest digits for an arbitrary double; here the rounded value is
 * a whole number of hundredths, and whole numbers turn into text cheaply. The
 * aura alone writes some 260 numbers a frame.
 */

/** Past this many hundredths (or thousandths), use the general conversion. Far beyond any coordinate. */
const LIMIT = 1e12;

/** `value` rounded to two decimals, as text: the same as `(Math.round(value * 100) / 100).toString()`. */
export function fixed2(value: number): string {
  const k = Math.round(value * 100);
  if (!(k > -LIMIT && k < LIMIT)) return (k / 100).toString();
  // -0 and anything that rounds to it print as "0", as the original does.
  if (k === 0) return '0';
  const a = k < 0 ? -k : k;
  const whole = Math.floor(a / 100);
  const part = a - whole * 100;
  let text: string;
  if (part === 0) text = `${whole}`;
  else if (part % 10 === 0) text = `${whole}.${part / 10}`;
  else text = `${whole}.${part < 10 ? '0' : ''}${part}`;
  return k < 0 ? `-${text}` : text;
}

/** `value` rounded to three decimals, as text: the same as `(Math.round(value * 1000) / 1000).toString()`. */
export function fixed3(value: number): string {
  const k = Math.round(value * 1000);
  if (!(k > -LIMIT && k < LIMIT)) return (k / 1000).toString();
  if (k === 0) return '0';
  const a = k < 0 ? -k : k;
  const whole = Math.floor(a / 1000);
  let part = a - whole * 1000;
  let text: string;
  if (part === 0) text = `${whole}`;
  else {
    // Three digits, then the trailing zeros dropped.
    let digits = 3;
    while (part % 10 === 0) {
      part /= 10;
      digits--;
    }
    const pad = digits - (part >= 100 ? 3 : part >= 10 ? 2 : 1);
    text = `${whole}.${pad === 2 ? '00' : pad === 1 ? '0' : ''}${part}`;
  }
  return k < 0 ? `-${text}` : text;
}
