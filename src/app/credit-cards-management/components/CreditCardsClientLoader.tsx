'use client';
import dynamic from 'next/dynamic';

const CreditCardsInteractive = dynamic(
  () => import('./CreditCardsInteractive'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-background">
        <div className="fixed top-0 left-0 right-0 z-[100] bg-card border-b border-border" style={{ height: '64px' }} />
        <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8 pt-[88px]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="h-8 bg-muted rounded w-48 mb-1 animate-pulse" />
              <div className="h-4 bg-muted rounded w-56 animate-pulse" />
            </div>
            <div className="h-10 w-32 bg-muted rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
            <div className="space-y-4">
              {[...Array(2)]?.map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
                  <div className="h-5 bg-muted rounded w-1/3 mb-4" />
                  <div className="h-3 bg-muted rounded w-full mb-2" />
                  <div className="h-3 bg-muted rounded w-3/4 mb-4" />
                  <div className="flex gap-2">
                    <div className="h-9 bg-muted rounded-lg flex-1" />
                    <div className="h-9 bg-muted rounded-lg flex-1" />
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-5 animate-pulse">
                <div className="h-5 bg-muted rounded w-1/2 mb-4" />
                {[...Array(4)]?.map((_, i) => (
                  <div key={i} className="h-4 bg-muted rounded w-full mb-2" />
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    ),
  }
);

export default function CreditCardsClientLoader() {
  return <CreditCardsInteractive />;
}
