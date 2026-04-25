import { useState, useRef, useEffect } from 'react'
import { Plus, Trash2, X, Check } from 'lucide-react'
import { prescriptions, type MedicineItem, type Prescription } from '../../lib/api'

interface Props {
  appointmentId?: string
  patientId?: string
  patientName: string
  lastPrescription?: Prescription | null
  onClose: () => void
  /** Called with the follow-up date string (if set) so parent can show it in toast */
  onSuccess: (followUpDate?: string) => void
}

const emptyMedicine = (): MedicineItem => ({ name: '', dosage: '', frequency: '', duration: '' })

/** Default follow-up = today + 7 days */
function defaultFollowUp(): string {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return d.toISOString().split('T')[0]
}

export default function PrescriptionModal({
  appointmentId,
  patientId,
  patientName,
  lastPrescription,
  onClose,
  onSuccess,
}: Props) {
  const [clinicalNotes, setClinicalNotes] = useState('')
  const [medicines, setMedicines] = useState<MedicineItem[]>(
    lastPrescription?.medicines?.length ? lastPrescription.medicines : [emptyMedicine()],
  )
  const [followUpDate, setFollowUpDate] = useState(defaultFollowUp())
  const [followUpEnabled, setFollowUpEnabled] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  // autoFocus first medicine name on open
  const firstMedRef = useRef<HTMLInputElement>(null)
  useEffect(() => { firstMedRef.current?.focus() }, [])

  function copyFromLast() {
    if (!lastPrescription?.medicines?.length) return
    setMedicines(lastPrescription.medicines.map(m => ({ ...m })))
    setCopied(true)
  }

  function addMedicine() {
    setMedicines(prev => [...prev, emptyMedicine()])
  }

  function removeMedicine(index: number) {
    setMedicines(prev => prev.filter((_, i) => i !== index))
  }

  function updateMedicine(index: number, field: keyof MedicineItem, value: string) {
    setMedicines(prev => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const validMeds = medicines.filter(m => m.name.trim())
    if (!validMeds.length) { setError('Add at least one medicine'); return }
    setError('')
    setLoading(true)
    try {
      const chosenFollowUp = followUpEnabled ? followUpDate : undefined
      await prescriptions.create({
        appointmentId,
        patientId,
        clinicalNotes: clinicalNotes.trim() || undefined,
        medicines: validMeds,
        followUpDate: chosenFollowUp,
      })
      onSuccess(chosenFollowUp)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save prescription')
    } finally {
      setLoading(false)
    }
  }

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Write Prescription</h2>
            <p className="text-xs text-gray-400 mt-0.5">{patientName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors" aria-label="Close">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* ── form wraps EVERYTHING including footer buttons so Enter submits ── */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">

            {/* Copy from last visit */}
            {lastPrescription?.medicines?.length ? (
              <button
                type="button"
                onClick={copyFromLast}
                className="w-full bg-indigo-50 rounded-xl px-4 py-3 flex items-center justify-between hover:bg-indigo-100 transition-colors"
              >
                <div className="text-left">
                  <p className="text-xs font-semibold text-indigo-700">
                    Use last prescription ({lastPrescription.medicines.length} medicine{lastPrescription.medicines.length > 1 ? 's' : ''})
                  </p>
                  <p className="text-xs text-indigo-400 mt-0.5">Tap to copy all medicines</p>
                </div>
                {copied
                  ? <span className="flex items-center gap-1 text-xs font-semibold text-green-600"><Check className="w-3.5 h-3.5" /> Copied</span>
                  : <span className="text-xs font-semibold text-indigo-600">Copy →</span>
                }
              </button>
            ) : null}

            {/* Clinical notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Clinical Notes</label>
              <textarea
                value={clinicalNotes}
                onChange={e => setClinicalNotes(e.target.value)}
                rows={2}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Diagnosis, observations…"
              />
            </div>

            {/* Medicines */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">
                  Medicines <span className="text-red-500">*</span>
                </label>
                <button type="button" onClick={addMedicine} className="flex items-center gap-1 text-xs text-indigo-600 font-medium hover:text-indigo-800 transition-colors">
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add
                </button>
              </div>

              <div className="space-y-3">
                {medicines.map((med, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        ref={i === 0 ? firstMedRef : undefined}
                        value={med.name}
                        onChange={e => updateMedicine(i, 'name', e.target.value)}
                        className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Medicine name"
                      />
                      {medicines.length > 1 && (
                        <button type="button" onClick={() => removeMedicine(i)} className="p-1.5 text-gray-300 hover:text-red-400 transition-colors" aria-label="Remove medicine">
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {/* Stack on mobile, 3-col on md+ */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <input
                        value={med.dosage}
                        onChange={e => updateMedicine(i, 'dosage', e.target.value)}
                        className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Dosage (e.g. 500mg)"
                      />
                      <input
                        value={med.frequency}
                        onChange={e => updateMedicine(i, 'frequency', e.target.value)}
                        className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Frequency (e.g. 1-0-1)"
                      />
                      <input
                        value={med.duration}
                        onChange={e => updateMedicine(i, 'duration', e.target.value)}
                        className="border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Duration (e.g. 5 days)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Follow-up date — opt-in toggle, pre-filled to +7d */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">Follow-up Date</label>
                <button
                  type="button"
                  onClick={() => setFollowUpEnabled(v => !v)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
                    followUpEnabled
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {followUpEnabled ? 'Enabled' : 'Add follow-up'}
                </button>
              </div>
              {followUpEnabled && (
                <input
                  type="date"
                  value={followUpDate}
                  min={minDate}
                  onChange={e => setFollowUpDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              )}
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
            )}
          </div>

          {/* Footer — inside <form> so Enter key works */}
          <div className="px-6 py-4 border-t border-gray-100 flex gap-3 shrink-0">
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
              {loading ? 'Saving…' : 'Save Prescription'}
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}
