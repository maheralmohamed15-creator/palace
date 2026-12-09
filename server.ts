import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import {
  deleteImageKitAsset,
  generateImageKitAuthParams,
  getImageKitServerEnv,
  isValidImageKitFileId,
  verifyMediaAuthorizedStaff,
} from './server/imagekit.ts';

const PORT = Number(process.env.PORT || 3000);
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && fs.existsSync(path.join(DIST_DIR, 'index.html')));

export function createApiRouter() {
  const router = express.Router();

  router.use(express.json({ limit: '64kb' }));

  // Lightweight readiness indicator (exposes booleans only, never private keys)
  router.get('/media/imagekit-status', (_req, res) => {
    const ik = getImageKitServerEnv();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: ik.isConfigured,
      hasPrivateKey: Boolean(ik.privateKey),
      hasPublicKey: Boolean(ik.publicKey),
      hasUrlEndpoint: Boolean(ik.urlEndpoint),
    });
  });

  // Protected: generates short-lived HMAC-SHA1 upload signature for authorized staff only
  router.get('/media/imagekit-auth', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    try {
      const auth = await verifyMediaAuthorizedStaff(req.headers.authorization);
      if (!auth.ok) {
        res.status(auth.status).json({ error: auth.error });
        return;
      }

      const ik = getImageKitServerEnv();
      if (!ik.isConfigured) {
        res.status(503).json({ error: 'ImageKit is not configured on the server.' });
        return;
      }

      const params = generateImageKitAuthParams(ik.privateKey);
      res.json({
        token: params.token,
        expire: params.expire,
        signature: params.signature,
        publicKey: ik.publicKey,
        urlEndpoint: ik.urlEndpoint,
      });
    } catch {
      res.status(500).json({ error: 'Failed to generate ImageKit upload authentication.' });
    }
  });

  // Protected: deletes an uploaded ImageKit asset using server-side private key
  router.post('/media/imagekit-delete', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    try {
      const auth = await verifyMediaAuthorizedStaff(req.headers.authorization);
      if (!auth.ok) {
        res.status(auth.status).json({ error: auth.error });
        return;
      }

      const body = req.body as { fileId?: unknown } | undefined;
      const fileId = body?.fileId;

      if (!isValidImageKitFileId(fileId)) {
        res.status(400).json({ error: 'Invalid ImageKit fileId.' });
        return;
      }

      const ik = getImageKitServerEnv();
      if (!ik.privateKey) {
        res.status(503).json({ error: 'ImageKit private key is not configured on the server.' });
        return;
      }

      const result = await deleteImageKitAsset(fileId, ik.privateKey);
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Failed to delete asset from ImageKit.' });
    }
  });

  router.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return router;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use('/api', createApiRouter());

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        immutable: true,
        maxAge: '1y',
      }),
    );
    app.use(express.static(distDir, { index: false }));

    const indexHtmlPath = path.join(distDir, 'index.html');
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(indexHtmlPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hotel Palace server listening on http://0.0.0.0:${PORT}`);
  });
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(process.cwd(), 'server.ts');

if (isDirectExecution) {
  void startServer();
}
