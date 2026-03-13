import { useEffect, useState } from 'react'
import axios from 'axios'

interface PlayerRecord {
  userId: string
  username: string
  result: 'win' | 'lose' | 'draw'
  amount: number
  hand: string[]
  handType: string
}

interface Record {
  _id: string
  roomId: string
  roomType: number
  pot: number
  players: PlayerRecord[]
  endAt: string
}

const TYPE_LABEL: Record<number, string> = { 1: '小场', 2: '中场', 5: '大场' }

export default function AdminRecords() {
  const [records, setRecords] = useState<Record[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    axios.get(`/api/admin/records?page=${page}`).then(r => {
      setRecords(r.data.records)
      setTotal(r.data.total)
    })
  }, [page])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gold">战绩查询（共 {total} 局）</h1>

      <div className="space-y-2">
        {records.map(r => (
          <div key={r._id} className="panel overflow-hidden">
            <div
              className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-white/5"
              onClick={() => setExpanded(expanded === r._id ? null : r._id)}
            >
              <div className="flex items-center gap-4">
                <span className="text-white/40 font-mono text-xs">{r.roomId.slice(-8)}</span>
                <span className="text-gold text-sm">{TYPE_LABEL[r.roomType] ?? r.roomType}</span>
                <span className="text-white/70 text-sm">底池：¥{r.pot}</span>
                <span className="text-white/40 text-xs">{r.players.length} 人参与</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-white/40 text-xs">{new Date(r.endAt).toLocaleString('zh-CN')}</span>
                <span className="text-gold/50 text-xs">{expanded === r._id ? '▲' : '▼'}</span>
              </div>
            </div>

            {expanded === r._id && (
              <div className="border-t border-white/10 px-4 py-3 bg-black/20">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {r.players.map(p => (
                    <div key={p.userId} className={`rounded-lg p-3 ${p.result === 'win' ? 'bg-gold/10 border border-gold/30' : 'bg-black/30 border border-white/10'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-white text-sm font-medium">{p.username}</span>
                        {p.result === 'win' && <span className="text-xs bg-gold text-gray-900 px-1.5 rounded font-bold">赢</span>}
                      </div>
                      <div className="text-white/50 text-xs">{p.handType}</div>
                      <div className="text-white/40 text-xs mt-1">{p.hand.join(' ')}</div>
                      <div className={`text-sm font-bold mt-1 ${p.amount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {p.amount > 0 ? `+${p.amount}` : p.amount}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 分页 */}
      <div className="flex gap-2 justify-center">
        {Array.from({ length: Math.min(Math.ceil(total / 20), 10) }).map((_, i) => (
          <button
            key={i}
            onClick={() => setPage(i + 1)}
            className={`w-8 h-8 rounded text-sm ${page === i + 1 ? 'bg-gold text-gray-900' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
