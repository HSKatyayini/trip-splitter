export type DecimalParse =
  | { ok: true; /** The number multiplied by 100: rupees → paise, percent → basis points. */ value: number }
  | { ok: false; reason: 'empty' | 'negative' | 'format' | 'precision' };

/**
 * Parses a non-negative decimal with at most 2 decimal places into an integer
 * number of hundredths, using string maths only (no floating point).
 */
export function parseDecimal(raw: string): DecimalParse {
  const text = raw.trim();
  if (text === '') return { ok: false, reason: 'empty' };
  if (/^-\s*\d*\.?\d+$/.test(text)) return { ok: false, reason: 'negative' };
  if (/^\d+\.\d{3,}$/.test(text)) return { ok: false, reason: 'precision' };
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return { ok: false, reason: 'format' };
  const [whole = '0', fraction = ''] = text.split('.');
  return { ok: true, value: Number(whole) * 100 + Number(fraction.padEnd(2, '0')) };
}

/** Formats paise in Indian grouping: 10000000 → ₹1,00,000.00 */
export function formatINR(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = String(Math.floor(abs / 100));
  const fraction = String(abs % 100).padStart(2, '0');
  const lastThree = rupees.slice(-3);
  const rest = rupees.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
  return `${sign}₹${grouped}.${fraction}`;
}

/** Basis points (hundredths of a percent) → "33.33" / "99.5" */
export function formatPercent(basisPoints: number): string {
  return String(basisPoints / 100);
}
