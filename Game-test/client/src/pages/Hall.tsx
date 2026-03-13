import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuthStore } from '../store/authStore'
import { useSocket } from '../hooks/useSocket'

const ROOM_TYPES = [
  { type: 1, label: '小场', desc: '底注 1 元', color: 'from-green-800 to-green-900', badge: 'bg-green-600' },
  { type: 2, label: '中场', desc: '底注 2 元', color: 'from-blue-800 to-blue-900', badge: 'bg-blue-600' },
  { type: 5, label: '大场', desc: '底注 5 元', color: 'from-yellow-800 to-yellow-900', badge: 'bg-yellow-600' },
]

interface Room {
  roomId: string
  type: number
  label: string
  status: string
  seats: { userId: string }[]
  config: { maxPlayers: number }
}

export default function Hall() {
  const { user, logout, refreshUser } = useAuthStore()
  const navigate = useNavigate()
  const { emit } = useSocket()

  const [activeType, setActiveType] = useState(1)
  const [rooms, setRooms] = useState<Room[]>([])
  const [config, setConfig] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [buyInInput, setBuyInInput] = useState('')
  const [showBuyIn, setShowBuyIn] = useState<{ roomId: string | null; action: 'join' | 'quick' } | null>(null)

  useEffect(() => {
    refreshUser()
  }, [])

  useEffect(() => {
    loadRooms(activeType)
    const t = setInterval(() => loadRooms(activeType), 5000)
    return () => clearInterval(t)
  }, [activeType])

  const loadRooms = async (type: number) => {
    try {
      const res = await axios.get(`/api/rooms?type=${type}`)
      setRooms(res.data.rooms)
      setConfig(res.data.config)
    } catch {}
  }

  const handleJoinRoom = (roomId: string | null) => {
    const buyIn = parseFloat(buyInInput)
    if (!config || isNaN(buyIn) || buyIn < config.minBuyIn || buyIn > config.maxBuyIn) return

    if (roomId) {
      // 加入指定房间
      emit('join_room', { roomId, buyIn })
      navigate(`/room/${roomId}`)
    } else {
      // 快速加入
      emit('quick_join', { type: activeType, buyIn })
      // 监听 quick_join_result
      const sock = (window as any).__socket
      if (sock) {
        sock.once('quick_join_result', ({ roomId: rid }: { roomId: string }) => {
          emit('join_room', { roomId: rid, buyIn })
          navigate(`/room/${rid}`)
        })
      }
    }
    setShowBuyIn(null)
    setBuyInInput('')
  }

  const handleCreateRoom = async () => {
    setLoading(true)
    try {
      const res = await axios.post('/api/rooms', { type: activeType })
      const room = res.data
      setShowBuyIn({ roomId: room.roomId, action: 'join' })
    } catch (e: any) {
      alert(e.response?.data?.message || '创建失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-4">
      {/* 顶栏 */}
      <header className="flex items-center justify-between mb-6 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gold">炸金花</h1>
        <div className="flex items-center gap-4">
          {user?.role === 'admin' && (
            <button onClick={() => navigate('/admin')} className="text-gold/70 hover:text-gold text-sm">
              管理后台
            </button>
          )}
          <div className="panel px-4 py-2 flex items-center gap-2">
            <span className="text-gold/60 text-sm">余额</span>
            <span className="text-gold font-bold">¥{user?.balance?.toFixed(2) ?? '0.00'}</span>
          </div>
          <div className="text-white/70 text-sm">{user?.username}</div>
          <button onClick={() => { logout(); navigate('/login') }} className="text-white/40 hover:text-white/70 text-sm">
            退出
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto">
        {/* 场次选择 */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {ROOM_TYPES.map(rt => (
            <button
              key={rt.type}
              onClick={() => setActiveType(rt.type)}
              className={`bg-gradient-to-b ${rt.color} rounded-xl p-4 border-2 transition-all ${
                activeType === rt.type ? 'border-gold shadow-gold' : 'border-transparent hover:border-gold/40'
              }`}
            >
              <div className="text-xl font-bold text-white">{rt.label}</div>
              <div className="text-white/60 text-sm mt-1">{rt.desc}</div>
              {config && activeType === rt.type && (
                <div className="mt-2 text-xs text-white/50">
                  带入 {config.minBuyIn}~{config.maxBuyIn} 元
                </div>
              )}
            </button>
          ))}
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3 mb-4">
          <button
            onClick={() => setShowBuyIn({ roomId: null, action: 'quick' })}
            className="btn-gold flex-1 py-3"
          >
            快速加入
          </button>
          <button
            onClick={handleCreateRoom}
            disabled={loading}
            className="btn-gray flex-1 py-3"
          >
            创建房间
          </button>
        </div>

        {/* 房间列表 */}
        <div className="space-y-2">
          <h2 className="text-gold/60 text-sm font-medium">当前房间（{rooms.length}）</h2>
          {rooms.length === 0 ? (
            <div className="panel p-8 text-center text-white/30">暂无房间，快来创建一个吧</div>
          ) : (
            rooms.map(room => (
              <div key={room.roomId} className="panel px-4 py-3 flex items-center justify-between hover:border-gold/50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${room.status === 'playing' ? 'bg-red-400' : 'bg-green-400'}`} />
                  <div>
                    <span className="text-white font-medium">{room.roomId.slice(-6)}</span>
                    <span className="text-white/40 text-sm ml-2">{room.status === 'playing' ? '游戏中' : '等待中'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-white/60 text-sm">{room.seats.length}/{6} 人</span>
                  {room.status === 'waiting' && room.seats.length < 6 && (
                    <button
                      onClick={() => setShowBuyIn({ roomId: room.roomId, action: 'join' })}
                      className="btn-gold py-1.5 px-4 text-sm"
                    >
                      加入
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 买入弹窗 */}
      {showBuyIn && config && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="panel p-6 w-full max-w-xs">
            <h3 className="text-gold font-bold text-lg mb-4">选择带入金额</h3>
            <p className="text-white/50 text-sm mb-4">
              范围：{config.minBuyIn} ~ {config.maxBuyIn} 元（你的余额：¥{user?.balance?.toFixed(2)}）
            </p>
            <input
              type="number"
              value={buyInInput}
              onChange={e => setBuyInInput(e.target.value)}
              placeholder={`${config.minBuyIn} ~ ${config.maxBuyIn}`}
              className="w-full bg-black/40 border border-gold/30 rounded-lg px-4 py-2.5
                         text-white mb-4 focus:outline-none focus:border-gold"
            />
            <div className="flex gap-2">
              <button onClick={() => handleJoinRoom(showBuyIn.roomId)} className="btn-gold flex-1">
                确认带入
              </button>
              <button onClick={() => setShowBuyIn(null)} className="btn-gray flex-1">
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
