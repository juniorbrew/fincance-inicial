'use client';
import dynamic from 'next/dynamic';

const CategoriesInteractive = dynamic(
  () => import('./CategoriesInteractive'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-background">
        <div className="fixed top-0 left-0 right-0 z-[100] bg-card border-b border-border" style={{ height: '64px' }} />
        <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8 pt-[88px]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="h-8 bg-muted rounded w-36 mb-1 animate-pulse" />
              <div className="h-4 bg-muted rounded w-48 animate-pulse" />
            </div>
            <div className="h-10 w-36 bg-muted rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[...Array(8)]?.map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 animate-pulse">
                <div className="w-10 h-10 bg-muted rounded-full mb-3" />
                <div className="h-4 bg-muted rounded w-3/4 mb-1.5" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
        </main>
      </div>
    ),
  }
);

export default function CategoriesClientLoader() {
  return <CategoriesInteractive />;
}
