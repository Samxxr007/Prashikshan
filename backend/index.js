import "dotenv/config";
import "./src/config/env.js";
import { onRequest } from "firebase-functions/v2/https";
import app from "./src/app.js";

export const api = onRequest(
  {
    timeoutSeconds: 300,
    memory: "512MiB",
    maxInstances: 10,
  },
  app
);
