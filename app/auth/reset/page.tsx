'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

import '../../landing.css'
import AccountFrame, { SecretField } from '../../components/AccountFrame'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const [linkInvalid, setLinkInvalid] = useState(false)

  useEffect(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash : ''
    if (!hash || !hash.includes('access_token')) {
      setLinkInvalid(true)
      return
    }

    const params = new URLSearchParams(hash.replace(/^#/, ''))
    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')
    const type = params.get('type')

    if (type !== 'recovery' || !accessToken || !refreshToken) {
      setLinkInvalid(true)
      return
    }

    supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error: err }) => {
        if (err) {
          setLinkInvalid(true)
        } else {
          setReady(true)
        }
      })
      .catch(() => setLinkInvalid(true))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const { error: err } = await supabase.auth.updateUser({ password })
      setLoading(false)

      if (err) {
        setError(err.message)
        return
      }

      router.replace('/dashboard')
    } catch {
      setLoading(false)
      setError('We couldn’t confirm the update. Try signing in or request a new link.')
    }
  }

  const matches = !!confirm && password === confirm
  return (
    <AccountFrame
      stage={linkInvalid ? 'expired' : 'reset'}
      title={
        linkInvalid ? 'Link expired or invalid' : ready ? 'Set a new password' : 'Checking your link…'
      }
      description={
        linkInvalid
          ? 'Request a fresh link, then open the most recent email from ReCapture.'
          : ready
            ? 'Choose a password you haven’t used before.'
            : 'We’re verifying your reset link.'
      }
    >
      {linkInvalid ? (
        <Link className="acPrimary" href="/forgot-password">
          Request a new link
        </Link>
      ) : ready ? (
        <form onSubmit={handleSubmit} aria-busy={loading}>
          <div>
            <SecretField
              id="new-password"
              label="New password"
              value={password}
              change={(v) => {
                setPassword(v)
                setError(null)
              }}
              disabled={loading}
            />
            <p className="acHint">Use at least 8 characters.</p>
          </div>
          <div>
            <SecretField
              id="confirm-password"
              label="Confirm password"
              value={confirm}
              change={(v) => {
                setConfirm(v)
                setError(null)
              }}
              disabled={loading}
            />
            <p role="status" className="acHint acMatch">
              {confirm ? (matches ? 'Passwords match.' : 'Passwords do not match yet.') : ''}
            </p>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="acPrimary" type="submit" disabled={loading}>
            {loading ? 'Updating…' : 'Update password and sign in'}
          </button>
        </form>
      ) : null}
      <p className="acBottom">
        <Link href="/login">Back to sign in</Link>
      </p>
    </AccountFrame>
  )
}
