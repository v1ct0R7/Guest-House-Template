import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

vi.mock('../api/client', () => ({
  bookings: async () => ({ bookings: [] }),
  changeBookingStatus: async () => ({}),
  confirmTransfer: async () => ({}),
  createProduct: async () => ({ item: {} }),
  dashboard: async () => ({ summary: { bookings: 0, orders: 0, pendingTransfers: 0, revenue: 0, currency: 'EUR' } }),
  orders: async () => ({ orders: [] }),
  pendingTransfers: async () => ({ transfers: [] }),
  products: async () => ({ items: [] }),
  rejectTransfer: async () => ({}),
  setProductActive: async () => ({ item: {} }),
  signInAdmin: async () => ({ session: '', user: { name: '', role: 'admin' } }),
  updateProduct: async () => ({ item: {} })
}));

describe('Admin sign-in', () => {
  it('shows a protected sign-in form without an admin session', () => {
    sessionStorage.removeItem('admin-session');
    render(<FluentProvider theme={webLightTheme}><MemoryRouter><App /></MemoryRouter></FluentProvider>);
    expect(screen.getByRole('heading', { name: 'Good to see you.' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Sign in securely/i })).toBeTruthy();
  });

  it('shows the product management form on the shop-products tab', () => {
    sessionStorage.setItem('admin-session', 'test-session');
    render(<FluentProvider theme={webLightTheme}><MemoryRouter initialEntries={['/admin?tab=products']}><App /></MemoryRouter></FluentProvider>);
    expect(screen.getByRole('heading', { name: 'New product' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add product' })).toBeTruthy();
  });
});
