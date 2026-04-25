import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import FrontDeskPage from './pages/FrontDeskPage'
import PatientsPage from './pages/PatientsPage'
import PatientDetailPage from './pages/PatientDetailPage'
import AppointmentsPage from './pages/AppointmentsPage'
import StaffPage from './pages/StaffPage'
import { isAuthenticated, getStoredUser } from './lib/auth'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  if (isAuthenticated()) return <Navigate to="/app" replace />
  return <>{children}</>
}

function AppRoot() {
  if (!isAuthenticated()) return <Navigate to="/login" replace />
  const user = getStoredUser()
  if (user?.role === 'doctor') return <Navigate to="/app/patients" replace />
  return <FrontDeskPage />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
        <Route path="/signup" element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />
        <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPasswordPage /></PublicOnlyRoute>} />
        <Route path="/reset-password" element={<PublicOnlyRoute><ResetPasswordPage /></PublicOnlyRoute>} />

        {/* Protected app */}
        <Route path="/app" element={<AppRoot />} />
        <Route path="/app/front-desk" element={<ProtectedRoute><FrontDeskPage /></ProtectedRoute>} />
        <Route path="/app/patients" element={<ProtectedRoute><PatientsPage /></ProtectedRoute>} />
        <Route path="/app/patients/:id" element={<ProtectedRoute><PatientDetailPage /></ProtectedRoute>} />
        <Route path="/app/appointments" element={<ProtectedRoute><AppointmentsPage /></ProtectedRoute>} />
        <Route path="/app/staff" element={<ProtectedRoute><StaffPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
