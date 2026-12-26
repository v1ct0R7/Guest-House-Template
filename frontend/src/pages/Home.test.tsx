import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';
import { SiteSettingsProvider } from '../contexts/SiteSettingsContext';

vi.mock('../api', () => ({
  getRooms: async () => ({
    rooms: [{ id: 'main', name: 'Guest House', location: 'Your City', description: 'A private apartment', price: 30, currency: 'EUR', capacity: 6 }],
    rates: [{ guests: 1, price: 30 }, { guests: 2, price: 35 }, { guests: 6, price: 60 }],
    maxGuests: 6
  }),
  getShopItems: async () => ({ items: [{ id: 'water', name: 'Water', price: 1, currency: 'EUR', category: 'drinks' }] })
}));

describe('Home', () => {
  it('shows the apartment prices by guests and lets guests add shop items', async () => {
    const onQuantity = vi.fn();
    render(<SiteSettingsProvider><MemoryRouter><Home cart={[]} onQuantity={onQuantity} onViewCart={() => undefined} /></MemoryRouter></SiteSettingsProvider>);
    expect(await screen.findByText('€60')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'A whole apartment, just for you.' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Find your stay/i }).getAttribute('href')).toBe('/booking');
    fireEvent.click(screen.getByRole('button', { name: 'Add Water' }));
    expect(onQuantity).toHaveBeenCalledWith(expect.objectContaining({ id: 'water' }), 1);
  });

  it('opens a product in a popup', async () => {
    render(<SiteSettingsProvider><MemoryRouter><Home cart={[]} onQuantity={() => undefined} onViewCart={() => undefined} /></MemoryRouter></SiteSettingsProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'View photo: Water' }));
    expect(screen.getByRole('dialog', { name: 'Water' })).toBeTruthy();
    expect(screen.getByText('A photo of this item is coming soon.')).toBeTruthy();
  });

  it('opens a photo in the enlarged viewer', async () => {
    render(<SiteSettingsProvider><MemoryRouter><Home cart={[]} onQuantity={() => undefined} onViewCart={() => undefined} /></MemoryRouter></SiteSettingsProvider>);
    await screen.findByText('€60');
    fireEvent.click(screen.getAllByRole('button', { name: /View photo/ })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
