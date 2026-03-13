import { useEffect, useState } from 'react'
import axios from 'axios'

interface OnlineRoom {
  roomId: string
  type: number
  label: string
  status: string
  playerCount: number
  pot: number
}

export default function AdminDashboard() {
  const [rooms, setRooms] = useState<OnlineRoom[]>([])
  const [userCount, setUserCount] = useState(0)

  const load = async () => {
    try {
      const [onlineRes, usersRes] = await Promise.all([
        axios.get('/api/admin/online'),
        axios.get('/api/admin/users?page=1'),
      ])
      setRooms(onlineRes.data.rooms)
      setUserCount(usersRes.data.total)
    } catch {}
  }

  useEffect(() => {
    load()
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [])

  const playingRooms = rooms.filter(r => r.status === 'playing')
  const onlinePlayers = rooms.reduce((sum, r) => sum + r.playerCount, 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gold">运营总览</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: '注册用户', value: userCount, color: 'text-blue-400' },
          { label: '在线人数', value: onlinePlayers, color: 'text-green-400' },
          { label: '活跃房间', value: rooms.length, color: 'text-gold' },
          { label: '进行中牌局', value: playingRooms.length, color: 'text-red-400' },
        ].map(card => (
          <div key={card.label} className="panel p-4">
            <div className="text-white/50 text-sm">{card.label}</div>
            <div className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* 房间监控 */}
      <div className="panel p-4">
        <h2 className="text-gold font-medium mb-3">实时房间（每5秒刷新）</h2>
        {rooms.length === 0 ? (
          <div className="text-white/30 text-sm py-4 text-center">暂无活跃房间</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-white/40 border-b border-white/10">
                <th className="text-left py-2">房间ID</th>
                <th className="text-left">场次</th>
                <th className="text-left">状态</th>
                <th className="text-left">人数</th>
                <th className="text-left">底池</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map(r => (
                <tr key={r.roomId} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-2 text-white/70 font-mono text-xs">{r.roomId.slice(-8)}</td>
                  <td className="text-gold">{r.label}</td>
                  <td>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      r.status === 'playing' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                    }`}>
                      {r.status === 'playing' ? '游戏中' : '等待中'}
                    </span>
                  </td>
                  <td className="text-white/70">{r.playerCount} 人</td>
                  <td className="text-gold">¥{r.pot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
