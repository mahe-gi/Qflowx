import { X, Check, Zap } from 'lucide-react'

const proFeatures = [
  'Unlimited patients per day',
  'WhatsApp reminders sent automatically',
  'Unlimited staff accounts',
  'PDF prescriptions',
  'Follow-up scheduling',
  'All future features',
]

interface Props {
  reason?: string
  onClose: () => void
}

export default function UpgradeModal({ reason, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-indigo-600 px-6 py-5 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 text-indigo-200 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-5 h-5" aria-hidden="true" />
            <span className="text-sm font-bold uppercase tracking-wide">Upgrade to Pro</span>
          </div>
          <p className="text-indigo-100 text-xs leading-relaxed">
            {reason ?? 'You have reached the limit of your free plan.'}
          </p>
        </div>

        <div className="p-6">
          {/* Price */}
          <div className="text-center mb-5">
            <div className="flex items-end justify-center gap-1">
              <span className="text-xl font-bold text-gray-400 mb-0.5">₹</span>
              <span className="text-4xl font-extrabold text-gray-900">499</span>
              <span className="text-gray-400 mb-1">/ month</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">No setup cost. Cancel anytime.</p>
          </div>

          {/* Features */}
          <ul className="space-y-2 mb-6">
            {proFeatures.map(f => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-gray-700">
                <span className="w-4 h-4 bg-green-50 rounded-full flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-green-600" aria-hidden="true" />
                </span>
                {f}
              </li>
            ))}
          </ul>

          <a
            href="#contact"
            onClick={onClose}
            className="block w-full bg-indigo-600 text-white text-center py-3 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors"
          >
            Contact us to upgrade
          </a>
          <button
            onClick={onClose}
            className="block w-full text-center text-xs text-gray-400 hover:text-gray-600 mt-3 transition-colors"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}
