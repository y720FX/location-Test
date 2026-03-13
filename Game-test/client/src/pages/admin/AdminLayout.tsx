import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const NAV_ITEMS = [
  { path: '/admin', label: '总览', end: true },
  { path: '/admin/users', label: '账号管理' },
  { path: '/admin/room-config', label: '场次配置' },
  { path: '/admin/records', label: '战绩查询' },
]

export default function AdminLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex">
      {/* 侧边栏 */}
      <aside className="w-48 bg-black/60 border-r border-gold/20 flex flex-col">
        <div className="p-4 border-b border-gold/20">
          <div className="text-gold font-bold text-lg">炸金花</div>
          <div className="text-white/40 text-xs">管理后台</div>
        </div>

        <nav className="flex-1 p-2 space-y-1">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-gold/20 text-gold' : 'text-white/60 hover:text-white hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gold/20">
          <div className="text-white/60 text-xs mb-2">{user?.username}</div>
          <button
            onClick={() => { navigate('/hall') }}
            className="block w-full text-left text-white/40 text-xs hover:text-white/70 mb-1"
          >
            → 返回大厅
          </button>
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="block w-full text-left text-red-400/60 text-xs hover:text-red-400"
          >
            退出登录
          </button>
        </div>
      </aside>

      {/* 内容区 */}
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
