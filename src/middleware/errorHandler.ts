import { Request, Response, NextFunction } from 'express';

/**
 * Custom API error class with status code support.
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

/**
 * Global error handler middleware.
 * Catches all errors thrown in the application and returns a consistent JSON response.
 */
const errorHandler = (
  err: Error | ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  // Default to 500 Internal Server Error
  let statusCode = 500;
  let message = 'Internal Server Error';

  // If it's our custom ApiError, use its status and message
  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof SyntaxError && 'body' in err) {
    // Handle JSON parse errors
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // Log the error in development
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[ERROR] ${statusCode} - ${message}`);
    if (process.env.NODE_ENV === 'development') {
      console.error(err.stack);
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export default errorHandler;