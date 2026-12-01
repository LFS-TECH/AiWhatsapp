"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const whatsapp_service_1 = require("./whatsapp.service");
const meta_cloud_service_1 = require("./meta-cloud.service");
const system_settings_service_1 = require("../settings/system-settings.service");
const messages_service_1 = require("../messages/messages.service");
const prisma_1 = __importDefault(require("../common/prisma"));
const history_sync_service_1 = require("./history-sync.service");
const contacts_service_1 = require("../contacts/contacts.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const router = (0, express_1.Router)();
router.get('/status', auth_middleware_1.authMiddleware, async (req, res) => {
    const status = await whatsapp_service_1.whatsappService.getStatus();
    return res.json(status);
});
router.get('/qr', auth_middleware_1.authMiddleware, async (req, res) => {
    const qr = await whatsapp_service_1.whatsappService.getQrCode();
    return res.json(qr);
});
router.get('/profile-picture', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const phone = req.query.phone || '';
        let jid = req.query.jid || '';
        if (jid && jid.includes('-') && !jid.includes('@')) {
            jid = `${jid}@g.us`;
        }
        const url = await whatsapp_service_1.whatsappService.getProfilePicture(phone, jid);
        return res.json({ url });
    }
    catch (err) {
        return res.json({ url: null, error: err.message });
    }
});
router.get('/sync-settings', auth_middleware_1.authMiddleware, async (req, res) => {
    const settings = await whatsapp_service_1.whatsappService.getSyncSettings();
    return res.json(settings);
});
router.post('/sync-settings', auth_middleware_1.authMiddleware, (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    const settings = await whatsapp_service_1.whatsappService.updateSyncSettings(Boolean(req.body.syncOldMessages), req.body.syncPeriodDays !== undefined ? Number(req.body.syncPeriodDays) : undefined);
    return res.json(settings);
});
router.post('/groups/sync', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const result = await whatsapp_service_1.whatsappService.syncGroups();
        return res.json(result);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/groups/:jid/metadata', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const data = await whatsapp_service_1.whatsappService.getGroupMetadata(req.params.jid);
        if (!data)
            return res.status(404).json({ error: 'Metadados do grupo não encontrados.' });
        if (data.participants && Array.isArray(data.participants)) {
            const allPhones = data.participants.map((p) => (p.phone || '').replace(/\D/g, '')).filter(Boolean);
            const allIds = data.participants.map((p) => p.id).filter(Boolean);
            const savedContacts = await prisma_1.default.contact.findMany({
                where: {
                    OR: [
                        { phone: { in: allPhones } },
                        { whatsappId: { in: allIds } },
                    ],
                },
            });
            const contactByPhone = new Map();
            const contactById = new Map();
            for (const c of savedContacts) {
                if (c.phone)
                    contactByPhone.set(c.phone, c);
                if (c.whatsappId)
                    contactById.set(c.whatsappId, c);
            }
            data.participants = data.participants.map((p) => {
                const cleanPhone = (p.phone || '').replace(/\D/g, '');
                const saved = contactByPhone.get(cleanPhone) || contactById.get(p.id);
                if (saved) {
                    return {
                        ...p,
                        savedContactId: saved.id,
                        isSaved: true,
                        name: saved.name || p.name,
                        phone: saved.phone || p.phone,
                        matricula: saved.matricula || null,
                        department: saved.department || null,
                        unit: saved.unit || null,
                        isEmployee: saved.isEmployee || false,
                        allowKnowledgeBase: saved.allowKnowledgeBase || false,
                    };
                }
                return {
                    ...p,
                    isSaved: false,
                };
            });
        }
        return res.json(data);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/groups/:jid/import-participants', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const data = await whatsapp_service_1.whatsappService.getGroupMetadata(req.params.jid);
        if (!data || !data.participants) {
            return res.status(404).json({ error: 'Não foi possível obter participantes do grupo.' });
        }
        let imported = 0;
        for (const p of data.participants) {
            const cleanPhone = (p.phone || '').replace(/\D/g, '');
            if (cleanPhone && cleanPhone.length >= 8) {
                await contacts_service_1.contactsService.upsertContact({
                    phone: cleanPhone,
                    whatsappId: p.id,
                    name: p.name || undefined,
                    isEmployee: false,
                    department: `Membro: ${data.subject || 'Grupo'}`,
                });
                imported++;
            }
        }
        return res.json({ success: true, count: imported, group: data.subject });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/reconnect', auth_middleware_1.authMiddleware, (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        if (req.body.syncOldMessages !== undefined) {
            await whatsapp_service_1.whatsappService.updateSyncSettings(Boolean(req.body.syncOldMessages), req.body.syncPeriodDays !== undefined ? Number(req.body.syncPeriodDays) : undefined);
        }
        const result = await whatsapp_service_1.whatsappService.reconnect({
            syncOldMessages: req.body.syncOldMessages,
            syncPeriodDays: req.body.syncPeriodDays !== undefined ? Number(req.body.syncPeriodDays) : undefined,
            forceNew: Boolean(req.body.forceNew),
        });
        return res.json({ success: true, message: 'Comando de reconexão disparado.', result });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/disconnect', auth_middleware_1.authMiddleware, (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const result = await whatsapp_service_1.whatsappService.disconnect();
        return res.json({ success: true, message: 'Comando de desconexão disparado.', result });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/provider', auth_middleware_1.authMiddleware, (req, res) => {
    const settings = system_settings_service_1.systemSettingsService.getSettings();
    const provider = whatsapp_service_1.whatsappService.getActiveProvider();
    const isAdmin = req.user?.role === 'ADMIN';
    return res.json({
        provider,
        metaSettings: {
            configured: Boolean(settings.metaCloudAccessToken && settings.metaCloudPhoneNumberId),
            phoneNumberId: settings.metaCloudPhoneNumberId || '',
            wabaId: settings.metaCloudWabaId || '',
            verifyToken: isAdmin ? (settings.metaCloudVerifyToken || process.env.META_CLOUD_VERIFY_TOKEN || '') : '••••••••',
            apiVersion: settings.metaCloudApiVersion || 'v20.0',
            publicUrl: settings.metaCloudPublicUrl || '',
        },
    });
});
router.post('/provider', auth_middleware_1.authMiddleware, (0, auth_middleware_1.roleMiddleware)(['ADMIN']), (req, res) => {
    const { provider } = req.body;
    if (!['BAILEYS', 'META_CLOUD'].includes(provider)) {
        return res.status(400).json({ error: 'Provedor inválido. Escolha BAILEYS ou META_CLOUD.' });
    }
    const updated = system_settings_service_1.systemSettingsService.updateSettings({ whatsappProvider: provider });
    console.log(`🔀 [Provedor WhatsApp] Alternado para: ${provider}`);
    return res.json({ success: true, provider: updated.whatsappProvider });
});
router.post('/meta/test', auth_middleware_1.authMiddleware, (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { accessToken, phoneNumberId, apiVersion } = req.body;
        const result = await meta_cloud_service_1.metaCloudService.testConnection({ accessToken, phoneNumberId, apiVersion });
        return res.json(result);
    }
    catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});
const handleMetaWebhookVerification = (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const validChallenge = meta_cloud_service_1.metaCloudService.verifyWebhookToken(mode, token, challenge);
    if (validChallenge) {
        return res.status(200).send(validChallenge);
    }
    return res.status(403).send('Forbidden');
};
router.get('/meta-webhook', handleMetaWebhookVerification);
router.get('/webhook', handleMetaWebhookVerification);
router.post('/simulate', auth_middleware_1.authMiddleware, async (req, res) => {
    const startTime = performance.now();
    try {
        const { content, name, reset, forcedFlowId, phone = '5500000000000' } = req.body;
        const cleanPhone = String(phone).replace(/\D/g, '') || '5500000000000';
        if (reset) {
            const contact = await prisma_1.default.contact.findFirst({ where: { phone: cleanPhone, isSimulated: true } });
            if (contact) {
                await prisma_1.default.conversation.deleteMany({ where: { contactId: contact.id } });
            }
        }
        const result = await messages_service_1.messagesService.handleIncomingMessage({
            phone: cleanPhone,
            name: name || 'Colaborador de Teste',
            content: content || 'Olá',
            isSimulated: true,
            forcedFlowId,
        });
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id: result.conversationId },
            include: {
                messages: { orderBy: { createdAt: 'desc' }, take: 5 },
            },
        });
        let parsedVars = {};
        try {
            parsedVars = JSON.parse(conversation?.flowVariables || '{}');
        }
        catch { }
        let flowInfo = null;
        if (conversation?.currentFlowId) {
            const flow = await prisma_1.default.flow.findUnique({
                where: { id: conversation.currentFlowId },
                include: { nodes: true },
            });
            if (flow) {
                const currentNode = flow.nodes.find((n) => n.id === conversation.currentNodeId);
                let parsedConfig = {};
                try {
                    parsedConfig = JSON.parse(currentNode?.configuration || '{}');
                }
                catch { }
                flowInfo = {
                    flowId: flow.id,
                    flowName: flow.name,
                    currentNodeId: conversation.currentNodeId,
                    currentNode: currentNode
                        ? {
                            ...currentNode,
                            parsedConfig,
                        }
                        : null,
                };
            }
        }
        const knowledgeDocs = await prisma_1.default.knowledgeDocument.findMany({
            where: { active: true },
            take: 10,
        });
        const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
        return res.json({
            success: true,
            handled: result.handled ?? true,
            conversationId: result.conversationId,
            message: result.message || conversation?.messages?.[0] || null,
            flowResult: result.flowResult || null,
            flowInfo,
            variables: parsedVars,
            knowledgeDocs,
            latencyMs,
        });
    }
    catch (err) {
        console.error('Erro na simulação:', err);
        return res.status(500).json({ error: err.message, success: false });
    }
});
router.get('/simulate/state', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const cleanPhone = '5500000000000';
        const contact = await prisma_1.default.contact.findFirst({ where: { phone: cleanPhone, isSimulated: true } });
        if (!contact) {
            return res.json({ success: true, conversationId: null, variables: {}, messages: [], knowledgeDocs: [] });
        }
        const conversation = await prisma_1.default.conversation.findFirst({
            where: { contactId: contact.id, isSimulated: true, status: { not: 'FINISHED' } },
            orderBy: { updatedAt: 'desc' },
            include: {
                messages: { orderBy: { createdAt: 'asc' }, take: 20 },
            },
        });
        if (!conversation) {
            return res.json({ success: true, conversationId: null, variables: {}, messages: [], knowledgeDocs: [] });
        }
        let parsedVars = {};
        try {
            parsedVars = JSON.parse(conversation.flowVariables || '{}');
        }
        catch { }
        let flowInfo = null;
        if (conversation.currentFlowId) {
            const flow = await prisma_1.default.flow.findUnique({
                where: { id: conversation.currentFlowId },
                include: { nodes: true },
            });
            if (flow) {
                const currentNode = flow.nodes.find((n) => n.id === conversation.currentNodeId);
                flowInfo = {
                    flowId: flow.id,
                    flowName: flow.name,
                    currentNodeId: conversation.currentNodeId,
                    currentNode,
                };
            }
        }
        const knowledgeDocs = await prisma_1.default.knowledgeDocument.findMany({
            where: { active: true },
            take: 10,
        });
        return res.json({
            success: true,
            conversationId: conversation.id,
            variables: parsedVars,
            flowInfo,
            messages: conversation.messages,
            knowledgeDocs,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message, success: false });
    }
});
router.post('/meta-webhook', async (req, res) => {
    try {
        const result = await meta_cloud_service_1.metaCloudService.processWebhookPayload(req.body);
        return res.status(200).json(result);
    }
    catch (err) {
        console.error('❌ Erro processando webhook Meta Cloud:', err.message);
        return res.status(200).json({ received: false, error: err.message });
    }
});
function isPrivateOrDockerIp(rawIp) {
    if (!rawIp) return false;
    const ip = String(rawIp).replace(/^::ffff:/, '');
    if (ip === '127.0.0.1' || ip === '::1') return true;
    if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
    const m172 = ip.match(/^172\.(\d+)\./);
    if (m172) {
        const oct = Number(m172[1]);
        return oct >= 16 && oct <= 31;
    }
    return false;
}
router.post('/webhook', async (req, res) => {
    try {
        const isProxied = Boolean(req.headers['x-forwarded-for'] || req.headers['x-real-ip']);
        const secret = req.headers['x-internal-secret'];
        const expectedSecret = process.env.INTERNAL_SERVICE_SECRET;
        const isMetaCloud = req.body?.object === 'whatsapp_business_account';

        if (isProxied && !isMetaCloud) {
            return res.status(403).json({ error: 'Acesso externo não autorizado ao webhook do WhatsApp.' });
        }
        if (!isMetaCloud) {
            if (secret && expectedSecret && secret !== expectedSecret) {
                return res.status(403).json({ error: 'Acesso não autorizado ao webhook do WhatsApp.' });
            }
            if (!isPrivateOrDockerIp(req.socket?.remoteAddress) && (!expectedSecret || secret !== expectedSecret)) {
                return res.status(403).json({ error: 'Origem não autorizada para o webhook interno.' });
            }
        }
        if (req.body?.object === 'whatsapp_business_account') {
            const metaCfg = meta_cloud_service_1.metaCloudService.getConfig();
            if (!metaCfg.phoneNumberId || !metaCfg.accessToken) {
                return res.status(403).json({ error: 'Meta Cloud API não configurada.' });
            }
            const result = await meta_cloud_service_1.metaCloudService.processWebhookPayload(req.body);
            return res.status(200).json(result);
        }
        const { event, data } = req.body;
        if (event === 'connection.update') {
            const prevStatus = whatsapp_service_1.whatsappService.getLocalStatus();
            whatsapp_service_1.whatsappService.updateLocalStatus({
                connected: data.connected,
                phone: data.phone,
                qr: data.qr,
                status: data.status,
            });
            if (data.connected && !prevStatus.connected) {
                console.log('🔌 Dispositivo conectado! Mantendo estado atual do bot.');
            }
            return res.json({ received: true });
        }
        if (event === 'message.received') {
            const { phone, name, content, externalId, remoteJid, type, mediaUrl, isGroup, participant, participantName, groupName, fromMe } = data;
            if (phone && (content || mediaUrl)) {
                messages_service_1.messagesService
                    .handleIncomingMessage({
                    phone,
                    name,
                    content: content || (type === 'AUDIO' ? '🎵 Áudio' : 'Anexo'),
                    externalId,
                    isSimulated: false,
                    remoteJid,
                    type,
                    mediaUrl,
                    isGroup: Boolean(isGroup || remoteJid?.endsWith('@g.us')),
                    participant,
                    participantName,
                    groupName,
                    fromMe: Boolean(fromMe),
                })
                    .catch((err) => console.error('Erro processando mensagem incoming:', err));
            }
            return res.json({ received: true });
        }
        if (event === 'call.missed') {
            const { phone, remoteJid, isVideo, callId, status } = data || {};
            if (phone) {
                messages_service_1.messagesService
                    .handleMissedCall({ phone, remoteJid, isVideo, callId, status })
                    .catch((err) => console.error('Erro processando chamada não atendida:', err));
            }
            return res.json({ received: true });
        }
        if (event === 'contacts.update') {
            const result = await history_sync_service_1.historySyncService.updateContacts(data);
            return res.json({ received: true, ...result });
        }
        if (event === 'history.sync') {
            return res.json({ received: true, importedCount: 0, disabled: true });
        }
        return res.json({ received: true });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/sync-history', async (_req, res) => {
    return res.json({
        success: false,
        disabled: true,
        message: 'Recurso de importação de histórico antigo desativado. O sistema opera exclusivamente em tempo real.',
    });
});
exports.default = router;
//# sourceMappingURL=whatsapp.controller.js.map