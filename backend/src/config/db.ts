import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);

  await mongoose.connect(env.MONGODB_URI, {
    autoIndex: env.NODE_ENV !== 'production',
  });

  console.log('✅ MongoDB Atlas connected');
}

export async function disconnectDB(): Promise<void> {
  await mongoose.connection.close();
  console.log('🔌 MongoDB connection closed');
}

export function getDbStatus(): 'connected' | 'disconnected' | 'connecting' | 'disconnecting' {
  const states: Record<number, 'disconnected' | 'connected' | 'connecting' | 'disconnecting'> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'disconnected';
}
