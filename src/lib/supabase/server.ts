import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { IS_DEV } from '../env';

export async function createClient() {
  if (IS_DEV) {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      console.warn('[FinanceOS:DEV] Supabase server env vars missing — check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY');
    }
  }

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet?.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, {
                ...options,
                sameSite: 'none' as const,
                secure: true,
                path: options?.path || '/',
              });
            });
          } catch {
            // Server component context
          }
        },
      },
    }
  );
}
