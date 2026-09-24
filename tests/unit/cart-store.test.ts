import { describe, it, expect, beforeEach } from 'vitest';
import { useCartStore } from '@/store/cart-store';

const sampleItem = {
  productId: 'p1',
  name: 'Widget',
  slug: 'widget',
  image: null,
  priceCents: 1000,
  quantity: 1,
};

describe('useCartStore', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], isDrawerOpen: false });
  });

  it('adds a new item', () => {
    useCartStore.getState().optimisticAdd(sampleItem);
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('increments quantity when adding an existing item', () => {
    useCartStore.getState().optimisticAdd(sampleItem);
    useCartStore.getState().optimisticAdd(sampleItem);
    expect(useCartStore.getState().items[0].quantity).toBe(2);
  });

  it('removes an item when quantity is updated to zero', () => {
    useCartStore.getState().optimisticAdd(sampleItem);
    useCartStore.getState().optimisticUpdateQty('p1', 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('computes total cents correctly across multiple items', () => {
    useCartStore.getState().optimisticAdd(sampleItem);
    useCartStore.getState().optimisticAdd({ ...sampleItem, productId: 'p2', priceCents: 500 });
    expect(useCartStore.getState().totalCents()).toBe(1500);
  });

  it('toggles the drawer open and closed', () => {
    useCartStore.getState().openDrawer();
    expect(useCartStore.getState().isDrawerOpen).toBe(true);
    useCartStore.getState().closeDrawer();
    expect(useCartStore.getState().isDrawerOpen).toBe(false);
  });
});
