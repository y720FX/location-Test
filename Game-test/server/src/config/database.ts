import mongoose from 'mongoose'

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI 环境变量未设置')

  await mongoose.connect(uri)
  console.log('✅ MongoDB 连接成功')
}
