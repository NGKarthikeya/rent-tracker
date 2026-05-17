'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) {
      setError(authError.message)
      setLoading(false)
    } else {
      router.push('/dashboard')
      router.refresh()
    }
  }

  return (
    <div className="login-page">
      <div className="bg-glow-tl" />
      <div className="bg-glow-br" />

      <div className="glass-card login-card animate-fade-in">
        <div className="login-logo-wrap">
          <div className="login-logo-icon">🏘️</div>
          <h1 className="page-title">RentTracker</h1>
          <p className="page-subtitle">Sign in to your property dashboard</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="mb-16">
            <label className="form-label" htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              title="Email Address"
            />
          </div>

          <div className="mb-24">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              title="Password"
            />
          </div>

          {error && (
            <div className="alert-danger mb-16 text-md">⚠️ {error}</div>
          )}

          <button
            type="submit"
            className="btn-primary btn-submit-lg"
            disabled={loading}
          >
            {loading ? '⏳ Signing in…' : '🔑 Sign In'}
          </button>
        </form>

        <p className="text-center text-muted text-sm mt-24">
          Private family app — contact the owner to get access
        </p>
      </div>
    </div>
  )
}
