import { describe, expect, it } from 'vitest';
import { formatINR, parseDecimal } from './money';

describe('parseDecimal', () => {
  it('parses to hundredths without floating point errors', () => {
    expect(parseDecimal('1250.50')).toEqual({ ok: true, value: 125050 });
    expect(parseDecimal('0.1')).toEqual({ ok: true, value: 10 });
    expect(parseDecimal('19.99')).toEqual({ ok: true, value: 1999 });
    expect(parseDecimal(' 7 ')).toEqual({ ok: true, value: 700 });
  });

  it('rejects bad input with a reason', () => {
    expect(parseDecimal('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseDecimal('-5')).toEqual({ ok: false, reason: 'negative' });
    expect(parseDecimal('1.234')).toEqual({ ok: false, reason: 'precision' });
    expect(parseDecimal('abc')).toEqual({ ok: false, reason: 'format' });
    expect(parseDecimal('1e5')).toEqual({ ok: false, reason: 'format' });
  });
});

describe('formatINR', () => {
  it('uses Indian digit grouping', () => {
    expect(formatINR(10000000)).toBe('₹1,00,000.00');
    expect(formatINR(2400000)).toBe('₹24,000.00');
    expect(formatINR(123456789)).toBe('₹12,34,567.89');
    expect(formatINR(99900)).toBe('₹999.00');
    expect(formatINR(5)).toBe('₹0.05');
    expect(formatINR(0)).toBe('₹0.00');
  });
});
