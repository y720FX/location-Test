import { useState } from 'react'

interface BetPanelProps {
  isMyTurn: boolean
  hasLooked: boolean
  myBalance: number
  currentBet: number
  myCurrentBet: number
  minBet: number
  maxRaise: number
  onLook: () => void
  onCall: () => void
  onRaise: (amount: number) => void
  onFold: () => void
  onAllIn: () => void
  onCompare: (targetId: string) => void
  otherPlayers: { userId: string; username: string }[]
}

export default function BetPanel({
  isMyTurn, hasLooked, myBalance, currentBet, myCurrentBet,
  minBet, maxRaise, onLook, onCall, onRaise, onFold, onAllIn, onCompare, otherPlayers,
}: BetPanelProps) {
  const [raiseAmount, setRaiseAmount] = useState(minBet)
  const [showCompare, setShowCompare] = useState(false)

  // 跟注需要补的差额
  const callDiff = hasLooked ? currentBet - myCurrentBet : Math.ceil(currentBet / 2) - myCurrentBet

  if (!isMyTurn) {
    return (
      <div className="panel px-4 py-3 text-center text-white/40 text-sm">
        等待其他玩家操作...
      </div>
    )
  }

  return (
    <div className="panel p-4 space-y-3">
      <div className="text-gold text-sm font-medium text-center">你的操作</div>

      {/* 第一行：看牌 / 跟注 / 加注 */}
      <div className="flex gap-2">
        {!hasLooked && (
          <button onClick={onLook} className="btn-gold flex-1 py-2 text-sm">
            看牌
          </button>
        )}
        <button
          onClick={onCall}
          disabled={myBalance < callDiff || callDiff <= 0}
          className="btn-gold flex-1 py-2 text-sm disabled:opacity-40"
        >
          跟注 {callDiff > 0 ? `¥${callDiff}` : ''}
        </button>
        {hasLooked && (
          <div className="flex-1 flex gap-1">
            <input
              type="number"
              value={raiseAmount}
              min={minBet}
              max={maxRaise - currentBet}
              onChange={e => setRaiseAmount(Number(e.target.value))}
              className="w-16 bg-black/40 border border-gold/30 rounded px-2 text-white text-sm focus:outline-none"
            />
            <button
              onClick={() => onRaise(raiseAmount)}
              disabled={raiseAmount < minBet || myBalance < raiseAmount + callDiff}
              className="btn-gold px-3 py-2 text-sm disabled:opacity-40"
            >
              加注
            </button>
          </div>
        )}
      </div>

      {/* 第二行：比牌 / 全押 / 弃牌 */}
      <div className="flex gap-2">
        {hasLooked && otherPlayers.length > 0 && (
          <button
            onClick={() => setShowCompare(true)}
            className="flex-1 py-2 bg-purple-700 hover:bg-purple-600 text-white rounded-lg text-sm font-bold transition-colors"
          >
            比牌
          </button>
        )}
        <button onClick={onAllIn} className="flex-1 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-sm font-bold transition-colors">
          全押 ¥{myBalance}
        </button>
        <button onClick={onFold} className="btn-red flex-1 py-2 text-sm">
          弃牌
        </button>
      </div>

      {/* 比牌选择弹窗 */}
      {showCompare && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="panel p-4 w-64">
            <div className="text-gold font-bold mb-3">选择比牌对象</div>
            <div className="space-y-2">
              {otherPlayers.map(p => (
                <button
                  key={p.userId}
                  onClick={() => { onCompare(p.userId); setShowCompare(false) }}
                  className="w-full text-left px-3 py-2 bg-black/40 hover:bg-gold/10 border border-gold/20 rounded-lg text-white text-sm transition-colors"
                >
                  {p.username}
                </button>
              ))}
            </div>
            <button onClick={() => setShowCompare(false)} className="btn-gray w-full mt-3 py-2 text-sm">
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
