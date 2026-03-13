import { Card, shuffleDeck, dealCards } from './CardEngine'
import { evaluateHand, compareHands, HandResult } from './HandRanker'
import { RoomTypeConfig, GAME_CONSTANTS } from '../config/gameConfig'

export type GameStatus = 'waiting' | 'playing' | 'settling'
export type PlayerStatus = 'idle' | 'ready' | 'playing' | 'folded' | 'out'
export type PlayerAction = 'call' | 'raise' | 'fold' | 'compare' | 'allin' | 'look'

export interface Seat {
  seatIndex: number
  userId: string
  username: string
  avatar: string
  balance: number       // 当前余额（带入的筹码）
  status: PlayerStatus
  cards: Card[]         // 仅服务端持有，未看牌前不下发给客户端
  hasLooked: boolean    // 是否已看牌
  currentBet: number    // 本局累计下注
  isConnected: boolean
  disconnectTimer?: NodeJS.Timeout
}

export interface GameRoom {
  roomId: string
  config: RoomTypeConfig
  status: GameStatus
  seats: Seat[]
  deck: Card[]
  pot: number
  currentTurn: number       // 当前操作座位索引
  currentBet: number        // 当前轮最大注额（已看牌标准）
  dealerIndex: number       // 庄家位置
  turnTimer?: NodeJS.Timeout
  round: number             // 当前局数
}

// 内存中存储所有房间
const rooms = new Map<string, GameRoom>()

let roomCounter = 1

export function createRoom(config: RoomTypeConfig): GameRoom {
  const roomId = `R${Date.now()}-${roomCounter++}`
  const room: GameRoom = {
    roomId,
    config,
    status: 'waiting',
    seats: [],
    deck: [],
    pot: 0,
    currentTurn: -1,
    currentBet: config.minBet,
    dealerIndex: 0,
    round: 0,
  }
  rooms.set(roomId, room)
  return room
}

export function getRoom(roomId: string): GameRoom | undefined {
  return rooms.get(roomId)
}

export function getRoomsByType(type: number): GameRoom[] {
  return Array.from(rooms.values()).filter(r => r.config.type === type)
}

export function getAllRooms(): GameRoom[] {
  return Array.from(rooms.values())
}

export function deleteRoom(roomId: string) {
  rooms.delete(roomId)
}

// 玩家加入房间
export function joinRoom(room: GameRoom, userId: string, username: string, avatar: string, buyIn: number): { success: boolean; message?: string; seatIndex?: number } {
  if (room.status === 'playing') {
    return { success: false, message: '游戏已开始，无法加入' }
  }
  if (room.seats.length >= room.config.maxPlayers) {
    return { success: false, message: '房间已满' }
  }
  if (room.seats.find(s => s.userId === userId)) {
    return { success: false, message: '你已在此房间中' }
  }
  if (buyIn < room.config.minBuyIn || buyIn > room.config.maxBuyIn) {
    return { success: false, message: `带入金额须在 ${room.config.minBuyIn} ~ ${room.config.maxBuyIn} 之间` }
  }

  const seatIndex = room.seats.length
  room.seats.push({
    seatIndex,
    userId,
    username,
    avatar,
    balance: buyIn,
    status: 'idle',
    cards: [],
    hasLooked: false,
    currentBet: 0,
    isConnected: true,
  })
  return { success: true, seatIndex }
}

// 玩家离开房间
export function leaveRoom(room: GameRoom, userId: string) {
  const idx = room.seats.findIndex(s => s.userId === userId)
  if (idx === -1) return
  if (room.status === 'playing') {
    // 游戏中离开视为弃牌
    room.seats[idx].status = 'folded'
  } else {
    room.seats.splice(idx, 1)
    // 重新分配座位索引
    room.seats.forEach((s, i) => (s.seatIndex = i))
  }
}

// 设置玩家准备状态
export function setReady(room: GameRoom, userId: string): boolean {
  const seat = room.seats.find(s => s.userId === userId)
  if (!seat || room.status !== 'waiting') return false
  seat.status = 'ready'
  return true
}

// 检查是否可以开局
export function canStart(room: GameRoom): boolean {
  const active = room.seats.filter(s => s.status === 'ready')
  return active.length >= 2
}

// 开始新一局
export function startGame(room: GameRoom): void {
  room.status = 'playing'
  room.round++
  room.pot = 0
  room.deck = shuffleDeck()

  // 重置所有玩家状态
  for (const seat of room.seats) {
    seat.status = 'playing'
    seat.cards = []
    seat.hasLooked = false
    seat.currentBet = 0
    // 每人先扣除底注
    seat.balance -= room.config.minBet
    seat.currentBet = room.config.minBet
    room.pot += room.config.minBet
  }

  // 发牌：每人3张
  for (const seat of room.seats) {
    const { cards, remaining } = dealCards(room.deck, 3)
    seat.cards = cards
    room.deck = remaining
  }

  // 从庄家下一位开始操作
  room.dealerIndex = room.dealerIndex % room.seats.length
  room.currentTurn = (room.dealerIndex + 1) % room.seats.length
  room.currentBet = room.config.minBet
}

// 获取当前操作玩家
export function getCurrentSeat(room: GameRoom): Seat | null {
  if (room.currentTurn < 0) return null
  return room.seats[room.currentTurn] ?? null
}

// 获取存活玩家（未弃牌）
export function getActivePlayers(room: GameRoom): Seat[] {
  return room.seats.filter(s => s.status === 'playing')
}

// 移动到下一个未弃牌的玩家
export function nextTurn(room: GameRoom): number {
  const total = room.seats.length
  let next = (room.currentTurn + 1) % total
  let count = 0
  while (room.seats[next].status !== 'playing' && count < total) {
    next = (next + 1) % total
    count++
  }
  room.currentTurn = next
  return next
}

// 执行玩家操作：看牌
export function actionLook(room: GameRoom, userId: string): { success: boolean; message?: string } {
  const seat = room.seats.find(s => s.userId === userId)
  if (!seat || seat.status !== 'playing') return { success: false, message: '操作无效' }
  if (seat.hasLooked) return { success: false, message: '已经看过牌了' }
  seat.hasLooked = true
  return { success: true }
}

// 执行玩家操作：跟注
export function actionCall(room: GameRoom, userId: string): { success: boolean; message?: string; amount?: number } {
  const seat = room.seats.find(s => s.userId === userId)
  if (!seat || seat.status !== 'playing') return { success: false, message: '操作无效' }

  // 蒙牌跟注为看牌的一半
  const needBet = seat.hasLooked ? room.currentBet : Math.ceil(room.currentBet / 2)
  const diff = needBet - seat.currentBet

  if (diff <= 0) return { success: false, message: '已是最高注' }
  if (seat.balance < diff) {
    // 余额不足，自动全押
    return actionAllIn(room, userId)
  }

  seat.balance -= diff
  seat.currentBet += diff
  room.pot += diff
  return { success: true, amount: diff }
}

// 执行玩家操作：加注
export function actionRaise(room: GameRoom, userId: string, amount: number): { success: boolean; message?: string; amount?: number } {
  const seat = room.seats.find(s => s.userId === userId)
  if (!seat || seat.status !== 'playing') return { success: false, message: '操作无效' }
  if (!seat.hasLooked) return { success: false, message: '蒙牌不能加注' }

  const newBet = room.currentBet + amount
  if (amount < room.config.minBet) return { success: false, message: `最小加注额为 ${room.config.minBet}` }
  if (newBet > room.config.maxRaise) return { success: false, message: `超过最大注额上限 ${room.config.maxRaise}` }

  const diff = newBet - seat.currentBet
  if (seat.balance < diff) return { success: false, message: '筹码不足' }

  seat.balance -= diff
  seat.currentBet += diff
  room.pot += diff
  room.currentBet = newBet
  return { success: true, amount: diff }
}

// 执行玩家操作：弃牌
export function actionFold(room: GameRoom, userId: string): { success: boolean } {
  const seat = room.seats.find(s => s.userId === userId)
  if (!seat || seat.status !== 'playing') return { success: false }
  seat.status = 'folded'
  return { success: true }
}

// 执行玩家操作：全押
export function actionAllIn(room: GameRoom, userId: string): { success: boolean; message?: string; amount?: number } {
  const seat = room.seats.find(s => s.userId === userId)
  if (!seat || seat.status !== 'playing') return { success: false, message: '操作无效' }
  if (seat.balance <= 0) return { success: false, message: '余额不足' }

  const amount = seat.balance
  seat.currentBet += amount
  room.pot += amount
  seat.balance = 0
  if (seat.currentBet > room.currentBet) {
    room.currentBet = seat.currentBet
  }
  return { success: true, amount }
}

// 执行玩家操作：比牌
export interface CompareResult {
  success: boolean
  message?: string
  winnerId?: string
  loserId?: string
  winnerHand?: string
  loserHand?: string
}

export function actionCompare(room: GameRoom, userId: string, targetId: string): CompareResult {
  const seat = room.seats.find(s => s.userId === userId)
  const target = room.seats.find(s => s.userId === targetId)

  if (!seat || !target) return { success: false, message: '玩家不存在' }
  if (seat.status !== 'playing' || target.status !== 'playing') return { success: false, message: '对方已弃牌' }
  if (!seat.hasLooked) return { success: false, message: '请先看牌再比牌' }

  // 比牌费用：支付对方当前注额
  const cost = target.currentBet
  if (seat.balance < cost) return { success: false, message: '筹码不足以比牌' }

  seat.balance -= cost
  room.pot += cost

  const aHand = evaluateHand(seat.cards)
  const bHand = evaluateHand(target.cards)
  const cmp = compareHands(aHand, bHand)

  if (cmp > 0) {
    // 发起方赢
    target.status = 'folded'
    return { success: true, winnerId: userId, loserId: targetId, winnerHand: aHand.name, loserHand: bHand.name }
  } else if (cmp < 0) {
    // 发起方输
    seat.status = 'folded'
    return { success: true, winnerId: targetId, loserId: userId, winnerHand: bHand.name, loserHand: aHand.name }
  } else {
    // 平局：发起方输（惯例）
    seat.status = 'folded'
    return { success: true, winnerId: targetId, loserId: userId, winnerHand: bHand.name, loserHand: aHand.name }
  }
}

// 结算
export interface SettleResult {
  winnerId: string
  winnerUsername: string
  winAmount: number
  players: Array<{
    userId: string
    username: string
    cards: Card[]
    handType: string
    result: 'win' | 'lose'
    netAmount: number
  }>
}

export function settle(room: GameRoom): SettleResult {
  const active = getActivePlayers(room)

  let winner: Seat
  if (active.length === 1) {
    winner = active[0]
  } else {
    // 多人剩余时比牌决出胜者
    winner = active.reduce((best, seat) => {
      const a = evaluateHand(best.cards)
      const b = evaluateHand(seat.cards)
      return compareHands(a, b) >= 0 ? best : seat
    })
  }

  // 赢家获得底池
  winner.balance += room.pot

  const players = room.seats.map(seat => {
    const hand = seat.cards.length > 0 ? evaluateHand(seat.cards) : null
    return {
      userId: seat.userId,
      username: seat.username,
      cards: seat.cards,
      handType: hand?.name ?? '',
      result: seat.userId === winner.userId ? ('win' as const) : ('lose' as const),
      netAmount: seat.userId === winner.userId ? room.pot - seat.currentBet : -seat.currentBet,
    }
  })

  room.status = 'settling'
  return {
    winnerId: winner.userId,
    winnerUsername: winner.username,
    winAmount: room.pot,
    players,
  }
}

// 重置房间到等待阶段（结算后）
export function resetToWaiting(room: GameRoom): void {
  // 庄家顺移
  room.dealerIndex = (room.dealerIndex + 1) % room.seats.length

  // 移除余额为0的玩家
  room.seats = room.seats.filter(s => s.balance > 0)
  room.seats.forEach((s, i) => {
    s.seatIndex = i
    s.status = 'idle'
    s.cards = []
    s.hasLooked = false
    s.currentBet = 0
  })

  room.status = 'waiting'
  room.pot = 0
  room.currentTurn = -1
  room.currentBet = room.config.minBet
  room.deck = []
}

// 获取房间公开信息（不含牌面）
export function getRoomPublicState(room: GameRoom) {
  return {
    roomId: room.roomId,
    type: room.config.type,
    label: room.config.label,
    status: room.status,
    pot: room.pot,
    currentTurn: room.currentTurn,
    currentBet: room.currentBet,
    dealerIndex: room.dealerIndex,
    round: room.round,
    seats: room.seats.map(s => ({
      seatIndex: s.seatIndex,
      userId: s.userId,
      username: s.username,
      avatar: s.avatar,
      balance: s.balance,
      status: s.status,
      hasLooked: s.hasLooked,
      currentBet: s.currentBet,
      isConnected: s.isConnected,
      // 牌面数据不在这里下发，由单独事件私发
    })),
  }
}
