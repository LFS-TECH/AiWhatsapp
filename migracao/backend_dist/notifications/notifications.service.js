"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationsService = exports.NotificationsService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
class NotificationsService {
    async listNotifications(unreadOnly = false) {
        const where = {};
        if (unreadOnly) {
            where.read = false;
        }
        return prisma_1.default.notification.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: 50,
            include: {
                conversation: {
                    include: { contact: true },
                },
            },
        });
    }
    async markAsRead(id) {
        return prisma_1.default.notification.update({
            where: { id },
            data: { read: true },
        });
    }
    async markAllAsRead() {
        return prisma_1.default.notification.updateMany({
            where: { read: false },
            data: { read: true },
        });
    }
}
exports.NotificationsService = NotificationsService;
exports.notificationsService = new NotificationsService();
//# sourceMappingURL=notifications.service.js.map