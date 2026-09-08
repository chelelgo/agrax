import { Router, Response } from "express";
import { z } from "zod";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { AppDataSource } from "../config/data-source.js";
import { Profile } from "../entities/Profile.js";
import { Organization } from "../entities/Organization.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { UserRole } from "../entities/UserRole.js";
import { AppRole, OrgRole } from "../entities/enums.js";
import {
  generateToken,
  verifyToken,
  asyncHandler,
  AppError,
  AuthenticatedRequest,
  authMiddleware,
} from "../middleware/index.js";
import {
  queueVerificationEmail,
  queuePasswordResetEmail,
  getEmailConfig,
  isConsoleDriver,
} from "../services/email/index.js";

export const authRoutes: Router = Router();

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
  activeOrganizationId: z.string().uuid().optional(),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string(),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(8),
});

const verifyEmailSchema = z.object({
  token: z.string(),
});

const BCRYPT_ROUNDS = 12;
const REFRESH_TOKEN_EXPIRES = "30d";

function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString("hex");
}

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function generateTokens(
  userId: string,
  email: string,
): { accessToken: string; refreshToken: string } {
  const accessToken = generateToken(userId, email);
  const refreshToken = generateRefreshToken();
  return { accessToken, refreshToken };
}

/**
 * Strips the secret columns from a Profile before it goes into a response.
 * Needed for entities built in memory (e.g. on register), where the
 * `select: false` mapping does not apply.
 */
function publicProfile(profile: Profile) {
  const {
    passwordHash: _passwordHash,
    refreshToken: _refreshToken,
    emailVerificationToken: _emailVerificationToken,
    passwordResetToken: _passwordResetToken,
    ...rest
  } = profile;
  return rest;
}

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       409:
 *         description: User already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.post(
  "/register",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = registerSchema.parse(req.body);

    const existingProfile = await AppDataSource.getRepository(Profile).findOne({
      where: { email: data.email },
    });

    if (existingProfile) {
      throw new AppError(409, "User already exists");
    }

    const displayName = data.fullName || data.email.split("@")[0];
    const slug =
      displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
      "-" +
      Date.now().toString(36).slice(-8);

    // Every id below is a uuid column: the user's id is generated here and used
    // consistently for the profile, the organization owner, and the role rows.
    const userId = crypto.randomUUID();

    const orgRepo = AppDataSource.getRepository(Organization);
    const organization = orgRepo.create({
      name: `${displayName}'s Farm`,
      slug,
      createdBy: userId,
    });
    await orgRepo.save(organization);

    const passwordHash = await hashPassword(data.password);
    const emailVerificationToken = generateRefreshToken();

    const profileRepo = AppDataSource.getRepository(Profile);
    const profile = profileRepo.create({
      id: userId,
      email: data.email,
      fullName: data.fullName,
      activeOrganizationId: organization.id,
      passwordHash,
      emailVerified: false,
      emailVerificationToken,
    });
    await profileRepo.save(profile);

    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const member = memberRepo.create({
      organizationId: organization.id,
      userId,
      role: OrgRole.OWNER,
    });
    await memberRepo.save(member);

    const userRoleRepo = AppDataSource.getRepository(UserRole);
    const userRole = userRoleRepo.create({
      userId,
      role: AppRole.USER,
    });
    await userRoleRepo.save(userRole);

    const { accessToken, refreshToken } = generateTokens(userId, data.email);

    await profileRepo.update(userId, { refreshToken });

    await queueVerificationEmail({
      to: data.email,
      name: data.fullName,
      token: emailVerificationToken,
    });

    res.status(201).json({
      user: {
        id: userId,
        email: data.email,
        profile: publicProfile(profile),
        organization,
      },
      accessToken,
      refreshToken,
    });
  }),
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.post(
  "/login",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = loginSchema.parse(req.body);

    const profileRepo = AppDataSource.getRepository(Profile);

    const profile = await profileRepo.findOne({
      where: { email: data.email },
      relations: ["activeOrganization"],
    });

    // passwordHash is select:false, so it is fetched on its own and never ends
    // up on the object returned to the client.
    const credentials = await profileRepo.findOne({
      where: { email: data.email },
      select: { id: true, passwordHash: true },
    });

    if (!profile || !credentials?.passwordHash) {
      throw new AppError(401, "Invalid credentials");
    }

    const isValid = await verifyPassword(data.password, credentials.passwordHash);
    if (!isValid) {
      throw new AppError(401, "Invalid credentials");
    }

    const { accessToken, refreshToken } = generateTokens(profile.id, profile.email);

    await AppDataSource.getRepository(Profile).update(profile.id, { refreshToken });

    res.json({
      user: {
        id: profile.id,
        email: profile.email,
        profile,
      },
      accessToken,
      refreshToken,
    });
  }),
);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RefreshTokenRequest'
 *     responses:
 *       200:
 *         description: Tokens refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       401:
 *         description: Invalid refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.post(
  "/refresh",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = refreshTokenSchema.parse(req.body);

    const profile = await AppDataSource.getRepository(Profile).findOne({
      where: { refreshToken: data.refreshToken },
    });

    if (!profile) {
      throw new AppError(401, "Invalid refresh token");
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(
      profile.id,
      profile.email,
    );

    await AppDataSource.getRepository(Profile).update(profile.id, {
      refreshToken: newRefreshToken,
    });

    res.json({ accessToken, refreshToken: newRefreshToken });
  }),
);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RefreshTokenRequest'
 *     responses:
 *       200:
 *         description: Logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
authRoutes.post(
  "/logout",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = refreshTokenSchema.parse(req.body);

    await AppDataSource.getRepository(Profile).update(
      { refreshToken: data.refreshToken },
      { refreshToken: null },
    );

    res.json({ message: "Logged out successfully" });
  }),
);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.get(
  "/me",
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    res.json({
      user: {
        id: req.user!.id,
        email: req.user!.email,
        profile: req.user!.profile,
        activeOrganizationId: req.user!.activeOrganizationId,
      },
    });
  }),
);

/**
 * @swagger
 * /auth/profile:
 *   patch:
 *     summary: Update user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 100
 *               phone:
 *                 type: string
 *               avatarUrl:
 *                 type: string
 *                 format: uri
 *               activeOrganizationId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       200:
 *         description: Profile updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Profile'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Not a member of organization
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.patch(
  "/profile",
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = updateProfileSchema.parse(req.body);

    const profileRepo = AppDataSource.getRepository(Profile);
    const profile = await profileRepo.findOne({
      where: { id: req.user!.id },
    });

    if (!profile) {
      throw new AppError(404, "Profile not found");
    }

    if (data.activeOrganizationId) {
      const memberRepo = AppDataSource.getRepository(OrganizationMember);
      const membership = await memberRepo.findOne({
        where: {
          userId: req.user!.id,
          organizationId: data.activeOrganizationId,
        },
      });
      if (!membership) {
        throw new AppError(403, "Not a member of this organization");
      }
    }

    Object.assign(profile, data);
    await profileRepo.save(profile);

    res.json(profile);
  }),
);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request password reset
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ForgotPasswordRequest'
 *     responses:
 *       200:
 *         description: Reset link sent (if email exists)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 resetToken:
 *                   type: string
 *                   description: Only returned in development
 */
authRoutes.post(
  "/forgot-password",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = forgotPasswordSchema.parse(req.body);

    const profile = await AppDataSource.getRepository(Profile).findOne({
      where: { email: data.email },
    });

    if (!profile) {
      res.json({ message: "If the email exists, a reset link has been sent" });
      return;
    }

    const resetToken = generateRefreshToken();
    const expires = new Date(Date.now() + 3600000);

    await AppDataSource.getRepository(Profile).update(profile.id, {
      passwordResetToken: resetToken,
      passwordResetExpires: expires,
    });

    await queuePasswordResetEmail({
      to: profile.email,
      name: profile.fullName,
      token: resetToken,
    });

    // Returning the token would let anyone who knows an address take over the
    // account. It is echoed back only when mail is merely being logged, so a
    // developer without a mail server can still complete the flow.
    const body: { message: string; resetToken?: string } = {
      message: "If the email exists, a reset link has been sent",
    };
    if (isConsoleDriver(getEmailConfig()) && process.env.NODE_ENV !== "production") {
      body.resetToken = resetToken;
    }

    res.json(body);
  }),
);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password with token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResetPasswordRequest'
 *     responses:
 *       200:
 *         description: Password reset successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid or expired reset token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.post(
  "/reset-password",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = resetPasswordSchema.parse(req.body);

    const profile = await AppDataSource.getRepository(Profile).findOne({
      where: { passwordResetToken: data.token },
    });

    if (!profile || !profile.passwordResetExpires || profile.passwordResetExpires < new Date()) {
      throw new AppError(400, "Invalid or expired reset token");
    }

    const passwordHash = await hashPassword(data.password);

    await AppDataSource.getRepository(Profile).update(profile.id, {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpires: null,
      refreshToken: null,
    });

    res.json({ message: "Password reset successful" });
  }),
);

/**
 * @swagger
 * /auth/verify-email:
 *   post:
 *     summary: Verify email with token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VerifyEmailRequest'
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid verification token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
authRoutes.post(
  "/verify-email",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = verifyEmailSchema.parse(req.body);

    const profile = await AppDataSource.getRepository(Profile).findOne({
      where: { emailVerificationToken: data.token },
    });

    if (!profile) {
      throw new AppError(400, "Invalid verification token");
    }

    await AppDataSource.getRepository(Profile).update(profile.id, {
      emailVerified: true,
      emailVerificationToken: null,
    });

    res.json({ message: "Email verified successfully" });
  }),
);

/**
 * @swagger
 * /auth/resend-verification:
 *   post:
 *     summary: Resend email verification
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ForgotPasswordRequest'
 *     responses:
 *       200:
 *         description: Verification link sent (if email exists and unverified)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
authRoutes.post(
  "/resend-verification",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = forgotPasswordSchema.parse(req.body);

    const profile = await AppDataSource.getRepository(Profile).findOne({
      where: { email: data.email },
    });

    if (!profile || profile.emailVerified) {
      res.json({
        message: "If the email exists and is unverified, a verification link has been sent",
      });
      return;
    }

    const verificationToken = generateRefreshToken();
    await AppDataSource.getRepository(Profile).update(profile.id, {
      emailVerificationToken: verificationToken,
    });

    await queueVerificationEmail({
      to: profile.email,
      name: profile.fullName,
      token: verificationToken,
    });

    res.json({
      message: "If the email exists and is unverified, a verification link has been sent",
    });
  }),
);
