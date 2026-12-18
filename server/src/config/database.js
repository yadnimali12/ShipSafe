import mongoose from "mongoose";

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes("<") || uri.includes(">")) {
    throw new Error("Set MONGODB_URI to a valid MongoDB Atlas connection string.");
  }

  return mongoose.connect(uri);
}

export default connectDatabase;
