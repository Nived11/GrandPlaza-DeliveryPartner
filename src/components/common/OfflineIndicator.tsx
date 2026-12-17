'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full bg-red-600 text-white px-4 py-2.5 text-xs font-black tracking-wide flex items-center justify-center gap-2 shadow-md z-50 sticky top-0 max-w-md mx-auto"
    >
      <WifiOff size={15} className="shrink-0 animate-pulse" />
      <span>No internet connection — Waiting for mobile network...</span>
    </div>
  );
}
