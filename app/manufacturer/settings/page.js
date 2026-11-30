'use client';
import { useEffect, useState } from 'react';
import FodderShell from '../../../components/FodderShell';
import { useToast } from '../../../components/Toast';
import { Manufacturer, Geo } from '../../../lib/api';
import { useUI } from '../../../components/Providers';

export default function ManufacturerSettings() {
  const toast = useToast();
  const { t } = useUI();
  const year = new Date().getFullYear();
  const [districts, setDistricts] = useState([]);
  const [sel, setSel] = useState(new Set());
  const [societyCode, setSocietyCode] = useState('');
  const [isExclusive, setIsExclusive] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [s, { districts }] = await Promise.all([
          Manufacturer.settings(year), Geo.districts(),
        ]);
        setSel(new Set(s.districtIds||[]));
        setSocietyCode(s.society_code || '');
        setIsExclusive(!!s.is_exclusive);
        setDistricts(districts || []);
      } catch {}
    })();
  }, []);

  function toggle(id){ setSel(p=>{const n=new Set(p); n.has(id)?n.delete(id):n.add(id); return n;}); }

  return (
    <FodderShell role="manufacturer" title="Settings" description="Society and delivery territory.">

      <div className="card p-6 mb-6">
        <h2 className="font-bold mb-1">{t('Society')}</h2>
        <p className="text-sm text-slate-500 mb-4">{t('Your society code and whether only its distributors may sell your products.')}</p>
        <div className="grid md:grid-cols-2 gap-4 items-end">
          <div>
            <div className="label">{t('Society Code')}</div>
            <input className="input" maxLength={10} value={societyCode}
              onChange={e=>setSocietyCode(e.target.value.toUpperCase().slice(0,10))}
              placeholder="e.g. SANCHI" />
            <p className="text-xs text-slate-400 mt-1">{t('Up to 10 characters. Leave blank if not part of a society.')}</p>
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={isExclusive} onChange={e=>setIsExclusive(e.target.checked)} />
              {t("Exclusive (only this society's distributors can sell my products)")}
            </label>
          </div>
        </div>
        <div className="mt-4 text-right">
          <button className="btn btn-primary" onClick={async()=>{ try{ await Manufacturer.saveSociety(societyCode, isExclusive); toast(t('Society saved')); }catch(e){toast(e.message);} }}>{t('Save Society')}</button>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-bold mb-4">{t('Delivery Territory')}</h2>
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {districts.map(d => (
            <label key={d.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={sel.has(d.id)} onChange={()=>toggle(d.id)} /> {d.name}
            </label>
          ))}
        </div>
        <div className="mt-4 text-right">
          <button className="btn btn-primary" onClick={async()=>{ try{ await Manufacturer.saveDistricts(Array.from(sel)); toast(t('Territory saved')); }catch(e){toast(e.message);} }}>{t('Save Territory')}</button>
        </div>
      </div>
    </FodderShell>
  );
}
