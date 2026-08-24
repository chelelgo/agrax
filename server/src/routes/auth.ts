import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Profile } from "../entities/Profile.js";
import { Organization } from "../entities/Organization.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { UserRole } from "../entities/UserRole.js";
import { AppRole, OrgRole } from "../entities/enums.js";
import { generateToken, asyncHandler, AppError, AuthenticatedRequest } from "../middleware/index.js";

export const authRoutes = Router();

// Validation schemas
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1).max(100).optional(),
});

const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  phone: z.string().optional(),
  avatarUrl: z.string().url().optional(),
});

// Register
authRoutes.post(
  "/register",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = registerSchema.parse(req.body);

    // Check if user already exists
    const existingProfile = await AppDataSource.getRepository(Profile).findOne({
      where: { id: data.email },
    });

    if (existingProfile) {
      throw new AppError(409, "User already exists");
    }

    // Create organization slug
    const displayName = data.fullName || data.email.split("@")[0];
    const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36).slice(-8);

    // Create organization
    const orgRepo = AppDataSource.getRepository(Organization);
    const organization = orgRepo.create({
      name: `${displayName}'s Farm`,
      slug,
      createdBy: data.email,
    });
    await orgRepo.save(organization);

    // Create profile
    const profileRepo = AppDataSource.getRepository(Profile);
    const profile = profileRepo.create({
      id: data.email,
      fullName: data.fullName,
      activeOrganizationId: organization.id,
    });
    await profileRepo.save(profile);

    // Create organization member (owner)
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const member = memberRepo.create({
      organizationId: organization.id,
      userId: data.email,
      role: OrgRole.OWNER,
    });
    await memberRepo.save(member);

    // Create default user role
    const userRoleRepo = AppDataSource.getRepository(UserRole);
    const userRole = userRoleRepo.create({
      userId: data.email,
      role: AppRole.USER,
    });
    await userRoleRepo.save(userRole);

    const token = generateToken(data.email, data.email);

    res.status(201).json({
      user: {
        id: data.email,
        email: data.email,
        profile,
        organization,
      },
      token,
    });
  })
);

// Login
authRoutes.post(
  "/login",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = loginSchema.parse(req.body);

    // In a real app, you'd verify password with bcrypt
    // For now, we'll just check if user exists
    const profile = await AppDataSource.getRepository(Profile).findOne({
      where: { id: data.email },
      relations: ["activeOrganization"],
    });

    if (!profile) {
      throw new AppError(401, "Invalid credentials");
    }

    const token = generateToken(data.email, data.email);

    res.json({
      user: {
        id: data.email,
        email: data.email,
        profile,
      },
      token,
    });
  })
);

// Get current user
authRoutes.get(
  "/me",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    // This would typically use authMiddleware
    // For now returning a placeholder
    res.json({ message: "Use authenticated routes" });
  })
);

// Update profile
authRoutes.patch(
  "/profile",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = updateProfileSchema.parse(req.body);
    // Implementation would use authMiddleware
    res.json({ message: "Profile update endpoint" });
  })
);