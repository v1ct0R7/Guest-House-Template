import { lazy, Suspense, useEffect, useState } from 'react';
import { Banknote, CircleCheck } from 'lucide-react';
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import SiteHeader from '../components/SiteHeader';
import AuthModal from '../components/AuthModal';
import Stepper, { MAX_PER_ITEM } from '../components/Stepper';
import Home, { type CartLine } from './Home';
// Booking pulls in phone-number metadata for every country, so it loads only when opened.
const Booking = lazy(() => import('./Booking'));
import PaymentOutcome from './PaymentOutcome';
import { euro } from '../lib/stay';
import { placeShopOrder } from '../api';
import type { ShopItem } from '../api/types';
import { publicRoutes } from '../routes';
import { useGuestAuth } from '../contexts/GuestAuthContext';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

/** Scrolls to /#section links, and to the top when a new page opens. */
function useScrollOnNavigate() {
  const { hash, pathname, key } = useLocation();
  const navigation = useNavigationType();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (navigation !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash, pathname, key, navigation]);
}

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
    {(authError || signOutError) && <div className="page py-3"><Alert variant="destructive"><AlertDescription>{authError || `${t('signOut')}: ${signOutError}`}</AlertDescription></Alert></div>}
    {children}
  </>;
}

function ShopOrderSheet({ lines, open, onClose, onQuantity, onPlaced, onRequireLogin }: {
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

  return <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
    <SheetContent closeLabel={t('close')} className="w-full gap-0 sm:max-w-md">
      <SheetHeader className="border-b p-6 pr-14">
        <SheetTitle className="text-xl font-bold tracking-tight">{t('orderTitle')}</SheetTitle>
        <SheetDescription>{t('orderIntro')}</SheetDescription>
      </SheetHeader>
      {success ? <>
        <div className="flex-1 p-6"><Alert role="status"><CircleCheck className="text-success" /><AlertDescription className="text-foreground">{success}</AlertDescription></Alert></div>
        <SheetFooter className="border-t p-6"><Button size="lg" onClick={onClose}>{t('close')}</Button></SheetFooter>
      </> : <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
        <ul className="flex-1 divide-y overflow-y-auto px-6">
          {lines.map(({ item, quantity }) => <li className="flex items-center justify-between gap-4 py-4" key={item.id}>
            <span className="min-w-0"><strong className="block truncate font-semibold">{item.name}</strong>
              <span className="text-sm text-muted-foreground tabular-nums">{euro(item.price)} × {quantity} = {euro(item.price * quantity)}</span></span>
            <Stepper item={item} quantity={quantity} onQuantity={onQuantity} />
          </li>)}
          {!lines.length && <li className="py-6 text-muted-foreground">{t('pickWithPlus')}</li>}
        </ul>
        <SheetFooter className="gap-4 border-t p-6">
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><Banknote className="size-4" />{t('cashAtHouse')}</p>
          <p className="flex items-baseline justify-between gap-4 font-medium">{t('totalDue')}<strong className="text-2xl font-bold tabular-nums">{euro(total)}</strong></p>
          {message && <Alert variant="destructive"><AlertDescription>{message}</AlertDescription></Alert>}
          {user
            ? <Button type="submit" size="lg" disabled={busy || !lines.length}>{busy ? t('sendingOrder') : t('placeOrder')}</Button>
            : <><Alert><AlertTitle className="line-clamp-none">{t('signInToOrder')}</AlertTitle></Alert><Button type="button" size="lg" onClick={onRequireLogin}>{t('signIn')}</Button></>}
        </SheetFooter>
      </form>}
    </SheetContent>
  </Sheet>;
}

export default function App() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const { user, refresh } = useGuestAuth();
  useScrollOnNavigate();
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  function setQuantity(item: ShopItem, quantity: number) {
    const next = Math.max(0, Math.min(MAX_PER_ITEM, quantity));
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
        <Suspense fallback={<main className="min-h-dvh" aria-busy="true" />}><Booking onRequireLogin={() => setLoginOpen(true)} /></Suspense>
      </Shell>} />
      <Route path={publicRoutes.paymentOutcome} element={<Shell onLogin={() => setLoginOpen(true)} onCart={() => user ? setCartOpen(true) : setLoginOpen(true)} cartCount={cartCount}><PaymentOutcome /></Shell>} />
      <Route path="*" element={<Shell onLogin={() => setLoginOpen(true)} onCart={() => user ? setCartOpen(true) : setLoginOpen(true)} cartCount={cartCount}>
        <main className="page grid min-h-[70dvh] content-center justify-items-start gap-6"><h1 className="section-title">We can’t find that page.</h1><Button asChild size="lg"><Link to="/">Back to home</Link></Button></main>
      </Shell>} />
    </Routes>
    <AuthModal open={loginOpen} onClose={() => setLoginOpen(false)} onAuthenticated={refresh} />
    <ShopOrderSheet
      open={cartOpen}
      lines={cart}
      onClose={() => { setCartOpen(false); }}
      onQuantity={setQuantity}
      onPlaced={() => setCart([])}
      onRequireLogin={() => { setCartOpen(false); setLoginOpen(true); }}
    />
  </>;
}
