'use client';
import { useEffect, useState } from 'react';
import FodderShell from '../../../components/FodderShell';
import { useToast } from '../../../components/Toast';
import { Farmer, Geo } from '../../../lib/api';
import { useUI } from '../../../components/Providers';

export default function FarmerSettings() {
  const toast = useToast();
  const { t } = useUI();
  const [p, setP] = useState({ full_name:'', phone:'', email:'', address:'' });
  const [districts, setDistricts] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [districtId, setDistrictId] = useState('');
  const [blockId, setBlockId] = useState('');
  const [pin, setPin] = useState({ current:'', next:'', confirm:'' });
  const [checkoutMessage, setCheckoutMessage] = useState('');

  useEffect(() => {
    const url = new URL(window.location.href);
    const missing = url.searchParams.get('checkoutMissing');
    const messages = {
      address: 'Please add and save your address, then return to your cart and place the order again.',
      block: 'Please select and save your block, then return to your cart and place the order again.',
      'address-and-block': 'Please add and save your address and block, then return to your cart and place the order again.',
    };
    if (messages[missing]) {
      setCheckoutMessage(messages[missing]);
    }
  }, []);

  function dismissCheckoutMessage() {
    setCheckoutMessage('');
    const url = new URL(window.location.href);
    url.searchParams.delete('checkoutMissing');
    window.history.replaceState(window.history.state, '', url.toString());
  }

  useEffect(() => {
    if (!checkoutMessage) return;
    const timer = setTimeout(dismissCheckoutMessage, 12000);
    return () => clearTimeout(timer);
  }, [checkoutMessage]);

  useEffect(() => {
    (async () => {
      try {
        const { profile } = await Farmer.settings();
        setP({ full_name:profile.full_name||'', phone:profile.phone||'', email:profile.email||'', address:profile.address||'' });
        setDistrictId(profile.district_id||''); setBlockId(profile.block_id||'');
        try {
          const { districts } = await Geo.districts(); setDistricts(districts);
          if (profile.district_id) { const b = await Geo.blocks(profile.district_id); setBlocks(b.blocks); }
        } catch (e) {
          toast(e.message);
        }
      } catch (e) {
        toast(e.message);
      }
    })();
  }, []);

  async function onDistrict(id){ setDistrictId(id); setBlockId(''); if(id){ const b=await Geo.blocks(id); setBlocks(b.blocks);} else setBlocks([]); }

  return (
    <FodderShell role="farmer">
      {checkoutMessage && (
        <div role="alert" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[2000] w-[calc(100%-2rem)] max-w-lg flex items-start gap-4 rounded-lg border border-amber-400 bg-amber-100 px-4 py-3 text-sm text-amber-950 shadow-xl">
          <span className="flex-1">{t(checkoutMessage)}</span>
          <button type="button" onClick={dismissCheckoutMessage} aria-label={t('Close')} className="text-xl leading-none">&times;</button>
        </div>
      )}
      <h1 className="text-2xl font-extrabold mb-1">{t('Settings')}</h1>
      <p className="text-sm text-slate-500 mb-6">{t('Update your profile and location.')}</p>

      <div className="card p-6 mb-6">
        <h2 className="font-bold mb-4">{t('Profile')}</h2>
        <div className="space-y-4">
          <div><div className="label">{t('Name')}</div><input className="input" value={p.full_name} onChange={e=>setP({...p,full_name:e.target.value})} /></div>
          <div className="grid md:grid-cols-2 gap-4">
            <div><div className="label">{t('Mobile Number')}</div><input className="input" value={p.phone} onChange={e=>setP({...p,phone:e.target.value})} /></div>
            <div><div className="label">{t('Email')}</div><input className="input" value={p.email} onChange={e=>setP({...p,email:e.target.value})} placeholder="you@example.com" /></div>
          </div>
          <div><div className="label">{t('Address')}</div><input className="input" value={p.address} onChange={e=>setP({...p,address:e.target.value})} /></div>
          <div className="grid md:grid-cols-3 gap-4">
            <div><div className="label">{t('Current PIN')}</div><input className="input tracking-[0.35em] text-center font-bold" type="password" inputMode="numeric" maxLength={4} value={pin.current} onChange={e=>setPin({...pin,current:e.target.value.replace(/[^0-9]/g,'').slice(0,4)})} /></div>
            <div><div className="label">{t('New PIN')}</div><input className="input tracking-[0.35em] text-center font-bold" type="password" inputMode="numeric" maxLength={4} value={pin.next} onChange={e=>setPin({...pin,next:e.target.value.replace(/[^0-9]/g,'').slice(0,4)})} /></div>
            <div><div className="label">{t('Confirm New PIN')}</div><input className="input tracking-[0.35em] text-center font-bold" type="password" inputMode="numeric" maxLength={4} value={pin.confirm} onChange={e=>setPin({...pin,confirm:e.target.value.replace(/[^0-9]/g,'').slice(0,4)})} /></div>
          </div>
        </div>
        <div className="mt-4 text-right"><button className="btn btn-primary" onClick={async()=>{ if(!p.full_name.trim()){toast(t('Name is required'));return;} if(!p.phone.trim()){toast(t('Mobile number is required'));return;} if(pin.next || pin.confirm || pin.current){ if(pin.next!==pin.confirm){toast(t('PINs do not match'));return;} if(!/^[0-9]{4}$/.test(pin.next)){toast(t('New PIN must be exactly 4 digits'));return;} if(!pin.current){toast(t('Current PIN is required to change PIN'));return;} } try{ await Farmer.saveProfile(p.full_name,p.phone,p.email,p.address,pin.current||null,pin.next||null); setPin({current:'',next:'',confirm:''}); setCheckoutMessage('Profile saved'); }catch(e){toast(e.message);} }}>{t('Save Profile')}</button></div>
      </div>

      <div className="card p-6">
        <h2 className="font-bold mb-4">{t('Service Location')}</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div><div className="label">{t('District')}</div>
            <select className="input" value={districtId} onChange={e=>onDistrict(e.target.value)}>
              <option value="">{t('Select District')}</option>{districts.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div><div className="label">{t('Block')}</div>
            <select className="input" value={blockId} onChange={e=>setBlockId(e.target.value)}>
              <option value="">{t('Select Block')}</option>{blocks.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 text-right"><button className="btn btn-primary" onClick={async()=>{ if(!districtId){toast(t('Select a district'));return;} try{ await Farmer.saveLocation(districtId, blockId); setCheckoutMessage('Location saved'); }catch(e){toast(e.message);} }}>{t('Save Location')}</button></div>
      </div>
    </FodderShell>
  );
}
