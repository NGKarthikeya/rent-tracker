import { createServerClient as createSSRClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Each Server Component call creates a fresh, cookie-aware client
export const createServerClient = async () => {
  const cookieStore = await cookies()
  return createSSRClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Components cannot set cookies
          }
        },
      },
    }
  )
}
