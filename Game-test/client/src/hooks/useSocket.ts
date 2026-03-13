import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuthStore } from '../store/authStore'
import { useGameStore } from '../store/gameStore'

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001'

let socketInstance: Socket | null = null

export function useSocket() {
  const token = useAuthStore(s => s.token)
  const socketRef = useRef<Socket | null>(null)
  const { setRoom, setMyCards, setMyTurn, addChat, setGameResult } = useGameStore()

  useEffect(() => {
    if (!token) return

    if (!socketInstance) {
      socketInstance = io(SERVER_URL, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
      })
    }

    socketRef.current = socketInstance
    const socket = socketInstance

    socket.on('room_state', setRoom)
    socket.on('deal_cards', ({ cards }: { cards: any[] }) => setMyCards(cards))
    socket.on('your_turn', ({ userId, timeout }: { userId: string; timeout: number }) => {
      const myId = useAuthStore.getState().user?.id
      setMyTurn(userId === myId, timeout)
    })
    socket.on('player_action', () => {
      setMyTurn(false)
    })
    socket.on('game_result', (result: any) => {
      setGameResult(result)
      // 4秒后清除结算弹窗
      setTimeout(() => setGameResult(null), 4500)
    })
    socket.on('chat_message', addChat)
    socket.on('game_start', () => {
      setMyCards([])
      setMyTurn(false)
    })

    return () => {
      socket.off('room_state', setRoom)
      socket.off('deal_cards')
      socket.off('your_turn')
      socket.off('player_action')
      socket.off('game_result')
      socket.off('chat_message', addChat)
      socket.off('game_start')
    }
  }, [token])

  const emit = useCallback((event: string, data?: any) => {
    socketRef.current?.emit(event, data)
  }, [])

  return { socket: socketRef.current, emit }
}

export function disconnectSocket() {
  socketInstance?.disconnect()
  socketInstance = null
}
