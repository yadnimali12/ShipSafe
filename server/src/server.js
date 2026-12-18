import "dotenv/config";
import app from "./app.js";
import connectDatabase from "./config/database.js";

const port = process.env.PORT || 5000;

try {
  await connectDatabase();
  app.listen(port, () => {
    console.log(`ShipSafe API listening on port ${port}`);
  });
} catch (error) {
  console.error("Failed to connect to MongoDB:", error.message);
  process.exitCode = 1;
}
