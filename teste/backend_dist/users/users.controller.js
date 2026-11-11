"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const users_service_1 = require("./users.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const baseStoragePath = path_1.default.resolve(process.env.STORAGE_PATH || './storage');
const avatarsDir = path_1.default.join(baseStoragePath, 'avatars');
const signaturesDir = path_1.default.join(baseStoragePath, 'signatures');
if (!fs_1.default.existsSync(avatarsDir)) {
    fs_1.default.mkdirSync(avatarsDir, { recursive: true });
}
if (!fs_1.default.existsSync(signaturesDir)) {
    fs_1.default.mkdirSync(signaturesDir, { recursive: true });
}
const avatarStorage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => cb(null, avatarsDir),
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname).toLowerCase() || '.png';
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `avatar-${unique}${ext}`);
    },
});
const signatureStorage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => cb(null, signaturesDir),
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname).toLowerCase() || '.png';
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `signature-${unique}${ext}`);
    },
});
const uploadAvatar = (0, multer_1.default)({
    storage: avatarStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Apenas arquivos de imagem são permitidos.'));
        }
        cb(null, true);
    },
});
const uploadSignature = (0, multer_1.default)({
    storage: signatureStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Apenas arquivos de imagem são permitidos.'));
        }
        cb(null, true);
    },
});
router.use(auth_middleware_1.authMiddleware);
router.get('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const users = await users_service_1.usersService.listUsers();
        return res.json(users);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/attendants', async (req, res) => {
    try {
        const attendants = await users_service_1.usersService.listAttendants();
        return res.json(attendants);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.patch('/me/presence', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Usuário não autenticado.' });
        }
        const status = req.body.status || req.body.presenceStatus;
        const allowed = ['ONLINE', 'AWAY', 'BUSY', 'BREAK', 'OFFLINE'];
        if (!status || !allowed.includes(status)) {
            return res.status(400).json({
                error: `Status de presença inválido. Valores permitidos: ${allowed.join(', ')}`,
            });
        }
        const message = req.body.message || req.body.presenceMessage || null;
        const updated = await users_service_1.usersService.updatePresence(userId, status, message);
        return res.json({
            id: updated.id,
            name: updated.name,
            presenceStatus: updated.presenceStatus,
            presenceMessage: updated.presenceMessage,
        });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.get('/me', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Usuário não autenticado.' });
        }
        const user = await users_service_1.usersService.getUserById(userId);
        if (!user)
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        return res.json(user);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id', async (req, res) => {
    try {
        const user = await users_service_1.usersService.getUserById(req.params.id);
        if (!user)
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        return res.json(user);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { email, password, name, role, department, phone, active, mustChangePassword, isTemporaryPassword, isTemporary } = req.body;
        if (!email || !password || !name) {
            return res.status(400).json({ error: 'Campos obrigatórios: email, password, name' });
        }
        const forceTemp = Boolean(mustChangePassword !== undefined ? mustChangePassword : (isTemporaryPassword !== undefined ? isTemporaryPassword : isTemporary));
        const user = await users_service_1.usersService.createUser({ email, password, name, role, department, phone, active, mustChangePassword: forceTemp });
        return res.status(201).json(user);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.put('/:id', async (req, res) => {
    try {
        const isSelf = req.user?.id === req.params.id;
        const isAdmin = req.user?.role === 'ADMIN';
        if (!isSelf && !isAdmin) {
            return res.status(403).json({ error: 'Acesso negado. Você só pode editar seu próprio perfil.' });
        }
        const payload = { ...req.body };
        if (!isAdmin) {
            delete payload.role;
            delete payload.active;
            delete payload.mustChangePassword;
        }
        const updated = await users_service_1.usersService.updateUser(req.params.id, payload);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/reset-password', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { password, newPassword, isTemporary, mustChangePassword, isTemporaryPassword } = req.body;
        const passToReset = password || newPassword;
        if (!passToReset) {
            return res.status(400).json({ error: 'Nova senha é obrigatória.' });
        }
        const forceTemp = Boolean(isTemporary !== undefined ? isTemporary : (mustChangePassword !== undefined ? mustChangePassword : isTemporaryPassword));
        const result = await users_service_1.usersService.resetPassword(req.params.id, passToReset, forceTemp);
        return res.json(result);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/avatar', uploadAvatar.single('file'), async (req, res) => {
    try {
        const isSelf = req.user?.id === req.params.id;
        const isAdmin = req.user?.role === 'ADMIN';
        if (!isSelf && !isAdmin) {
            return res.status(403).json({ error: 'Acesso negado.' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
        }
        const avatarUrl = `/storage/avatars/${req.file.filename}`;
        const updated = await users_service_1.usersService.updateUser(req.params.id, { avatar: avatarUrl });
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/signature-card', uploadSignature.single('file'), async (req, res) => {
    try {
        const isSelf = req.user?.id === req.params.id;
        const isAdmin = req.user?.role === 'ADMIN';
        if (!isSelf && !isAdmin) {
            return res.status(403).json({ error: 'Acesso negado.' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
        }
        const signatureCardUrl = `/storage/signatures/${req.file.filename}`;
        const updated = await users_service_1.usersService.updateUser(req.params.id, { signatureCardUrl });
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        if (req.user?.id === req.params.id) {
            return res.status(400).json({ error: 'Você não pode excluir sua própria conta enquanto estiver conectado.' });
        }
        await users_service_1.usersService.deleteUser(req.params.id);
        return res.json({ success: true, message: 'Usuário excluído com sucesso.' });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=users.controller.js.map