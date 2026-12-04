import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('../src/api', () => ({
  api: {
    getOrders: vi.fn(),
    getStats: vi.fn(),
    createOrder: vi.fn(),
    updateStatus: vi.fn(),
    deleteOrder: vi.fn(),
    login: vi.fn(),
  },
}));

import { api } from '../src/api';
import { useOrdersStore } from '../src/stores/orders';

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

describe('orders store', () => {
  it('fetchOrders stores the list and total', async () => {
    api.getOrders.mockResolvedValue({
      data: [{ id: 1, product_name: 'Gear', quantity: 10, status: 'Pending' }],
      total: 1,
    });
    const store = useOrdersStore();
    await store.fetchOrders();
    expect(store.orders).toHaveLength(1);
    expect(store.total).toBe(1);
    expect(store.loading).toBe(false);
  });

  it('fetchOrders surfaces API errors', async () => {
    api.getOrders.mockRejectedValue(new Error('Network down'));
    const store = useOrdersStore();
    await store.fetchOrders();
    expect(store.error).toBe('Network down');
    expect(store.orders).toEqual([]);
  });

  it('setFilters resets to page 1 and refetches with the filter', async () => {
    api.getOrders.mockResolvedValue({ data: [], total: 0 });
    const store = useOrdersStore();
    store.page = 4;
    await store.setFilters({ status: 'Pending' });
    expect(store.page).toBe(1);
    expect(api.getOrders).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Pending', page: 1 })
    );
  });

  it('changeStatus replaces the order in place', async () => {
    const store = useOrdersStore();
    store.orders = [{ id: 7, product_name: 'Pump', quantity: 5, status: 'Pending' }];
    api.updateStatus.mockResolvedValue({ id: 7, product_name: 'Pump', quantity: 5, status: 'Completed' });
    api.getStats.mockResolvedValue({ total: 1, byStatus: { Pending: 0, 'In Progress': 0, Completed: 1, Cancelled: 0 } });
    await store.changeStatus(7, 'Completed');
    expect(store.orders[0].status).toBe('Completed');
  });

  it('fetchStats stores the totals for the cards', async () => {
    api.getStats.mockResolvedValue({
      total: 7,
      byStatus: { Pending: 3, 'In Progress': 2, Completed: 1, Cancelled: 1 },
    });
    const store = useOrdersStore();
    await store.fetchStats();
    expect(store.stats.total).toBe(7);
    expect(store.stats.byStatus.Pending).toBe(3);
  });
});
