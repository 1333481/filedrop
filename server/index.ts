import express from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { error } from "node:console";
import cors from "cors";

const UPLOAD_DIR = "uploads"
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

fs.mkdirSync(UPLOAD_DIR, {recursive: true});
const app = express();
app.use(cors())
app.set("trust proxy", 1);

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, randomUUID() + path.extname(file.originalname)),
  }),
  limits: {fileSize: 1024 * 1024 * 1024}
});

app.use("/files", express.static(UPLOAD_DIR, {
  setHeaders: (res) => res.setHeader("Content-Disposition", "attachment"),
}));

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({error: "no file"});
    return;
  }
  res.json({
    ok: true,
    url: `${req.protocol}://${req.get("host")}/files/${req.file.filename}`,
  });
});

function cleanup() {
  const cutoff = Date.now() - MAX_AGE_MS;
  for (const name of fs.readdirSync(UPLOAD_DIR)) {
    const p = path.join(UPLOAD_DIR, name);
    try {
      if (fs.statSync(p).mtimeMs < cutoff) fs.unlinkSync(p);
    } catch {}
  }
}
cleanup();
setInterval(cleanup, 60 * 60 * 1000);

app.listen(3001, () => console.log("Listening on 3001"))