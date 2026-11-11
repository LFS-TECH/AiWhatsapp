"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_service_1 = require("./auth.service");
const auth_middleware_1 = require("./auth.middleware");
const prisma_1 = __importDefault(require("../common/prisma"));
const bcrypt = require("bcryptjs");
const password_policy_1 = require("../common/password-policy");
const router = (0, express_1.Router)();
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
        }
        const result = await auth_service_1.authService.login(email, password);
        res.cookie('whatsapp_ai_token', result.token, {
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            path: '/',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        return res.json(result);
    }
    catch (err) {
        return res.status(401).json({ error: err.message || 'Falha na autenticação.' });
    }
});
router.get('/me', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({ error: 'Não autenticado.' });
        }
        const fullUser = await prisma_1.default.user.findUnique({
            where: { id: req.user.id },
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
            },
        });
        return res.json({ user: fullUser || req.user });
    }
    catch {
        return res.json({ user: req.user });
    }
});
router.post('/change-password', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Usuário não autenticado.' });
        }
        const { newPassword, password } = req.body;
        const passToSet = newPassword || password;
        if (!passToSet) {
            return res.status(400).json({ error: 'A nova senha é obrigatória.' });
        }
        const validation = (0, password_policy_1.validatePassword)(passToSet);
        if (!validation.valid) {
            return res.status(400).json({ error: validation.error });
        }
        const passwordHash = await bcrypt.hash(passToSet.trim(), 10);
        const updatedUser = await prisma_1.default.user.update({
            where: { id: userId },
            data: {
                passwordHash,
                mustChangePassword: false,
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
            },
        });
        return res.json({
            success: true,
            message: 'Senha alterada com sucesso! O acesso ao sistema está liberado.',
            user: updatedUser,
        });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=auth.controller.js.map