'use client';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useUI } from './Providers';

// Illustrative coordinates between Bhopal and Mandideep, not a road route or GPS data.
const ROUTE = [[23.233,77.433],[23.218,77.448],[23.195,77.463],[23.174,77.478],[23.155,77.493],[23.137,77.510],[23.115,77.526],[23.095,77.539]];

export default function DemoTracking({ onClose, shipment }) {
  const { t } = useUI();
  const container = useRef(null);
  const [mapError, setMapError] = useState(false);
  useEffect(() => {
    let map, frame, cancelled = false;
    async function setup() {
      try {
        const L = await import('leaflet');
        if (cancelled || !container.current) return;
        map = L.map(container.current, { scrollWheelZoom: false });
        const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
        });
        tiles.on('tileerror', () => setMapError(true));
        tiles.addTo(map);
        const route = L.polyline(ROUTE, { color: '#d97706', weight: 4, dashArray: '8 8' }).addTo(map);
        map.fitBounds(route.getBounds(), { padding: [32,32] });
        L.circleMarker(ROUTE[0], { radius: 7, color: '#166534', fillColor: '#22c55e', fillOpacity: 1 }).addTo(map).bindTooltip('Bhopal', { permanent: true, direction: 'top' });
        L.circleMarker(ROUTE[ROUTE.length-1], { radius: 7, color: '#9f1239', fillColor: '#f43f5e', fillOpacity: 1 }).addTo(map).bindTooltip('Mandideep', { permanent: true, direction: 'bottom' });
        const icon = L.divIcon({ className: '', html: '<div style="background:#0f172a;border:2px solid white;border-radius:50%;width:36px;height:36px;display:grid;place-items:center;font-size:19px;box-shadow:0 2px 6px #0006">🚚</div>', iconSize: [36,36], iconAnchor: [18,18] });
        const vehicle = L.marker(ROUTE[0], { icon, interactive: false }).addTo(map);
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reducedMotion) {
          const start = performance.now();
          const animate = (now) => {
            const progress = ((now - start) % 30000) / 30000 * (ROUTE.length - 1);
            const i = Math.floor(progress), f = progress - i;
            vehicle.setLatLng([ROUTE[i][0] + (ROUTE[i+1][0] - ROUTE[i][0]) * f, ROUTE[i][1] + (ROUTE[i+1][1] - ROUTE[i][1]) * f]);
            frame = requestAnimationFrame(animate);
          };
          frame = requestAnimationFrame(animate);
        }
      } catch { if (!cancelled) setMapError(true); }
    }
    setup();
    return () => { cancelled = true; if (frame) cancelAnimationFrame(frame); if (map) map.remove(); };
  }, []);

  return <div role="dialog" aria-modal="true" aria-labelledby="demo-tracking-title" className="fixed inset-0 z-[1500] grid place-items-center bg-black/60 p-4" onClick={onClose}>
    <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white text-slate-900 shadow-xl dark:bg-[#15201b] dark:text-white" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-slate-900 p-4 text-white"><div><p className="text-xs font-bold uppercase tracking-wide text-amber-300">{t('Demo tracking')}</p><h2 id="demo-tracking-title" className="font-bold">{t('Sample vehicle journey')}</h2></div><button type="button" onClick={onClose} aria-label={t('Close')}><X className="w-5 h-5" /></button></div>
      <div className="p-4 space-y-3"><p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950">{t('Illustrative route from Bhopal to Mandideep. The vehicle movement is simulated and is not live tracking or the order’s actual delivery route.')}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm"><span>{t('Vehicle')}: <strong>{t(shipment.demo_vehicle_type === 'tempo' ? 'Tempo' : 'Mini truck')} · {shipment.vehicle_no}</strong></span><span>{t('Driver Name')}: <strong>{shipment.driver_name}</strong></span><span>{t('Consignment')}: <strong>{shipment.consignment_no}</strong></span></div>
        <div ref={container} aria-label={t('Sample map from Bhopal to Mandideep')} className="h-72 sm:h-96 w-full rounded-xl bg-slate-100 relative z-0" />
        {mapError && <p role="status" className="text-sm text-rose-600">{t('Map tiles could not be loaded. Check your internet connection.')}</p>}
        <div className="flex justify-between text-sm font-semibold"><span>📍 Bhopal</span><span>📍 Mandideep</span></div>
      </div>
    </div>
  </div>;
}
