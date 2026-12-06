'use client';
import DemoPayment from '../../../components/DemoPayment';

export default function DemoPaymentPage({ params }) {
  return <main className="min-h-screen grid place-items-center bg-slate-100 dark:bg-slate-950 p-4"><DemoPayment token={params.token} /></main>;
}
