import { useState, useRef, useEffect, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Phone, ArrowRight, RefreshCw } from 'lucide-react'
import { auth } from '../lib/api'
import { saveAuth } from '../lib/auth'
import QflowxLogo from '../components/app/QflowxLogo'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizePhone(raw: string): string {
  const stripped = raw.replace(/\D/g, '')
  if (stripped.length === 10) return `+91${stripped}`
  if (raw.startsWith('+')) return raw.replace(/\s/g, '')
  return `+${stripped}`
}

// ─── OTP Input — 6 individual boxes ──────────────────────────────────────────

function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => { inputs.current[0]?.focus() }, [])

  function handleKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      inputs.current[i - 1]?.focus()
    }
  }

  function handleChange(i: number, v: string) {
    const digit = v.replace(/\D/g, '').slice(-1)
    const arr = value.split('')
    arr[i] = digit
    const next = arr.join('').padEnd(6, ' ').slice(0, 6).trimEnd()
    onChange(next.replace(/ /g, ''))
    if (digit && i < 5) inputs.current[i + 1]?.focus()
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length === 6) { onChange(pasted); inputs.current[5]?.focus() }
    e.preventDefault()
  }

  return (
    <div className="flex gap-2 justify-center" onPaste={handlePaste}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={el => { inputs.current[i] = el }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] ?? ''}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKey(i, e)}
          className="w-11 h-12 text-center text-lg font-bold border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          aria-label={`OTP digit ${i + 1}`}
        />
      ))}
    </div>
  )
}

// ─── Login Page ───────────────────────────────────────────────────────────────

type Step = 'phone' | 'otp'

export default function LoginPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [showEmailFallback, setShowEmailFallback] = useState(false)

  // Email fallback state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return
    const t = setTimeout(() => setResendTimer(v => v - 1), 1000)
    return () => clearTimeout(t)
  }, [resendTimer])

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await auth.sendOtp(normalizePhone(phone))
      setStep('otp')
      setResendTimer(30)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault()
    if (otp.length < 6) { setError('Enter the 6-digit OTP'); return }
    setError('')
    setLoading(true)
    try {
      const res = await auth.verifyOtp(normalizePhone(phone), otp)
      saveAuth(res.accessToken, res.user)
      navigate('/app')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (resendTimer > 0) return
    setError('')
    setOtp('')
    try {
      await auth.sendOtp(normalizePhone(phone))
      setResendTimer(30)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend OTP')
    }
  }

  async function handleEmailLogin(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await auth.login(email, password)
      saveAuth(res.accessToken, res.user)
      navigate('/app')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8 gap-3">
          <QflowxLogo size="md" />
          <p className="text-sm text-gray-500">Sign in to your clinic</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">

          {/* ── Email fallback ── */}
          {showEmailFallback ? (
            <>
              <h2 className="text-base font-semibold text-gray-900 mb-5">Sign in with email</h2>
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email" required autoFocus value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="doctor@clinic.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password" required value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="••••••••"
                  />
                </div>
                {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
                <button type="submit" disabled={loading}
                  className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-colors disabled:opacity-60">
                  {loading ? 'Signing in…' : 'Sign In'}
                </button>
              </form>
              <div className="mt-4 text-center space-y-2">
                <Link to="/forgot-password" className="block text-xs text-indigo-600 hover:underline">
                  Forgot password?
                </Link>
                <button onClick={() => { setShowEmailFallback(false); setError('') }}
                  className="text-xs text-gray-400 hover:text-gray-600">
                  Use phone instead
                </button>
              </div>
            </>
          ) : step === 'phone' ? (
            /* ── Phone entry ── */
            <>
              <h2 className="text-base font-semibold text-gray-900 mb-1">Enter your phone</h2>
              <p className="text-xs text-gray-400 mb-5">We'll send a 6-digit OTP to verify</p>
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" aria-hidden="true" />
                    <input
                      autoFocus required type="tel" inputMode="tel"
                      value={phone} onChange={e => setPhone(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="9876543210"
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">+91 added automatically for 10-digit numbers</p>
                </div>
                {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
                <button type="submit" disabled={loading}
                  className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-60">
                  {loading ? 'Sending…' : <><span>Send OTP</span><ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>
              <div className="mt-5 text-center space-y-2">
                <button onClick={() => { setShowEmailFallback(true); setError('') }}
                  className="text-xs text-gray-400 hover:text-gray-600">
                  Sign in with email instead
                </button>
                <p className="text-xs text-gray-400">
                  New clinic?{' '}
                  <Link to="/signup" className="text-indigo-600 font-medium hover:underline">Create account</Link>
                </p>
              </div>
            </>
          ) : (
            /* ── OTP verification ── */
            <>
              <h2 className="text-base font-semibold text-gray-900 mb-1">Enter OTP</h2>
              <p className="text-xs text-gray-400 mb-5">
                Sent to <span className="font-medium text-gray-600">{normalizePhone(phone)}</span>
              </p>
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <OtpInput value={otp} onChange={setOtp} />
                {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 text-center">{error}</p>}
                <button type="submit" disabled={loading || otp.length < 6}
                  className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-colors disabled:opacity-60">
                  {loading ? 'Verifying…' : 'Verify OTP'}
                </button>
              </form>
              <div className="mt-4 text-center space-y-2">
                <button onClick={handleResend} disabled={resendTimer > 0}
                  className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 disabled:text-gray-400 mx-auto transition-colors">
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
                <button onClick={() => { setStep('phone'); setOtp(''); setError('') }}
                  className="block text-xs text-gray-400 hover:text-gray-600 mx-auto">
                  Change phone number
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
