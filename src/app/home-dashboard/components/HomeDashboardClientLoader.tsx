'use client';
import dynamic from 'next/dynamic';

const HomeDashboardInteractive = dynamic(
  () => import('./HomeDashboardInteractive'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-background">
        <div className="fixed top-0 left-0 right-0 z-[100] bg-card border-b border-border" style={{ height: '64px' }} />
        <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8 pt-[88px]">
          <div className="h-8 bg-muted rounded w-48 mb-1 animate-pulse" />
          <div className="h-4 bg-muted rounded w-64 mb-6 animate-pulse" />
          <div className="h-12 bg-card border border-border rounded-xl mb-6 animate-pulse" />
          <div className="h-12 bg-card border border-border rounded-xl mb-6 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[...Array(6)]?.map((_, i) => (
              <div key={i} className={`bg-card border border-border rounded-xl p-5 animate-pulse ${i === 1 ? 'lg:col-span-2' : ''}`}>
                <div className="h-4 bg-muted rounded w-1/3 mb-4" />
                <div className="h-8 bg-muted rounded w-1/2 mb-2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        </main>
      </div>
    ),
  }
);

export default function HomeDashboardClientLoader() {
  return <HomeDashboardInteractive />;
}
