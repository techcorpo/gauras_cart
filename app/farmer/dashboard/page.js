'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, ShoppingBag, TrendingUp, Coins, Boxes } from 'lucide-react';
import FodderShell from '../../../components/FodderShell';
import OrderPipeline from '../../../components/OrderPipeline';
import { Orders } from '../../../lib/api';
import { useToast } from '../../../components/Toast';
import { useUI } from '../../../components/Providers';
import ChatIcon from '../../../components/ChatIcon';
import DemoPayment from '../../../components/DemoPayment';
import DemoTracking from '../../../components/DemoTracking';
import { apiFetch } from '../../../lib/api';
import { useSearchParams } from 'next/navigation';

export default function FarmerDashboard() {
  return <Suspense fallback={null}><FarmerDashboardContent /></Suspense>;
}

function FarmerDashboardContent() {
  const toast = useToast();
  const { t } = useUI();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [paymentToken, setPaymentToken] = useState('');
  const [startingPayment, setStartingPayment] = useState('');
  const [trackingShipment, setTrackingShipment] = useState(null);
  const [receiving, setReceiving] = useState('');
  const searchParams = useSearchParams();
  useEffect(() => { setSelectedId(searchParams.get('order') || ''); }, [searchParams]);

  useEffect(() => {
    (async () => {
      try {
        const [s, m] = await Promise.all([Orders.statsFarmer(), Orders.farmerMine()]);
        setStats(s.stats); setOrders(m.orders);
      } catch (e) { toast(e.message); } finally { setLoading(false); }
    })();
  }, []);

  const olderOrders = orders.slice(5);
  const selectedOrder = olderOrders.find(o => o.id === selectedId);
  const visibleOrders = [...orders.slice(0, 5), ...(selectedOrder ? [selectedOrder] : [])];
  async function startDemoPayment(orderId) {
    setStartingPayment(orderId);
    try { const result = await apiFetch('/demo-payments', { method:'POST', auth:true, body:{ orderId } }); setPaymentToken(result.token); }
    catch (e) { toast(e.message); } finally { setStartingPayment(''); }
  }
  function closeDemoPayment() {
    setPaymentToken('');
    Orders.farmerMine().then(data => setOrders(data.orders)).catch(e => toast(e.message));
  }
  async function confirmReceipt(id) {
    if (!confirm(t('Confirm that you received this order?'))) return;
    setReceiving(id);
    try { await apiFetch(`/orders/farmer/${id}/receipt`, { method:'POST', auth:true }); setOrders((await Orders.farmerMine()).orders); toast(t('Receipt confirmed')); }
    catch(e) { toast(e.message); } finally { setReceiving(''); }
  }
  useEffect(() => {
    if (selectedId && orders.length) document.getElementById(`order-${selectedId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedId, orders]);

  return (
    <FodderShell role="farmer">
      {/* Welcome / quick action */}
      <div className="bg-gradient-to-r from-brand to-brand-dark p-6 rounded-3xl text-white flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-black">{t('My Orders & Tracking')}</h1>
          <p className="text-sm text-white/85">{t('Track your orders and reorder inputs anytime.')}</p>
        </div>
        <Link href="/farmer/shop" className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black px-6 py-3 rounded-xl flex items-center gap-2">
          <ShoppingBag className="w-5 h-5" /> {t('Continue Shopping')}
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={<Package className="w-5 h-5" />} tone="green" label={t('Active Orders')} value={loading ? '—' : stats?.active_orders ?? 0} />
        <Stat icon={<Boxes className="w-5 h-5" />} tone="blue" label={t('Quantity Ordered')} value={loading ? '—' : Number(stats?.quantity ?? 0)} />
        <Stat icon={<Coins className="w-5 h-5" />} tone="amber" label={t('Amount Due')} value={loading ? '—' : `₹${Number(stats?.due ?? 0).toFixed(2)}`} />
        <Stat icon={<TrendingUp className="w-5 h-5" />} tone="rose" label={t('Total Orders')} value={loading ? '—' : stats?.total_orders ?? 0} />
      </div>

      {/* Orders with pipeline */}
      <div className="card">
        <div className="p-4 border-b border-slate-100 dark:border-[#24332b] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-500" />
            <h2 className="font-bold">{t('My Shipments')}</h2>
          </div>
          {olderOrders.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="older-order" className="text-slate-500">{t('Older orders:')}</label>
              <select
                id="older-order"
                className="input py-1"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                <option value="">{t('Select an older order')}</option>
                {olderOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.order_number} · {new Date(o.created_at).toLocaleDateString()} · ₹{Number(o.total_amount).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="p-4 space-y-4">
          {loading ? (
            <div className="text-center py-10 text-slate-400">{t('Loading…')}</div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-3">
              <ShoppingBag className="w-12 h-12 mx-auto text-slate-200" />
              <p>{t('No orders yet.')}</p>
              <Link href="/farmer/shop" className="btn btn-primary inline-flex">{t('Start Shopping')}</Link>
            </div>
          ) : (
            visibleOrders.map((o) => (
                <div key={o.id} id={`order-${o.id}`} className="bg-slate-50 dark:bg-[#101a15] p-4 rounded-2xl border border-slate-200 dark:border-[#24332b] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold">{t('Order')} #{o.order_number}</span>
                      <span className="mx-2 text-slate-300">|</span>
                      <span className="text-slate-500">{new Date(o.created_at).toLocaleDateString()}</span>
                      <span className="mx-2 text-slate-300">|</span>
                      <span className="text-slate-500 inline-flex items-center gap-2">{o.distributor_name}<ChatIcon otherUserId={o.chat_user_id} otherUserName={o.distributor_name} orderId={o.id} orderLabel={`Order #${o.order_number}`} /></span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold">₹{Number(o.total_amount).toFixed(2)}</span>
                      {!(o.payment_status === 'pending' && o.demo_payment_result === 'success') && <span className={`pill ${o.payment_status==='paid'?'bg-[#e5f5eb] text-brand':'bg-[#fff4dc] text-[#9a6a12]'}`}>{o.payment_status}</span>}
                      {o.demo_payment_result === 'success' ? <span className="pill bg-emerald-100 text-emerald-900">{t('Payment Made')}</span> : o.payment_status !== 'paid' && o.status !== 'cancelled' && <button type="button" disabled={!!startingPayment} onClick={() => startDemoPayment(o.id)} className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50">{t(startingPayment === o.id ? 'Opening…' : 'Make Payment')}</button>}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 pl-2 border-l-2 border-amber-400 space-y-0.5">
                    {(o.items||[]).map((it, i) => (
                      <div key={i} className="flex justify-between">
                        <span>{it.product_name} <strong>×{Number(it.quantity)}</strong></span>
                        <span>₹{Number(it.line_total).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2">
                    <OrderPipeline status={(o.items?.[0]?.alloc_status) || o.status} />
                  </div>
                  {(o.shipments || []).map(s => <div key={s.id} className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 text-xs space-y-1">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="font-bold">{t('Bilty')} #{s.consignment_no}</span>
                      {s.driver_name && <span><span className="text-slate-500">{t('Driver Name')}:</span> {s.driver_name}</span>}
                      {s.vehicle_no && <span><span className="text-slate-500">{t('Vehicle No')}:</span> {s.vehicle_no}</span>}
                    </div>
                    {s.notes && <p className="whitespace-pre-wrap break-words"><span className="text-slate-500">{t('Notes')}:</span> {s.notes}</p>}
                  </div>)}
                  <div className="flex items-center gap-3 flex-wrap">
                    {(o.shipments || []).filter(s => s.demo_vehicle_type).map(s => <button key={s.id} type="button" onClick={() => setTrackingShipment(s)} className="text-xs font-semibold text-amber-700 dark:text-amber-400 underline underline-offset-2">{t('View vehicle tracking')} · {s.vehicle_no}</button>)}
                    {o.received_at ? <span className="text-xs font-bold text-emerald-700">{t('Receipt confirmed')}</span> : (o.items?.length > 0 && o.items.every(it => (it.alloc_status || o.status) === 'delivered')) && <button type="button" disabled={!!receiving} onClick={() => confirmReceipt(o.id)} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{t(receiving === o.id ? 'Confirming...' : 'Confirm receipt')}</button>}
                    {o.demo_payment_result === 'failure' && <span className="text-xs font-semibold text-slate-500">{t('Test payment failed')}</span>}
                  </div>
                </div>
            ))
          )}
        </div>
      </div>
      {paymentToken && <div className="fixed inset-0 z-[1500] grid place-items-center bg-black/60 p-4 overflow-y-auto" onClick={closeDemoPayment}><div onClick={e => e.stopPropagation()} className="w-full max-w-lg"><DemoPayment token={paymentToken} showQR onClose={closeDemoPayment} /></div></div>}
      {trackingShipment && <DemoTracking shipment={trackingShipment} onClose={() => setTrackingShipment(null)} />}
    </FodderShell>
  );
}

function Stat({ icon, label, value, tone }) {
  const tones = { green:'bg-[#e5f5eb] text-brand', blue:'bg-[#e8f1fb] text-[#32638f]', amber:'bg-[#fff4dc] text-[#9a6a12]', rose:'bg-[#fdecec] text-[#b64b4b]' };
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className={`w-9 h-9 rounded-lg grid place-items-center ${tones[tone]}`}>{icon}</span>
      </div>
      <div className="text-2xl font-black">{value}</div>
    </div>
  );
}
