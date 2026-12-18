'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ensureClient } from '@/lib/provision'

import '../landing.css'
import AccountFrame, { SecretField } from '../components/AccountFrame'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) {
        setLoading(false)
        setError(err.message)
        return
      }
      if (data.session) {
        const meta = data.session.user.user_metadata ?? {}
        await ensureClient(
          data.session.user.id,
          data.session.user.email ?? email,
          meta.first_name as string | undefined,
          meta.last_name as string | undefined,
          meta.company_name as string | undefined,
        )
      }
      router.replace('/dashboard')
    } catch {
      setLoading(false)
      setError('We couldn’t finish signing in. Check your connection and try again.')
    }
  }

  return (
    <AccountFrame stage="login" title="Welcome back." description="Sign in to your ReCapture dashboard.">
      <form onSubmit={handleSubmit} aria-busy={loading}>
        <div>
          <label htmlFor="login-email">Email address</label>
          <div className="acInput">
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>
        <SecretField
          current
          id="login-password"
          label="Password"
          value={password}
          change={setPassword}
          disabled={loading}
        />
        {error && <p role="alert">{error}</p>}
        <button className="acPrimary" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="acBottom">
        New to ReCapture? <Link href="/signup">Create an account</Link>
      </p>
    </AccountFrame>
  )
}
