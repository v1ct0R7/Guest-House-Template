import type { AdminOrder, AdminPayment, ShopItem } from '../../../shared/types/api';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const token = () => sessionStorage.getItem('admin-session') || '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(init?.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body as T;
}
const post = (body: unknown): Pick<RequestInit, 'method' | 'body'> => ({ method: 'POST', body: JSON.stringify(body) });
const patch = (body: unknown): Pick<RequestInit, 'method' | 'body'> => ({ method: 'PATCH', body: JSON.stringify(body) });
const put = (body: unknown): Pick<RequestInit, 'method' | 'body'> => ({ method: 'PUT', body: JSON.stringify(body) });

export const signInAdmin = (username: string, password: string) =>
  request<{ session: string; user: { name: string; role: string } }>('/auth/admin/login', post({ username, password }));
export const dashboard = () => request<{ summary: { bookings: number; orders: number; pendingTransfers: number; pendingBookings: number; pendingCashOrders: number; revenue: number; currency: string } }>('/admin/dashboard');
export const orders = () => request<{ orders: AdminOrder[]; total: number }>('/admin/orders');
export const bookings = () => request<{ bookings: AdminOrder[] }>('/bookings');
export const pendingTransfers = () => request<{ transfers: AdminPayment[] }>('/payment/admin/pending-transfers');
export const changeBookingStatus = (id: string, status: string) => request(`/bookings/${encodeURIComponent(id)}/status`, post({ status }));
export const changeOrderStatus = (id: string, status: string) => request(`/admin/orders/${encodeURIComponent(id)}/status`, post({ status }));
export const confirmTransfer = (paymentId: string) => request('/payment/admin/confirm-bank-transfer', post({ paymentId }));
export const rejectTransfer = (paymentId: string, rejectionReason: string) => request('/payment/admin/reject-bank-transfer', post({ paymentId, rejectionReason }));
export const products = () => request<{ items: ShopItem[] }>('/admin/products');
type ProductInput = Omit<ShopItem, 'id' | 'currency' | 'active'> & { imageData?: string; removeImage?: boolean };
export const createProduct = (item: ProductInput) => request<{ item: ShopItem }>('/admin/products', post(item));
export const updateProduct = (id: string, item: ProductInput) =>
  request<{ item: ShopItem }>(`/admin/products/${encodeURIComponent(id)}`, put(item));
export const setProductActive = (id: string, active: boolean) =>
  request<{ item: ShopItem }>(`/admin/products/${encodeURIComponent(id)}`, patch({ active }));

export type Payment = AdminPayment;
export type Order = AdminOrder;
