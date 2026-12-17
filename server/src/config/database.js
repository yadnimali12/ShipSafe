const mongoose = require("mongoose");

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.startsWith("<")) {
    throw new Error("Set MONGODB_URI before connecting to MongoDB.");
  }

  return mongoose.connect(uri);
}

module.exports = connectDatabase;
