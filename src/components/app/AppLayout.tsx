import { useNavigate, useLocation, Link } from 'react-router-dom'
import { LogOut, LayoutDashboard, Users, Calendar, UserCog } from 'lucide-react'
import { clearAuth, getStoredUser } from '../../lib/auth'
import QflowxLogo from './QflowxLogo'
import SubscriptionBanner from './SubscriptionBanner'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = getStoredUser()

  function handleLogout() {
    clearAuth()
    navigate('/login')
  }

  const isOwner = user?.role === 'owner'
  const isStaff = user?.role === 'staff'

  // Owners and staff see front desk + patients + appointments + staff management
  // Doctors (legacy role) see patients + appointments only
  const navItems = (!isOwner && !isStaff)
    ? [
        { to: '/app/patients', icon: Users, label: 'Patients' },
        { to: '/app/appointments', icon: Calendar, label: 'Appointments' },
      ]
    : [
        { to: '/app', icon: LayoutDashboard, label: 'Front Desk' },
        { to: '/app/patients', icon: Users, label: 'Patients' },
        { to: '/app/appointments', icon: Calendar, label: 'Appointments' },
        ...(isOwner ? [{ to: '/app/staff', icon: UserCog, label: 'Staff' }] : []),
      ]

  const roleBadge: Record<string, string> = {
    owner: 'Owner',
    staff: 'Staff',
    doctor: 'Doctor',
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Subscription banner — shown only when trial is ending or expired */}
      <SubscriptionBanner />

      {/* Top nav */}
      <nav className="sticky top-0 z-40 bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link
              to={isOwner || isStaff ? '/app' : '/app/patients'}
              className="focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-lg"
              aria-label="Qflowx home"
            >
              <QflowxLogo size="sm" />
            </Link>
            <div className="hidden md:flex items-center gap-1">
              {navItems.map(item => {
                const active =
                  item.to === '/app'
                    ? location.pathname === '/app'
                    : location.pathname.startsWith(item.to)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <item.icon className="w-4 h-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2">
              <span className="text-xs text-gray-400">{user?.email}</span>
              {user?.role && (
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
                  {roleBadge[user.role] ?? user.role}
                </span>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </nav>

      {/* Bottom nav — mobile */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 flex">
        {navItems.map(item => {
          const active =
            item.to === '/app'
              ? location.pathname === '/app'
              : location.pathname.startsWith(item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 flex flex-col items-center py-2 text-xs font-medium transition-colors ${
                active ? 'text-indigo-600' : 'text-gray-400'
              }`}
            >
              <item.icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
      </div>

      {/* Page content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6 pb-20 md:pb-6">
        {children}
      </main>
    </div>
  )
}
