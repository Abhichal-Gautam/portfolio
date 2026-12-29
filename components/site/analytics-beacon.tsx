'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

type EventType = 'page_view' | 'project_view';

export function AnalyticsBeacon({
  type = 'page_view',
  projectId,
  enabled = true,
}: {
  type?: EventType;
  projectId?: string;
  enabled?: boolean;
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type, projectId, path: pathname, referrer: document.referrer || '' }),
        signal: controller.signal,
        keepalive: true,
      }).catch(() => {});
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pathname, type, projectId, enabled]);

  return null;
}
