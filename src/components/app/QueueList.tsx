import { useEffect, useState, useCallback } from 'react'
import { Users, Clock, CheckCircle } from 'lucide-react'

interface QueueEntry {
  tokenNumber: number
  patientName: string
  phone: string | null
  issuedAt: string
  calledAt: string | null
  status: 'waiting' | 'called'
}

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

async function fetchQueue(): Promise<QueueEntry[]> {
  const token = localStorage.getItem('clinic_os_token')
  const res = await fetch(`${BASE_URL}/queue/today`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  return res.json()
}

interface Props {
  nowServing?: number
  refreshKey?: number
}

export default function QueueList({ nowServing, refreshKey }: Props) {
  const [queue, setQueue] = useState<QueueEntry[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const data = await fetchQueue()
    setQueue(data)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load, refreshKey])

  useEffect(() => {
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [load])

  const waiting = queue.filter(q => q.status === 'waiting')
  const called = queue.filter(q => q.status === 'called')

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 px-4 py-6 text-center text-sm text-gray-400">
        Loading queue…
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 px-4 py-8 text-center">
        <Users className="w-7 h-7 text-gray-200 mx-auto mb-2" aria-hidden="true" />
        <p className="text-sm text-gray-400">Queue is empty</p>
        <p className="text-xs text-gray-300 mt-1">Add a patient to get started</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-400" aria-hidden="true" />
          Today's Queue
        </h2>
        <span className="text-xs text-gray-400">
          {waiting.length} waiting · {called.length} called
        </span>
      </div>

      <ul className="divide-y divide-gray-50">
        {queue.map(entry => {
          const isCurrent = entry.tokenNumber === nowServing && entry.status === 'called'
          const isWaiting = entry.status === 'waiting'

          return (
            <li
              key={entry.tokenNumber}
              // Called rows fade to 40% opacity so waiting patients stand out instantly
              className={`px-4 py-3 flex items-center gap-3 transition-all ${
                isCurrent
                  ? 'bg-indigo-50'
                  : !isWaiting
                  ? 'opacity-40'
                  : ''
              }`}
            >
              {/* Token badge */}
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-mono font-bold text-sm ${
                  isCurrent
                    ? 'bg-indigo-600 text-white'
                    : isWaiting
                    ? 'bg-gray-100 text-gray-700'
                    : 'bg-green-50 text-green-600'
                }`}
              >
                {entry.tokenNumber}
              </div>

              {/* Patient info */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${isCurrent ? 'text-indigo-700' : 'text-gray-900'}`}>
                  {entry.patientName}
                  {isCurrent && (
                    <span className="ml-2 text-xs font-semibold text-indigo-500">Now Serving</span>
                  )}
                </p>
                <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {new Date(entry.issuedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  {entry.phone && <span className="ml-1 text-gray-300">· {entry.phone}</span>}
                </p>
              </div>

              {/* Status */}
              <div className="shrink-0">
                {isWaiting ? (
                  <span className="text-xs bg-amber-50 text-amber-600 font-medium px-2 py-1 rounded-full">
                    Waiting
                  </span>
                ) : (
                  <CheckCircle className="w-4 h-4 text-green-400" aria-label="Called" />
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
