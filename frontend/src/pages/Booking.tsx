import { useEffect, useState } from 'react';
import { ArrowLeft, CircleCheck, Info } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { checkAvailability, createBooking, getPrice, getRooms } from '../api';
import type { GuestRate } from '../api/types';
import { MAX_GUESTS, validDateRange } from '../../../shared/schemas/booking';
import type { CountryCode } from 'libphonenumber-js/max';
import GuestSelect from '../components/GuestSelect';
import PhoneInput, { parsePhone } from '../components/PhoneInput';
import { useGuestAuth } from '../contexts/GuestAuthContext';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { site } from '../config/site';
import { checkOutFor, euro, isoDay } from '../lib/stay';

const ROOM_ID = 'main';

/** Dates and guests chosen on the home page, or sensible defaults. */
function initialStay(params: URLSearchParams) {
  const checkIn = params.get('checkIn') || '';
  const checkOut = params.get('checkOut') || '';
  const guests = Number(params.get('guests'));
  const dates = checkIn >= isoDay(0) && validDateRange(checkIn, checkOut) ? { checkIn, checkOut } : { checkIn: isoDay(7), checkOut: isoDay(10) };
  return { ...dates, guests: Number.isInteger(guests) && guests >= 1 && guests <= MAX_GUESTS ? String(guests) : '2' };
}

export default function Booking({ onRequireLogin }: { onRequireLogin: () => void }) {
  const [rates, setRates] = useState<GuestRate[]>([]);
  const [params] = useSearchParams();
  const [initial] = useState(() => initialStay(params));
  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);
  const [guests, setGuests] = useState(initial.guests);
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

  if (done) return <main className="page grid min-h-[80dvh] place-items-center py-14">
    <Card className="w-full max-w-lg" role="status">
      <CardHeader className="gap-3"><CircleCheck aria-hidden="true" className="size-12 text-success" strokeWidth={1.5} />
        <h1 className="text-3xl font-bold tracking-tight">{t('requestSent')}</h1><p className="text-muted-foreground">{t('requestSentText')}</p></CardHeader>
      <CardContent><dl className="divide-y border-y">{[
        [t('reference'), done.reference], [t('checkIn'), checkIn], [t('checkOut'), checkOut], [t('guestCount'), guests], [t('stayTotal'), euro(done.total)]
      ].map(([term, value]) => <div key={term} className="flex justify-between gap-6 py-3"><dt className="text-muted-foreground">{term}</dt><dd className="text-right font-semibold break-all tabular-nums">{value}</dd></div>)}</dl></CardContent>
      <CardFooter><Button asChild size="lg" className="w-full"><Link to="/"><ArrowLeft />{site.name}</Link></Button></CardFooter>
    </Card>
  </main>;

  return <main className="bg-muted">
    <div className="page py-10 lg:py-14">
      <Button asChild variant="link" className="px-0 has-[>svg]:px-0"><Link to="/"><ArrowLeft />{site.name}</Link></Button>
      <h1 className="section-title mt-3">{t('bookingTitle')}</h1>
      <p className="mt-3 max-w-[42rem] text-lg leading-relaxed text-muted-foreground">{t('bookingIntro')}</p>

      <form className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]" onSubmit={submit} noValidate>
        <div className="grid gap-6">
          <Card>
            <CardHeader><CardTitle className="text-xl">{t('stayDetails')}</CardTitle></CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid items-end gap-5 sm:grid-cols-3">
                <Field><FieldLabel htmlFor="check-in">{t('checkIn')}</FieldLabel><Input id="check-in" type="date" required className="h-11" value={checkIn} min={isoDay(0)} onChange={(event) => { setCheckIn(event.target.value); setCheckOut(checkOutFor(event.target.value, checkOut)); }} /></Field>
                <Field><FieldLabel htmlFor="check-out">{t('checkOut')}</FieldLabel><Input id="check-out" type="date" required className="h-11" value={checkOut} min={checkIn ? isoDay(1, checkIn) : undefined} onChange={(event) => setCheckOut(event.target.value)} /></Field>
                <Field><FieldLabel htmlFor="guests">{t('guestCount')}</FieldLabel><GuestSelect id="guests" value={guests} onChange={setGuests} rates={rates} className="data-[size=default]:h-11" /></Field>
              </div>
              {available === false && <Alert variant="destructive"><AlertDescription>{t('datesTaken')}</AlertDescription></Alert>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-xl">{t('guestDetails')}</CardTitle></CardHeader>
            <CardContent><FieldGroup className="gap-5">
              {authLoading ? <Skeleton className="h-12" />
                : user ? <p className="rounded-lg bg-muted px-4 py-3"><span className="block text-sm text-muted-foreground">{t('email')}</span><strong className="font-semibold break-all">{user.email}</strong></p>
                  : <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary px-4 py-3 text-secondary-foreground"><span className="font-medium">{t('signInToBook')}</span><Button type="button" onClick={onRequireLogin}>{t('signIn')}</Button></div>}
              <div className="grid items-start gap-5 sm:grid-cols-2">
                <Field data-invalid={Boolean(nameError) || undefined}><FieldLabel htmlFor="guest-name">{t('fullName')}</FieldLabel>
                  <Input id="guest-name" className="h-11" autoComplete="name" required value={name} maxLength={120} aria-invalid={Boolean(nameError) || undefined} onChange={(event) => setName(event.target.value)} />
                  {nameError && <FieldError>{nameError}</FieldError>}</Field>
                <Field data-invalid={Boolean(phoneError) || undefined}><FieldLabel htmlFor="guest-phone">{t('phone')}</FieldLabel>
                  <PhoneInput id="guest-phone" country={phoneCountry} value={phone} onCountry={setPhoneCountry} onValue={setPhone} invalid={Boolean(phoneError)} />
                  {phoneError ? <FieldError>{phoneError}</FieldError> : <FieldDescription>{t('phoneHint')}</FieldDescription>}</Field>
              </div>
              <Field className="sm:max-w-[calc(50%-0.625rem)]"><FieldLabel htmlFor="arrival">{t('arrivalTime')}</FieldLabel><Input id="arrival" type="time" className="h-11" value={arrivalTime} onChange={(event) => setArrivalTime(event.target.value)} /></Field>
              <Field><FieldLabel htmlFor="notes">{t('notes')}</FieldLabel><Textarea id="notes" className="min-h-28" value={notes} maxLength={1000} placeholder={t('notesPlaceholder')} onChange={(event) => setNotes(event.target.value)} /></Field>
            </FieldGroup></CardContent>
          </Card>
        </div>

        <Card className="overflow-hidden pt-0 lg:sticky lg:top-24">
          <img src="/Picture/vila/living-sofa.jpg" alt="" className="h-44 w-full object-cover" />
          <CardHeader><CardTitle className="text-xl">{t('heroNoteTitle')}</CardTitle><p className="text-muted-foreground">{t('upToSix')} · {site.city}</p></CardHeader>
          <CardContent className="grid gap-4">
            <Separator />
            <dl className="grid gap-2.5 tabular-nums">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t('priceTitle')}</dt><dd className="font-medium">{quote ? euro(quote.nightlyRate) : '–'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground first-letter:uppercase">{t('nights')}</dt><dd className="font-medium">{quote ? quote.nights : '–'}</dd></div>
            </dl>
            <Separator />
            <p className="flex items-baseline justify-between gap-4 font-medium">{t('stayTotal')}<strong className="text-3xl font-bold tracking-tight tabular-nums">{quote ? euro(quote.total) : '–'}</strong></p>
            {message && <Alert variant="destructive"><AlertDescription>{message}</AlertDescription></Alert>}
            <Button variant="highlight" size="lg" type="submit" className="w-full" disabled={busy || !available}>{busy ? t('sending') : user ? t('requestBooking') : t('signIn')}</Button>
            <p className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"><Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{t('approvalNote')}</p>
          </CardContent>
        </Card>
      </form>
    </div>
  </main>;
}
