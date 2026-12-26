import { json, request } from './client';
import type { GuestRate, Room } from './types';
import type { BookingRequest } from '../../../shared/schemas/booking';

export const getRooms = () => request<{ rooms: Room[]; rates: GuestRate[]; maxGuests: number }>('/rooms');
export const getPrice = (query: { roomId: string; checkIn: string; checkOut: string; guests: number }) =>
  request<{ subtotal: number; total: number; currency: string; nights: number; nightlyRate: number }>(
    `/price?${new URLSearchParams({ roomId: query.roomId, checkIn: query.checkIn, checkOut: query.checkOut, guests: String(query.guests) })}`
  );
export const checkAvailability = (query: { roomId: string; checkIn: string; checkOut: string }) =>
  request<{ available: boolean }>('/availability?' + new URLSearchParams(query));
export const createBooking = (payload: BookingRequest) => request<{
  bookingId: string; orderId: string; status: string; total: number; currency: string;
  nightlyRate: number; nights: number;
}>('/book', json(payload));
