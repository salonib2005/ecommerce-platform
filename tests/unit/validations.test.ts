import { describe, it, expect } from 'vitest';
import { registerSchema, cartItemSchema, productQuerySchema } from '@/lib/validations';

describe('registerSchema', () => {
  it('accepts a valid registration payload', () => {
    const result = registerSchema.safeParse({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password1',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a password without an uppercase letter', () => {
    const result = registerSchema.safeParse({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'password1',
    });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid email', () => {
    const result = registerSchema.safeParse({
      name: 'Jane Doe',
      email: 'not-an-email',
      password: 'Password1',
    });
    expect(result.success).toBe(false);
  });
});

describe('cartItemSchema', () => {
  it('rejects a quantity of zero', () => {
    const result = cartItemSchema.safeParse({ productId: 'p1', quantity: 0 });
    expect(result.success).toBe(false);
  });

  it('rejects a quantity over 99', () => {
    const result = cartItemSchema.safeParse({ productId: 'p1', quantity: 100 });
    expect(result.success).toBe(false);
  });
});

describe('productQuerySchema', () => {
  it('applies default sort and limit', () => {
    const result = productQuerySchema.parse({});
    expect(result.sort).toBe('newest');
    expect(result.limit).toBe(12);
  });

  it('coerces string query params to numbers', () => {
    const result = productQuerySchema.parse({ minPrice: '500', maxPrice: '1000' });
    expect(result.minPrice).toBe(500);
    expect(result.maxPrice).toBe(1000);
  });
});
