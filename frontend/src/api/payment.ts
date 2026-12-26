import { json, request } from './client';

export const getPaymentStatus = (id: string) =>
  request<{ orderStatus: string; payment: { status: string; paymentMethod: string; bankStatus?: string } | null }>(`/payment/status/${encodeURIComponent(id)}`);
export const verifyStripeSession = (sessionId: string) =>
  request<{ orderId: string; status: string; sessionStatus: string }>('/payment/verify-session', json({ sessionId }));
export const cancelStripeCheckout = (orderId: string) =>
  request<{ orderId: string; status: string }>('/payment/cancel-checkout', json({ orderId }));
