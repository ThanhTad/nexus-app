// client/src/lib/db.ts
import { PrismaClient } from "@prisma/client";

declare global {
  // Để tránh lỗi khi hot-reload trong Next.js (làm tạo nhiều instance của PrismaClient)
  // ta lưu nó vào globalThis
  var prisma: PrismaClient | undefined;
}

// Nếu global.prisma đã có thì dùng lại, còn không thì tạo PrismaClient mới
export const db =
  globalThis.prisma ||
  new PrismaClient({
    log: ["query"], // bạn có thể bỏ nếu không muốn log SQL
  });

if (process.env.NODE_ENV !== "production") globalThis.prisma = db;
