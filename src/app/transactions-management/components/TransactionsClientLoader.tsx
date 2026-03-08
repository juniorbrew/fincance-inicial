'use client';
import dynamic from 'next/dynamic';

const TransactionsInteractive = dynamic(
  () => import('./TransactionsInteractive'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-background">
        <div className="fixed top-0 left-0 right-0 z-[100] bg-card border-b border-border" style={{ height: '64px' }} />
        <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8 pt-[88px]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="h-8 bg-muted rounded w-36 mb-1 animate-pulse" />
              <div className="h-4 bg-muted rounded w-64 animate-pulse" />
            </div>
            <div className="flex gap-2">
              <div className="h-10 w-32 bg-muted rounded-lg animate-pulse" />
              <div className="h-10 w-24 bg-muted rounded-lg animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            {[...Array(3)]?.map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3" />
                <div className="h-7 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
          <div className="h-14 bg-card border border-border rounded-xl mb-4 animate-pulse" />
          <div className="space-y-3">
            {[...Array(6)]?.map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-muted rounded-full flex-shrink-0" />
                  <div className="flex-1">
                    <div className="h-4 bg-muted rounded w-1/3 mb-1.5" />
                    <div className="h-3 bg-muted rounded w-1/4" />
                  </div>
                  <div className="h-5 bg-muted rounded w-20" />
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    ),
  }
);

export default function TransactionsClientLoader() {
  return <TransactionsInteractive />;
}
