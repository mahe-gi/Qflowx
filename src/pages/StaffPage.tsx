import { useState, useEffect, useCallback } from 'react'
import { UserPlus, Trash2, User, Shield } from 'lucide-react'
import { staff, type StaffMember } from '../lib/api'
import AppLayout from '../components/app/AppLayout'
import { ToastContainer, useToast } from '../components/app/Toast'

// ─── Add Staff Modal ──────────────────────────────────────────────────────────

function AddStaffModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await staff.create({ name, email, password })
      onSuccess()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add staff')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 px-4 pb-4 md:pb-0">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Staff Member</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              autoFocus
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Receptionist name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="staff@clinic.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Min 8 characters"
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
              {loading ? 'Adding…' : 'Add Staff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Staff Page ───────────────────────────────────────────────────────────────

export default function StaffPage() {
  const { toasts, show: showToast, dismiss } = useToast()
  const [members, setMembers] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await staff.list()
      setMembers(data)
      setError('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load staff')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function handleRemove(member: StaffMember) {
    if (!window.confirm(`Remove ${member.name ?? member.email} from your clinic?`)) return
    try {
      await staff.remove(member.id)
      showToast(`${member.name ?? member.email} removed`)
      load()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to remove', 'error')
    }
  }

  return (
    <AppLayout>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Staff</h1>
          <p className="text-xs text-gray-400 mt-0.5">Manage who can access your clinic</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          Add Staff
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600 mb-4">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-400">Loading…</div>
        ) : members.length === 0 ? (
          <div className="py-12 text-center">
            <User className="w-8 h-8 text-gray-200 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-gray-400">No staff added yet</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {members.map(member => (
              <li key={member.id} className="px-4 py-3 flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-50 rounded-full flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-indigo-400" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {member.name ?? member.email}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{member.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                      member.role === 'owner'
                        ? 'bg-indigo-50 text-indigo-600'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {member.role === 'owner' && (
                      <Shield className="w-3 h-3" aria-hidden="true" />
                    )}
                    {member.role === 'owner' ? 'Owner' : 'Staff'}
                  </span>
                  {member.role !== 'owner' && (
                    <button
                      onClick={() => handleRemove(member)}
                      className="p-1.5 text-gray-300 hover:text-red-400 transition-colors"
                      aria-label={`Remove ${member.name ?? member.email}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showAdd && (
        <AddStaffModal
          onClose={() => setShowAdd(false)}
          onSuccess={() => {
            setShowAdd(false)
            showToast('Staff member added')
            load()
          }}
        />
      )}
    </AppLayout>
  )
}
