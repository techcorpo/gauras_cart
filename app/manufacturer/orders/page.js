'use client';
import { useEffect, useState, useRef } from 'react';
import FodderShell from '../../../components/FodderShell';
import { useToast } from '../../../components/Toast';
import PaymentModal from '../../../components/PaymentModal';
import ConsignmentModal from '../../../components/ConsignmentModal';
import { Orders, Consignments } from '../../../lib/api';
import { useUI } from '../../../components/Providers';
import ChatIcon from '../../../components/ChatIcon';
import { ArrowLeft } from 'lucide-react';

const NEXT = { placed:['confirmed','cancelled'], confirmed:['shipped','cancelled'], shipped:['delivered'], delivered:[], cancelled:[] };
const PREVIOUS = { confirmed:'placed', shipped:'confirmed', delivered:'shipped' };
const pill = s => ({placed:'bg-[#e8f1fb] text-[#32638f]',confirmed:'bg-[#e5f5eb] text-brand',shipped:'bg-[#fff4dc] text-[#9a6a12]',delivered:'bg-[#e5f5eb] text-brand',cancelled:'bg-[#fdecec] text-[#b64b4b]'}[s]||'');

export default function ManufacturerOrders() {
  const toast = useToast();
  const { t } = useUI();
  const [pos, setPos] = useState([]);
  const [pay, setPay] = useState(null);
  const [editQty, setEditQty] = useState(null);
  const [ship, setShip] = useState(null);
  const [confirming, setConfirming] = useState({});
  const confirmingOrders = useRef(new Set());
  const [delivering, setDelivering] = useState({});
  const deliveringOrders = useRef(new Set());
  const [reverting, setReverting] = useState({});
  const revertingOrders = useRef(new Set());
  async function load(){ try{ setPos((await Orders.manufacturerIncoming()).pos); }catch(e){toast(e.message);} }
  useEffect(()=>{ load(); const timer=setInterval(load, 10000); return ()=>clearInterval(timer); },[]);
  async function setStatus(id,st){ if(st==='cancelled'&&!confirm(t('Cancel this PO?')))return; if(st==='confirmed'){ if(confirmingOrders.current.has(id)) return; confirmingOrders.current.add(id); setConfirming(prev=>({...prev,[id]:true})); } if(st==='delivered'){ if(deliveringOrders.current.has(id)) return; deliveringOrders.current.add(id); setDelivering(prev=>({...prev,[id]:true})); } try{ await Orders.setStatus(id,st); toast(t('Marked')+' '+t(st)); await load(); }catch(e){toast(e.message);} finally { if(st==='confirmed'){ confirmingOrders.current.delete(id); setConfirming(prev=>{const next={...prev}; delete next[id]; return next;}); } if(st==='delivered'){ deliveringOrders.current.delete(id); setDelivering(prev=>{const next={...prev}; delete next[id]; return next;}); } } }
  async function revertStatus(po){
    const previous = PREVIOUS[po.status];
    if (!previous || revertingOrders.current.has(po.id)) return;
    const message = po.status === 'shipped'
      ? t('Move this order back to Confirmed? It will be removed from its consignment.')
      : po.status === 'delivered'
        ? t('Move this order back to Shipped?')
        : t('Move this order back to Placed?');
    if (!confirm(message)) return;
    revertingOrders.current.add(po.id);
    setReverting(prev=>({...prev,[po.id]:true}));
    try { await Orders.previousStatus(po.id, po.status); toast(t('Order status updated')); await load(); }
    catch(e) { toast(e.message); await load(); }
    finally { revertingOrders.current.delete(po.id); setReverting(prev=>{const next={...prev}; delete next[po.id]; return next;}); }
  }
  async function markPaid(details){ try{ await Orders.setPayment(pay,'paid',details); toast(t('Marked paid')); setPay(null); load(); }catch(e){toast(e.message);} }
  async function saveQty(po, it){ const qty = Number(editQty?.quantity); if(!qty||qty<=0) return; try{ await Orders.updateItemQty(po.id, it.id, qty); toast(t('Saved')); setEditQty(null); load(); }catch(e){toast(e.message);} }
  async function createConsignment(payload){ try{ const r=await Consignments.create(payload); toast(t('Consignment')+' #'+r.consignment.consignment_no+' '+t('created')); setShip(null); await load(); }catch(e){toast(e.message); throw e;} }

  return (
    <FodderShell role="manufacturer" title="Distributor Purchase Orders" description="Confirm, ship or deliver — status flows down to farmers automatically.">
      {pos.length===0 && <div className="card p-10 text-center text-slate-400">{t('No distributor orders yet.')}</div>}
      <div className="space-y-4">
        {pos.map(po=>(
          <div key={po.id} className="card overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-[#eef2ef] dark:border-[#24332b] flex-wrap gap-2">
              <div>
                <div className="font-extrabold flex items-center gap-2">
                  {po.distributor_name}
                  <ChatIcon otherUserId={po.chat_user_id} otherUserName={po.distributor_name} orderId={po.id} orderLabel={`PO #${po.order_number}`} />
                </div>
                <div className="text-xs text-slate-500">PO #{po.order_number} · {po.season||'—'} · {new Date(po.created_at).toLocaleDateString()}</div>
                {po.receipts_confirmed > 0 && <div className="text-xs font-semibold text-emerald-600">{t('Farmer receipts confirmed')}: {po.receipts_confirmed}</div>}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5"><span className="text-xs font-semibold text-slate-500">{t('Status')}:</span><span className={`pill ${pill(po.status)}`}>{t(po.status)}</span></div>
                <div className="flex items-center gap-1.5"><span className="text-xs font-semibold text-slate-500">{t('Payment')}:</span><span className={`pill ${po.payment_status==='paid'||po.demo_payment_result==='success'?'bg-[#e5f5eb] text-brand':'bg-[#fff4dc] text-[#9a6a12]'}`}>{t(po.demo_payment_result==='success' ? 'Payment Made' : po.payment_status)}</span></div>
                {po.buyer_kind === 'distributor' && po.farmer_order_count > 0 && <div className="text-xs text-slate-500">{t('Farmer payments')}: {po.farmer_payments_made}/{po.farmer_order_count}</div>}
              </div>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[#fbfdfc] dark:bg-[#101a15] text-slate-500 text-xs uppercase"><tr>{['Product','Qty','Unit Price','Transport Charges','Subtotal'].map(h=><th key={h} className="text-left p-3">{t(h)}</th>)}</tr></thead>
              <tbody>
                {(po.items||[]).map((it,i)=>(<tr key={i} className="border-t border-[#f0f3f1] dark:border-[#24332b]">
                    <td className="p-3">{it.product_name}</td>
                    <td className="p-3">
                      {editQty?.itemId === it.id ? (
                        <div className="flex items-center gap-1">
                          <input type="number" className="input h-8 w-24 px-2" value={editQty.quantity} onChange={e=>setEditQty({...editQty, quantity: e.target.value})} />
                          <button className="btn btn-primary h-7 px-2 text-xs" onClick={()=>saveQty(po,it)}>{t('Save')}</button>
                          <button className="btn btn-secondary h-7 px-2 text-xs" onClick={()=>setEditQty(null)}>{t('Cancel')}</button>
                        </div>
                      ) : (
                        <span>{Number(it.quantity)} {it.unit} <button className="ml-2 text-brand text-xs underline" onClick={()=>setEditQty({itemId: it.id, quantity: it.quantity})}>{t('Edit')}</button></span>
                      )}
                    </td>
                    <td className="p-3">₹{Number(it.unit_price).toFixed(2)}</td>
                    <td className="p-3">₹{Number(it.transport_charge||0).toFixed(2)}</td>
                    <td className="p-3">₹{Number(it.line_total).toFixed(2)}</td>
                  </tr>))}
              </tbody>
            </table>
            <div className="flex items-center justify-between p-4 bg-[#fbfdfc] dark:bg-[#101a15] flex-wrap gap-2">
              <span className="font-extrabold text-brand">{t('Total:')} ₹{Number(po.total_amount).toFixed(2)}</span>
              <div className="flex gap-2 flex-wrap">
                {po.payment_status!=='paid' && po.demo_payment_result!=='success' && <button className="btn btn-secondary h-9 px-3 text-xs" onClick={()=>setPay(po.id)}>{t('Mark Paid')}</button>}
                {PREVIOUS[po.status] && <button type="button" disabled={!!reverting[po.id] || !!delivering[po.id]} onClick={()=>revertStatus(po)} title={t('Return to previous status')} aria-label={t('Return to previous status')} className="h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} /></button>}
                {(NEXT[po.status]||[]).map(st=>{
                  if(st==='shipped') return <button key={st} disabled={!!reverting[po.id]} className="h-9 px-3 text-xs rounded-lg font-bold btn btn-primary disabled:opacity-50" onClick={()=>setShip(po.id)}>{t('Ship')}</button>;
                  return <button key={st} disabled={!!reverting[po.id] || !!confirming[po.id] || !!delivering[po.id]} className={`h-9 px-3 text-xs rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed ${st==='cancelled'?'btn-secondary text-rose-600':'btn btn-secondary'}`} onClick={()=>setStatus(po.id,st)}>{t(st === 'confirmed' ? (confirming[po.id] ? 'Confirming...' : 'Confirm Order') : st === 'delivered' && delivering[po.id] ? 'Marking delivered...' : st[0].toUpperCase()+st.slice(1))}</button>;
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    {pay && <PaymentModal order={pay} onClose={()=>setPay(null)} onSubmit={markPaid} />}
    {ship && <ConsignmentModal orders={pos.filter(p=>p.status==='confirmed')} selectedId={ship} onClose={()=>setShip(null)} onSubmit={createConsignment} />}
    </FodderShell>
  );
}
