import "dotenv/config";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
import app from "./app.js";

const server = app.listen(env.PORT, () => {
  logger.info("Prashikshan API server started", {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
  });
});

export default server;
