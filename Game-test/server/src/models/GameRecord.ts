import mongoose, { Schema, Document } from 'mongoose'

export interface IPlayerResult {
  userId: string
  username: string
  result: 'win' | 'lose' | 'draw'
  amount: number       // 正数=赢，负数=输
  hand: string[]       // 手牌（花色+点数，如 'SA' = 黑桃A）
  handType: string     // 牌型名称
}

export interface IGameRecord extends Document {
  roomId: string
  roomType: number     // 1 / 2 / 5
  pot: number          // 底池总额
  players: IPlayerResult[]
  endAt: Date
}

const GameRecordSchema = new Schema<IGameRecord>(
  {
    roomId: { type: String, required: true },
    roomType: { type: Number, required: true },
    pot: { type: Number, required: true },
    players: [
      {
        userId: String,
        username: String,
        result: { type: String, enum: ['win', 'lose', 'draw'] },
        amount: Number,
        hand: [String],
        handType: String,
      },
    ],
    endAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
)

export const GameRecord = mongoose.model<IGameRecord>('GameRecord', GameRecordSchema)
