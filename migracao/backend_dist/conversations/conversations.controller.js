"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = __importDefault(require("../common/prisma"));
const conversations_service_1 = require("./conversations.service");
const messages_service_1 = require("../messages/messages.service");
const inactivity_service_1 = require("./inactivity.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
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
const ALLOWED_DOCUMENT_EXTS = new Set([
    '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif',
    '.mp3', '.ogg', '.wav', '.m4a', '.mp4', '.mov',
    '.docx', '.xlsx', '.csv', '.txt', '.zip'
]);
const upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname || '').toLowerCase();
        if (!ALLOWED_DOCUMENT_EXTS.has(ext)) {
            return cb(new Error(`Tipo de anexo proibido ("${ext}"). Apenas documentos, mídias e planilhas são permitidos.`));
        }
        cb(null, true);
    },
});
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/monitor', async (_req, res) => {
    try {
        const conversations = await conversations_service_1.conversationsService.listConversations({});
        const sanitized = (conversations || []).map((conv) => {
            const messages = (conv.messages || []).map((m) => ({
                id: m.id,
                senderType: m.senderType,
                createdAt: m.createdAt,
                content: '🔒 [Conteúdo protegido - Modo Monitor]',
            }));
            return {
                id: conv.id,
                status: conv.status,
                channel: conv.channel,
                ticketNumber: conv.ticketNumber,
                currentProtocolNumber: conv.currentProtocolNumber,
                startedAt: conv.startedAt,
                updatedAt: conv.updatedAt,
                unreadCount: conv.unreadCount,
                contact: conv.contact
                    ? {
                        id: conv.contact.id,
                        name: conv.contact.name || 'Colaborador / Cliente',
                        phone: conv.contact.phone ? conv.contact.phone.replace(/(\d{4})\d{4}$/, '****') : '****',
                        department: conv.contact.department || 'Geral',
                    }
                    : undefined,
                assignedUser: conv.assignedUser
                    ? {
                        id: conv.assignedUser.id,
                        name: conv.assignedUser.name,
                    }
                    : null,
                lastMessage: '🔒 [Conteúdo protegido - Modo Monitor]',
                messages,
            };
        });
        return res.json(sanitized);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/start-manual', async (req, res) => {
    try {
        const { contactId, phone, whatsappId, name, initialMessage } = req.body;
        const conversation = await conversations_service_1.conversationsService.startManualConversation({
            contactId,
            phone,
            whatsappId,
            name,
            attendantId: req.user.id,
        });
        if (initialMessage && initialMessage.trim()) {
            await messages_service_1.messagesService.sendManualMessage({
                conversationId: conversation.id,
                content: initialMessage.trim(),
                senderId: req.user.id,
            });
        }
        return res.status(201).json(conversation);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/upload-attachment', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
        }
        const attachmentUrl = `/storage/documents/${req.file.filename}`;
        const attachmentName = req.file.originalname;
        const mime = req.file.mimetype;
        let attachmentType = 'DOCUMENT';
        if (mime.startsWith('image/'))
            attachmentType = 'IMAGE';
        else if (mime.startsWith('video/'))
            attachmentType = 'VIDEO';
        else if (mime === 'application/pdf')
            attachmentType = 'PDF';
        return res.json({
            url: attachmentUrl,
            name: attachmentName,
            type: attachmentType,
            size: req.file.size,
            mimeType: mime,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/settings/inactivity', async (req, res) => {
    return res.json(inactivity_service_1.inactivityService.getSettings());
});
router.put('/settings/inactivity', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const updated = inactivity_service_1.inactivityService.updateSettings(req.body);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
function filterCsatMessagesForAttendant(messages) {
    if (!Array.isArray(messages))
        return [];
    const sorted = [...messages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const result = [];
    let waitingForCsatReply = false;
    let inFinalizedZone = false;
    for (const m of sorted) {
        const content = m.content || '';
        const isNewSession = content.includes('Novo Atendimento Iniciado') ||
            content.includes('Atendimento Iniciado');
        if (isNewSession) {
            waitingForCsatReply = false;
            inFinalizedZone = false;
            result.push(m);
            continue;
        }
        const isFinalizeMessage = content.includes('Atendimento Finalizado') ||
            content.includes('atendimento foi concluído') ||
            content.includes('🔒 Atendimento Finalizado');
        const isSurveyPrompt = m.senderName === 'Pesquisa de Satisfação' ||
            content.includes('Pesquisa de Satisfação') ||
            content.includes('Como você avalia o suporte que acabou de receber') ||
            content.includes('Sua avaliação é muito importante para nós');
        const isCsatSystemReply = content.includes('Agradecemos muito pela sua avaliação') ||
            content.includes('Sua avaliação não foi registrada') ||
            content.includes('Por favor, responda apenas com um número de 1 a 5') ||
            content.includes('Obrigado pelo contato!');
        const isExplicitCsatRating = m.aiModel === 'CSAT_RESPONSE' ||
            m.aiModel === 'CSAT_RATING' ||
            m.senderName === 'CSAT';
        if (isSurveyPrompt) {
            waitingForCsatReply = true;
            inFinalizedZone = true;
            continue;
        }
        if (isCsatSystemReply) {
            waitingForCsatReply = false;
            continue;
        }
        if (isExplicitCsatRating) {
            continue;
        }
        if (isFinalizeMessage) {
            inFinalizedZone = true;
            waitingForCsatReply = true;
            result.push(m);
            continue;
        }
        if (waitingForCsatReply || inFinalizedZone) {
            if (m.direction === 'INCOMING' || m.senderType === 'USER') {
                const trimmed = content.trim();
                const isRatingNumber = /^[1-5]$/.test(trimmed) ||
                    /^[1-5]\s*[-–—]/.test(trimmed) ||
                    trimmed.includes('⭐');
                if (isRatingNumber || waitingForCsatReply) {
                    continue;
                }
            }
        }
        result.push(m);
    }
    return result;
}
router.get('/', async (req, res) => {
    try {
        const { status, category, assignedUserId, search, onlyQueue, onlyMine } = req.query;
        const conversations = await conversations_service_1.conversationsService.listConversations({
            status: status,
            category: category,
            assignedUserId: assignedUserId,
            search: search,
            onlyQueue: onlyQueue === 'true',
            onlyMine: onlyMine === 'true',
            currentUserId: req.user?.id,
        });
        if (req.user?.role !== 'ADMIN') {
            for (const conv of (conversations || [])) {
                conv.rating = null;
                conv.feedbackReason = null;
                if (conv.messages && conv.messages.length > 0) {
                    const visibleMsgs = filterCsatMessagesForAttendant(conv.messages);
                    if (visibleMsgs.length > 0) {
                        conv.messages = [visibleMsgs[visibleMsgs.length - 1]];
                    }
                    else {
                        conv.messages = [{ content: 'Atendimento Concluído', senderName: 'Sistema' }];
                    }
                }
            }
        }
        return res.json(conversations);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id', async (req, res) => {
    try {
        const conv = await conversations_service_1.conversationsService.getConversationById(req.params.id);
        if (!conv)
            return res.status(404).json({ error: 'Conversa não encontrada.' });
        if (req.user?.role !== 'ADMIN') {
            conv.rating = null;
            conv.feedbackReason = null;
            if (Array.isArray(conv.messages)) {
                conv.messages = filterCsatMessagesForAttendant(conv.messages);
            }
        }
        return res.json(conv);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/takeover', async (req, res) => {
    try {
        const updated = await conversations_service_1.conversationsService.takeoverConversation(req.params.id, req.user.id);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/pause-ai', async (req, res) => {
    try {
        const updated = await conversations_service_1.conversationsService.pauseAI(req.params.id);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/resume-ai', async (req, res) => {
    try {
        const updated = await conversations_service_1.conversationsService.resumeAI(req.params.id);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/transfer', async (req, res) => {
    try {
        const { targetUserId, notes } = req.body;
        const updated = await conversations_service_1.conversationsService.transferConversation(req.params.id, targetUserId, notes, req.user?.name);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/finalize', async (req, res) => {
    try {
        const { notes } = req.body;
        const closedBy = req.user?.name || 'Atendente';
        const attendantId = req.user?.id;
        const updated = await conversations_service_1.conversationsService.handleManualAttendantFinalize(req.params.id, attendantId, notes, closedBy);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/survey', async (req, res) => {
    try {
        if (req.user?.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Apenas administradores podem disparar pesquisas de avaliação.' });
        }
        const surveyMsg = await conversations_service_1.conversationsService.requestSatisfactionSurvey(req.params.id);
        return res.json({ success: true, message: surveyMsg });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.get('/:id/protocols', async (req, res) => {
    try {
        const protocols = await conversations_service_1.conversationsService.getConversationProtocols(req.params.id);
        return res.json(protocols);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id/messages', async (req, res) => {
    try {
        const messages = await messages_service_1.messagesService.listMessagesByConversation(req.params.id);
        if (req.user?.role !== 'ADMIN') {
            const filtered = filterCsatMessagesForAttendant(messages);
            return res.json(filtered);
        }
        return res.json(messages);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/messages', async (req, res) => {
    try {
        const { content, contactCard, contactCards, mediaUrl, mediaType, mediaName } = req.body;
        const cards = Array.isArray(contactCards) && contactCards.length > 0 ? contactCards : contactCard ? [contactCard] : [];
        let effectiveContent = content || '';
        if (!effectiveContent && cards.length > 0) {
            effectiveContent = cards.length > 1
                ? `👤 ${cards.length} Contatos de Suporte Compartilhados`
                : `👤 Contato: ${cards[0].name || 'Suporte'}`;
        }
        else if (!effectiveContent && mediaUrl) {
            effectiveContent = mediaName ? `📎 Arquivo: ${mediaName}` : '📎 Anexo enviado';
        }
        if (!effectiveContent && cards.length === 0 && !mediaUrl) {
            return res.status(400).json({ error: 'Conteúdo da mensagem, anexo ou cartão de contato é obrigatório.' });
        }
        if (effectiveContent.length > 4000) {
            return res.status(400).json({ error: 'Mensagem excede o limite máximo permitido de 4.000 caracteres.' });
        }
        if (req.user?.role !== 'ADMIN') {
            const conv = await prisma_1.default.conversation.findUnique({
                where: { id: req.params.id },
                select: { assignedUserId: true, status: true }
            });
            if (!conv) {
                return res.status(404).json({ error: 'Conversa não encontrada.' });
            }
            if (conv.status === 'FINISHED') {
                return res.status(400).json({ error: 'Não é possível enviar mensagens em um atendimento já finalizado.' });
            }
            if (conv.assignedUserId && conv.assignedUserId !== req.user.id) {
                return res.status(403).json({ error: 'Você não possui permissão para intervir neste atendimento (atribuído a outro operador).' });
            }
        }
        const message = await messages_service_1.messagesService.sendManualMessage({
            conversationId: req.params.id,
            content: effectiveContent,
            senderId: req.user.id,
            contactCard: cards[0],
            contactCards: cards,
            mediaUrl,
            mediaType,
            mediaName,
        });
        return res.status(201).json(message);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/:id/trigger-button', async (req, res) => {
    try {
        const { id } = req.params;
        const { text, value, number } = req.body;
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id },
            include: { contact: true },
        });
        if (!conversation) {
            return res.status(404).json({ error: 'Conversa não encontrada.' });
        }
        if (req.user?.role !== 'ADMIN' && conversation.assignedUserId && conversation.assignedUserId !== req.user.id) {
            return res.status(403).json({ error: 'Acesso negado. Apenas o operador responsável ou administrador pode simular botões nesta conversa.' });
        }
        const payload = value || text || String(number || '');
        if (!payload) {
            return res.status(400).json({ error: 'Identificador do botão inválido.' });
        }
        const incomingResult = await messages_service_1.messagesService.handleIncomingMessage({
            phone: conversation.contact.phone,
            name: conversation.contact.name || undefined,
            content: payload,
            isSimulated: conversation.isSimulated,
            type: 'BUTTON',
        });
        return res.json({ success: true, result: incomingResult });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/purge', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const payload = req.body?.scope ? req.body : (req.body?.type || 'empty');
        const result = await conversations_service_1.conversationsService.purgeConversations(payload);
        return res.json(result);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        await conversations_service_1.conversationsService.deleteConversation(req.params.id);
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=conversations.controller.js.map