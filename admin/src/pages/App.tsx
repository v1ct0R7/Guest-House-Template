import { useCallback, useEffect, useState } from 'react';
import { Button, Field, Input, Select, Spinner, Tab, TabList } from '@fluentui/react-components';
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { bookings, changeBookingStatus, changeOrderStatus, confirmTransfer, createProduct, dashboard, orders, pendingTransfers, products, rejectTransfer, setProductActive, signInAdmin, updateProduct } from '../api/client';
import type { Order, Payment } from '../api/client';
import type { ShopItem } from '../../../shared/types/api';
import { adminRoutes } from '../routes';
import { site } from '../config/site';

function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try { const result = await signInAdmin(username, password); sessionStorage.setItem('admin-session', result.session); onSignedIn(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Sign-in failed.'); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><section className="login-card"><div className="admin-brand"><img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={38} height={38} /><span>{site.name}<small>OPERATIONS</small></span></div><p className="eyebrow">PRIVATE ADMIN AREA</p><h1>Good to see you.</h1><p className="login-copy">Sign in to manage reservations, orders, and payment reviews.</p>
    <form onSubmit={submit} className="admin-form"><Field label="Admin username" required><Input autoComplete="username" value={username} onChange={(_, d) => setUsername(d.value)} /></Field><Field label="Password" required><Input type="password" autoComplete="current-password" value={password} onChange={(_, d) => setPassword(d.value)} /></Field>
      {error && <p className="admin-alert" role="alert">{error}</p>}<Button type="submit" appearance="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'} <span>↗</span></Button></form>
    <a className="back-public" href={import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5173'}>← Back to public site</a></section></main>;
}

function money(value: number, currency = 'EUR') {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(Number(value || 0));
}
const productCategories = [
  ['drinks', 'Drinks'], ['beer-wine', 'Beer & wine'], ['snacks', 'Snacks'],
  ['ice-cream', 'Ice cream'], ['local', 'Local finds']
];

/** Shrinks a chosen photo to max 900px and re-encodes it as JPEG (keeps uploads small). */
function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 900 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file is not an image we can read.')); };
    image.src = url;
  });
}

function ProductManager() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const emptyDraft = { name: '', category: 'drinks', price: '', size: '', image: '', imageData: '', removeImage: false };
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try { setItems((await products()).items); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Products could not be loaded.'); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  function resetForm() {
    setEditing(null);
    setDraft(emptyDraft);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const product = { ...draft, price: Number(draft.price), imageData: draft.imageData || undefined };
      if (editing) await updateProduct(editing, product);
      else await createProduct(product);
      setNotice(editing ? 'Product updated.' : 'Product added.');
      resetForm();
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Product could not be saved.'); }
    finally { setSaving(false); }
  }
  async function toggleActive(item: ShopItem) {
    setError('');
    setNotice('');
    try {
      await setProductActive(item.id, !item.active);
      setNotice(item.active ? 'Product hidden from the guest shop.' : 'Product is now visible in the guest shop.');
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Product availability could not be changed.'); }
  }

  return <div className="products-manager">
    <form className="product-form" onSubmit={save}>
      <div><p className="eyebrow">{editing ? 'UPDATE CATALOG' : 'ADD TO THE MINI SHOP'}</p><h3>{editing ? 'Edit product' : 'New product'}</h3></div>
      <Field label="Product name" required><Input value={draft.name} onChange={(_, data) => setDraft({ ...draft, name: data.value })} maxLength={120} /></Field>
      <Field label="Category" required><Select value={draft.category} onChange={(_, data) => setDraft({ ...draft, category: data.value })}>
        {productCategories.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </Select></Field>
      <div className="product-form-row">
        <Field label="Price (€)" required><Input type="number" min="0" step="0.01" value={draft.price} onChange={(_, data) => setDraft({ ...draft, price: data.value })} /></Field>
        <Field label="Size or details"><Input value={draft.size} onChange={(_, data) => setDraft({ ...draft, size: data.value })} maxLength={120} /></Field>
      </div>
      <div className="photo-field">
        <span className="photo-label">Photo</span>
        <div className="photo-row">
          {(draft.imageData || (!draft.removeImage && draft.image))
            ? <img className="product-preview" src={draft.imageData || draft.image} alt="Product preview" />
            : <span className="product-preview empty">◉</span>}
          <div className="photo-actions">
            <label className="upload-button">Upload photo<input type="file" accept="image/*" onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              try { setDraft({ ...draft, imageData: await resizePhoto(file), removeImage: false }); }
              catch (reason) { setError(reason instanceof Error ? reason.message : 'Photo could not be read.'); }
            }} /></label>
            {(draft.imageData || draft.image) && !draft.removeImage && <Button size="small" appearance="subtle" onClick={() => setDraft({ ...draft, imageData: '', image: '', removeImage: true })}>Remove photo</Button>}
          </div>
        </div>
      </div>
      <div className="product-form-actions"><Button type="submit" appearance="primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</Button>
        {editing && <Button type="button" appearance="secondary" onClick={resetForm}>Cancel</Button>}</div>
    </form>
    <div className="products-list">
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {busy ? <div className="table-loading"><Spinner size="small" /> Loading products…</div> : <div className="table-scroll">
        <table className="card-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
          {items.map((item) => <tr key={item.id}>
            <td data-label="Product"><span className="product-cell">{item.image ? <img src={item.image} alt="" onError={(event) => { event.currentTarget.replaceWith(Object.assign(document.createElement('span'), { className: 'product-noimg', textContent: '◉' })); }} /> : <span className="product-noimg">◉</span>}<span><strong>{item.name}</strong><small>{item.size || item.id}</small></span></span></td>
            <td data-label="Category">{productCategories.find(([id]) => id === item.category)?.[1] || item.category}</td>
            <td data-label="Price">{money(item.price, item.currency)}</td>
            <td data-label="Status"><span className={`status-pill ${item.active ? 'status-confirmed' : 'status-cancelled'}`}>{item.active ? 'Visible' : 'Hidden'}</span></td>
            <td className="row-actions"><Button size="small" appearance="subtle" onClick={() => {
              setEditing(item.id);
              setDraft({ name: item.name, category: item.category || 'drinks', price: String(item.price), size: item.size || '', image: item.image || '', imageData: '', removeImage: false });
              setError('');
              setNotice('');
            }}>Edit</Button><Button size="small" appearance="subtle" onClick={() => void toggleActive(item)}>{item.active ? 'Hide' : 'Show'}</Button></td>
          </tr>)}
          {!items.length && <tr><td colSpan={5}><div className="empty-state"><span>✳</span><strong>No products found.</strong><p>Add an item above to show it in the guest shop.</p></div></td></tr>}
        </tbody></table>
      </div>}
    </div>
  </div>;
}
const sections = [
  ['bookings', '▤', 'Bookings'], ['orders', '▦', 'All orders'], ['transfers', '↗', 'Payment reviews'], ['products', '◉', 'Shop products']
] as const;

function AppLayout({ tab, onTab, pendingTransfers, onSignOut, children }: {
  tab: string;
  onTab: (tab: string) => void;
  pendingTransfers: number;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  return <div className="admin-shell"><aside className="admin-sidebar">
    <div className="sidebar-top">
      <a href={adminRoutes.operations} className="admin-brand"><img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={38} height={38} /><span>{site.name}<small>OPERATIONS</small></span></a>
      <button className="mobile-signout" onClick={onSignOut}>Sign out ↪</button>
    </div>
    <div className="sidebar-label">WORKSPACE</div>
    <nav className="side-nav" aria-label="Admin sections">
      {sections.map(([id, icon, label]) => <button key={id} type="button" className={tab === id ? 'side-link active' : 'side-link'} aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
        <span>{icon}</span> {label}{id === 'transfers' && pendingTransfers > 0 && <b className="tab-count">{pendingTransfers}</b>}
      </button>)}
    </nav>
    <div className="sidebar-bottom"><span className="admin-avatar">{site.initials}</span><span className="signed-in">Administrator<small>Signed in securely</small></span><button onClick={onSignOut} aria-label="Sign out">↪</button></div>
  </aside><main className="admin-main">{children}</main></div>;
}

function Dashboard() {
  const [summary, setSummary] = useState<{ bookings: number; orders: number; pendingTransfers: number; pendingBookings: number; pendingCashOrders: number; revenue: number; currency: string } | null>(null);
  const [list, setList] = useState<Order[]>([]);
  const [transfers, setTransfers] = useState<Payment[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTabState] = useState(searchParams.get('tab') || 'bookings');
  function setTab(next: string) {
    setTabState(next);
    setSearchParams(next === 'bookings' ? {} : { tab: next }, { replace: true });
  }
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rejecting, setRejecting] = useState('');
  const [reason, setReason] = useState('');
  const [search, setSearch] = useState('');
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toUpperCase();
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const [dashboardData, bookingData, orderData, transferData] = await Promise.all([dashboard(), bookings(), orders(), pendingTransfers()]);
      setSummary(dashboardData.summary);
      setList(tab === 'orders' ? orderData.orders : bookingData.bookings);
      setTransfers(transferData.transfers);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'The dashboard could not be loaded.'); }
    finally { setBusy(false); }
  }, [tab]);
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(); }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);
  async function updateBooking(row: Order, status: string) {
    try { await changeBookingStatus(row.reference || row.id, status); setNotice(`Booking ${row.reference} updated.`); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Booking update failed.'); }
  }
  async function updateShopOrder(row: Order, status: string) {
    try { await changeOrderStatus(row.reference || row.id, status); setNotice(`Order ${row.reference} updated.`); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Order update failed.'); }
  }
  async function review(payment: Payment, accept: boolean) {
    try {
      if (accept) await confirmTransfer(payment.id);
      else if (rejecting === payment.id && reason.trim().length >= 3) await rejectTransfer(payment.id, reason);
      else { setRejecting(payment.id); setReason(''); return; }
      setRejecting(''); setReason(''); setNotice(accept ? 'Bank transfer confirmed.' : 'Bank transfer rejected.'); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update the transfer.'); }
  }
  const shown = (tab === 'orders' ? list : list.filter((row) => row.type === 'room')).filter((row) =>
    [row.reference, row.customerName, row.customerEmail, row.customerPhone, row.status].some((value) => String(value || '').toLowerCase().includes(search.toLowerCase()))
  );
  function exportCsv() {
    const records = [
      ['Reference', 'Type', 'Guest', 'Phone', 'Email', 'Check-in', 'Check-out', 'Guests', 'Arrival', 'Notes', 'Total', 'Currency', 'Status'],
      ...shown.map((row) => [row.reference, row.type, row.customerName, row.customerPhone || '', row.customerEmail, row.checkIn || '', row.checkOut || '', row.guests || '', row.arrivalTime || '', row.notes || '', row.total, row.currency, row.status])
    ];
    const csv = records.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'guest-house-operations.csv'; link.click();
    URL.revokeObjectURL(url);
  }

  return <AppLayout tab={tab} onTab={setTab} pendingTransfers={summary?.pendingTransfers || 0} onSignOut={() => { sessionStorage.removeItem('admin-session'); window.location.reload(); }}>
    <header className="dashboard-header"><div><p className="eyebrow">{dateLabel}</p><h1>Your stay desk<span>✳</span></h1><p>All the details that make a great welcome.</p></div><Button appearance="secondary" onClick={load}>↻ &nbsp; Refresh</Button></header>
    <section className="metric-grid">
      <article className="metric-card"><span className="metric-icon teal">▤</span><span className="metric-label">BOOKINGS</span><strong>{summary?.bookings ?? '—'}</strong><small>Room reservations</small></article>
      <article className="metric-card"><span className="metric-icon coral">◉</span><span className="metric-label">ALL ORDERS</span><strong>{summary?.orders ?? '—'}</strong><small>Bookings and shop orders</small></article>
      <article className="metric-card"><span className="metric-icon gold">↗</span><span className="metric-label">REQUESTS TO REVIEW</span><strong>{summary ? (summary.pendingBookings || 0) + (summary.pendingCashOrders || 0) : '—'}</strong><small>Bookings and cash orders</small></article>
      <article className="metric-card"><span className="metric-icon green">€</span><span className="metric-label">COLLECTED</span><strong>{summary ? money(summary.revenue, summary.currency) : '—'}</strong><small>Confirmed payment total</small></article>
    </section>
    <section className="admin-table-card">
      <div className="table-heading"><div><p className="eyebrow">YOUR GUESTS & ORDERS</p><h2>Recent activity</h2></div><Button appearance="subtle" onClick={load}>↻</Button></div>
      <TabList selectedValue={tab} onTabSelect={(_, data) => setTab(String(data.value))}>
        <Tab value="bookings">Bookings</Tab><Tab value="orders">All orders</Tab><Tab value="transfers">Bank transfers <span className="tab-count">{summary?.pendingTransfers || 0}</span></Tab><Tab value="products">Shop products</Tab>
      </TabList>
      {tab !== 'transfers' && tab !== 'products' && <div className="table-tools"><Input aria-label="Search activity" placeholder="Search name, phone, email or reference…" value={search} onChange={(_, data) => setSearch(data.value)} /><Button appearance="secondary" onClick={exportCsv}>Export CSV</Button></div>}
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {tab === 'products' ? <ProductManager /> : busy ? <div className="table-loading"><Spinner size="small" /> Loading operations…</div> : tab === 'transfers'
        ? <div className="transfer-list">{transfers.length === 0 ? <div className="empty-state"><span>✳</span><strong>All caught up.</strong><p>There are no bank transfers waiting for review.</p></div> : transfers.map((payment) => {
          const order = (payment as Payment & { Order?: Order }).Order;
          return <article className="transfer-row" key={payment.id}><div className="guest-initial">{order?.customerName?.slice(0, 1) || 'G'}</div><div className="transfer-person"><strong>{order?.customerName || 'Guest'}</strong><small>{order?.customerEmail || '—'} · {order?.reference || 'Order'}</small><small className="transfer-ref">Transfer ref: {payment.bankReference || '—'}</small></div><strong className="transfer-amount">{money(payment.amount, payment.currency)}</strong>
            <div className="transfer-actions"><Button appearance="primary" size="small" onClick={() => review(payment, true)}>Confirm</Button><Button appearance="secondary" size="small" onClick={() => { if (rejecting !== payment.id) { setRejecting(payment.id); setReason(''); } else void review(payment, false); }}>Reject</Button></div>
            {rejecting === payment.id && <div className="reject-box"><Input placeholder="Reason for rejection" value={reason} onChange={(_, d) => setReason(d.value)} /><Button size="small" onClick={() => review(payment, false)}>Confirm rejection</Button></div>}
          </article>;
        })}
      </div>
        : <div className="table-scroll"><table className="card-table"><thead><tr><th>GUEST</th><th>STAY</th><th>PAYMENT</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
          {shown.map((row) => <tr key={row.id} className={row.status === 'pending_approval' ? 'row-pending' : undefined}><td data-label="Guest"><strong>{row.customerName}</strong>
            {row.customerPhone && <a className="phone-link" href={`tel:${row.customerPhone.replace(/[^+\d]/g, '')}`}>✆ {row.customerPhone}</a>}
            <small>{row.customerEmail}</small><small>{row.reference}</small></td>
            <td data-label={row.type === 'room' ? 'Stay' : 'Items'}>{row.type === 'room' ? <><strong>{row.checkIn} → {row.checkOut}</strong><small>{row.nights ? `${row.nights} night${row.nights === 1 ? '' : 's'} · ` : ''}{row.guests} guest{row.guests === 1 ? '' : 's'}{row.arrivalTime ? ` · arrives ${row.arrivalTime}` : ''}</small>{row.notes && <small className="booking-notes">“{row.notes}”</small>}</> : <>{row.items?.map((item) => `${item.name} × ${item.quantity}${typeof item.lineTotal === 'number' ? ` (${money(item.lineTotal, row.currency)})` : ''}`).join(', ') || 'Shop order'}</>}</td>
            <td data-label="Payment"><strong>{money(row.total, row.currency)}</strong><small>{row.type === 'shop' && row.status === 'pending_collection' ? 'Cash due at the house' : row.type === 'shop' ? 'Cash order' : row.Payments?.[0]?.method === 'bank_transfer' ? 'Bank transfer' : row.Payments?.[0]?.method === 'stripe_card' ? 'Card' : 'No online payment'}</small></td>
            <td data-label="Status"><span className={`status-pill status-${row.status}`}>{row.status.replaceAll('_', ' ')}</span></td>
            <td className="row-actions">
              {row.type === 'room' && row.status === 'pending_approval'
                ? <><Button size="small" appearance="primary" onClick={() => updateBooking(row, 'confirmed')}>Approve</Button><Button size="small" appearance="subtle" onClick={() => updateBooking(row, 'cancelled')}>Decline</Button></>
                : row.type === 'shop' && row.status === 'pending_collection'
                  ? <><Button size="small" appearance="primary" onClick={() => updateShopOrder(row, 'collected')}>Cash received</Button><Button size="small" appearance="subtle" onClick={() => updateShopOrder(row, 'cancelled')}>Decline</Button></>
                  : <span className="no-action">—</span>}
            </td>
          </tr>)}
          {!shown.length && <tr><td colSpan={5}><div className="empty-state"><span>✳</span><strong>No activity just yet.</strong><p>New reservations and orders will show here.</p></div></td></tr>}
        </tbody></table></div>}
    </section>
    <footer className="admin-footer">{site.name} operations <span>·</span> Guest data is private</footer>
  </AppLayout>;
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(sessionStorage.getItem('admin-session')));
  return <Routes>
    <Route path="/" element={<Navigate to={adminRoutes.operations} replace />} />
    <Route path={adminRoutes.operations} element={authenticated ? <Dashboard /> : <SignIn onSignedIn={() => setAuthenticated(true)} />} />
    <Route path="*" element={<Navigate to={adminRoutes.operations} replace />} />
  </Routes>;
}
