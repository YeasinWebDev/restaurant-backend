import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from './errorHandler';

/**
 * Extended Express Request with authenticated user payload.
 */
export interface AuthRequest extends Request {
  user?: { id: string; email: string; role: string };
}

interface JwtPayload {
  id: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * Authentication middleware factory.
 * If `allowedRoles` is provided, it also checks the user's role.
 *
 * Usage:
 *   router.get('/path', auth(), handler);           // any authenticated user
 *   router.get('/admin', auth(['ADMIN']), handler);  // admin only
 */
const auth = (allowedRoles?: string[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. No token provided.');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new ApiError(401, 'Authentication required. Token is missing.');
    }

    try {
      const secret = process.env.JWT_SECRET;
      if (!secret) {
        throw new Error('JWT_SECRET is not defined in environment variables.');
      }

      const decoded = jwt.verify(token, secret) as JwtPayload;

      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
      };

      // Role check
      if (allowedRoles && allowedRoles.length > 0) {
        if (!allowedRoles.includes(req.user.role)) {
          throw new ApiError(403, 'Access denied. Insufficient permissions.');
        }
      }

      next();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, 'Token has expired. Please login again.');
      }

      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(401, 'Invalid token. Authentication failed.');
      }

      throw new ApiError(500, 'Authentication server error.');
    }
  };
};

export default auth;
