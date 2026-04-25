import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Calendar, Plus, CheckCircle, XCircle } from 'lucide-react'
import { appointments, patients, type Appointment, type Patient } from '../lib/api'
import { getStoredUser } from '../lib/auth'
import AppLayout from '../components/app/AppLayout'
import PrescriptionModal from '../components/app/PrescriptionModal'
import { ToastContainer, useToast } from '../components/app/Toast'

// ─── New Appointment Modal ────────────────────────────────────────────────────

function NewAppointmentModal({
  defaultPatientId,
  onClose,
  onSuccess,
}: {
  defaultPatientId?: string
  onClose: () => void
  onSuccess: () => void
}) {
  const user = getStoredUser()
  const [patientSearch, setPatientSearch] = useState('')
  const [patientResults, setPatientResults] = useState<Patient[]>([])
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [scheduledAt, setScheduledAt] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Load default patient
  useEffect(() => {
    if (defaultPatientId) {
      patients.get(defaultPatientId).then(p => setSelectedPatient(p)).catch(() => null)
    }
  }, [defaultPatientId])

  useEffect(() => {
    if (!patientSearch.trim() || selectedPatient) {
      setPatientResults([])
      return
    }
    const t = setTimeout(async () => {
      const res = await patients.list(patientSearch, 1, 5).catch(() => ({ data: [] }))
      setPatientResults(res.data)
    }, 300)
    return () => clearTimeout(t)
  }, [patientSearch, selectedPatient])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedPatient) { setError('Select a patient'); return }
    if (!scheduledAt) { setError('Pick a date and time'); return }
    if (!user?.id) { setError('Not logged in'); return }

    setError('')
    setLoading(true)
    try {
      await appointments.create({
        patientId: selectedPatient.id,
        doctorId: user.id,
        scheduledAt: new Date(scheduledAt).toISOString(),
        notes: notes.trim() || undefined,
      })
      onSuccess()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create appointment')
    } finally {
      setLoading(false)
    }
  }

  // Min datetime = now
  const minDatetime = new Date().toISOString().slice(0, 16)

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 px-4 pb-4 md:pb-0">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Schedule Appointment</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Patient search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patient <span className="text-red-500">*</span>
            </label>
            {selectedPatient ? (
              <div className="flex items-center justify-between bg-indigo-50 rounded-xl px-4 py-2.5">
                <span className="text-sm font-medium text-indigo-700">{selectedPatient.fullName}</span>
                <button
                  type="button"
                  onClick={() => { setSelectedPatient(null); setPatientSearch('') }}
                  className="text-xs text-indigo-400 hover:text-indigo-700"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="relative">
                <input
                  value={patientSearch}
                  onChange={e => setPatientSearch(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Search patient name…"
                />
                {patientResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-10 overflow-hidden">
                    {patientResults.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => { setSelectedPatient(p); setPatientResults([]) }}
                        className="w-full px-4 py-2.5 text-left text-sm hover:bg-gray-50 transition-colors"
                      >
                        <span className="font-medium">{p.fullName}</span>
                        {p.phone && <span className="text-gray-400 ml-2 text-xs">{p.phone}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Date + time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date & Time <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              min={minDatetime}
              onChange={e => setScheduledAt(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
            <input
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Reason for visit…"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              {loading ? 'Scheduling…' : 'Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Appointments Page ────────────────────────────────────────────────────────

export default function AppointmentsPage() {
  const [searchParams] = useSearchParams()
  const defaultPatientId = searchParams.get('patientId') ?? undefined

  const { toasts, show: showToast, dismiss } = useToast()
  const [data, setData] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showNew, setShowNew] = useState(!!defaultPatientId)
  const [prescriptionAppt, setPrescriptionAppt] = useState<Appointment | null>(null)
  const [prescriptionPatient, setPrescriptionPatient] = useState<{ lastPrescription: unknown } | null>(null)

  const today = new Date().toISOString().split('T')[0]

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await appointments.list({ from: today })
      setData(res)
      setError('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }, [today])

  useEffect(() => { load() }, [load])

  async function handleMarkComplete(appt: Appointment) {
    try {
      await appointments.updateStatus(appt.id, 'completed')
      const patient = await patients.get(appt.patientId).catch(() => null)
      setPrescriptionPatient(patient)
      setPrescriptionAppt(appt)
      await load()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update')
    }
  }

  async function handleCancel(id: string) {
    try {
      await appointments.updateStatus(id, 'cancelled')
      await load()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to cancel')
    }
  }

  const grouped = data.reduce<Record<string, Appointment[]>>((acc, appt) => {
    const date = new Date(appt.scheduledAt).toLocaleDateString('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short',
    })
    if (!acc[date]) acc[date] = []
    acc[date].push(appt)
    return acc
  }, {})

  return (
    <AppLayout>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-gray-900">Appointments</h1>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-1.5 bg-indigo-600 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Schedule
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600 mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-gray-400">Loading…</div>
      ) : data.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center">
          <Calendar className="w-8 h-8 text-gray-200 mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm text-gray-400">No upcoming appointments</p>
          <button
            onClick={() => setShowNew(true)}
            className="mt-3 text-sm text-indigo-600 font-medium hover:underline"
          >
            Schedule one
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(grouped).map(([date, appts]) => (
            <div key={date}>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                {date}
              </p>
              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <ul className="divide-y divide-gray-50">
                  {appts.map(appt => (
                    <li key={appt.id} className="px-4 py-3 flex items-center gap-3">
                      <div className="shrink-0 text-center w-10">
                        <p className="text-xs font-mono font-bold text-gray-700">
                          {new Date(appt.scheduledAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {appt.patient?.fullName ?? 'Patient'}
                        </p>
                        {appt.notes && (
                          <p className="text-xs text-gray-400 truncate mt-0.5">{appt.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {appt.status === 'scheduled' ? (
                          <>
                            <button
                              onClick={() => handleMarkComplete(appt)}
                              className="flex items-center gap-1 bg-green-50 text-green-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-green-100 transition-colors"
                            >
                              <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Done
                            </button>
                            <button
                              onClick={() => handleCancel(appt.id)}
                              className="p-1.5 text-gray-300 hover:text-red-400 transition-colors"
                              aria-label="Cancel"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <span
                            className={`text-xs px-2 py-1 rounded-full font-medium ${
                              appt.status === 'completed'
                                ? 'bg-green-50 text-green-600'
                                : 'bg-red-50 text-red-500'
                            }`}
                          >
                            {appt.status}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNew && (
        <NewAppointmentModal
          defaultPatientId={defaultPatientId}
          onClose={() => setShowNew(false)}
          onSuccess={() => {
            setShowNew(false)
            showToast('Appointment scheduled')
            load()
          }}
        />
      )}

      {prescriptionAppt && (
        <PrescriptionModal
          appointmentId={prescriptionAppt.id}
          patientName={prescriptionAppt.patient?.fullName ?? 'Patient'}
          lastPrescription={(prescriptionPatient as { lastPrescription: unknown })?.lastPrescription as never}
          onClose={() => { setPrescriptionAppt(null); setPrescriptionPatient(null) }}
          onSuccess={(followUpDate) => {
            setPrescriptionAppt(null)
            setPrescriptionPatient(null)
            const msg = followUpDate
              ? `Prescription saved · Follow-up on ${new Date(followUpDate).toLocaleDateString('en-IN')}`
              : 'Prescription saved'
            showToast(msg)
            load()
          }}
        />
      )}
    </AppLayout>
  )
}
