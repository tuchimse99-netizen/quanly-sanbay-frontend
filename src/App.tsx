import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, RequireAuth, RequireRole } from './auth/AuthProvider'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { FlightsPage } from './pages/FlightsPage'
import { InfrastructurePage } from './pages/InfrastructurePage'
import { TicketsPage } from './pages/TicketsPage'
import { PassengersPage } from './pages/PassengersPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { MessagesPage } from './pages/MessagesPage'
import { SettingsPage } from './pages/SettingsPage'
import { StaffPage } from './pages/StaffPage'
import { LoginPage } from './pages/LoginPage'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/flights" element={<FlightsPage />} />
            <Route path="/infrastructure" element={<InfrastructurePage />} />
            <Route path="/categories" element={<Navigate to="/infrastructure" replace />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/orders" element={<Navigate to="/tickets" replace />} />
            <Route path="/passengers" element={<PassengersPage />} />
            <Route path="/customers" element={<Navigate to="/passengers" replace />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route element={<RequireRole role="Administrator" />}>
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/staff" element={<StaffPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}