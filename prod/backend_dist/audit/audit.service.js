"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditService = exports.AuditService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
function serializeValue(val) {
    if (val === undefined || val === null)
        return null;
    if (typeof val === 'string')
        return val;
    try {
        return JSON.stringify(val);
    }
    catch (err) {
        return String(val);
    }
}
class AuditService {
    async logAction(data) {
        try {
            const finalPreviousValue = serializeValue(data.previousValue);
            let finalNewValue = null;
            if (data.newValue !== undefined && data.newValue !== null) {
                if (typeof data.newValue === 'object' && data.details !== undefined && data.details !== null) {
                    try {
                        const detailsObj = typeof data.details === 'object' ? data.details : { details: data.details };
                        finalNewValue = JSON.stringify({ ...data.newValue, ...detailsObj });
                    }
                    catch {
                        finalNewValue = serializeValue(data.newValue);
                    }
                }
                else {
                    finalNewValue = serializeValue(data.newValue);
                }
            }
            else if (data.details !== undefined && data.details !== null) {
                finalNewValue = serializeValue(data.details);
            }
            return await prisma_1.default.auditLog.create({
                data: {
                    userId: data.userId || null,
                    action: data.action,
                    entity: data.entity,
                    entityId: data.entityId || null,
                    previousValue: finalPreviousValue,
                    newValue: finalNewValue,
                    ipAddress: data.ipAddress || null,
                },
            });
        }
        catch (error) {
            console.error('[AuditService] Erro ao registrar log de auditoria:', error);
            return null;
        }
    }
    async listLogs(filters = {}) {
        const page = Math.max(1, Number(filters.page) || 1);
        const limit = Math.max(1, Math.min(100, Number(filters.limit) || 20));
        const skip = (page - 1) * limit;
        const take = limit;
        const where = {};
        if (filters.userId && filters.userId.trim()) {
            where.userId = filters.userId.trim();
        }
        if (filters.action && filters.action.trim()) {
            const act = filters.action.trim();
            if (act === 'STATUS') {
                where.action = { in: ['HABILITAR_DOCUMENTO', 'DESABILITAR_DOCUMENTO'] };
            }
            else if (act.includes(',')) {
                where.action = { in: act.split(',').map((s) => s.trim()).filter(Boolean) };
            }
            else {
                where.action = act;
            }
        }
        if (filters.entity && filters.entity.trim()) {
            where.entity = filters.entity.trim();
        }
        if (filters.search && filters.search.trim()) {
            const search = filters.search.trim();
            where.OR = [
                { action: { contains: search, mode: 'insensitive' } },
                { entity: { contains: search, mode: 'insensitive' } },
                { newValue: { contains: search, mode: 'insensitive' } },
            ];
        }
        if (filters.startDate || filters.endDate) {
            const createdAtFilter = {};
            if (filters.startDate) {
                const start = new Date(filters.startDate);
                if (!isNaN(start.getTime())) {
                    if (!filters.startDate.includes('T')) {
                        start.setHours(0, 0, 0, 0);
                    }
                    createdAtFilter.gte = start;
                }
            }
            if (filters.endDate) {
                const end = new Date(filters.endDate);
                if (!isNaN(end.getTime())) {
                    if (!filters.endDate.includes('T')) {
                        end.setHours(23, 59, 59, 999);
                    }
                    createdAtFilter.lte = end;
                }
            }
            if (Object.keys(createdAtFilter).length > 0) {
                where.createdAt = createdAtFilter;
            }
        }
        const [total, logs] = await Promise.all([
            prisma_1.default.auditLog.count({ where }),
            prisma_1.default.auditLog.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            role: true,
                        },
                    },
                },
            }),
        ]);
        const totalPages = Math.ceil(total / limit) || 1;
        return {
            logs,
            total,
            page,
            limit,
            totalPages,
        };
    }
    async getAuditStats() {
        const spFormatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Sao_Paulo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        });
        const todayStr = spFormatter.format(new Date());
        const startOfToday = new Date(`${todayStr}T00:00:00.000-03:00`);
        const endOfToday = new Date(`${todayStr}T23:59:59.999-03:00`);
        const [totalToday, totalAllTime, topActions, topEntities, topActionsToday, activeUsersToday] = await Promise.all([
            prisma_1.default.auditLog.count({
                where: {
                    createdAt: {
                        gte: startOfToday,
                        lte: endOfToday,
                    },
                },
            }),
            prisma_1.default.auditLog.count(),
            prisma_1.default.auditLog.groupBy({
                by: ['action'],
                _count: {
                    action: true,
                },
                orderBy: {
                    _count: {
                        action: 'desc',
                    },
                },
                take: 5,
            }),
            prisma_1.default.auditLog.groupBy({
                by: ['entity'],
                _count: {
                    entity: true,
                },
                orderBy: {
                    _count: {
                        entity: 'desc',
                    },
                },
                take: 5,
            }),
            prisma_1.default.auditLog.groupBy({
                by: ['action'],
                where: {
                    createdAt: {
                        gte: startOfToday,
                        lte: endOfToday,
                    },
                },
                _count: {
                    action: true,
                },
                orderBy: {
                    _count: {
                        action: 'desc',
                    },
                },
                take: 5,
            }),
            prisma_1.default.auditLog.findMany({
                where: {
                    createdAt: {
                        gte: startOfToday,
                        lte: endOfToday,
                    },
                    userId: {
                        not: null,
                    },
                },
                distinct: ['userId'],
                select: {
                    userId: true,
                },
            }),
        ]);
        return {
            today: todayStr,
            totalToday,
            totalAllTime,
            uniqueUsersToday: activeUsersToday.length,
            topActions: topActions.map((item) => ({
                action: item.action,
                count: item._count.action,
            })),
            topEntities: topEntities.map((item) => ({
                entity: item.entity,
                count: item._count.entity,
            })),
            topActionsToday: topActionsToday.map((item) => ({
                action: item.action,
                count: item._count.action,
            })),
        };
    }
}
exports.AuditService = AuditService;
exports.auditService = new AuditService();
//# sourceMappingURL=audit.service.js.map