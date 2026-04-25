import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, FileText, Calendar, Pill, Download } from 'lucide-react'
import {
  patients,
  type PatientDetail,
  type VisitHistoryItem,
  type Prescription,
  prescriptions,
} from '../lib/api'
import { getStoredUser } from '../lib/auth'
import AppLayout from '../components/app/AppLayout'
import PrescriptionModal from '../components/app/PrescriptionModal'
import { ToastContainer, useToast } from '../components/app/Toast'

// ─── Prescription Detail Card ─────────────────────────────────────────────────

function PrescriptionCard({ rx }: { rx: Prescription | VisitHistoryItem }) {
  const isPrescription = 'medicines' in rx
  if (!isPrescription) return null

  const meds = (rx as Prescription).medicines ?? []
  const pdfUrl = (rx as Prescription).pdfUrl

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-indigo-400" aria-hidden="true" />
          <span className="text-sm font-medium text-gray-900">Prescription</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">
            {new Date((rx as Prescription).createdAt).toLocaleDateString('en-IN')}
          </span>
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-indigo-600 font-medium hover:underline"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              PDF
            </a>
          )}
        </div>
      </div>

      {(rx as Prescription).clinicalNotes && (
        <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
          {(rx as Prescription).clinicalNotes}
        </p>
      )}

      {meds.length > 0 && (
        <div className="space-y-1">
          {meds.map((med, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-600">
              <span className="text-gray-300 shrink-0">{i + 1}.</span>
              <span>
                <span className="font-medium text-gray-800">{med.name}</span>
                {med.dosage && ` — ${med.dosage}`}
                {med.frequency && `, ${med.frequency}`}
                {med.duration && `, ${med.duration}`}
              </span>
            </div>
          ))}
        </div>
      )}

      {(rx as Prescription).followUpDate && (
        <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-1.5">
          Follow-up: {new Date((rx as Prescription).followUpDate!).toLocaleDateString('en-IN')}
        </p>
      )}
    </div>
  )
}

// ─── Patient Detail Page ──────────────────────────────────────────────────────

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user = getStoredUser()
  void user

  const { toasts, show: showToast, dismiss } = useToast()
  const [patient, setPatient] = useState<PatientDetail | null>(null)
  const [history, setHistory] = useState<VisitHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showPrescription, setShowPrescription] = useState(false)
  const [activeTab, setActiveTab] = useState<'history' | 'info'>('history')

  // For prescription form — use appointmentId if available, otherwise fall back to patientId (walk-in)
  const [latestApptId, setLatestApptId] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    async function load() {
      try {
        const [p, h] = await Promise.all([patients.get(id!), patients.history(id!)])
        setPatient(p)
        setHistory(h)

        // Find most recent scheduled appointment
        const appts = h.filter(
          item => item.type === 'appointment' && item.status === 'scheduled',
        )
        if (appts.length) {
          setLatestApptId(appts[appts.length - 1].id)
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load patient')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  async function handlePrescriptionSuccess(followUpDate?: string) {
    setShowPrescription(false)
    const msg = followUpDate
      ? `Prescription saved · Follow-up on ${new Date(followUpDate).toLocaleDateString('en-IN')}`
      : 'Prescription saved'
    showToast(msg)
    if (id) {
      const h = await patients.history(id).catch(() => [])
      setHistory(h)
      const p = await patients.get(id).catch(() => patient)
      if (p) setPatient(p)
    }
  }

  function handleDownloadPdf(prescriptionId: string) {
    const token = localStorage.getItem('clinic_os_token')
    const url = prescriptions.pdfUrl(prescriptionId)
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `prescription-${prescriptionId}.pdf`
        a.click()
      })
      .catch(() => window.open(url, '_blank'))
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-20 text-sm text-gray-400">
          Loading…
        </div>
      </AppLayout>
    )
  }

  if (error || !patient) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <p className="text-sm text-red-500">{error || 'Patient not found'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 text-sm text-indigo-600 hover:underline"
          >
            Go back
          </button>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
      {/* Back + header */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-gray-900">{patient.fullName}</h1>
          <p className="text-xs text-gray-400">
            {[patient.age && `${patient.age}y`, patient.gender, patient.phone]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {patient.isChronic && (
          <span className="text-xs bg-red-50 text-red-600 font-medium px-2 py-1 rounded-full">
            Chronic
          </span>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 mb-5">
        <button
          onClick={() => setShowPrescription(true)}
          className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          Write Prescription
        </button>
        <button
          onClick={() => navigate(`/app/appointments?patientId=${patient.id}`)}
          className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
        >
          <Calendar className="w-4 h-4" aria-hidden="true" />
          Book Appointment
        </button>
      </div>

      {/* Last prescription quick view */}
      {patient.lastPrescription && (
        <div className="mb-5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Last Prescription
          </p>
          <PrescriptionCard rx={patient.lastPrescription} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-100 mb-4">
        {(['history', 'info'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            {tab === 'history' ? 'Visit History' : 'Patient Info'}
          </button>
        ))}
      </div>

      {activeTab === 'history' && (
        <div className="space-y-3">
          {history.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No visit history yet</p>
          ) : (
            history.map(item => {
              if (item.type === 'prescription') {
                return (
                  <div key={item.id}>
                    <PrescriptionCard rx={item as unknown as Prescription} />
                    {(item as unknown as Prescription).id && (
                      <button
                        onClick={() => handleDownloadPdf((item as unknown as Prescription).id)}
                        className="mt-1 flex items-center gap-1 text-xs text-indigo-500 hover:underline ml-1"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        Download PDF
                      </button>
                    )}
                  </div>
                )
              }
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3"
                >
                  <Calendar className="w-4 h-4 text-gray-300 shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-700">
                      Appointment
                      {item.scheduled_at &&
                        ` — ${new Date(item.scheduled_at).toLocaleDateString('en-IN')}`}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-gray-400 mt-0.5">{item.notes}</p>
                    )}
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      item.status === 'completed'
                        ? 'bg-green-50 text-green-600'
                        : item.status === 'cancelled'
                        ? 'bg-red-50 text-red-500'
                        : 'bg-indigo-50 text-indigo-600'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              )
            })
          )}
        </div>
      )}

      {activeTab === 'info' && (
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
          {[
            { label: 'Full Name', value: patient.fullName },
            { label: 'Age', value: patient.age ? `${patient.age} years` : '—' },
            { label: 'Gender', value: patient.gender ?? '—' },
            { label: 'Phone', value: patient.phone ?? '—' },
            {
              label: 'Registered',
              value: new Date(patient.createdAt).toLocaleDateString('en-IN'),
            },
          ].map(row => (
            <div key={row.label} className="px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-gray-400">{row.label}</span>
              <span className="text-sm text-gray-800 font-medium">{row.value}</span>
            </div>
          ))}
        </div>
      )}

      {showPrescription && (
        <PrescriptionModal
          appointmentId={latestApptId ?? undefined}
          patientId={latestApptId ? undefined : patient.id}
          patientName={patient.fullName}
          lastPrescription={patient.lastPrescription}
          onClose={() => setShowPrescription(false)}
          onSuccess={handlePrescriptionSuccess}
        />
      )}
    </AppLayout>
  )
}
