import { useState, useRef, useEffect } from 'react'
import { ChatMessage } from '../store/gameStore'

interface ChatBoxProps {
  messages: ChatMessage[]
  onSend: (msg: string) => void
}

const QUICK_EMOJIS = ['👍', '😄', '😤', '🃏', '💰', '🎉']

export default function ChatBox({ messages, onSend }: ChatBoxProps) {
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = () => {
    if (!input.trim()) return
    onSend(input.trim())
    setInput('')
  }

  return (
    <div className="panel flex flex-col h-40">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-gold/20">
        <span className="text-gold/60 text-xs">聊天</span>
        <button onClick={() => setOpen(!open)} className="text-gold/40 text-xs hover:text-gold/70">
          {open ? '收起' : '展开'}
        </button>
      </div>

      {open && (
        <>
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
            {messages.map((m, i) => (
              <div key={i} className="text-xs">
                <span className="text-gold/60">{m.username}：</span>
                <span className="text-white/80">{m.message}</span>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="px-2 pb-2 flex gap-1">
            {QUICK_EMOJIS.map(e => (
              <button key={e} onClick={() => onSend(e)} className="text-sm hover:scale-125 transition-transform">
                {e}
              </button>
            ))}
          </div>
          <div className="px-2 pb-2 flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="说点什么..."
              maxLength={50}
              className="flex-1 bg-black/40 border border-gold/20 rounded px-2 py-1 text-white text-xs focus:outline-none focus:border-gold/50"
            />
            <button onClick={send} className="btn-gold py-1 px-3 text-xs">发送</button>
          </div>
        </>
      )}
    </div>
  )
}
