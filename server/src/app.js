import express from "express";
import cors from "cors";
import dashboardRoutes from "./routes/dashboard.js";
import errorHandler from "./middleware/errorHandler.js";
import incidentRoutes from "./routes/incidents.js";
import releaseRoutes from "./routes/releases.js";

const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
  }),
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/releases", releaseRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use(errorHandler);

export default app;