'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useUI } from './Providers';

export default function OrderNotifications() {
  const { t } = useUI();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/notifications', { auth: true });
      setNotifications(data.notifications); setUnread(data.unread); setError(false);
    } catch { setError(true); }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    const refresh = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [load]);
  async function select(n) {
    try {
      await apiFetch('/notifications', { method: 'PATCH', auth: true, body: { id: n.id } });
      setOpen(false); await load();
      router.push(`/farmer/dashboard?order=${encodeURIComponent(n.order_id)}`);
    } catch { setError(true); }
  }
  function message(n) {
    if (n.event_type === 'status') return `${t(n.is_direct ? 'Your order status changed to' : 'The manufacturer order status changed to')} ${t(n.event_value)}.`;
    if (n.event_type === 'payment') return `${t('Your order payment status changed to')} ${t(n.event_value)}.`;
    return t(n.is_direct ? 'The manufacturer changed an item quantity in your order.' : 'The manufacturer changed a quantity in the related distributor order.');
  }
  return (
    <div className="relative">
      <button type="button" onClick={() => { setOpen(!open); if (!open) load(); }} aria-label={t('Order notifications')} aria-expanded={open} title={t('Order notifications')} className="relative p-2 rounded-lg text-white hover:bg-slate-700">
        <Bell className="w-5 h-5" />
        {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold grid place-items-center">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && <div className="fixed right-2 top-16 sm:absolute sm:top-11 sm:right-0 z-[1100] w-[calc(100vw-1rem)] sm:w-80 max-h-[60vh] overflow-y-auto rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
        <div className="p-3 font-bold border-b border-slate-200 dark:border-slate-700">{t('Order notifications')}</div>
        {error && <p className="p-3 text-sm text-rose-600">{t('Could not load notifications.')}</p>}
        {!error && !notifications.length && <p className="p-3 text-sm text-slate-500">{t('No notifications yet.')}</p>}
        {notifications.map(n => <button key={n.id} type="button" onClick={() => select(n)} className={`block w-full p-3 text-left text-sm border-b border-slate-100 dark:border-slate-800 hover:bg-amber-50 dark:hover:bg-slate-800 ${n.read_at ? '' : 'bg-amber-50 dark:bg-slate-800'}`}>
          <span className="font-bold">{t('Order')} #{n.order_number}</span><span className="block">{message(n)}</span>
          <span className="text-xs text-slate-500">{new Date(n.created_at).toLocaleString()}</span>
        </button>)}
      </div>}
    </div>
  );
}
