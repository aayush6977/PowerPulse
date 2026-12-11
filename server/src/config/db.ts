import mongoose from 'mongoose';

let pendingConnection: Promise<typeof mongoose> | null = null;

export async function connectDatabase(uri: string): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!pendingConnection) {
    mongoose.set('strictQuery', true);
    pendingConnection = mongoose.connect(uri).catch((err) => {
      pendingConnection = null;
      throw err;
    });
  }

  await pendingConnection;
}

export async function disconnectDatabase(): Promise<void> {
  pendingConnection = null;
  await mongoose.disconnect();
}
