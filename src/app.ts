import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import notFound from './middleware/notFound';
import errorHandler from './middleware/errorHandler';
import userRoutes from './module/user/user.routes';

dotenv.config();

const app = express();

// ── Security & Parsing Middleware ──────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Logging ───────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: '🍽️  Restaurant API is running!',
    version: '1.0.0',
    docs: '/api/v1',
  });
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/v1/user', userRoutes);

// ── Error Handling ────────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;