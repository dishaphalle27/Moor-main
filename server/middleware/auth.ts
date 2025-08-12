import { Request, Response, NextFunction } from 'express';
import { AuthService, User } from '../services/authService';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

// Authentication middleware
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const user = AuthService.verifyToken(token);
  if (!user) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }

  req.user = user;
  next();
}

// Authorization middleware - check clearance level
export function requireClearance(level: number) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!AuthService.hasRequiredClearance(req.user, level)) {
      return res.status(403).json({ error: 'Insufficient clearance level' });
    }

    next();
  };
}

// Authorization middleware - check role
export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!AuthService.hasRequiredRole(req.user, allowedRoles)) {
      return res.status(403).json({ error: 'Insufficient role permissions' });
    }

    next();
  };
}

// Optional authentication - don't fail if no token
export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    const user = AuthService.verifyToken(token);
    if (user) {
      req.user = user;
    }
  }

  next();
}
