import { useEffect, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { clinic } from '../../lib/api'

interface SubscriptionStatus {
  plan: 'free' | 'pro'
  trialActive: boolean
  trialEndsAt: string | null
}

function daysLeft(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

export default function SubscriptionBanner() {
  const [status, setStatus] = useState<SubscriptionStatus | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    clinic.subscription().then(setStatus).catch(() => null)
  }, [])

  if (!status || status.plan === 'pro' || dismissed) return null

  // Trial still active — show countdown
  if (status.trialActive && status.trialEndsAt) {
    const days = daysLeft(status.trialEndsAt)
    if (days > 7) return null // don't nag until last 7 days

    return (
      <div className="bg-amber-50 border-b border-amber-100 px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-amber-700">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Your free trial ends in <strong>{days} day{days !== 1 ? 's' : ''}</strong>.{' '}
            <a href="#contact" className="font-semibold underline hover:text-amber-900">
              Upgrade to Pro
            </a>{' '}
            to keep full access.
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-400 hover:text-amber-700 shrink-0"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    )
  }

  // Trial expired
  return (
    <div className="bg-red-50 border-b border-red-100 px-4 py-2 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm text-red-700">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          Your free trial has ended.{' '}
          <a href="#contact" className="font-semibold underline hover:text-red-900">
            Upgrade to Pro
          </a>{' '}
          to continue using Qflowx.
        </span>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="text-red-400 hover:text-red-700 shrink-0"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  )
}
