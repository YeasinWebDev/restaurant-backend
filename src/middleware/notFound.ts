import { Request, Response, NextFunction } from 'express';

/**
 * 404 Not Found middleware.
 * Catches requests to routes that don't exist.
 */
const notFound = (req: Request, res: Response, _next: NextFunction): void => {
  res.status(404).json({
    success: false,
    message: `🔍 Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export default notFound;