import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { env } from './config/env.js';
import { apiRateLimiter, corsMiddleware, helmetMiddleware } from './middleware/security.js';
import { createApiRouter } from './routes/apiRoutes.js';
import { DialectStoreService } from './services/DialectStoreService.js';
import {
  BatticaloaDialectAdapterService,
  SpeechRecognitionService,
  TextToSpeechService,
  TranslationService,
  VoiceActivityDetectionService,
} from './services/EdithServices.js';
import { InterpretationPipeline } from './services/InterpretationPipeline.js';
import { SessionService } from './services/SessionService.js';
import { logger } from './utils/logger.js';
import { attachWebSocketServer } from './websocket/wsServer.js';

export function createEdithApp() {
  const app = express();
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', apiRateLimiter);

  const store = new DialectStoreService();
  const vad = new VoiceActivityDetectionService();
  const stt = new SpeechRecognitionService();
  const translation = new TranslationService();
  const dialect = new BatticaloaDialectAdapterService(store);
  const tts = new TextToSpeechService();
  const sessions = new SessionService();
  const pipeline = new InterpretationPipeline(vad, stt, translation, dialect, tts, sessions);

  app.use(
    '/api',
    createApiRouter({
      stt,
      translation,
      dialect,
      tts,
      store,
      pipeline,
    })
  );

  // In production, serve built React static bundle if present
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const webDistDir = path.resolve(__dirname, '../../web/dist');
  if (env.NODE_ENV === 'production' && fs.existsSync(webDistDir)) {
    app.use(express.static(webDistDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(webDistDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    logger.error('Unhandled API error', { message });
    res.status(500).json({ error: 'Internal server error' });
  });

  const isMockMode = () =>
    env.EDITH_MOCK_MODE &&
    (!stt.isLiveConfigured() ||
      !translation.isLiveConfigured() ||
      !dialect.isLiveConfigured() ||
      !tts.isLiveConfigured());

  const httpServer = http.createServer(app);
  attachWebSocketServer(httpServer, { sessions, pipeline, isMockMode });

  return { app, httpServer, sessions, pipeline };
}

if (process.env.NODE_ENV !== 'test') {
  const { httpServer } = createEdithApp();
  httpServer.listen(env.PORT, env.HOST, () => {
    logger.info(`EDITH server listening on http://${env.HOST}:${env.PORT}`);
  });
}
