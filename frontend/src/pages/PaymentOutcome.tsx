import { useEffect, useState } from 'react';
import { CircleCheck, Clock, LoaderCircle, RotateCcw } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cancelStripeCheckout, getPaymentStatus, verifyStripeSession } from '../api';
import { whatsappUrl } from '../config/site';

type Transfer = Record<string, string | number> | undefined;
export default function PaymentOutcome() {
  const [params] = useSearchParams();
  const location = useLocation();
  const orderId = params.get('orderId');
  const sessionId = params.get('session_id');
  const cancelled = params.get('cancelled') === '1';
  const transfer = (location.state as { transfer?: Transfer } | null)?.transfer;
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(orderId));

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (sessionId) await verifyStripeSession(sessionId);
        if (cancelled && orderId) await cancelStripeCheckout(orderId);
        if (orderId) {
          const result = await getPaymentStatus(orderId);
          if (active) setStatus(result.payment?.bankStatus === 'pending' ? 'pending' : result.orderStatus);
        }
      } catch (reason) { if (active) setError(reason instanceof Error ? reason.message : 'Payment status could not be checked.'); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [orderId, sessionId]);

  const transferPending = Boolean(transfer) || status === 'pending_bank_transfer';
  const pending = transferPending || status === 'pending' || status === 'pending_payment';
  const success = status === 'confirmed' || status === 'paid';
  const isCancelled = status === 'cancelled' || (cancelled && !success);
  const Icon = pending ? Clock : isCancelled ? RotateCcw : CircleCheck;
  return <main className="page grid min-h-[75dvh] max-w-3xl content-center gap-6 py-16">
    <Icon aria-hidden="true" strokeWidth={1.5} className={`size-14 ${pending || isCancelled ? 'text-primary' : 'text-success'}`} />
    <h1 className="section-title">{pending ? 'Your stay is nearly yours.' : isCancelled ? 'Payment not completed.' : 'That’s a stay to look forward to.'}</h1>
    {loading ? <p role="status" className="flex items-center gap-2 text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Checking your payment status…</p>
      : <p className="text-lg leading-relaxed text-muted-foreground">{transferPending
      ? 'Your reservation is saved. Complete the bank transfer using the details below; we’ll confirm as soon as it arrives.'
      : pending ? 'Your reservation is saved and your card payment is processing securely. We’ll confirm your booking as soon as the payment provider updates us.'
      : isCancelled ? 'Your booking is saved, but payment did not go through. You can try again or get in touch with us.'
        : success ? 'Your payment has been received and your booking is confirmed. We can’t wait to welcome you.'
          : 'We’ve received your booking details. Check back shortly for the latest payment status.'}</p>}
    {orderId && <p className="rounded-lg bg-muted px-5 py-4"><span className="block text-sm text-muted-foreground">Your booking reference</span><strong className="text-lg break-all">{orderId}</strong></p>}
    {transferPending && transfer && <Card><CardHeader><CardTitle>Bank transfer details</CardTitle></CardHeader><CardContent><dl className="divide-y">
      {['accountName', 'bankName', 'iban', 'swift', 'amount', 'reference'].filter((key) => transfer[key]).map((key) =>
        <div key={key} className="flex justify-between gap-6 py-2.5"><dt className="text-muted-foreground">{key === 'accountName' ? 'Account holder' : key === 'bankName' ? 'Bank' : key.toUpperCase()}</dt><dd className="font-semibold break-all">{String(transfer[key])}</dd></div>)}
    </dl><p className="mt-4 text-sm text-muted-foreground">Please include the payment reference so we can match your transfer.</p></CardContent></Card>}
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <div className="flex flex-wrap gap-3"><Button asChild size="lg"><Link to="/booking">{isCancelled ? 'Try booking again' : 'Plan another stay'}</Link></Button><Button asChild size="lg" variant="outline"><Link to="/">Back to home</Link></Button></div>
    <p className="text-sm text-muted-foreground">Need a hand? <a className="font-medium text-primary underline-offset-4 hover:underline" href={whatsappUrl}>Message us on WhatsApp</a></p>
  </main>;
}
