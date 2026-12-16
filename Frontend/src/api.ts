const API_BASE = 'http://localhost:5179/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || err.title || 'Ошибка запроса');
  }
  return res.json();
}

async function requestDelete(path: string): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || err.title || 'Ошибка удаления');
  }
}

export const api = {
  // Поставки
  getSupplies: () => request<any[]>('/Supplies'),
  getActiveSupplies: () => request<any[]>('/Supplies/active'),
  getSupplyHistory: () => request<any[]>('/Supplies/history'),
  createSupply: (data: any) => request('/Supplies', { method: 'POST', body: JSON.stringify(data) }),
  deleteSupply: (id: number) => requestDelete(`/Supplies/${id}`),

  // Склад
  getInventorySummary: () => request<any[]>('/Inventory/summary'),
  getInventoryBatches: () => request<any[]>('/Inventory/batches'),
  getExpiring: () => request<any[]>('/Inventory/expiring'),
  getSuggestions: () => request<any[]>('/Inventory/suggestions'),

  // Блюда
  getDishes: () => request<any[]>('/Dishes'),
  getStopList: () => request<any[]>('/Dishes/stop-list'),
  getAvailable: () => request<any[]>('/Dishes/available'),
  getHotOffers: () => request<any[]>('/Dishes/hot-offers'),
  createDish: (data: any) => request('/Dishes', { method: 'POST', body: JSON.stringify(data) }),
  deleteDish: (id: number) => requestDelete(`/Dishes/${id}`),

  // Заказы
  getOrders: () => request<any[]>('/Orders'),
  createOrder: (data: any) => request('/Orders', { method: 'POST', body: JSON.stringify(data) }),

  // Продукты
  getProducts: () => request<any[]>('/Products'),
  createProduct: (name: string) => request('/Products', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteProduct: (id: number) => requestDelete(`/Products/${id}`),
};