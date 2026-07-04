'use client';
import { useEffect, useState } from 'react';
import FodderShell from '../../../components/FodderShell';
import Metric from '../../../components/Metric';
import { Orders } from '../../../lib/api';
import { useToast } from '../../../components/Toast';
import { useUI } from '../../../components/Providers';

export default function ManufacturerDashboard() {
  const { t } = useUI();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setStats((await Orders.statsManufacturer()).stats); } catch (e) { toast(e.message); } finally { setLoading(false); }
    })();
  }, []);

  const val = (k, fmt) => (loading ? '—' : fmt ? fmt(stats?.[k] ?? 0) : stats?.[k] ?? 0);

  return (
    <FodderShell role="manufacturer" title="Manufacturer Dashboard" description="Track distributor orders, capacity and receivables.">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Metric label={t('Distributor Orders')} value={val('distributor_orders')} tone="green" />
        <Metric label={t('Total PO Value')} value={val('total_value', v => `₹${Number(v).toFixed(2)}`)} tone="blue" />
        <Metric label={t('Products')} value={val('products')} tone="amber" />
        <Metric label={t('Receivables')} value={val('receivables', v => `₹${Number(v).toFixed(2)}`)} tone="rose" />
      </div>
    </FodderShell>
  );
}
