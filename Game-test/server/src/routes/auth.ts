import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { User } from '../models/User'
import { RoomConfig } from '../models/RoomConfig'
import { DEFAULT_ROOM_CONFIGS } from '../config/gameConfig'

const router = Router()

// 初始化场次配置（第一次运行时写入默认值）
async function initRoomConfigs() {
  const count = await RoomConfig.countDocuments()
  if (count === 0) {
    await RoomConfig.insertMany(DEFAULT_ROOM_CONFIGS)
    console.log('✅ 默认场次配置已初始化')
  }
}
initRoomConfigs()

// POST /api/auth/register  — 用户自主注册
router.post('/register', async (req: Request, res: Response) => {
  const { username, password } = req.body
  if (!username || !password) {
    res.status(400).json({ message: '用户名和密码不能为空' })
    return
  }
  if (username.length < 2 || username.length > 16) {
    res.status(400).json({ message: '用户名长度须在 2~16 个字符之间' })
    return
  }
  if (password.length < 6) {
    res.status(400).json({ message: '密码至少 6 位' })
    return
  }

  const exists = await User.findOne({ username })
  if (exists) {
    res.status(409).json({ message: '用户名已被注册' })
    return
  }

  const user = new User({ username, password, balance: 0 })
  await user.save()

  const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '7d' })
  res.status(201).json({
    token,
    user: { id: user._id, username: user.username, role: user.role, balance: user.balance, avatar: user.avatar },
  })
})

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body
  if (!username || !password) {
    res.status(400).json({ message: '用户名和密码不能为空' })
    return
  }

  const user = await User.findOne({ username })
  if (!user) {
    res.status(401).json({ message: '用户名或密码错误' })
    return
  }
  if (!user.isActive) {
    res.status(403).json({ message: '账号已被禁用，请联系管理员' })
    return
  }

  const ok = await user.comparePassword(password)
  if (!ok) {
    res.status(401).json({ message: '用户名或密码错误' })
    return
  }

  const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '7d' })
  res.json({
    token,
    user: { id: user._id, username: user.username, role: user.role, balance: user.balance, avatar: user.avatar },
  })
})

export default router
