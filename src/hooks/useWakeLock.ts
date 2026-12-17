'use client';

import { useEffect, useRef } from 'react';

export function useWakeLock(isOnDuty: boolean) {
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('wakeLock' in navigator)) {
      return;
    }

    let cancelled = false;

    const acquireWakeLock = async () => {
      if (cancelled || !isOnDuty || document.visibilityState !== 'visible') return;
      try {
        if (!wakeLockRef.current || wakeLockRef.current.released) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
      } catch (err) {
        console.debug('Wake Lock request inhibited:', err);
      }
    };

    const releaseWakeLock = async () => {
      if (wakeLockRef.current && !wakeLockRef.current.released) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore release errors
        }
      }
      wakeLockRef.current = null;
    };

    if (isOnDuty) {
      acquireWakeLock();
    } else {
      releaseWakeLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isOnDuty) {
        acquireWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [isOnDuty]);
}
