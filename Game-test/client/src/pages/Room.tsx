import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSocket } from '../hooks/useSocket'
import { useGameStore } from '../store/gameStore'
import { useAuthStore } from '../store/authStore'
import Card from '../components/Card'
import BetPanel from '../components/BetPanel'
import Timer from '../components/Timer'
import ResultModal from '../components/ResultModal'
import ChatBox from '../components/ChatBox'

export default function Room() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()
  const { emit } = useSocket()
  const { room, myCards, myTurn, turnTimeout, chatMessages, gameResult, setGameResult } = useGameStore()
  const user = useAuthStore(s => s.user)

  // 找到自己的座位
  const mySeat = room?.seats.find(s => s.userId === user?.id)
  const otherSeats = room?.seats.filter(s => s.userId !== user?.id) ?? []

  const isWaiting = room?.status === 'waiting'
  const isPlaying = room?.status === 'playing'

  useEffect(() => {
    return () => {
      // 离开时退出房间
      emit('leave_room')
      useGameStore.getState().reset()
    }
  }, [])

  const handleReady = () => emit('ready')
  const handleLook = () => emit('look_card')
  const handleCall = () => emit('call')
  const handleRaise = (amount: number) => emit('raise', { amount })
  const handleFold = () => emit('fold')
  const handleAllIn = () => emit('allin')
  const handleCompare = (targetId: string) => emit('compare', { targetId })
  const handleChat = (msg: string) => emit('send_chat', { message: msg })

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white/60">连接中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'radial-gradient(ellipse at center, #1a5c2a 0%, #0a2d12 100%)' }}>
      {/* 顶部信息栏 */}
      <header className="flex items-center justify-between px-4 py-2 bg-black/40 border-b border-gold/20">
        <button onClick={() => navigate('/hall')} className="text-white/50 hover:text-white text-sm">
          ← 大厅
        </button>
        <div className="text-gold font-bold">
          {room.label} · 底注 ¥{room.config?.minBet ?? ''}
          <span className="text-white/40 text-xs ml-2">第 {room.round} 局</span>
        </div>
        <div className="text-gold font-bold">
          底池：¥<span className="text-xl">{room.pot}</span>
        </div>
      </header>

      {/* 主牌桌区域 */}
      <div className="flex-1 relative overflow-hidden" style={{ boxShadow: 'inset 0 0 80px rgba(0,0,0,0.4)' }}>
        {/* 椭圆形桌面装饰 */}
        <div className="absolute inset-8 rounded-[50%] border-4 border-gold/20 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(26,92,42,0.3) 0%, transparent 70%)' }} />

        {/* 其他玩家座位 — 围绕桌面排列 */}
        <div className="absolute inset-0 flex items-center justify-center">
          {otherSeats.map((seat, idx) => {
            // 根据人数计算位置（最多5个其他人）
            const positions = [
              'top-4 left-1/2 -translate-x-1/2',       // 正上方
              'top-16 left-8',                           // 左上
              'top-16 right-8',                          // 右上
              'bottom-40 left-8',                        // 左下
              'bottom-40 right-8',                       // 右下
            ]
            const pos = positions[idx] || 'top-4 left-4'
            const isCurrentTurn = room.currentTurn === seat.seatIndex

            return (
              <div key={seat.userId} className={`absolute ${pos}`}>
                <div className={`panel px-3 py-2 min-w-[120px] ${isCurrentTurn ? 'border-gold shadow-gold' : ''}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-2 h-2 rounded-full ${seat.isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
                    <span className="text-white text-xs font-medium truncate max-w-[70px]">{seat.username}</span>
                    {isCurrentTurn && <Timer seconds={turnTimeout} active={true} />}
                  </div>
                  <div className="text-gold/70 text-xs">¥{seat.balance}</div>
                  <div className="text-white/40 text-xs">已注：¥{seat.currentBet}</div>

                  {/* 其他玩家手牌（背面） */}
                  {isPlaying && seat.status === 'playing' && (
                    <div className="flex gap-1 mt-1.5">
                      {[0, 1, 2].map(i => (
                        <Card key={i} faceDown size="sm" />
                      ))}
                    </div>
                  )}

                  {/* 弃牌标志 */}
                  {seat.status === 'folded' && (
                    <div className="mt-1 text-red-400 text-xs font-bold">已弃牌</div>
                  )}
                </div>
              </div>
            )
          })}

          {/* 桌面中央信息 */}
          <div className="text-center">
            {isWaiting && (
              <div className="text-gold/60 text-sm">
                {room.seats.filter(s => s.status === 'ready').length}/{room.seats.length} 人准备
              </div>
            )}
            {isPlaying && (
              <div className="text-gold/40 text-xs">游戏进行中</div>
            )}
          </div>
        </div>
      </div>

      {/* 底部：我的区域 */}
      <div className="bg-black/50 border-t border-gold/20 p-3 space-y-2">
        {mySeat ? (
          <>
            {/* 我的信息 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-white font-bold">{mySeat.username}</span>
                <span className="text-gold text-sm">¥{mySeat.balance}</span>
                {mySeat.status === 'folded' && <span className="text-red-400 text-sm font-bold">已弃牌</span>}
              </div>
              <div className="text-white/40 text-xs">已注：¥{mySeat.currentBet}</div>
            </div>

            {/* 我的手牌 */}
            {isPlaying && (
              <div className="flex items-center gap-3">
                <div className="flex gap-2">
                  {myCards.length > 0
                    ? myCards.map((card, i) => <Card key={i} card={card} size="lg" />)
                    : [0, 1, 2].map(i => <Card key={i} faceDown size="lg" />)
                  }
                </div>
                {myCards.length > 0 && (
                  <div className="text-gold/60 text-xs">（已看牌）</div>
                )}
              </div>
            )}

            {/* 操作按钮 */}
            {isWaiting && mySeat.status !== 'ready' && (
              <button onClick={handleReady} className="btn-gold w-full py-3 text-base">
                准 备
              </button>
            )}
            {isWaiting && mySeat.status === 'ready' && (
              <div className="text-center text-green-400 py-2 text-sm">已准备，等待其他玩家...</div>
            )}

            {isPlaying && mySeat.status === 'playing' && (
              <BetPanel
                isMyTurn={myTurn}
                hasLooked={mySeat.hasLooked}
                myBalance={mySeat.balance}
                currentBet={room.currentBet}
                myCurrentBet={mySeat.currentBet}
                minBet={room.config?.minBet ?? 1}
                maxRaise={room.config?.maxRaise ?? 30}
                onLook={handleLook}
                onCall={handleCall}
                onRaise={handleRaise}
                onFold={handleFold}
                onAllIn={handleAllIn}
                onCompare={handleCompare}
                otherPlayers={otherSeats
                  .filter(s => s.status === 'playing')
                  .map(s => ({ userId: s.userId, username: s.username }))}
              />
            )}
          </>
        ) : (
          <div className="text-center text-white/40 py-2">旁观模式</div>
        )}

        {/* 聊天框 */}
        <ChatBox messages={chatMessages} onSend={handleChat} />
      </div>

      {/* 结算弹窗 */}
      {gameResult && user && (
        <ResultModal
          result={gameResult}
          myUserId={user.id}
          onClose={() => setGameResult(null)}
        />
      )}
    </div>
  )
}
