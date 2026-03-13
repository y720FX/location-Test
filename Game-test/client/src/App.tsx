import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Login from './pages/Login'
import Hall from './pages/Hall'
import Room from './pages/Room'
import AdminLayout from './pages/admin/AdminLayout'
import AdminUsers from './pages/admin/Users'
import AdminRoomConfig from './pages/admin/RoomConfig'
import AdminRecords from './pages/admin/Records'
import AdminDashboard from './pages/admin/Dashboard'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore(s => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const user = useAuthStore(s => s.user)
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/hall" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/hall" element={<RequireAuth><Hall /></RequireAuth>} />
        <Route path="/room/:roomId" element={<RequireAuth><Room /></RequireAuth>} />
        <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="room-config" element={<AdminRoomConfig />} />
          <Route path="records" element={<AdminRecords />} />
        </Route>
        <Route path="*" element={<Navigate to="/hall" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
