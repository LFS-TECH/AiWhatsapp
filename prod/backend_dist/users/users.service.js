"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersService = exports.UsersService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
const bcrypt = __importStar(require("bcryptjs"));
const socket_1 = require("../gateway/socket");
const password_policy_1 = require("../common/password-policy");
class UsersService {
    async listUsers() {
        return prisma_1.default.user.findMany({
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                avatar: true,
                signatureCardUrl: true,
                department: true,
                phone: true,
                active: true,
                mustChangePassword: true,
                presenceStatus: true,
                presenceMessage: true,
                createdAt: true,
                _count: {
                    select: {
                        conversations: {
                            where: {
                                status: { in: ['HUMAN_ACTIVE', 'WAITING_HUMAN'] },
                            },
                        },
                    },
                },
            },
            orderBy: [{ active: 'desc' }, { name: 'asc' }],
        });
    }
    async getAllUsers() {
        return this.listUsers();
    }
    async listAttendants() {
        const users = await prisma_1.default.user.findMany({
            where: { active: true },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                avatar: true,
                signatureCardUrl: true,
                department: true,
                phone: true,
                mustChangePassword: true,
                presenceStatus: true,
                presenceMessage: true,
                _count: {
                    select: {
                        conversations: {
                            where: {
                                status: { in: ['HUMAN_ACTIVE', 'WAITING_HUMAN'] },
                            },
                        },
                    },
                },
            },
            orderBy: { name: 'asc' },
        });
        return users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            presenceStatus: u.presenceStatus,
            presenceMessage: u.presenceMessage,
            avatar: u.avatar,
            signatureCardUrl: u.signatureCardUrl,
            department: u.department || 'Geral',
            phone: u.phone,
            mustChangePassword: Boolean(u.mustChangePassword),
            activeConversationsCount: u._count.conversations,
        }));
    }
    async getUserById(id) {
        return prisma_1.default.user.findUnique({
            where: { id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                avatar: true,
                signatureCardUrl: true,
                department: true,
                phone: true,
                active: true,
                mustChangePassword: true,
                presenceStatus: true,
                presenceMessage: true,
                createdAt: true,
                _count: {
                    select: {
                        conversations: {
                            where: {
                                status: { in: ['HUMAN_ACTIVE', 'WAITING_HUMAN'] },
                            },
                        },
                    },
                },
            },
        });
    }
    async createUser(data) {
        const pwValidation = (0, password_policy_1.validatePassword)(data.password);
        if (!pwValidation.valid) {
            throw new Error(pwValidation.error);
        }
        const passwordHash = await bcrypt.hash(data.password.trim(), 10);
        const mustChangePassword = Boolean(data.mustChangePassword !== undefined ? data.mustChangePassword : data.isTemporaryPassword);
        return prisma_1.default.user.create({
            data: {
                email: data.email.toLowerCase().trim(),
                passwordHash,
                name: data.name.trim(),
                role: data.role || 'ATTENDANT',
                avatar: data.avatar || null,
                signatureCardUrl: data.signatureCardUrl || null,
                department: data.department?.trim() || 'TI / Suporte',
                phone: data.phone?.trim() || null,
                active: data.active !== undefined ? data.active : true,
                mustChangePassword,
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                avatar: true,
                signatureCardUrl: true,
                department: true,
                phone: true,
                active: true,
                mustChangePassword: true,
                presenceStatus: true,
                presenceMessage: true,
                createdAt: true,
            },
        });
    }
    async updateUser(id, data) {
        const updateData = {};
        if (data.name !== undefined)
            updateData.name = data.name.trim();
        if (data.email !== undefined)
            updateData.email = data.email.toLowerCase().trim();
        if (data.role !== undefined)
            updateData.role = data.role;
        if (data.avatar !== undefined)
            updateData.avatar = data.avatar;
        if (data.signatureCardUrl !== undefined)
            updateData.signatureCardUrl = data.signatureCardUrl;
        if (data.department !== undefined)
            updateData.department = data.department.trim();
        if (data.phone !== undefined)
            updateData.phone = data.phone?.trim() || null;
        if (data.active !== undefined)
            updateData.active = Boolean(data.active);
        if (data.mustChangePassword !== undefined)
            updateData.mustChangePassword = Boolean(data.mustChangePassword);
        if (data.presenceStatus !== undefined)
            updateData.presenceStatus = data.presenceStatus;
        if (data.password) {
            const pwValidation = (0, password_policy_1.validatePassword)(data.password);
            if (!pwValidation.valid) {
                throw new Error(pwValidation.error);
            }
            updateData.passwordHash = await bcrypt.hash(data.password.trim(), 10);
        }
        return prisma_1.default.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                avatar: true,
                signatureCardUrl: true,
                department: true,
                phone: true,
                active: true,
                mustChangePassword: true,
                presenceStatus: true,
                presenceMessage: true,
                createdAt: true,
            },
        });
    }
    async updatePresence(userId, presenceStatus, presenceMessage) {
        const allowed = ['ONLINE', 'AWAY', 'BUSY', 'BREAK', 'OFFLINE'];
        if (!allowed.includes(presenceStatus)) {
            throw new Error(`Status de presença inválido. Valores permitidos: ${allowed.join(', ')}`);
        }
        const messageToSave = presenceStatus === 'BUSY'
            ? (presenceMessage ? String(presenceMessage).trim() : null)
            : null;
        const updatedUser = await prisma_1.default.user.update({
            where: { id: userId },
            data: {
                presenceStatus,
                presenceMessage: messageToSave,
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                avatar: true,
                signatureCardUrl: true,
                department: true,
                phone: true,
                active: true,
                presenceStatus: true,
                presenceMessage: true,
                createdAt: true,
            },
        });
        try {
            (0, socket_1.emitUserPresence)({
                userId: updatedUser.id,
                presenceStatus: updatedUser.presenceStatus,
                presenceMessage: updatedUser.presenceMessage,
                name: updatedUser.name,
            });
        }
        catch (error) {
            console.error('Erro ao emitir evento Socket.io user:presence:', error);
        }
        return updatedUser;
    }
    async resetPassword(id, newPass, isTemporary = false) {
        const pwValidation = (0, password_policy_1.validatePassword)(newPass);
        if (!pwValidation.valid) {
            throw new Error(pwValidation.error);
        }
        const passwordHash = await bcrypt.hash(newPass.trim(), 10);
        await prisma_1.default.user.update({
            where: { id },
            data: {
                passwordHash,
                mustChangePassword: Boolean(isTemporary),
            },
        });
        return {
            success: true,
            message: 'Senha atualizada com sucesso.',
            mustChangePassword: Boolean(isTemporary),
        };
    }
    async deleteUser(id) {
        await prisma_1.default.conversation.updateMany({
            where: { assignedUserId: id },
            data: { assignedUserId: null, status: 'WAITING_HUMAN' },
        });
        await prisma_1.default.user.delete({
            where: { id },
        });
        return { success: true };
    }
}
exports.UsersService = UsersService;
exports.usersService = new UsersService();
//# sourceMappingURL=users.service.js.map