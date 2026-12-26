import { useEffect, useState } from 'react';
import { Button, Field, Input, Select, Spinner, Textarea } from '@fluentui/react-components';
import { Link } from 'react-router-dom';
import { checkAvailability, createBooking, getPrice, getRooms } from '../api';
import type { GuestRate } from '../api/types';
import { MAX_GUESTS, validDateRange } from '../../../shared/schemas/booking';
import type { CountryCode } from 'libphonenumber-js/max';
import PhoneInput, { parsePhone } from '../components/PhoneInput';
import { useGuestAuth } from '../contexts/GuestAuthContext';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { heroPhoto } from '../data/gallery';
import { site } from '../config/site';

const ROOM_ID = 'main';
const future = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const euro = (value: number) => `€${value.toFixed(value % 1 ? 2 : 0)}`;

export default function Booking({ onRequireLogin }: { onRequireLogin: () => void }) {
  const [rates, setRates] = useState<GuestRate[]>([]);
  const [checkIn, setCheckIn] = useState(future(7));
  const [checkOut, setCheckOut] = useState(future(10));
  const [guests, setGuests] = useState('2');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>('AL');
  const [arrivalTime, setArrivalTime] = useState('');
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState<{ total: number; nights: number; nightlyRate: number } | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [touched, setTouched] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState<{ reference: string; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const { user, loading: authLoading } = useGuestAuth();
  const { t } = useSiteSettings();

  useEffect(() => { getRooms().then((data) => setRates(data.rates || [])).catch((error) => setMessage(error.message)); }, []);
  useEffect(() => { if (user) { setMessage(''); setName((current) => current || user.name); } }, [user]);

  useEffect(() => {
    if (!validDateRange(checkIn, checkOut)) {
      setQuote(null);
      setAvailable(null);
      setMessage('Check-out must be a valid date after check-in.');
      return;
    }
    let active = true;
    Promise.all([
      getPrice({ roomId: ROOM_ID, checkIn, checkOut, guests: Number(guests) }),
      checkAvailability({ roomId: ROOM_ID, checkIn, checkOut })
    ]).then(([price, availability]) => {
      if (active) { setQuote(price); setAvailable(availability.available); setMessage(''); }
    }).catch((error) => {
      if (active) { setQuote(null); setAvailable(null); setMessage(error.message); }
    });
    return () => { active = false; };
  }, [checkIn, checkOut, guests]);

  const nameError = touched && name.trim().length < 2 ? t('nameInvalid') : '';
  const parsedPhone = parsePhone(phone, phoneCountry);
  const phoneError = touched && !parsedPhone ? t('phoneInvalid') : '';
  const minRate = rates.length ? Math.min(...rates.map((rate) => rate.price)) : 40;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) { setMessage(t('signInToBook')); onRequireLogin(); return; }
    setTouched(true);
    if (name.trim().length < 2 || !parsedPhone || !available) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await createBooking({
        roomId: ROOM_ID, checkIn, checkOut, guests: Number(guests),
        name: name.trim(), phone: parsedPhone.number, arrivalTime: arrivalTime || undefined, notes: notes.trim() || undefined
      });
      setDone({ reference: result.orderId, total: result.total });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'We could not create your booking request.');
    } finally { setBusy(false); }
  }

  return <main className="booking-page">
    <aside className="booking-intro">
      <Link to="/" className="back-link">← {site.name}</Link>
      <h1>{t('bookingTitle')}</h1>
      <p>{t('bookingIntro')}</p>
      <div className="booking-summary">
        <img src={heroPhoto} alt={site.name} />
        <div>
          <strong>{t('heroNoteTitle')}</strong>
          <small>{t('upToSix')} · {t('fromPrice')} {euro(minRate)} {t('night')}</small>
          {rates.length > 0 && <ul className="rate-list compact">{rates.map((rate) => <li key={rate.guests} className={String(rate.guests) === guests ? 'current' : ''}>
            <span>{rate.guests} {rate.guests === 1 ? t('person') : t('guests')}</span><i /><strong>{euro(rate.price)}</strong>
          </li>)}</ul>}
        </div>
      </div>
      <p className="booking-aside"><span>✳</span>{t('approvalNote')}</p>
    </aside>

    {done ? <section className="booking-card booking-done" role="status">
      <span className="done-mark">✓</span>
      <h2>{t('requestSent')}</h2>
      <p>{t('requestSentText')}</p>
      <dl>
        <div><dt>{t('reference')}</dt><dd>{done.reference}</dd></div>
        <div><dt>{t('checkIn')} → {t('checkOut')}</dt><dd>{checkIn} → {checkOut}</dd></div>
        <div><dt>{t('guestCount')}</dt><dd>{guests}</dd></div>
        <div><dt>{t('stayTotal')}</dt><dd>{euro(done.total)}</dd></div>
      </dl>
      <Link to="/" className="button-link"><Button appearance="primary">← {site.name}</Button></Link>
    </section> : <form className="booking-card" onSubmit={submit} noValidate>
      <span className="step-count">01 — {t('stayDetails')}</span>
      <div className="form-row three">
        <Field label={t('checkIn')} required><Input type="date" value={checkIn} min={future(0)} onChange={(_, data) => setCheckIn(data.value)} /></Field>
        <Field label={t('checkOut')} required><Input type="date" value={checkOut} min={checkIn} onChange={(_, data) => setCheckOut(data.value)} /></Field>
        <Field label={t('guestCount')} required>
          <Select value={guests} onChange={(_, data) => setGuests(data.value)}>
            {Array.from({ length: MAX_GUESTS }, (_, index) => {
              const count = index + 1;
              const rate = rates.find((item) => item.guests === count);
              return <option key={count} value={String(count)}>{count} {count === 1 ? t('person') : t('guests')}{rate ? ` · ${euro(rate.price)}` : ''}</option>;
            })}
          </Select>
        </Field>
      </div>
      {available === false && <p className="inline-error" role="alert">{t('datesTaken')}</p>}

      <div className="form-divider" />
      <span className="step-count">02 — {t('guestDetails')}</span>
      {authLoading ? <div className="availability-line"><Spinner size="tiny" /></div>
        : user ? <div className="account-details"><span>{t('email')}</span><strong>{user.email}</strong></div>
          : <p className="inline-error">{t('signInToBook')} <button type="button" className="inline-action" onClick={onRequireLogin}>{t('signIn')}</button></p>}
      <div className="form-row phone-row">
        <Field label={t('fullName')} required validationMessage={nameError || undefined}>
          <Input autoComplete="name" value={name} maxLength={120} onChange={(_, data) => setName(data.value)} />
        </Field>
        <Field label={t('phone')} required validationMessage={phoneError || undefined} hint={phoneError ? undefined : t('phoneHint')}>
          <PhoneInput country={phoneCountry} value={phone} onCountry={setPhoneCountry} onValue={setPhone} invalid={Boolean(phoneError)} />
        </Field>
      </div>
      <div className="form-row">
        <Field label={t('arrivalTime')}><Input type="time" value={arrivalTime} onChange={(_, data) => setArrivalTime(data.value)} /></Field>
        <div />
      </div>
      <Field label={t('notes')}>
        <Textarea value={notes} maxLength={1000} resize="vertical" placeholder={t('notesPlaceholder')} onChange={(_, data) => setNotes(data.value)} />
      </Field>

      <div className="total-line">
        <span>{quote ? `${quote.nights} ${quote.nights === 1 ? t('oneNight') : t('nights')} × ${euro(quote.nightlyRate)}` : t('stayTotal')}</span>
        <strong>{quote ? euro(quote.total) : '—'}</strong>
      </div>
      {message && <p className="inline-error" role="alert">{message}</p>}
      <Button appearance="primary" size="large" type="submit" disabled={busy || available === false || available === null}>
        {busy ? t('sending') : user ? t('requestBooking') : t('signIn')} <span>↗</span>
      </Button>
    </form>}
  </main>;
}
