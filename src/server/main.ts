import { createServer as createHttpServer } from "node:http";

import cors from "cors";
import express from "express";
// part:client
import { createServer as createViteServer } from "vite";
// /part:client

import { logger } from "./logger.ts";
import { requestLogger } from "./middlewares/requestLogger.ts";

async function main(
  port = process.env.PORT ?? "5173",
  hostname = process.env.HOSTNAME ?? "",
  // part:client
  production = process.env.NODE_ENV === "production",
  // /part:client
  corsOrigins = process.env.CORS_ORIGINS?.split(",") ?? false,
) {
  const app = express();
  const server = createHttpServer(app);

  app.use(requestLogger);
  app.use(cors({ origin: corsOrigins }));

  app.get("/setup", (_, response) => {
    response.json({
      projectName: "{{title}}",
    });
  });

  // part:client
  if (production) {
    app.use(express.static("public"));
  } else {
    const vite = await createViteServer({
      appType: "spa",
      server: {
        hmr: { server },
        middlewareMode: true,
      },
    });
    app.use(vite.middlewares);
    logger.info("Serving the application with hot module reload");
  }
  // /part:client

  server.listen(+port, hostname);
  logger.info(`Server listening on http://${hostname || "localhost"}:${port}`);
}

main();
