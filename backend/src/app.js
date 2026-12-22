import express from "express";
import helmet from "helmet";
import cors from "cors";

import { corsOptions } from "./config/cors.js";
import { apiLimiter } from "./config/rateLimit.js";
import { errorHandler } from "./middleware/errorHandler.js";

import authRoutes from "./routes/authRoutes.js";
import studentProfileRoutes from "./routes/studentProfileRoutes.js";
import studentResumeRoutes from "./routes/studentResumeRoutes.js";
import industryProfileRoutes from "./routes/industryProfileRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import opportunityRoutes from "./routes/opportunityRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import savedOpportunityRoutes from "./routes/savedOpportunityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import recommendRoutes from "./routes/recommendRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: "256kb" }));

app.get("/", (_req, res) => {
  res.status(200).json({ status: "ok", service: "prashikshan-api" });
});

app.get("/api", (_req, res) => {
  res.status(200).json({ status: "ok", version: "v2" });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api", apiLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/student", studentProfileRoutes);
app.use("/api/students", studentResumeRoutes);
app.use("/api/industry", industryProfileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/opportunities", opportunityRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/saved-opportunities", savedOpportunityRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/recommend", recommendRoutes);
app.use("/api/recommendations", recommendRoutes);
app.use("/api/ai", aiRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
      path: req.originalUrl,
    },
  });
});

app.use(errorHandler);

export default app;
