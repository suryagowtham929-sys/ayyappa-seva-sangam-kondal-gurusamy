import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import tripsRouter from './routes/trips.js';
import membersRouter from './routes/members.js';
import paymentsRouter from './routes/payments.js';
import expensesRouter from './routes/expenses.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { isAdminAuthEnabled } from './middleware/requireAdmin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-admin-key'],
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const sendHealth = (_req, res) => {
    res.json({
      status: 'ok',
      appName: 'AYYAPPA SEVA SANGAM KONDAL GURUSAMY',
      dbConnected: mongoose.connection.readyState === 1,
      adminProtected: isAdminAuthEnabled(),
    });
  };

  app.get('/api/health', sendHealth);
  app.get('/health', sendHealth);

  app.use('/api/trips', tripsRouter);
  app.use('/api/members', membersRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/expenses', expensesRouter);

  const distIndexPath = path.join(clientDistDir, 'index.html');
  if (fs.existsSync(distIndexPath)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(distIndexPath);
    });
  } else {
    app.get('/', sendHealth);
  }

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
