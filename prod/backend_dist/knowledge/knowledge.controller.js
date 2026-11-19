"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const knowledge_service_1 = require("./knowledge.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const uploadDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'documents');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path_1.default.extname(file.originalname);
        cb(null, `anexo-${uniqueSuffix}${ext}`);
    },
});
const ALLOWED_KNOWLEDGE_EXTS = new Set([
    '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif',
    '.mp3', '.ogg', '.wav', '.m4a', '.mp4', '.mov',
    '.docx', '.xlsx', '.csv', '.txt', '.zip'
]);
const upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname || '').toLowerCase();
        if (!ALLOWED_KNOWLEDGE_EXTS.has(ext)) {
            return cb(new Error(`Tipo de anexo proibido ("${ext}"). Apenas documentos e mídias são permitidos na Base de Conhecimento.`));
        }
        cb(null, true);
    },
});
router.use(auth_middleware_1.authMiddleware);
router.get('/', async (req, res) => {
    try {
        const category = req.query.category;
        const search = req.query.search;
        const accessLevel = req.query.accessLevel;
        const department = req.query.department;
        const docs = await knowledge_service_1.knowledgeService.listDocuments({ category, search, accessLevel, department });
        return res.json(docs);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id', async (req, res) => {
    try {
        const doc = await knowledge_service_1.knowledgeService.getDocumentById(req.params.id);
        if (!doc)
            return res.status(404).json({ error: 'Documento não encontrado.' });
        return res.json(doc);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), upload.single('file'), async (req, res) => {
    try {
        const { title, category, content, quickSummary, tags, accessLevel, attachedContacts, attachedButtons, attachmentUrl: explicitUrl, attachmentType: explicitType, } = req.body;
        if (!title || !content) {
            return res.status(400).json({ error: 'Título e conteúdo são obrigatórios.' });
        }
        let attachmentUrl = explicitUrl || null;
        let attachmentName = null;
        let attachmentType = explicitType || null;
        if (req.file) {
            attachmentUrl = `/storage/documents/${req.file.filename}`;
            attachmentName = req.file.originalname;
            const mime = req.file.mimetype;
            if (mime.startsWith('video/')) {
                attachmentType = 'VIDEO';
            }
            else if (mime === 'application/pdf') {
                attachmentType = 'PDF';
            }
            else if (mime.startsWith('image/')) {
                attachmentType = 'IMAGE';
            }
            else {
                attachmentType = 'DOCUMENT';
            }
        }
        const isPublic = accessLevel === 'PUBLIC';
        const doc = await knowledge_service_1.knowledgeService.createDocument({
            title,
            category,
            content,
            quickSummary: quickSummary || null,
            tags,
            accessLevel,
            attachedContacts: typeof attachedContacts === 'object' ? JSON.stringify(attachedContacts) : attachedContacts,
            attachedButtons: typeof attachedButtons === 'object' ? JSON.stringify(attachedButtons) : attachedButtons,
            author: req.user?.name || 'TI',
            attachmentUrl,
            attachmentName,
            attachmentType,
            aiBehaviorPrompt: req.body.aiBehaviorPrompt || null,
            hasSchedule: req.body.hasSchedule === 'true' || req.body.hasSchedule === true,
            scheduleDays: req.body.scheduleDays || null,
            scheduleStartTime: req.body.scheduleStartTime || null,
            scheduleEndTime: req.body.scheduleEndTime || null,
            scheduleTimezone: req.body.scheduleTimezone || 'America/Sao_Paulo',
            outOfScheduleBehavior: req.body.outOfScheduleBehavior || 'DIAGNOSTIC_OUTSIDE',
            outOfScheduleContent: req.body.outOfScheduleContent || null,
            isGlobalDepartment: isPublic ? true : (req.body.isGlobalDepartment === undefined ? true : (req.body.isGlobalDepartment === 'true' || req.body.isGlobalDepartment === true)),
            targetDepartments: isPublic ? '[]' : (req.body.targetDepartments || '[]'),
        }, req.user);
        return res.status(201).json(doc);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.put('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), upload.single('file'), async (req, res) => {
    try {
        const updateData = { ...req.body };
        if (updateData.accessLevel === 'PUBLIC') {
            updateData.isGlobalDepartment = true;
            updateData.targetDepartments = '[]';
        }
        if (updateData.attachedContacts && typeof updateData.attachedContacts === 'object') {
            updateData.attachedContacts = JSON.stringify(updateData.attachedContacts);
        }
        if (updateData.attachedButtons && typeof updateData.attachedButtons === 'object') {
            updateData.attachedButtons = JSON.stringify(updateData.attachedButtons);
        }
        if (updateData.removeAttachment === 'true' || updateData.removeAttachment === true) {
            updateData.removeAttachment = true;
        }
        if (updateData.hasSchedule !== undefined) {
            updateData.hasSchedule = updateData.hasSchedule === 'true' || updateData.hasSchedule === true;
        }
        if (updateData.isGlobalDepartment !== undefined) {
            updateData.isGlobalDepartment = updateData.isGlobalDepartment === 'true' || updateData.isGlobalDepartment === true;
        }
        if (req.file) {
            updateData.attachmentUrl = `/storage/documents/${req.file.filename}`;
            updateData.attachmentName = req.file.originalname;
            const mime = req.file.mimetype;
            if (mime.startsWith('video/')) {
                updateData.attachmentType = 'VIDEO';
            }
            else if (mime === 'application/pdf') {
                updateData.attachmentType = 'PDF';
            }
            else if (mime.startsWith('image/')) {
                updateData.attachmentType = 'IMAGE';
            }
            else {
                updateData.attachmentType = 'DOCUMENT';
            }
        }
        const updated = await knowledge_service_1.knowledgeService.updateDocument(req.params.id, updateData, req.user);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.patch('/:id/toggle-active', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), async (req, res) => {
    try {
        const { active } = req.body;
        const updated = await knowledge_service_1.knowledgeService.toggleDocumentActive(req.params.id, active !== undefined ? Boolean(active) : undefined, req.user);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.get('/:id/versions', async (req, res) => {
    try {
        const versions = await knowledge_service_1.knowledgeService.getDocumentVersions(req.params.id);
        return res.json(versions);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/restore/:versionId', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), async (req, res) => {
    try {
        const restored = await knowledge_service_1.knowledgeService.restoreVersion(req.params.id, req.params.versionId, req.user);
        return res.json(restored);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), async (req, res) => {
    try {
        await knowledge_service_1.knowledgeService.deleteDocument(req.params.id, req.user);
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.get('/categories/all', async (req, res) => {
    try {
        const categories = await knowledge_service_1.knowledgeService.listCategories();
        return res.json(categories);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/categories', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), async (req, res) => {
    try {
        const { name, description, colorBadge } = req.body;
        const created = await knowledge_service_1.knowledgeService.createCategory({ name, description, colorBadge }, req.user);
        return res.status(201).json(created);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.put('/categories/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), async (req, res) => {
    try {
        const { name, description, colorBadge, active } = req.body;
        const updated = await knowledge_service_1.knowledgeService.updateCategory(req.params.id, { name, description, colorBadge, active }, req.user);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.delete('/categories/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN', 'ATTENDANT']), async (req, res) => {
    try {
        await knowledge_service_1.knowledgeService.deleteCategory(req.params.id, req.user);
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=knowledge.controller.js.map