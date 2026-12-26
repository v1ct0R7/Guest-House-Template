import { useEffect, useState } from 'react';
import { Button, Spinner } from '@fluentui/react-components';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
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
  return <main className="outcome-page"><div className={`outcome-mark ${pending ? 'pending' : isCancelled ? 'cancelled' : 'complete'}`}>{pending ? '↗' : isCancelled ? '↺' : '✓'}</div>
    <p className="eyebrow">{pending ? 'ONE LAST LITTLE STEP' : isCancelled ? 'NO WORRIES' : 'THANK YOU'}</p>
    <h1>{pending ? 'Your stay is<br /><em>nearly yours.</em>' : isCancelled ? 'Payment not<br /><em>completed.</em>' : 'That’s a stay<br /><em>to look forward to.</em>'}</h1>
    {loading ? <p className="status-loading"><Spinner size="tiny" /> Checking your payment status…</p> : null}
    {!loading && <p className="outcome-copy">{transferPending
      ? 'Your reservation is saved. Complete the bank transfer using the details below; we’ll confirm as soon as it arrives.'
      : pending ? 'Your reservation is saved and your card payment is processing securely. We’ll confirm your booking as soon as the payment provider updates us.'
      : isCancelled ? 'Your booking is saved, but payment did not go through. You can try again or get in touch with us.'
        : success ? 'Your payment has been received and your booking is confirmed. We can’t wait to welcome you.'
          : 'We’ve received your booking details. Check back shortly for the latest payment status.'}</p>}
    {orderId && <div className="reference-box"><span>YOUR BOOKING REFERENCE</span><strong>{orderId}</strong></div>}
    {transferPending && transfer && <div className="transfer-card"><h2>Bank transfer details</h2><dl>
      {['accountName', 'bankName', 'iban', 'swift', 'amount', 'reference'].filter((key) => transfer[key]).map((key) =>
        <div key={key}><dt>{key === 'accountName' ? 'Account holder' : key === 'bankName' ? 'Bank' : key.toUpperCase()}</dt><dd>{String(transfer[key])}</dd></div>)}
    </dl><p>Please include the payment reference so we can match your transfer.</p></div>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    <div className="outcome-actions"><Link to="/booking" className="button-link"><Button appearance="primary">{isCancelled ? 'Try booking again' : 'Plan another stay'} <span>↗</span></Button></Link><Link to="/" className="text-link">Back to home</Link></div>
    <p className="outcome-help">Need a hand? <a href={whatsappUrl}>Message us on WhatsApp</a></p>
  </main>;
}
