import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

type Mode = 'login' | 'register'

export default function Login() {
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login, register } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(username, password)
      } else {
        await register(username, password)
      }
      const user = useAuthStore.getState().user
      navigate(user?.role === 'admin' ? '/admin' : '/hall')
    } catch (err: any) {
      setError(err.response?.data?.message || '操作失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {/* 装饰背景 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 text-gold/10 text-9xl font-bold">♠</div>
        <div className="absolute top-20 right-16 text-red-500/10 text-8xl font-bold">♥</div>
        <div className="absolute bottom-20 left-20 text-red-500/10 text-7xl font-bold">♦</div>
        <div className="absolute bottom-16 right-10 text-gold/10 text-9xl font-bold">♣</div>
      </div>

      <div className="panel w-full max-w-sm p-8 relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gold mb-1" style={{ textShadow: '0 0 20px rgba(212,175,55,0.5)' }}>
            炸金花
          </h1>
          <p className="text-gold/60 text-sm">在线棋牌 · 公平竞技</p>
        </div>

        {/* 切换标签 */}
        <div className="flex mb-6 bg-black/30 rounded-lg p-1">
          {(['login', 'register'] as Mode[]).map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); setError('') }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                mode === m ? 'bg-gold text-gray-900' : 'text-gold/60 hover:text-gold'
              }`}
            >
              {m === 'login' ? '账号登录' : '注册账号'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gold/80 text-sm mb-1">用户名</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="请输入用户名"
              className="w-full bg-black/40 border border-gold/30 rounded-lg px-4 py-2.5
                         text-white placeholder-white/30 focus:outline-none focus:border-gold
                         transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-gold/80 text-sm mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'register' ? '至少 6 位密码' : '请输入密码'}
              className="w-full bg-black/40 border border-gold/30 rounded-lg px-4 py-2.5
                         text-white placeholder-white/30 focus:outline-none focus:border-gold
                         transition-colors"
              required
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-900/20 border border-red-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-gold w-full py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '处理中...' : mode === 'login' ? '登 录' : '注 册'}
          </button>
        </form>

        <p className="text-center text-white/30 text-xs mt-6">
          仅供娱乐 · 未成年人禁止参与
        </p>
      </div>
    </div>
  )
}
