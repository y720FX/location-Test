import { useEffect, useState } from 'react'
import axios from 'axios'

interface User {
  _id: string
  username: string
  role: string
  balance: number
  isActive: boolean
  totalWin: number
  totalLose: number
  createdAt: string
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')

  // 新建账号弹窗
  const [showCreate, setShowCreate] = useState(false)
  const [newUser, setNewUser] = useState({ username: '', password: '', initialBalance: 0 })

  // 充值弹窗
  const [editUser, setEditUser] = useState<User | null>(null)
  const [balanceDelta, setBalanceDelta] = useState(0)
  const [newPassword, setNewPassword] = useState('')

  const load = async () => {
    const res = await axios.get(`/api/admin/users?page=${page}&keyword=${keyword}`)
    setUsers(res.data.users)
    setTotal(res.data.total)
  }

  useEffect(() => { load() }, [page, keyword])

  const handleCreate = async () => {
    try {
      await axios.post('/api/admin/users', newUser)
      setShowCreate(false)
      setNewUser({ username: '', password: '', initialBalance: 0 })
      load()
    } catch (e: any) {
      alert(e.response?.data?.message || '创建失败')
    }
  }

  const handleUpdate = async () => {
    if (!editUser) return
    try {
      await axios.put(`/api/admin/users/${editUser._id}`, {
        balanceDelta: balanceDelta || undefined,
        password: newPassword || undefined,
      })
      setEditUser(null)
      setBalanceDelta(0)
      setNewPassword('')
      load()
    } catch (e: any) {
      alert(e.response?.data?.message || '操作失败')
    }
  }

  const toggleActive = async (user: User) => {
    await axios.put(`/api/admin/users/${user._id}`, { isActive: !user.isActive })
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gold">账号管理（共 {total} 人）</h1>
        <button onClick={() => setShowCreate(true)} className="btn-gold py-2 px-4">
          + 创建账号
        </button>
      </div>

      {/* 搜索 */}
      <input
        value={keyword}
        onChange={e => { setKeyword(e.target.value); setPage(1) }}
        placeholder="搜索用户名..."
        className="bg-black/40 border border-gold/30 rounded-lg px-4 py-2 text-white w-64 focus:outline-none focus:border-gold"
      />

      {/* 用户列表 */}
      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-black/30">
            <tr className="text-white/50 text-left">
              <th className="px-4 py-3">用户名</th>
              <th className="px-4 py-3">角色</th>
              <th className="px-4 py-3">余额</th>
              <th className="px-4 py-3">总赢</th>
              <th className="px-4 py-3">总输</th>
              <th className="px-4 py-3">状态</th>
              <th className="px-4 py-3">注册时间</th>
              <th className="px-4 py-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id} className="border-t border-white/5 hover:bg-white/5">
                <td className="px-4 py-3 text-white font-medium">{u.username}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-gold/20 text-gold' : 'bg-white/10 text-white/60'}`}>
                    {u.role === 'admin' ? '管理员' : '玩家'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gold">¥{u.balance.toFixed(2)}</td>
                <td className="px-4 py-3 text-green-400">+{u.totalWin.toFixed(2)}</td>
                <td className="px-4 py-3 text-red-400">-{u.totalLose.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs ${u.isActive ? 'text-green-400' : 'text-red-400'}`}>
                    {u.isActive ? '正常' : '禁用'}
                  </span>
                </td>
                <td className="px-4 py-3 text-white/40 text-xs">
                  {new Date(u.createdAt).toLocaleDateString('zh-CN')}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => { setEditUser(u); setBalanceDelta(0); setNewPassword('') }} className="text-gold/70 hover:text-gold text-xs">
                      编辑
                    </button>
                    <button onClick={() => toggleActive(u)} className={`text-xs ${u.isActive ? 'text-red-400/70 hover:text-red-400' : 'text-green-400/70 hover:text-green-400'}`}>
                      {u.isActive ? '禁用' : '启用'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div className="flex gap-2 justify-center">
        {Array.from({ length: Math.ceil(total / 20) }).map((_, i) => (
          <button
            key={i}
            onClick={() => setPage(i + 1)}
            className={`w-8 h-8 rounded text-sm ${page === i + 1 ? 'bg-gold text-gray-900' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* 创建账号弹窗 */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="panel p-6 w-80">
            <h3 className="text-gold font-bold mb-4">创建账号</h3>
            <div className="space-y-3">
              <input value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="用户名" className="w-full bg-black/40 border border-gold/30 rounded px-3 py-2 text-white focus:outline-none" />
              <input type="password" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="密码（至少6位）" className="w-full bg-black/40 border border-gold/30 rounded px-3 py-2 text-white focus:outline-none" />
              <input type="number" value={newUser.initialBalance} onChange={e => setNewUser({ ...newUser, initialBalance: Number(e.target.value) })}
                placeholder="初始余额" className="w-full bg-black/40 border border-gold/30 rounded px-3 py-2 text-white focus:outline-none" />
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={handleCreate} className="btn-gold flex-1">创建</button>
              <button onClick={() => setShowCreate(false)} className="btn-gray flex-1">取消</button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑账号弹窗 */}
      {editUser && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="panel p-6 w-80">
            <h3 className="text-gold font-bold mb-1">编辑：{editUser.username}</h3>
            <p className="text-white/40 text-xs mb-4">当前余额：¥{editUser.balance.toFixed(2)}</p>
            <div className="space-y-3">
              <div>
                <label className="text-white/60 text-xs block mb-1">余额调整（正数=充值，负数=扣款）</label>
                <input type="number" value={balanceDelta} onChange={e => setBalanceDelta(Number(e.target.value))}
                  className="w-full bg-black/40 border border-gold/30 rounded px-3 py-2 text-white focus:outline-none" />
              </div>
              <div>
                <label className="text-white/60 text-xs block mb-1">重置密码（留空则不修改）</label>
                <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)}
                  placeholder="新密码" className="w-full bg-black/40 border border-gold/30 rounded px-3 py-2 text-white focus:outline-none" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={handleUpdate} className="btn-gold flex-1">保存</button>
              <button onClick={() => setEditUser(null)} className="btn-gray flex-1">取消</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
