import mongoose, { Schema, Document } from 'mongoose'

export interface IRoomConfig extends Document {
  type: number
  label: string
  minBuyIn: number
  maxBuyIn: number
  minBet: number
  maxRaise: number
  maxPlayers: number
  isEnabled: boolean
}

const RoomConfigSchema = new Schema<IRoomConfig>(
  {
    type: { type: Number, required: true, unique: true },
    label: { type: String, required: true },
    minBuyIn: { type: Number, required: true },
    maxBuyIn: { type: Number, required: true },
    minBet: { type: Number, required: true },
    maxRaise: { type: Number, required: true },
    maxPlayers: { type: Number, default: 6 },
    isEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
)

export const RoomConfig = mongoose.model<IRoomConfig>('RoomConfig', RoomConfigSchema)
