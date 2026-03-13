import { Server, Socket } from 'socket.io'
import jwt from 'jsonwebtoken'
import { User } from '../models/User'
import {
  getRoom, createRoom, getRoomPublicState, getRoomsByType,
  joinRoom, leaveRoom, setReady, canStart,
  startGame, getCurrentSeat, nextTurn,
  actionLook, actionCall, actionRaise, actionFold, actionAllIn, actionCompare,
  settle, resetToWaiting, getActivePlayers,
  GameRoom,
} from '../game/GameRoom'
import { RoomConfig } from '../models/RoomConfig'
import { GameRecord } from '../models/GameRecord'
import { GAME_CONSTANTS } from '../config/gameConfig'

// socket -> userId 映射
const socketUserMap = new Map<string, string>()
// userId -> socketId 映射（用于重连）
const userSocketMap = new Map<string, string>()
// userId -> roomId 映射
const userRoomMap = new Map<string, string>()

export function setupSocketHandlers(io: Server) {
  // JWT 鉴权中间件
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token
    if (!token) return next(new Error('未登录'))
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
      const user = await User.findById(payload.userId).select('-password')
      if (!user || !user.isActive) return next(new Error('账号无效'))
      ;(socket as any).userId = payload.userId
      ;(socket as any).username = user.username
      ;(socket as any).avatar = user.avatar
      next()
    } catch {
      next(new Error('Token 无效'))
    }
  })

  io.on('connection', (socket: Socket) => {
    const userId: string = (socket as any).userId
    const username: string = (socket as any).username
    const avatar: string = (socket as any).avatar

    socketUserMap.set(socket.id, userId)
    userSocketMap.set(userId, socket.id)

    console.log(`✅ 用户连接: ${username} (${socket.id})`)

    // 重连恢复
    const prevRoomId = userRoomMap.get(userId)
    if (prevRoomId) {
      const room = getRoom(prevRoomId)
      if (room) {
        const seat = room.seats.find(s => s.userId === userId)
        if (seat) {
          seat.isConnected = true
          if (seat.disconnectTimer) {
            clearTimeout(seat.disconnectTimer)
            seat.disconnectTimer = undefined
          }
          socket.join(prevRoomId)
          socket.emit('room_state', getRoomPublicState(room))
          if (room.status === 'playing' && seat.hasLooked) {
            socket.emit('deal_cards', { cards: seat.cards })
          }
          io.to(prevRoomId).emit('room_state', getRoomPublicState(room))
        }
      }
    }

    // —— 加入房间 ——
    socket.on('join_room', async ({ roomId, buyIn }: { roomId: string; buyIn: number }) => {
      const room = getRoom(roomId)
      if (!room) {
        socket.emit('error', { message: '房间不存在' })
        return
      }

      // 检查用户余额
      const user = await User.findById(userId)
      if (!user || user.balance < buyIn) {
        socket.emit('error', { message: '余额不足' })
        return
      }

      const result = joinRoom(room, userId, username, avatar, buyIn)
      if (!result.success) {
        socket.emit('error', { message: result.message })
        return
      }

      // 扣除买入
      user.balance -= buyIn
      await user.save()

      userRoomMap.set(userId, roomId)
      socket.join(roomId)
      io.to(roomId).emit('room_state', getRoomPublicState(room))
      socket.emit('join_success', { seatIndex: result.seatIndex, balance: user.balance })
    })

    // —— 快速加入（自动匹配有空位的房间）——
    socket.on('quick_join', async ({ type, buyIn }: { type: number; buyIn: number }) => {
      const config = await RoomConfig.findOne({ type, isEnabled: true })
      if (!config) {
        socket.emit('error', { message: '该场次暂未开放' })
        return
      }

      // 找一个有空位的等待房间
      let room = getRoomsByType(type).find(
        r => r.status === 'waiting' && r.seats.length < r.config.maxPlayers
      )
      // 没有则新建
      if (!room) {
        room = createRoom({
          type: config.type, label: config.label,
          minBuyIn: config.minBuyIn, maxBuyIn: config.maxBuyIn,
          minBet: config.minBet, maxRaise: config.maxRaise,
          maxPlayers: config.maxPlayers,
        })
      }

      socket.emit('quick_join_result', { roomId: room.roomId })
    })

    // —— 准备 ——
    socket.on('ready', () => {
      const roomId = userRoomMap.get(userId)
      if (!roomId) return
      const room = getRoom(roomId)
      if (!room) return

      setReady(room, userId)
      io.to(roomId).emit('room_state', getRoomPublicState(room))

      // 检查是否可以开局
      if (canStart(room)) {
        setTimeout(() => {
          const r = getRoom(roomId)
          if (!r || r.status !== 'waiting') return
          if (!canStart(r)) return
          startGameAndDeal(io, r)
        }, 2000)
      }
    })

    // —— 看牌 ——
    socket.on('look_card', () => {
      const roomId = userRoomMap.get(userId)
      if (!roomId) return
      const room = getRoom(roomId)
      if (!room || room.status !== 'playing') return

      const result = actionLook(room, userId)
      if (!result.success) {
        socket.emit('error', { message: result.message })
        return
      }

      const seat = room.seats.find(s => s.userId === userId)!
      // 私发牌面
      socket.emit('deal_cards', { cards: seat.cards })
      io.to(roomId).emit('player_action', { userId, action: 'look', username })
      io.to(roomId).emit('room_state', getRoomPublicState(room))
    })

    // —— 跟注 ——
    socket.on('call', () => {
      handleBetAction(io, socket, userId, 'call')
    })

    // —— 加注 ——
    socket.on('raise', ({ amount }: { amount: number }) => {
      handleBetAction(io, socket, userId, 'raise', amount)
    })

    // —— 弃牌 ——
    socket.on('fold', () => {
      handleBetAction(io, socket, userId, 'fold')
    })

    // —— 全押 ——
    socket.on('allin', () => {
      handleBetAction(io, socket, userId, 'allin')
    })

    // —— 比牌 ——
    socket.on('compare', ({ targetId }: { targetId: string }) => {
      const roomId = userRoomMap.get(userId)
      if (!roomId) return
      const room = getRoom(roomId)
      if (!room || room.status !== 'playing') return

      const current = getCurrentSeat(room)
      if (!current || current.userId !== userId) {
        socket.emit('error', { message: '还没轮到你' })
        return
      }

      const result = actionCompare(room, userId, targetId)
      if (!result.success) {
        socket.emit('error', { message: result.message })
        return
      }

      clearTurnTimer(room)
      io.to(roomId).emit('player_action', {
        userId, action: 'compare', targetId,
        winnerId: result.winnerId, loserId: result.loserId,
        winnerHand: result.winnerHand, loserHand: result.loserHand,
      })

      const active = getActivePlayers(room)
      if (active.length <= 1) {
        doSettle(io, room)
      } else {
        nextTurn(room)
        io.to(roomId).emit('room_state', getRoomPublicState(room))
        startTurnTimer(io, room)
      }
    })

    // —— 发送聊天 ——
    socket.on('send_chat', ({ message }: { message: string }) => {
      const roomId = userRoomMap.get(userId)
      if (!roomId) return
      const content = String(message).slice(0, 50)
      io.to(roomId).emit('chat_message', { userId, username, message: content, time: Date.now() })
    })

    // —— 离开房间 ——
    socket.on('leave_room', async () => {
      await handleLeave(io, socket, userId)
    })

    // —— 断线处理 ——
    socket.on('disconnect', async () => {
      console.log(`⚠️ 用户断线: ${username}`)
      socketUserMap.delete(socket.id)
      userSocketMap.delete(userId)

      const roomId = userRoomMap.get(userId)
      if (!roomId) return
      const room = getRoom(roomId)
      if (!room) return

      const seat = room.seats.find(s => s.userId === userId)
      if (!seat) return

      seat.isConnected = false
      io.to(roomId).emit('room_state', getRoomPublicState(room))

      if (room.status === 'playing') {
        // 游戏中断线：30秒后自动弃牌
        seat.disconnectTimer = setTimeout(() => {
          const current = getCurrentSeat(room)
          if (current?.userId === userId) {
            actionFold(room, userId)
            const active = getActivePlayers(room)
            if (active.length <= 1) {
              doSettle(io, room)
            } else {
              nextTurn(room)
              io.to(roomId).emit('room_state', getRoomPublicState(room))
              startTurnTimer(io, room)
            }
          } else {
            actionFold(room, userId)
            io.to(roomId).emit('room_state', getRoomPublicState(room))
          }
          userRoomMap.delete(userId)
        }, GAME_CONSTANTS.RECONNECT_TIMEOUT * 1000)
      } else {
        // 等待阶段断线直接移除
        await handleLeave(io, socket, userId)
      }
    })
  })
}

// —— 处理下注类操作 ——
function handleBetAction(io: Server, socket: Socket, userId: string, action: string, amount?: number) {
  const roomId = userRoomMap.get(userId)
  if (!roomId) return
  const room = getRoom(roomId)
  if (!room || room.status !== 'playing') return

  const current = getCurrentSeat(room)
  if (!current || current.userId !== userId) {
    socket.emit('error', { message: '还没轮到你' })
    return
  }

  clearTurnTimer(room)
  let result: { success: boolean; message?: string; amount?: number }

  if (action === 'call') result = actionCall(room, userId)
  else if (action === 'raise') result = actionRaise(room, userId, amount ?? 0)
  else if (action === 'fold') result = actionFold(room, userId)
  else if (action === 'allin') result = actionAllIn(room, userId)
  else return

  if (!result.success) {
    socket.emit('error', { message: result.message })
    return
  }

  io.to(roomId).emit('player_action', { userId, action, amount: result.amount })

  const active = getActivePlayers(room)
  if (active.length <= 1) {
    doSettle(io, room)
    return
  }

  nextTurn(room)
  io.to(roomId).emit('room_state', getRoomPublicState(room))
  io.to(roomId).emit('your_turn', { userId: getCurrentSeat(room)?.userId, timeout: GAME_CONSTANTS.TURN_TIMEOUT })
  startTurnTimer(io, room)
}

// —— 开始游戏并发牌 ——
function startGameAndDeal(io: Server, room: GameRoom) {
  startGame(room)
  io.to(room.roomId).emit('game_start', { round: room.round })
  io.to(room.roomId).emit('room_state', getRoomPublicState(room))

  // 对每个玩家私发：暂不发牌面，等玩家主动看牌
  // 但先提示轮到谁操作
  const firstSeat = getCurrentSeat(room)
  if (firstSeat) {
    io.to(room.roomId).emit('your_turn', {
      userId: firstSeat.userId,
      timeout: GAME_CONSTANTS.TURN_TIMEOUT,
    })
    startTurnTimer(io, room)
  }
}

// —— 回合超时计时器 ——
const turnTimers = new Map<string, NodeJS.Timeout>()

function startTurnTimer(io: Server, room: GameRoom) {
  const roomId = room.roomId
  clearTurnTimer(room)

  const timer = setTimeout(() => {
    const current = getCurrentSeat(room)
    if (!current) return
    // 超时自动弃牌
    actionFold(room, current.userId)
    io.to(roomId).emit('player_action', { userId: current.userId, action: 'fold', reason: 'timeout' })

    const active = getActivePlayers(room)
    if (active.length <= 1) {
      doSettle(io, room)
    } else {
      nextTurn(room)
      io.to(roomId).emit('room_state', getRoomPublicState(room))
      io.to(roomId).emit('your_turn', {
        userId: getCurrentSeat(room)?.userId,
        timeout: GAME_CONSTANTS.TURN_TIMEOUT,
      })
      startTurnTimer(io, room)
    }
  }, GAME_CONSTANTS.TURN_TIMEOUT * 1000)

  turnTimers.set(roomId, timer)
}

function clearTurnTimer(room: GameRoom) {
  const t = turnTimers.get(room.roomId)
  if (t) {
    clearTimeout(t)
    turnTimers.delete(room.roomId)
  }
}

// —— 结算并保存战绩 ——
async function doSettle(io: Server, room: GameRoom) {
  clearTurnTimer(room)
  const result = settle(room)

  // 更新数据库余额
  for (const p of result.players) {
    await User.findByIdAndUpdate(p.userId, {
      $inc: {
        balance: p.netAmount > 0 ? p.netAmount : 0,
        totalWin: p.result === 'win' ? p.netAmount : 0,
        totalLose: p.result === 'lose' ? Math.abs(p.netAmount) : 0,
      },
    })
  }

  // 保存战绩
  await GameRecord.create({
    roomId: room.roomId,
    roomType: room.config.type,
    pot: room.pot,
    players: result.players.map(p => ({
      userId: p.userId,
      username: p.username,
      result: p.result,
      amount: p.netAmount,
      hand: p.cards.map(c => c.code),
      handType: p.handType,
    })),
  })

  io.to(room.roomId).emit('game_result', result)

  // 延迟后重置房间
  setTimeout(() => {
    resetToWaiting(room)
    io.to(room.roomId).emit('room_state', getRoomPublicState(room))
  }, GAME_CONSTANTS.SETTLE_DELAY)
}

// —— 处理玩家离开 ——
async function handleLeave(io: Server, socket: Socket, userId: string) {
  const roomId = userRoomMap.get(userId)
  if (!roomId) return
  const room = getRoom(roomId)
  if (!room) {
    userRoomMap.delete(userId)
    return
  }

  const seat = room.seats.find(s => s.userId === userId)
  if (seat && seat.balance > 0) {
    // 归还余额到账户
    await User.findByIdAndUpdate(userId, { $inc: { balance: seat.balance } })
  }

  leaveRoom(room, userId)
  socket.leave(roomId)
  userRoomMap.delete(userId)

  // 如果房间空了就删除
  if (room.seats.length === 0) {
    const { deleteRoom } = await import('../game/GameRoom')
    deleteRoom(roomId)
  } else {
    io.to(roomId).emit('room_state', getRoomPublicState(room))
  }
}
