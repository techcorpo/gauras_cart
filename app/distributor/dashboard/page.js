'use client';
import { useEffect, useState } from 'react';
import FodderShell from '../../../components/FodderShell';
import Metric from '../../../components/Metric';
import { Orders } from '../../../lib/api';
import { useToast } from '../../../components/Toast';
import { useUI } from '../../../components/Providers';

export default function DistributorDashboard() {
  const { t } = useUI();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setStats((await Orders.statsDistributor()).stats); } catch (e) { toast(e.message); } finally { setLoading(false); }
    })();
  }, []);

  const val = (k, fmt) => (loading ? '—' : fmt ? fmt(stats?.[k] ?? 0) : stats?.[k] ?? 0);

  return (
    <FodderShell role="distributor" title="Distributor Dashboard" description="Aggregate farmer demand and order from manufacturers.">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Metric label={t('Farmer Orders')} value={val('farmer_orders')} tone="green" />
        <Metric label={t('Receivables')} value={val('receivable', v => `₹${Number(v).toFixed(2)}`)} tone="blue" />
        <Metric label={t('Purchase Orders')} value={val('pos')} tone="amber" />
        <Metric label={t('Payable')} value={val('payable', v => `₹${Number(v).toFixed(2)}`)} tone="rose" />
      </div>
    </FodderShell>
  );
}
