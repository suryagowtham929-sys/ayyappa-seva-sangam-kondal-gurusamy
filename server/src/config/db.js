import mongoose from 'mongoose';

export const connectDB = async (mongoUri) => {
  const uri = mongoUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ayyappa_seva_sangam';
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
};
