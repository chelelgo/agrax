import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AppDataSource } from "../config/data-source.js";
import { Profile } from "../entities/Profile.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { UserRole } from "../entities/UserRole.js";
import { AppRole, OrgRole } from "../entities/enums.js";

export interface JwtPayload {
  userId: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    profile?: Profile;
    activeOrganizationId?: string;
    platformRoles: AppRole[];
    orgRoles: Map<string, OrgRole>;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || "default-secret-change-me";

export function generateToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  } as jwt.SignOptions);
}

export function verifyToken(token: string): { userId: string; email: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
  } catch {
    return null;
  }
}

export async function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.substring(7);
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ error: "Invalid token" });
  }

  // Fetch user profile and roles
  const profileRepo = AppDataSource.getRepository(Profile);
  const memberRepo = AppDataSource.getRepository(OrganizationMember);
  const userRoleRepo = AppDataSource.getRepository(UserRole);

  const [profile, members, userRoles] = await Promise.all([
    profileRepo.findOne({ where: { id: decoded.userId } }),
    memberRepo.find({ where: { userId: decoded.userId } }),
    userRoleRepo.find({ where: { userId: decoded.userId } }),
  ]);

  const orgRoles = new Map<string, OrgRole>();
  members.forEach((m) => orgRoles.set(m.organizationId, m.role));

  req.user = {
    id: decoded.userId,
    email: decoded.email,
    profile: profile || undefined,
    activeOrganizationId: profile?.activeOrganizationId || undefined,
    platformRoles: userRoles.map((r) => r.role),
    orgRoles,
  };

  next();
}

export function requirePlatformRole(...roles: AppRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    if (!roles.some((r) => req.user!.platformRoles.includes(r))) {
      return res.status(403).json({ error: "Insufficient platform permissions" });
    }
    next();
  };
}

export function requireOrgRole(orgId: string, ...roles: OrgRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const userOrgRole = req.user.orgRoles.get(orgId);
    if (!userOrgRole || !roles.includes(userOrgRole)) {
      return res.status(403).json({ error: "Insufficient organization permissions" });
    }
    next();
  };
}

export function requireOrgRoleFromParam(paramName = "organizationId", ...roles: OrgRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const orgId = req.params[paramName] || req.body[paramName] || req.query[paramName];
    if (!orgId) {
      return res.status(400).json({ error: "Organization ID required" });
    }
    return requireOrgRole(orgId as string, ...roles)(req, res, next);
  };
}
