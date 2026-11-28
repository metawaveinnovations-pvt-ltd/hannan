import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { db, initDatabase } from './server/db.ts';
import { authRouter } from './server/routes/auth.ts';
import { filesRouter } from './server/routes/files.ts';
import { studentRouter } from './server/routes/student.ts';
import { teacherRouter } from './server/routes/teacher.ts';
import { adminRouter } from './server/routes/admin.ts';

const PORT = Number(process.env.PORT || 3000);
const distDir = path.resolve(process.cwd(), 'dist');
const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (hasBuiltDist &&
    process.env.DISABLE_HMR !== 'true' &&
    process.env.NODE_ENV !== 'development');

async function startServer() {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'idh-academy-portal' });
  });

  app.post('/api/contact', (req, res) => {
    const body = req.body ?? {};
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const interestedCourse =
      typeof body.interestedCourse === 'string' ? body.interestedCourse.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({ error: 'Please provide a valid full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const cleanedPhone = phone.replace(/[\s()-]/g, '');
    if (!/^\+?\d{10,15}$/.test(cleanedPhone)) {
      res.status(400).json({ error: 'Please provide a valid phone number.' });
      return;
    }
    if (!interestedCourse || interestedCourse.length > 120) {
      res.status(400).json({ error: 'Please select a course or inquiry topic.' });
      return;
    }
    if (message.length < 10 || message.length > 4000) {
      res.status(400).json({ error: 'Please enter a message between 10 and 4000 characters.' });
      return;
    }

    const result = db
      .prepare(`
        INSERT INTO contact_inquiries (full_name, email, phone, interested_course, subject, message)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(fullName, email, phone, interestedCourse, subject.slice(0, 200), message);

    res.status(201).json({
      ok: true,
      id: Number(result.lastInsertRowid),
    });
  });

  app.use('/api/portal/auth', authRouter);
  app.use('/api/portal/files', filesRouter);
  app.use('/api/portal/student', studentRouter);
  app.use('/api/portal/teacher', teacherRouter);
  app.use('/api/portal/admin', adminRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler returning structured JSON without stack traces
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'Uploaded file exceeds the 10 MB size limit.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    const message =
      err instanceof Error ? err.message : 'An unexpected server error occurred.';
    res.status(500).json({ error: message });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const templatePath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {

    app.get('/sitemap.xml', (_req, res) => {
      const sitemapPath = path.join(distDir, 'sitemap.xml');
      if (!fs.existsSync(sitemapPath)) {
        res.status(404).end();
        return;
      }
      res
        .status(200)
        .set({
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        })
        .sendFile(sitemapPath);
    });

    app.get('/robots.txt', (_req, res) => {
      const robotsPath = path.join(distDir, 'robots.txt');
      if (!fs.existsSync(robotsPath)) {
        res.status(404).end();
        return;
      }
      res
        .status(200)
        .set({
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        })
        .sendFile(robotsPath);
    });

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );

    app.get('*', (req, res) => {
      // Return 404 for missing static asset files rather than serving index.html
      if (
        req.path.startsWith('/assets/') ||
        /\.(js|css|map|png|jpe?g|webp|svg|ico|xml|txt|woff2?)$/i.test(req.path)
      ) {
        res.status(404).send('Not Found');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IDH Academy Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start IDH server:', err);
  process.exit(1);
});
