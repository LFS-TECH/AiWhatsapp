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
exports.authService = exports.AuthService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
const bcrypt = __importStar(require("bcryptjs"));
const jwt = __importStar(require("jsonwebtoken"));
const WEAK_JWT_SECRETS = new Set([
    'super_secret_jwt_key_whatsapp_ai_2026',
    'super_secret_jwt_key_whatsapp_ai_2026_ti_central',
    'jwt_secret_dev_key',
    'secret',
    'changeme',
]);
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32 || WEAK_JWT_SECRETS.has(JWT_SECRET)) {
    throw new Error('FATAL: JWT_SECRET ausente, curto (<32 chars) ou inseguro no ambiente.');
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
class AuthService {
    async login(email, pass) {
        const cleanEmail = (email || '').toLowerCase().trim();
        const cleanPass = (pass || '').trim();
        console.log(`[AUTH LOGIN] Tentativa de login para email: "${cleanEmail}"`);
        const user = await prisma_1.default.user.findUnique({
            where: { email: cleanEmail },
        });
        if (!user) {
            console.log(`[AUTH LOGIN] Usuário não encontrado no banco: "${cleanEmail}"`);
            throw new Error('E-mail ou senha inválidos.');
        }
        if (!user.active) {
            console.log(`[AUTH LOGIN] Usuário inativo: "${cleanEmail}"`);
            throw new Error('Usuário inativo. Entre em contato com o administrador.');
        }
        const isMatch = await bcrypt.compare(cleanPass, user.passwordHash) || await bcrypt.compare(pass, user.passwordHash);
        console.log(`[AUTH LOGIN] Resultado comparação de senha para "${cleanEmail}": ${isMatch}`);
        if (!isMatch) {
            throw new Error('E-mail ou senha inválidos.');
        }
        const token = jwt.sign({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar,
            mustChangePassword: Boolean(user.mustChangePassword),
            presenceStatus: user.presenceStatus || 'ONLINE',
            presenceMessage: user.presenceMessage || null,
        }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN, algorithm: 'HS256' });
        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                avatar: user.avatar,
                signatureCardUrl: user.signatureCardUrl,
                presenceStatus: user.presenceStatus || 'ONLINE',
                presenceMessage: user.presenceMessage || null,
                department: user.department || 'Geral',
                phone: user.phone || null,
                mustChangePassword: Boolean(user.mustChangePassword),
            },
        };
    }
    async verifyToken(token) {
        try {
            return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
        }
        catch (err) {
            return null;
        }
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
//# sourceMappingURL=auth.service.js.map