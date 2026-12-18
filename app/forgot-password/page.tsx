'use client'

import { useState } from 'react'
import Link from 'next/link'

import { supabase } from '@/lib/supabase'

import '../landing.css'
import AccountFrame from '../components/AccountFrame'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setLoading(true)

    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/reset`
        : 'https://www.userecapture.com/auth/reset'

    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })

      setLoading(false)
      if (err) {
        setError(err.message)
        return
      }
      setSent(true)
    } catch {
      setLoading(false)
      setError('We couldn’t request a link. Please try again.')
    }
  }

  return (
    <AccountFrame
      stage={sent ? 'sent' : 'mail'}
      title={sent ? 'Check your inbox.' : 'Reset your password'}
      description={
        sent ? (
          <>
            If an account exists for <strong>{email}</strong>, you’ll receive a link to set a new
            password.
          </>
        ) : (
          'Enter the email address you use to sign in.'
        )
      }
    >
      {sent ? (
        <div className="acActions">
          <p role="status">Open the latest reset email. If it hasn’t arrived, check your spam folder.</p>
          <button
            type="button"
            className="acText"
            onClick={() => {
              setSent(false)
              setError(null)
            }}
          >
            Use another email or request a new link
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={loading}>
          <div>
            <label htmlFor="recovery-email">Email address</label>
            <div className="acInput">
              <input
                id="recovery-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="acPrimary" type="submit" disabled={loading}>
            {loading ? 'Requesting link…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="acBottom">
        <Link href="/login">Back to sign in</Link>
      </p>
    </AccountFrame>
  )
}
