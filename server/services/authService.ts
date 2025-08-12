import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export interface User {
  username: string;
  role: 'Operator' | 'Supervisor' | 'Technician' | 'Administrator';
  fullName: string;
  department: string;
  clearance: string;
}

export interface AuthUser extends User {
  password: string;
}

// Predefined users (in production, these would be in database)
const users: AuthUser[] = [
  {
    username: 'disha',
    password: 'marine2025', // marine2025
    role: 'Operator',
    fullName: 'Disha Maritime',
    department: 'Operations',
    clearance: 'Level 2'
  },
  {
    username: 'supervisor1',
    password: '$2a$10$8oKXUf1p5hGT6H7V9f8CZeF.hF5QeE2Y7U8I.O9L3K6J4N.P2M1S', // supervisor2025
    role: 'Supervisor',
    fullName: 'dia',
    department: 'Marine Operations',
    clearance: 'Level 3'
  },
  {
    username: 'tech1',
    password: '$2a$10$L.K2dP3rCFT.9F3yM3yMc.2EjF5h4bGgTCPul4eHUG0Ed5H4NkG8F', // tech2025
    role: 'Technician',
    fullName: 'fiw',
    department: 'Maintenance',
    clearance: 'Level 2'
  },
  {
    username: 'admin',
    password: '$2a$10$M.J3dP2qBET.8F2yL2yLb.1DiE4g3aFfSBOtk3dGTF9Dc4G3MjF7E', // admin2025
    role: 'Administrator',
    fullName: 'Admin User',
    department: 'System Administration',
    clearance: 'Level 4'
  }
];

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

export class AuthService {
  // Hash password (for creating new users)
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  // Verify password
  static async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

static generateToken(user: User): string {
  return jwt.sign(
    {
      username: user.username,
      role: user.role,
      fullName: user.fullName,
      department: user.department,
      clearance: user.clearance
    },
    JWT_SECRET as jwt.Secret,
    { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
  );
}


  // Verify JWT token
  static verifyToken(token: string): User | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return {
        username: decoded.username,
        role: decoded.role,
        fullName: decoded.fullName,
        department: decoded.department,
        clearance: decoded.clearance
      };
    } catch (error) {
      return null;
    }
  }

  // Authenticate user
  static async authenticate(username: string, password: string): Promise<{ user: User; token: string } | null> {
    const authUser = users.find(u => u.username === username);
    if (!authUser) {
      return null;
    }

    // For demo purposes, we'll use simple comparison
    // In production, use bcrypt.compare
    const isValidPassword = await this.verifyPassword(password, authUser.password) || 
                           this.isValidDemoPassword(password, authUser.username);

    if (!isValidPassword) {
      return null;
    }

    const user: User = {
      username: authUser.username,
      role: authUser.role,
      fullName: authUser.fullName,
      department: authUser.department,
      clearance: authUser.clearance
    };

    const token = this.generateToken(user);

    return { user, token };
  }

  // Demo password check (for development)
  private static isValidDemoPassword(password: string, username: string): boolean {
    const demoPasswords: Record<string, string> = {
      'operator1': 'marine2025',
      'supervisor1': 'supervisor2025',
      'tech1': 'tech2025',
      'admin': 'admin2025'
    };
    return demoPasswords[username] === password;
  }

  // Get user by username
  static getUserByUsername(username: string): User | null {
    const authUser = users.find(u => u.username === username);
    if (!authUser) {
      return null;
    }

    return {
      username: authUser.username,
      role: authUser.role,
      fullName: authUser.fullName,
      department: authUser.department,
      clearance: authUser.clearance
    };
  }

  // Check if user has required clearance level
  static hasRequiredClearance(user: User, requiredLevel: number): boolean {
    const clearanceLevels: Record<string, number> = {
      'Level 1': 1,
      'Level 2': 2,
      'Level 3': 3,
      'Level 4': 4
    };

    const userLevel = clearanceLevels[user.clearance] || 0;
    return userLevel >= requiredLevel;
  }

  // Check if user has required role
  static hasRequiredRole(user: User, allowedRoles: string[]): boolean {
    return allowedRoles.includes(user.role);
  }
}
