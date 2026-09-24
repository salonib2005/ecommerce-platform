import { describe, it, expect } from 'vitest';
import { formatMoney, slugify, generateOrderNumber } from '@/lib/utils';

describe('formatMoney', () => {
  it('formats whole dollar amounts', () => {
    expect(formatMoney(10000)).toBe('$100.00');
  });

  it('formats amounts with cents', () => {
    expect(formatMoney(1999)).toBe('$19.99');
  });

  it('formats zero correctly', () => {
    expect(formatMoney(0)).toBe('$0.00');
  });
});

describe('slugify', () => {
  it('lowercases and replaces spaces with hyphens', () => {
    expect(slugify('Wireless Headphones')).toBe('wireless-headphones');
  });

  it('strips special characters', () => {
    expect(slugify("Men's T-Shirt (Blue)!!")).toBe('men-s-t-shirt-blue');
  });

  it('trims leading/trailing hyphens', () => {
    expect(slugify('  --Hello World--  ')).toBe('hello-world');
  });
});

describe('generateOrderNumber', () => {
  it('matches the expected ORD-YYYYMMDD-XXXXXX pattern', () => {
    expect(generateOrderNumber()).toMatch(/^ORD-\d{8}-[A-Z0-9]{6}$/);
  });

  it('generates unique values across calls', () => {
    const a = generateOrderNumber();
    const b = generateOrderNumber();
    expect(a).not.toBe(b);
  });
});
