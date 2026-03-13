import mongoose, { Schema, Document } from 'mongoose'
import bcrypt from 'bcryptjs'

export interface IUser extends Document {
  username: string
  password: string
  role: 'player' | 'admin'
  balance: number
  avatar: string
  totalWin: number
  totalLose: number
  isActive: boolean
  createdAt: Date
  comparePassword(plain: string): Promise<boolean>
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['player', 'admin'], default: 'player' },
    balance: { type: Number, default: 0 },
    avatar: { type: String, default: '' },
    totalWin: { type: Number, default: 0 },
    totalLose: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

// 保存前自动加密密码
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 10)
  next()
})

UserSchema.methods.comparePassword = function (plain: string) {
  return bcrypt.compare(plain, this.password)
}

export const User = mongoose.model<IUser>('User', UserSchema)
