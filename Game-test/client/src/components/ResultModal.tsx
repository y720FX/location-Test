import { GameResult } from '../store/gameStore'
import Card from './Card'
import { formatAmount } from '../utils/cardUtils'

interface ResultModalProps {
  result: GameResult
  myUserId: string
  onClose: () => void
}

export default function ResultModal({ result, myUserId, onClose }: ResultModalProps) {
  const isWinner = result.winnerId === myUserId

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="panel p-6 w-full max-w-lg">
        {/* 标题 */}
        <div className="text-center mb-6">
          <div className={`text-3xl font-bold mb-1 ${isWinner ? 'text-gold winner-glow' : 'text-red-400'}`}>
            {isWinner ? '🎉 恭喜赢牌！' : '本局结束'}
          </div>
          <div className="text-white/60 text-sm">
            赢家：<span className="text-gold">{result.winnerUsername}</span>，
            底池：<span className="text-gold">¥{result.winAmount}</span>
          </div>
        </div>

        {/* 玩家结果 */}
        <div className="space-y-3 mb-6">
          {result.players.map(p => (
            <div
              key={p.userId}
              className={`flex items-center gap-3 p-3 rounded-lg ${
                p.result === 'win' ? 'bg-gold/10 border border-gold/40' : 'bg-black/30 border border-white/10'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{p.username}</span>
                  {p.result === 'win' && <span className="text-xs bg-gold text-gray-900 px-1.5 py-0.5 rounded font-bold">赢</span>}
                </div>
                <div className="text-white/50 text-xs mt-0.5">{p.handType}</div>
              </div>

              {/* 手牌展示 */}
              <div className="flex gap-1">
                {p.cards.map((card, i) => (
                  <Card key={i} card={card} size="sm" />
                ))}
              </div>

              {/* 金额 */}
              <div className={`text-sm font-bold min-w-[60px] text-right ${p.netAmount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {formatAmount(p.netAmount)}
              </div>
            </div>
          ))}
        </div>

        <button onClick={onClose} className="btn-gold w-full py-3">
          继续游戏
        </button>
      </div>
    </div>
  )
}
