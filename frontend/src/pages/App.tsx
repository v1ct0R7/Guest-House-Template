import { lazy, Suspense, useEffect, useState } from 'react';
import { Button, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle } from '@fluentui/react-components';
import { Route, Routes } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import AuthModal from '../components/AuthModal';
import Home, { type CartLine } from './Home';
// Booking pulls in phone-number metadata for every country, so it loads only when opened.
const Booking = lazy(() => import('./Booking'));
import PaymentOutcome from './PaymentOutcome';
import { placeShopOrder } from '../api';
import type { ShopItem } from '../api/types';
import { publicRoutes } from '../routes';
import { useGuestAuth } from '../contexts/GuestAuthContext';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

function Shell({ children, onLogin, onCart, cartCount }: {
  children: React.ReactNode;
  onLogin: () => void;
  onCart: () => void;
  cartCount: number;
}) {
  const { user, signOut, error: authError } = useGuestAuth();
  const { t } = useSiteSettings();
  const [signOutError, setSignOutError] = useState('');
  async function handleSignOut() {
    try { await signOut(); setSignOutError(''); }
    catch (error) { setSignOutError(error instanceof Error ? error.message : 'Sign out failed.'); }
  }
  return <>
    <SiteHeader onLogin={onLogin} onSignOut={() => void handleSignOut()} user={user} cartCount={cartCount} onCart={onCart} />
    {(authError || signOutError) && <p className="auth-error-banner" role="alert">{authError || `${t('signOut')}: ${signOutError}`}</p>}
    {children}
  </>;
}

function ShopOrderDialog({ lines, open, onClose, onQuantity, onPlaced, onRequireLogin }: {
  lines: CartLine[];
  open: boolean;
  onClose: () => void;
  onQuantity: (item: ShopItem, quantity: number) => void;
  onPlaced: () => void;
  onRequireLogin: () => void;
}) {
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const { user } = useGuestAuth();
  const { t } = useSiteSettings();
  const total = lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);

  useEffect(() => {
    if (open) { setMessage(''); setSuccess(''); }
  }, [open]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) { onRequireLogin(); return; }
    if (!lines.length) return;
    setBusy(true);
    setMessage('');
    setSuccess('');
    try {
      const result = await placeShopOrder({ items: lines.map(({ item, quantity }) => ({ id: item.id, quantity })) });
      setSuccess(`${t('orderReceived')} €${result.total.toFixed(2)} · ${result.orderId}`);
      onPlaced();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The order could not be placed.');
    } finally { setBusy(false); }
  }

  return <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
    <DialogSurface className="auth-surface">
      <DialogBody>
        <DialogTitle>{t('orderTitle')}</DialogTitle>
        <DialogContent>
          <p className="dialog-intro">{t('orderIntro')}</p>
          {success ? <div className="inline-success" role="status">{success}</div> : <form className="stack-form" onSubmit={submit}>
            {lines.map(({ item, quantity }) => <div className="cart-line" key={item.id}>
              <span><strong>{item.name}</strong><small>€{item.price.toFixed(2)} × {quantity} = €{(item.price * quantity).toFixed(2)}</small></span>
              <span className="stepper">
                <button type="button" onClick={() => onQuantity(item, quantity - 1)} aria-label={`${t('removeOne')} ${item.name}`}>−</button>
                <output>{quantity}</output>
                <button type="button" onClick={() => onQuantity(item, quantity + 1)} disabled={quantity >= 20} aria-label={`${t('addOne')} ${item.name}`}>+</button>
              </span>
            </div>)}
            {!lines.length && <p className="dialog-intro">{t('pickWithPlus')}</p>}
            <p className="cash-note">{t('cashAtHouse')}</p>
            <p className="total-line"><span>{t('totalDue')}</span><strong>€{total.toFixed(2)}</strong></p>
            {!user && <p className="inline-error">{t('signInToOrder')}</p>}
            {message && <p className="inline-error" role="alert">{message}</p>}
            <Button type="submit" appearance="primary" disabled={busy || !lines.length || !user}>
              {busy ? t('sendingOrder') : t('placeOrder')}
            </Button>
            {!user && <Button type="button" appearance="secondary" onClick={onRequireLogin}>{t('signIn')}</Button>}
          </form>}
          {success && <Button appearance="primary" onClick={onClose}>{t('close')}</Button>}
        </DialogContent>
      </DialogBody>
    </DialogSurface>
  </Dialog>;
}

export default function App() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const { user, refresh } = useGuestAuth();
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  function setQuantity(item: ShopItem, quantity: number) {
    const next = Math.max(0, Math.min(20, quantity));
    setCart((current) => {
      if (!next) return current.filter((line) => line.item.id !== item.id);
      return current.some((line) => line.item.id === item.id)
        ? current.map((line) => line.item.id === item.id ? { ...line, quantity: next } : line)
        : [...current, { item, quantity: next }];
    });
  }

  return <>
    <Routes>
      <Route path={publicRoutes.home} element={<Shell onLogin={() => setLoginOpen(true)} onCart={() => user ? setCartOpen(true) : setLoginOpen(true)} cartCount={cartCount}>
        <Home cart={cart} onQuantity={setQuantity} onViewCart={() => user ? setCartOpen(true) : setLoginOpen(true)} />
      </Shell>} />
      <Route path={publicRoutes.booking} element={<Shell onLogin={() => setLoginOpen(true)} onCart={() => user ? setCartOpen(true) : setLoginOpen(true)} cartCount={cartCount}>
        <Suspense fallback={<main className="booking-page" aria-busy="true" />}><Booking onRequireLogin={() => setLoginOpen(true)} /></Suspense>
      </Shell>} />
      <Route path={publicRoutes.paymentOutcome} element={<Shell onLogin={() => setLoginOpen(true)} onCart={() => user ? setCartOpen(true) : setLoginOpen(true)} cartCount={cartCount}><PaymentOutcome /></Shell>} />
      <Route path="*" element={<Shell onLogin={() => setLoginOpen(true)} onCart={() => user ? setCartOpen(true) : setLoginOpen(true)} cartCount={cartCount}>
        <main className="not-found"><p className="eyebrow">A LITTLE OFF THE MAP</p><h1>We can’t find that page.</h1><a href="/">Back to home</a></main>
      </Shell>} />
    </Routes>
    <AuthModal open={loginOpen} onClose={() => setLoginOpen(false)} onAuthenticated={refresh} />
    <ShopOrderDialog
      open={cartOpen}
      lines={cart}
      onClose={() => { setCartOpen(false); }}
      onQuantity={setQuantity}
      onPlaced={() => setCart([])}
      onRequireLogin={() => { setCartOpen(false); setLoginOpen(true); }}
    />
  </>;
}
