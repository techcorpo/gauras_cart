'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CreditCard, Smartphone, X } from 'lucide-react';
import { useUI } from './Providers';

export default function DemoPayment({ token, onClose, onComplete, showQR = false }) {
  const { t } = useUI();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [method, setMethod] = useState('upi');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState('');
  const [link, setLink] = useState('');
  useEffect(() => {
    if (!showQR) return;
    const url = `${window.location.origin}/demo-payment/${token}`;
    setLink(url);
    QRCode.toDataURL(url, { width: 240, margin: 2 }).then(setQr).catch(() => setError(t('Could not generate QR code.')));
  }, [token, showQR, t]);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/demo-payments/${token}`, { cache: 'no-store' });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        if (active) { setData(body); setError(''); }
      } catch (e) { if (active) setError(e.message); }
    }
    load();
    const timer = setInterval(load, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [token]);
  useEffect(() => { if (data?.result && onComplete) onComplete(); }, [data?.result, onComplete]);
  async function simulate(result) {
    setBusy(true); setError('');
    try {
      const res = await fetch(`/api/demo-payments/${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ result, method }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setData(prev => ({ ...prev, result: body.result, method }));
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const unavailable = data?.expired || data?.unavailable;
  return <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#15201b] text-slate-900 dark:text-white shadow-xl overflow-hidden">
    <div className="flex items-center justify-between bg-slate-900 p-4 text-white">
      <div><p className="text-xs font-bold uppercase tracking-wide text-amber-300">{t('Demo payment')}</p><h2 className="font-bold text-lg">{t('Test checkout')}</h2></div>
      {onClose && <button type="button" onClick={onClose} aria-label={t('Close')}><X className="w-5 h-5" /></button>}
    </div>
    <div className="p-5 space-y-4">
      <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950">{t('Simulation only. No money is transferred and the real payment status does not change. Do not enter real card or UPI details.')}</p>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {!data && !error && <p>{t('Loading…')}</p>}
      {data && <>
        <div className="flex justify-between items-center"><span className="text-sm text-slate-500">{t('Order')} #{data.order_number}</span><strong className="text-xl">₹{Number(data.amount).toFixed(2)}</strong></div>
        {data.result ? <div role="status" className={`rounded-lg p-4 font-bold ${data.result === 'success' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
          {t(data.result === 'success' ? 'Test payment successful' : 'Test payment failed')}
          <p className="mt-1 text-sm font-normal">{t('This is a simulated result, not a real payment.')}</p>
        </div> : unavailable ? <p className="text-sm text-rose-600">{t('This test link has expired or the order has changed. Start a new test from the order page.')}</p> : <>
          <div><p className="font-semibold text-sm mb-2">{t('Choose a test payment method')}</p><div className="grid grid-cols-3 gap-2">
            {[['upi','UPI'],['debit_card','Debit card'],['credit_card','Credit card']].map(([value,label]) => <button key={value} type="button" onClick={() => setMethod(value)} aria-pressed={method === value} className={`rounded-lg border p-2 text-xs font-semibold flex flex-col items-center gap-1 ${method === value ? 'border-amber-500 bg-amber-50 text-amber-950' : 'border-slate-300 dark:border-slate-600'}`}>{value === 'upi' ? <Smartphone className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}{t(label)}</button>)}
          </div></div>
          {showQR && <div className="text-center rounded-lg border border-slate-200 dark:border-slate-700 p-3"><p className="text-sm font-semibold">{t('Scan with your phone camera to open this test checkout')}</p>{qr && <img src={qr} alt={t('QR code for test checkout')} className="mx-auto w-40 h-40" />}<p className="text-xs text-slate-500 break-all">{link}</p>{/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/)/i.test(link) && <p className="text-xs text-amber-700 mt-2">{t('This localhost link will not open on another device. Use a site address reachable by the phone.')}</p>}</div>}
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => simulate('success')} className="btn btn-primary flex-1 disabled:opacity-50">{t(busy ? 'Processing…' : 'Simulate success')}</button><button type="button" disabled={busy} onClick={() => simulate('failure')} className="btn btn-secondary flex-1 disabled:opacity-50">{t('Simulate failure')}</button></div>
        </>}
      </>}
    </div>
  </div>;
}
