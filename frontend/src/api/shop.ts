import { json, request } from './client';
import type { ShopItem } from './types';

export const getShopItems = () => request<{ items: ShopItem[] }>('/shop');
export const placeShopOrder = (payload: {
  items: { id: string; quantity: number }[];
}) => request<{ orderId: string; status: string; total: number; currency: string; paymentMethod: 'cash' }>('/order', json(payload));
