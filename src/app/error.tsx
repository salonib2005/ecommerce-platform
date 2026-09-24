'use client';

import { useEffect } from 'react';
import { ErrorState } from '@/components/ui/error-state';

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container py-16">
      <ErrorState message="Something went wrong loading this page." onRetry={reset} />
    </div>
  );
}
