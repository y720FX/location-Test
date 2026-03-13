import { create } from 'zustand'

export interface CardData {
  suit: 'S' | 'H' | 'D' | 'C'
  rank: string
  code: string
}

export interface SeatData {
  seatIndex: number
  userId: string
  username: string
  avatar: string
  balance: number
  status: string
  hasLooked: boolean
  currentBet: number
  isConnected: boolean
}

export interface RoomState {
  roomId: string
  type: number
  label: string
  status: string
  pot: number
  currentTurn: number
  currentBet: number
  dealerIndex: number
  round: number
  seats: SeatData[]
}

export interface ChatMessage {
  userId: string
  username: string
  message: string
  time: number
}

export interface PlayerResult {
  userId: string
  username: string
  cards: CardData[]
  handType: string
  result: 'win' | 'lose'
  netAmount: number
}

export interface GameResult {
  winnerId: string
  winnerUsername: string
  winAmount: number
  players: PlayerResult[]
}

interface GameStore {
  room: RoomState | null
  myCards: CardData[]
  myTurn: boolean
  turnTimeout: number
  chatMessages: ChatMessage[]
  gameResult: GameResult | null
  setRoom: (room: RoomState) => void
  setMyCards: (cards: CardData[]) => void
  setMyTurn: (is: boolean, timeout?: number) => void
  addChat: (msg: ChatMessage) => void
  setGameResult: (result: GameResult | null) => void
  reset: () => void
}

export const useGameStore = create<GameStore>(set => ({
  room: null,
  myCards: [],
  myTurn: false,
  turnTimeout: 30,
  chatMessages: [],
  gameResult: null,

  setRoom: room => set({ room }),
  setMyCards: myCards => set({ myCards }),
  setMyTurn: (myTurn, turnTimeout = 30) => set({ myTurn, turnTimeout }),
  addChat: msg => set(s => ({ chatMessages: [...s.chatMessages.slice(-50), msg] })),
  setGameResult: gameResult => set({ gameResult }),
  reset: () => set({ room: null, myCards: [], myTurn: false, chatMessages: [], gameResult: null }),
}))
