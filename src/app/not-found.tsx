import Link from 'next/link';
import { Bike } from 'lucide-react';

// Replaces the Next.js default 404, whose text turns white in dark mode and
// disappears against this app's light background.
export default function NotFound() {
  return (
    <div className="min-h-[60dvh] flex flex-col items-center justify-center text-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
        <Bike size={30} />
      </div>
      <h1 className="text-5xl font-black text-slate-900">404</h1>
      <p className="mt-2 text-base font-bold text-slate-800">Page not found</p>
      <p className="mt-1 text-sm text-slate-500">This page does not exist in the delivery app.</p>
      <Link
        href="/"
        className="mt-6 px-6 py-3 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase tracking-wider"
      >
        Go to Deliveries
      </Link>
    </div>
  );
}
