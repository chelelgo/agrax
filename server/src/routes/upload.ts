import { Router, Response } from "express";
import { z } from "zod";
import {
  asyncHandler,
  AppError,
  AuthenticatedRequest,
  authMiddleware,
} from "../middleware/index.js";
import {
  upload,
  uploadToCloudinary,
  deleteFromCloudinary,
  handleUploadError,
} from "../middleware/upload.js";

export const uploadRoutes: Router = Router();

uploadRoutes.use(authMiddleware);

const uploadSingleSchema = z.object({
  folder: z.string().optional(),
});

uploadRoutes.post(
  "/single",
  upload.single("file") as any,
  handleUploadError,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      throw new AppError(400, "No file uploaded");
    }

    const data = uploadSingleSchema.parse(req.body);
    const folder = data.folder || `agrax/${req.user!.activeOrganizationId || "default"}`;

    const result = await uploadToCloudinary(req.file, folder);

    res.json({
      url: result.url,
      publicId: result.publicId,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
  }),
);

uploadRoutes.post(
  "/multiple",
  upload.array("files", 10) as any,
  handleUploadError,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.files || req.files.length === 0) {
      throw new AppError(400, "No files uploaded");
    }

    const data = uploadSingleSchema.parse(req.body);
    const folder = data.folder || `agrax/${req.user!.activeOrganizationId || "default"}`;

    const results = await Promise.all(
      (req.files as Express.Multer.File[]).map((file) => uploadToCloudinary(file, folder)),
    );

    res.json(
      results.map((result, index) => ({
        url: result.url,
        publicId: result.publicId,
        originalName: (req.files as Express.Multer.File[])[index].originalname,
        mimeType: (req.files as Express.Multer.File[])[index].mimetype,
        size: (req.files as Express.Multer.File[])[index].size,
      })),
    );
  }),
);

const deleteUploadSchema = z.object({
  publicId: z.string(),
});

uploadRoutes.delete(
  "/:publicId",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = deleteUploadSchema.parse({ publicId: req.params.publicId });
    await deleteFromCloudinary(data.publicId);
    res.json({ message: "File deleted successfully" });
  }),
);

export default uploadRoutes;
