'use client';

import { useEffect, useRef } from 'react';

/** Fires `onIntersect` when the returned ref's element scrolls into view. */
export function useInfiniteScroll(onIntersect: () => void, enabled: boolean) {
  const targetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const node = targetRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onIntersect();
      },
      { rootMargin: '200px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [onIntersect, enabled]);

  return targetRef;
}
