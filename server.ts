import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { UPLOADS_DIR } from "./src/server/config/paths.js";
import { cloudLog } from "./src/server/utils/logger.js";
import { getGcsClient, gcsBucketName } from "./src/server/config/gcp.js";
import apiRoutes from "./src/server/routes/index.js";
import eventarcRoutes from "./src/server/routes/eventarcRoutes.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".mov":
      return "video/quicktime";
    default:
      return "application/octet-stream";
  }
}

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Basic Security Headers Middleware & Cross-Origin Isolation for WebAssembly / ffmpeg.wasm
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
  next();
});

// HTTP Request Cloud Logging Middleware
app.use((req, res, next) => {
  const start = Date.now();
  const reqId = `REQ-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  req.headers["x-request-id"] = reqId;

  res.on("finish", () => {
    const durationMs = Date.now() - start;
    const severity = res.statusCode >= 500 ? "ERROR" : res.statusCode >= 400 ? "WARNING" : "INFO";
    cloudLog(
      severity,
      `HTTP ${req.method} ${req.originalUrl || req.url} -> ${res.statusCode} (${durationMs}ms)`,
      {
        requestId: reqId,
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        durationMs,
        ip: req.ip
      },
      req
    );
  });
  next();
});

// Serve uploaded files statically from local disk, or fallback to streaming from GCS bucket
app.use("/uploads", express.static(UPLOADS_DIR));
app.get("/uploads/:filename", async (req, res) => {
  const rawFilename = req.params.filename;
  const filename = decodeURIComponent(rawFilename);
  const localFilePath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(localFilePath)) {
    return res.sendFile(localFilePath);
  }

  const gcs = getGcsClient();
  const bucketName = gcsBucketName || process.env.GCS_BUCKET_NAME || "";
  if (gcs && bucketName) {
    try {
      const bucket = gcs.bucket(bucketName);
      const candidates = [
        `auditoria_pdv/${filename}`,
        filename,
        `auditoria_pdv/${filename.replace(/\s+/g, "_")}`,
      ];

      for (const candidate of candidates) {
        const file = bucket.file(candidate);
        const [exists] = await file.exists();
        if (exists) {
          const mimeType = getMimeType(filename);
          res.setHeader("Content-Type", mimeType);
          res.setHeader("Cache-Control", "public, max-age=86400");
          return file.createReadStream().pipe(res);
        }
      }
    } catch (err) {
      console.warn(`[GCS STREAM] Falha ao ler ${filename} do GCS:`, err);
    }
  }

  return res.status(404).json({ error: "Arquivo de mídia não encontrado." });
});

// Mount Eventarc Trigger Receiver (Root POST and /api/events)
app.post("/", eventarcRoutes);
app.use("/api/events", eventarcRoutes);

// Mount Modular API Routes
app.use("/api", apiRoutes);

// Global Error Handler
app.use((err: Error & { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[SERVER ERROR]:", err);
  res.status(err.status || 500).json({
    error: err.message || "Erro interno do servidor.",
    details: process.env.NODE_ENV === "development" ? err.stack : undefined
  });
});

// Start Vite Dev Server or Production Static Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🛡️ Asset Guard Server rodando em http://0.0.0.0:${PORT}`);
    console.log(`   Modo: ${process.env.NODE_ENV || "development"}`);
    console.log(`   Arquitetura Backend: Módulos TypeScript em /src/server/\n`);
  });
}

startServer().catch((err) => {
  console.error("Falha ao iniciar o servidor Asset Guard:", err);
  process.exit(1);
});
