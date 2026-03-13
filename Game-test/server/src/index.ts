import 'dotenv/config'
import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import { connectDB } from './config/database'
import authRouter from './routes/auth'
import userRouter from './routes/user'
import roomRouter from './routes/room'
import adminRouter from './routes/admin'
import { setupSocketHandlers } from './socket/gameHandler'

const app = express()
const httpServer = createServer(app)

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    credentials: true,
  },
})

app.use(cors({ origin: CLIENT_URL, credentials: true }))
app.use(express.json())

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

app.use('/api/auth', authRouter)
app.use('/api/user', userRouter)
app.use('/api/rooms', roomRouter)
app.use('/api/admin', adminRouter)

setupSocketHandlers(io)

const PORT = parseInt(process.env.PORT || '3001')

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`🚀 服务已启动，端口: ${PORT}`)
  })
}).catch(err => {
  console.error('❌ 数据库连接失败:', err)
  process.exit(1)
})
