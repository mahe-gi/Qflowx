import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, User, ChevronRight, ArrowRight } from 'lucide-react'
import { patients, queue, type Patient } from '../lib/api'
import AppLayout from '../components/app/AppLayout'

interface CurrentPatient {
  tokenNumber: number
  patientName: string
  patientId: string | null
  calledAt: string
}

export default function PatientsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [data, setData] = useState<Patient[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPatient, setCurrentPatient] = useState<CurrentPatient | null>(null)

  const load = useCallback(async (q: string) => {
    setLoading(true)
    try {
      const res = await patients.list(q || undefined, 1, 30)
      setData(res.data)
      setTotal(res.total)
      setError('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load patients')
    } finally {
      setLoading(false)
    }
  }, [])

  // Poll current patient every 5s so doctor always sees who was just called
  const loadCurrentPatient = useCallback(async () => {
    try {
      const cp = await queue.currentPatient()
      setCurrentPatient(cp)
    } catch {
      // non-critical — silently ignore
    }
  }, [])

  useEffect(() => {
    loadCurrentPatient()
    const interval = setInterval(loadCurrentPatient, 5000)
    return () => clearInterval(interval)
  }, [loadCurrentPatient])

  useEffect(() => {
    const t = setTimeout(() => load(search), 300)
    return () => clearTimeout(t)
  }, [search, load])

  return (
    <AppLayout>
      {/* ── Now Serving banner — doctor's direct entry to current patient ── */}
      {currentPatient && (
        <div className="bg-indigo-600 text-white rounded-2xl px-5 py-4 mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-indigo-200 text-xs uppercase tracking-wide font-medium mb-0.5">
              Now Serving · Token #{currentPatient.tokenNumber}
            </p>
            <p className="text-lg font-bold leading-tight">{currentPatient.patientName}</p>
          </div>
          {currentPatient.patientId ? (
            <button
              onClick={() => navigate(`/app/patients/${currentPatient.patientId}`)}
              className="shrink-0 flex items-center gap-1.5 bg-white text-indigo-700 font-semibold text-sm px-4 py-2 rounded-xl hover:bg-indigo-50 transition-colors"
            >
              Open <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="shrink-0 text-xs text-indigo-300">No record found</span>
          )}
        </div>
      )}

      <div className="mb-4">
        <h1 className="text-lg font-bold text-gray-900 mb-3">Patients</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" aria-hidden="true" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Search by name or phone…"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600 mb-4">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-400">Loading…</div>
        ) : data.length === 0 ? (
          <div className="py-12 text-center">
            <User className="w-8 h-8 text-gray-200 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-gray-400">
              {search ? 'No patients found' : 'No patients yet'}
            </p>
          </div>
        ) : (
          <>
            <div className="px-4 py-2.5 border-b border-gray-50">
              <p className="text-xs text-gray-400">{total} patient{total !== 1 ? 's' : ''}</p>
            </div>
            <ul className="divide-y divide-gray-50">
              {data.map(p => (
                <li key={p.id}>
                  <button
                    onClick={() => navigate(`/app/patients/${p.id}`)}
                    className="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="w-9 h-9 bg-indigo-50 rounded-full flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-indigo-400" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{p.fullName}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {[p.age && `${p.age}y`, p.gender, p.phone].filter(Boolean).join(' · ') || 'No details'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </AppLayout>
  )
}
