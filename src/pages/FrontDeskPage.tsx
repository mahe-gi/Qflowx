import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Play, Plus, Bell, Clock, User, CheckCircle, ChevronRight, XCircle, X, Phone } from 'lucide-react'
import {
  frontDesk,
  appointments,
  patients,
  queue,
  type FrontDeskData,
  type QueueToken,
  type QuickAddResult,
  type AppointmentSummary,
  type PatientDetail,
} from '../lib/api'
import { clearAuth } from '../lib/auth'
import AppLayout from '../components/app/AppLayout'
import PrescriptionModal from '../components/app/PrescriptionModal'
import QueueList from '../components/app/QueueList'
import { ToastContainer, useToast } from '../components/app/Toast'
import UpgradeModal from '../components/app/UpgradeModal'

// ─── Phone formatter ──────────────────────────────────────────────────────────

function normalizePhone(raw: string): string | undefined {
  const stripped = raw.replace(/\s+/g, '').replace(/-/g, '')
  if (!stripped) return undefined
  if (/^\d{10}$/.test(stripped)) return `+91${stripped}`
  return stripped
}

// ─── Quick-Add Modal ──────────────────────────────────────────────────────────

function QuickAddModal({ onClose, onSuccess, onUpgradeRequired }: {
  onClose: () => void
  onSuccess: (result: QuickAddResult) => void
  onUpgradeRequired: (reason: string) => void
}) {
  const [name, setName] = useState('')
  const [showPhone, setShowPhone] = useState(false)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await frontDesk.quickAdd(name, normalizePhone(phone))
      onSuccess(result)
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string }
      const msg = e.message ?? 'Failed to add patient'
      if (e.status === 403 && msg.toLowerCase().includes('limit')) {
        onClose()
        onUpgradeRequired(msg)
      } else if (msg.toLowerCase().includes('phone') || msg.toLowerCase().includes('e.164')) {
        setError('Invalid phone number — enter 10 digits (e.g. 9876543210)')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 px-4 pb-4 md:pb-0">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Add to Queue</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patient Name <span className="text-red-500">*</span>
            </label>
            <input
              autoFocus
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Rahul Sharma"
            />
          </div>

          {/* Phone — hidden by default, shown on demand */}
          {showPhone ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                autoFocus
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="9876543210"
                inputMode="tel"
              />
              <p className="text-xs text-gray-400 mt-1">+91 added automatically for 10-digit numbers</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowPhone(true)}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-indigo-600 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              Add phone number (optional)
            </button>
          )}

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60">
              {loading ? 'Adding…' : 'Assign Token'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Token Banner ─────────────────────────────────────────────────────────────

function TokenBanner({ token, onDismiss }: { token: QuickAddResult; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000)
    return () => clearTimeout(t)
  }, [onDismiss])

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-green-600 text-white px-6 py-3 rounded-2xl shadow-lg flex items-center gap-3 whitespace-nowrap">
      <span className="text-3xl font-mono font-bold">#{token.token.tokenNumber}</span>
      <div>
        <p className="font-semibold text-sm">{token.patient.fullName}</p>
        <p className="text-green-200 text-xs">Token assigned</p>
      </div>
      <button onClick={onDismiss} className="ml-2 p-1 text-green-200 hover:text-white transition-colors" aria-label="Dismiss">
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  )
}

// ─── Appointment Row ──────────────────────────────────────────────────────────

function AppointmentRow({ appt, onMarkComplete, onCancel }: {
  appt: AppointmentSummary
  onMarkComplete: (appt: AppointmentSummary) => void
  onCancel: (id: string) => void
}) {
  const isScheduled = appt.status === 'scheduled'

  function handleCancel() {
    if (!window.confirm(`Cancel appointment for ${appt.patient_name}?`)) return
    onCancel(appt.id)
  }

  return (
    <li className="px-4 py-3 flex items-center gap-3">
      <div className="w-8 h-8 bg-indigo-50 rounded-full flex items-center justify-center shrink-0">
        <User className="w-4 h-4 text-indigo-400" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{appt.patient_name}</p>
        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
          <Clock className="w-3 h-3" aria-hidden="true" />
          {new Date(appt.scheduled_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {isScheduled ? (
          <>
            <button
              onClick={() => onMarkComplete(appt)}
              className="flex items-center gap-1 bg-green-50 text-green-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-green-100 transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" /> Done
            </button>
            <button onClick={handleCancel} className="p-1.5 text-gray-300 hover:text-red-400 transition-colors" aria-label="Cancel appointment">
              <XCircle className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${appt.status === 'completed' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
            {appt.status}
          </span>
        )}
        {appt.patient_id && (
          <Link to={`/app/patients/${appt.patient_id}`} className="p-1 text-gray-300 hover:text-indigo-500 transition-colors" aria-label="View patient">
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </li>
  )
}

// ─── Front Desk Page ──────────────────────────────────────────────────────────

export default function FrontDeskPage() {
  const navigate = useNavigate()
  const { toasts, show: showToast, dismiss } = useToast()

  const [data, setData] = useState<FrontDeskData | null>(null)
  const [loading, setLoading] = useState(true)
  const [callLoading, setCallLoading] = useState(false)
  const [calledToken, setCalledToken] = useState<QueueToken | null>(null)
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [newToken, setNewToken] = useState<QuickAddResult | null>(null)
  const [queueRefreshKey, setQueueRefreshKey] = useState(0)
  // "Ready for next" signal shown after prescription is saved
  const [readyForNext, setReadyForNext] = useState(false)
  // Upgrade modal — shown when free plan limit is hit
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null)

  // Next-in-queue preview for "Call Next" button
  const [nextPreview, setNextPreview] = useState<{ tokenNumber: number; patientName: string } | null>(null)

  // Prescription flow
  const [prescriptionAppt, setPrescriptionAppt] = useState<AppointmentSummary | null>(null)
  const [prescriptionPatient, setPrescriptionPatient] = useState<PatientDetail | null>(null)

  const refresh = useCallback(async () => {
    try {
      const d = await frontDesk.get()
      setData(d)
    } catch (err: unknown) {
      if ((err as { status?: number }).status === 401) {
        clearAuth(); navigate('/login')
      }
    } finally {
      setLoading(false)
    }
  }, [navigate])

  // Load next-in-queue preview for the Call Next button label
  const loadNextPreview = useCallback(async () => {
    try {
      const rows = await queue.today()
      const next = rows.find(r => r.status === 'waiting')
      setNextPreview(next ? { tokenNumber: next.tokenNumber, patientName: next.patientName } : null)
    } catch {
      setNextPreview(null)
    }
  }, [])

  useEffect(() => {
    refresh()
    loadNextPreview()
    const interval = setInterval(() => { refresh(); loadNextPreview() }, 5000)
    return () => clearInterval(interval)
  }, [refresh, loadNextPreview])

  async function handleCallNext() {
    setCallLoading(true)
    setCalledToken(null)
    setReadyForNext(false)
    try {
      const token = await frontDesk.callNext()
      setCalledToken(token)
      setQueueRefreshKey(k => k + 1)
      await refresh()
      await loadNextPreview()
    } catch (err: unknown) {
      // Show as toast, not inline banner
      showToast(err instanceof Error ? err.message : 'No patients waiting', 'error')
    } finally {
      setCallLoading(false)
    }
  }

  async function handleMarkComplete(appt: AppointmentSummary) {
    try {
      await appointments.updateStatus(appt.id, 'completed')
      if (appt.patient_id) {
        const patient = await patients.get(appt.patient_id)
        setPrescriptionPatient(patient)
      }
      setPrescriptionAppt(appt)
      await refresh()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update appointment', 'error')
    }
  }

  async function handleCancel(id: string) {
    try {
      await appointments.updateStatus(id, 'cancelled')
      await refresh()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to cancel', 'error')
    }
  }

  function handlePrescriptionSuccess(followUpDate?: string) {
    setPrescriptionAppt(null)
    setPrescriptionPatient(null)
    // Clear "Now Serving" and show "Ready for next" signal
    setCalledToken(null)
    setReadyForNext(true)
    const msg = followUpDate
      ? `Prescription saved · Follow-up on ${new Date(followUpDate).toLocaleDateString('en-IN')}`
      : 'Prescription saved'
    showToast(msg)
    refresh()
    loadNextPreview()
  }

  function handleQuickAddSuccess(result: QuickAddResult) {
    setShowQuickAdd(false)
    setNewToken(result)
    setQueueRefreshKey(k => k + 1)
    showToast(`Token #${result.token.tokenNumber} assigned to ${result.patient.fullName}`)
    refresh()
    loadNextPreview()
  }

  const isQueueEmpty = !data?.queueWaiting
  const isEmpty = data && data.queueWaiting === 0 && data.todayAppointmentsList.length === 0

  // Call Next button label — shows next patient name as preview
  const callNextLabel = callLoading
    ? 'Calling…'
    : isQueueEmpty
    ? 'Queue Empty'
    : nextPreview
    ? `Call #${nextPreview.tokenNumber} · ${nextPreview.patientName.split(' ')[0]}`
    : 'Call Next'

  return (
    <AppLayout>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      {/* "Ready for next patient" signal — shown after prescription save */}
      {readyForNext && (
        <div className="bg-green-50 border border-green-100 rounded-xl px-4 py-3 flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium text-green-700">Ready for next patient</p>
          </div>
          <button onClick={() => setReadyForNext(false)} className="text-green-400 hover:text-green-600 transition-colors" aria-label="Dismiss">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Called token highlight */}
      {calledToken && (
        <div className="bg-indigo-600 text-white rounded-2xl p-5 flex items-center justify-between mb-4">
          <div>
            <p className="text-indigo-200 text-xs uppercase tracking-wide mb-1">Now Serving</p>
            <p className="text-5xl font-mono font-bold">{calledToken.tokenNumber}</p>
            <p className="text-indigo-100 text-lg font-semibold mt-1">{calledToken.patientName}</p>
          </div>
          <button onClick={() => setCalledToken(null)} className="text-indigo-200 hover:text-white text-xs p-1" aria-label="Dismiss">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Queue stats + actions */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
        <div className="grid grid-cols-2 divide-x divide-gray-100">
          <div className="p-5 text-center">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Now Serving</p>
            <p className="text-5xl font-mono font-bold text-gray-900">
              {loading ? '—' : (data?.queueNowServing ?? 0)}
            </p>
          </div>
          <div className="p-5 text-center">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Waiting</p>
            <p className="text-5xl font-mono font-bold text-indigo-600">
              {loading ? '—' : (data?.queueWaiting ?? 0)}
            </p>
          </div>
        </div>
        <div className="px-4 pb-4 flex gap-3">
          <button
            onClick={handleCallNext}
            disabled={callLoading || isQueueEmpty}
            className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed truncate"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{callNextLabel}</span>
          </button>
          <button
            onClick={() => setShowQuickAdd(true)}
            className="flex-1 border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> Add Patient
          </button>
        </div>
      </div>

      {/* Queue list — above fold, before follow-up alert */}
      <div className="mb-4">
        <QueueList
          nowServing={calledToken?.tokenNumber ?? data?.queueNowServing}
          refreshKey={queueRefreshKey}
        />
      </div>

      {/* Follow-up alert */}
      {data && data.upcomingFollowups > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 flex items-center gap-3 mb-4">
          <Bell className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
          <p className="text-sm text-amber-700 flex-1">
            <span className="font-semibold">{data.upcomingFollowups}</span> follow-up{data.upcomingFollowups > 1 ? 's' : ''} due this week
          </p>
          <Link to="/app/appointments" className="text-xs text-amber-600 font-semibold hover:underline shrink-0">
            View →
          </Link>
        </div>
      )}

      {/* Today's appointments */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Today's Appointments</h2>
          <Link to="/app/appointments" className="text-xs text-indigo-600 font-medium hover:underline">
            + Schedule
          </Link>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-center text-sm text-gray-400">Loading…</div>
        ) : isEmpty ? (
          <div className="px-4 py-10 text-center">
            <User className="w-8 h-8 text-gray-200 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-gray-400">No patients yet today</p>
            <p className="text-xs text-gray-300 mt-1">Tap "Add Patient" to get started</p>
          </div>
        ) : data?.todayAppointmentsList.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-400">No appointments scheduled today</div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {data?.todayAppointmentsList.map(appt => (
              <AppointmentRow
                key={appt.id}
                appt={appt}
                onMarkComplete={handleMarkComplete}
                onCancel={handleCancel}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Modals */}
      {showQuickAdd && (
        <QuickAddModal
          onClose={() => setShowQuickAdd(false)}
          onSuccess={handleQuickAddSuccess}
          onUpgradeRequired={reason => { setShowQuickAdd(false); setUpgradeReason(reason) }}
        />
      )}

      {newToken && (
        <TokenBanner token={newToken} onDismiss={() => setNewToken(null)} />
      )}

      {prescriptionAppt && (
        <PrescriptionModal
          appointmentId={prescriptionAppt.id}
          patientName={prescriptionAppt.patient_name}
          lastPrescription={prescriptionPatient?.lastPrescription}
          onClose={() => { setPrescriptionAppt(null); setPrescriptionPatient(null) }}
          onSuccess={handlePrescriptionSuccess}
        />
      )}

      {upgradeReason !== null && (
        <UpgradeModal reason={upgradeReason} onClose={() => setUpgradeReason(null)} />
      )}
    </AppLayout>
  )
}
