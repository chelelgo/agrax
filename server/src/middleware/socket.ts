import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as HTTPServer } from "http";
import { verifyToken, JwtPayload } from "../middleware/auth.js";
import { AppDataSource } from "../config/data-source.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";

export interface AuthenticatedSocket extends Socket {
  user?: JwtPayload;
  organizationId?: string;
}

const userSockets = new Map<string, Set<string>>();
const organizationRooms = new Map<string, Set<string>>();

export function initializeSocketIO(httpServer: HTTPServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token =
        socket.handshake.auth.token || socket.handshake.headers.authorization?.split(" ")[1];

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const payload = verifyToken(token) as JwtPayload;
      socket.user = payload;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", async (socket: AuthenticatedSocket) => {
    if (!socket.user) return;

    const userId = socket.user.userId;
    const socketId = socket.id;

    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId)!.add(socketId);

    socket.on("join:organization", async (organizationId: string) => {
      try {
        const memberRepo = AppDataSource.getRepository(OrganizationMember);
        const membership = await memberRepo.findOne({
          where: { userId, organizationId },
        });

        if (!membership) {
          socket.emit("error", { message: "Not a member of this organization" });
          return;
        }

        socket.join(`org:${organizationId}`);
        socket.organizationId = organizationId;

        if (!organizationRooms.has(organizationId)) {
          organizationRooms.set(organizationId, new Set());
        }
        organizationRooms.get(organizationId)!.add(socketId);

        socket.emit("joined:organization", { organizationId });
      } catch (error) {
        socket.emit("error", { message: "Failed to join organization" });
      }
    });

    socket.on("leave:organization", (organizationId: string) => {
      socket.leave(`org:${organizationId}`);
      socket.organizationId = undefined;
      organizationRooms.get(organizationId)?.delete(socketId);
      socket.emit("left:organization", { organizationId });
    });

    socket.on("subscribe:entity", (data: { entityType: string; entityId: string }) => {
      const room = `${data.entityType}:${data.entityId}`;
      socket.join(room);
      socket.emit("subscribed:entity", data);
    });

    socket.on("unsubscribe:entity", (data: { entityType: string; entityId: string }) => {
      const room = `${data.entityType}:${data.entityId}`;
      socket.leave(room);
      socket.emit("unsubscribed:entity", data);
    });

    socket.on("disconnect", () => {
      userSockets.get(userId)?.delete(socketId);
      if (userSockets.get(userId)?.size === 0) {
        userSockets.delete(userId);
      }
      if (socket.organizationId) {
        organizationRooms.get(socket.organizationId)?.delete(socketId);
      }
    });
  });

  return io;
}

export function emitToUser(userId: string, event: string, data: unknown): void {
  const sockets = userSockets.get(userId);
  if (sockets) {
    sockets.forEach((socketId) => {
      global.io?.to(socketId).emit(event, data);
    });
  }
}

export function emitToOrganization(organizationId: string, event: string, data: unknown): void {
  global.io?.to(`org:${organizationId}`).emit(event, data);
}

export function emitToEntity(
  entityType: string,
  entityId: string,
  event: string,
  data: unknown,
): void {
  global.io?.to(`${entityType}:${entityId}`).emit(event, data);
}

export function broadcast(event: string, data: unknown): void {
  global.io?.emit(event, data);
}

declare global {
  var io: SocketIOServer | undefined;
}
