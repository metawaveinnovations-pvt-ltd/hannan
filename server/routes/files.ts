import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import {
  AVATAR_UPLOAD_DIR,
  PORTAL_FILE_DIR,
  requireAuth,
  resolveSafeFilePath,
} from '../security.ts';

export const filesRouter = Router();

const ALLOWED_FILE_EXTS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.txt',
  '.zip',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

const ALLOWED_AVATAR_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max
  },
});

filesRouter.post(
  '/upload',
  requireAuth,
  upload.single('file'),
  (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file provided.' });
      return;
    }

    const kind = req.body?.kind === 'avatar' ? 'avatar' : 'file';
    const ext = path.extname(file.originalname || '').toLowerCase();

    if (kind === 'avatar') {
      if (!ALLOWED_AVATAR_EXTS.has(ext)) {
        res.status(400).json({
          error: 'Profile pictures must be PNG, JPG, JPEG, or WEBP images.',
        });
        return;
      }
      const storedName = `${crypto.randomUUID()}${ext}`;
      const targetPath = resolveSafeFilePath(AVATAR_UPLOAD_DIR, storedName);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid upload target.' });
        return;
      }
      fs.writeFileSync(targetPath, file.buffer);
      res.status(201).json({
        url: `/api/portal/files/avatar/${storedName}`,
        fileName: path.basename(file.originalname || storedName),
      });
      return;
    }

    if (!ALLOWED_FILE_EXTS.has(ext)) {
      res.status(400).json({
        error:
          'Unsupported file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, ZIP, PNG, JPG, WEBP.',
      });
      return;
    }

    const storedName = `${crypto.randomUUID()}${ext}`;
    const targetPath = resolveSafeFilePath(PORTAL_FILE_DIR, storedName);
    if (!targetPath) {
      res.status(400).json({ error: 'Invalid upload target.' });
      return;
    }
    fs.writeFileSync(targetPath, file.buffer);
    res.status(201).json({
      url: `/api/portal/files/download/${storedName}`,
      fileName: path.basename(file.originalname || storedName),
    });
  }
);

filesRouter.get('/download/:filename', requireAuth, (req, res) => {
  const rawName = String(req.params.filename || '');
  const resolved = resolveSafeFilePath(PORTAL_FILE_DIR, rawName);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Requested file not found.' });
    return;
  }

  const downloadLabel =
    typeof req.query.name === 'string' && req.query.name.trim()
      ? path.basename(req.query.name.trim())
      : rawName;

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.download(resolved, downloadLabel);
});

filesRouter.get('/avatar/:filename', (req, res) => {
  const rawName = String(req.params.filename || '');
  const ext = path.extname(rawName).toLowerCase();
  if (!ALLOWED_AVATAR_EXTS.has(ext)) {
    res.status(400).json({ error: 'Invalid image format.' });
    return;
  }
  const resolved = resolveSafeFilePath(AVATAR_UPLOAD_DIR, rawName);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Avatar not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});
