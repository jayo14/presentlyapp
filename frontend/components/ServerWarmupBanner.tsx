import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isPrivatePath } from './seo/seoConfig';

export interface ServerWarmupBannerProps {
  backendUrl?: string;
  timeoutThresholdMs?: number;
  autoHideMs?: number;
}

export const ServerWarmupBanner: React.FC<ServerWarmupBannerProps> = ({
  backendUrl,
  timeoutThresholdMs = 1800,
  autoHideMs = 3000,
}) => {
  const { pathname } = useLocation();
  const [status, setStatus] = useState<'idle' | 'warming' | 'ready' | 'hidden'>('idle');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let isSlow = false;
    let completed = false;

    // Derive health check URL from backend URL or environment variable
    const rawUrl =
      backendUrl ||
      import.meta.env.VITE_API_URL ||
      'https://presentlyapp-alpha.onrender.com';

    const cleanUrl = rawUrl.trim().replace(/\/+$/, '');
    const origin = cleanUrl.replace(/\/api$/i, '');
    const healthEndpoint = `${origin}/health`;

    const controller = new AbortController();

    // Timer triggers after threshold (1.8s) if response not received yet
    timer = setTimeout(() => {
      if (!completed && isMounted) {
        isSlow = true;
        setStatus('warming');
        setMessage('Connecting to Presently. This can take up to 30 seconds.');
      }
    }, timeoutThresholdMs);

    // Initial pre-flight health fetch
    fetch(healthEndpoint, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => {
        completed = true;
        if (timer) clearTimeout(timer);
        if (!isMounted) return;

        if (res.ok) {
          if (isSlow) {
            // Cold-start occurred & was shown: transition banner to ready and auto-hide
            setStatus('ready');
            setMessage('Connected.');
            hideTimer = setTimeout(() => {
              if (isMounted) setStatus('hidden');
            }, autoHideMs);
          } else {
            // Fast warm response (<1.8s): keep banner completely hidden
            setStatus('hidden');
          }
        } else {
          if (isSlow) {
            setMessage('Presently is slow to respond. Please try again shortly.');
            hideTimer = setTimeout(() => {
              if (isMounted) setStatus('hidden');
            }, autoHideMs);
          }
        }
      })
      .catch((err) => {
        completed = true;
        if (timer) clearTimeout(timer);
        if (err.name === 'AbortError') return;

        if (isMounted && isSlow) {
          setMessage('Still connecting. Please try again shortly.');
          hideTimer = setTimeout(() => {
            if (isMounted) setStatus('hidden');
          }, autoHideMs);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
      if (timer) clearTimeout(timer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [backendUrl, timeoutThresholdMs, autoHideMs]);

  if (!isPrivatePath(pathname) || status === 'idle' || status === 'hidden') {
    return null;
  }

  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed left-1/2 top-3 z-50 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-lg border border-slate-200 bg-white/95 px-4 py-2 shadow-xl backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 transition-all duration-300 ease-in-out"
    >
      {status === 'warming' && (
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-amber-500 border-t-transparent shrink-0" />
      )}
      {status === 'ready' && (
        <span className="text-emerald-500 font-semibold text-base shrink-0">✓</span>
      )}
      <p className="text-xs sm:text-sm font-medium leading-snug">
        {message}
      </p>
      <button
        onClick={() => setStatus('hidden')}
        className="pointer-events-auto ml-auto text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 text-xs shrink-0"
        aria-label="Dismiss banner"
      >
        ✕
      </button>
    </div>
  );
};

export default ServerWarmupBanner;
