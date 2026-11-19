"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.conversationsService = exports.ConversationsService = void 0;
exports.generateProtocolNumber = generateProtocolNumber;
const prisma_1 = __importDefault(require("../common/prisma"));
const state_machine_service_1 = require("./state-machine.service");
const socket_1 = require("../gateway/socket");
const system_settings_service_1 = require("../settings/system-settings.service");
const contacts_service_1 = require("../contacts/contacts.service");
const whatsapp_service_1 = require("../whatsapp/whatsapp.service");
const ai_service_1 = require("../ai/ai.service");
async function generateProtocolNumber() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;
    const lastProtocol = await prisma_1.default.protocol.findFirst({
        where: {
            number: {
                startsWith: datePrefix,
            },
        },
        orderBy: {
            number: 'desc',
        },
    });
    let nextSeq = 1;
    if (lastProtocol && lastProtocol.number.length >= 14) {
        const lastSeqStr = lastProtocol.number.slice(-6);
        const parsedSeq = parseInt(lastSeqStr, 10);
        if (!isNaN(parsedSeq)) {
            nextSeq = parsedSeq + 1;
        }
    }
    let candidate = `${datePrefix}${String(nextSeq).padStart(6, '0')}`;
    let exists = await prisma_1.default.protocol.findUnique({ where: { number: candidate } });
    while (exists) {
        nextSeq++;
        candidate = `${datePrefix}${String(nextSeq).padStart(6, '0')}`;
        exists = await prisma_1.default.protocol.findUnique({ where: { number: candidate } });
    }
    return candidate;
}
class ConversationsService {
    async listConversations(params) {
        const where = {};
        if (!params.includeSimulated) {
            where.isSimulated = false;
            where.contact = {
                isSimulated: false,
                phone: { not: '5500000000000' },
            };
        }
        const andConditions = [
            {
                OR: [
                    { messages: { some: {} } },
                    { mode: 'MANUAL' },
                    { status: { in: ['WAITING_HUMAN', 'AI_ACTIVE', 'HUMAN_ACTIVE', 'WAITING_USER', 'NEW'] } },
                ],
            },
        ];
        if (params.onlyQueue) {
            where.status = 'WAITING_HUMAN';
            where.assignedUserId = null;
        }
        else if (params.onlyMine && params.currentUserId) {
            where.assignedUserId = params.currentUserId;
            where.status = { notIn: ['FINISHED', 'RESOLVED', 'CANCELLED', 'NO_RESPONSE'] };
        }
        else {
            if (params.status) {
                where.status = params.status;
            }
            else {
                where.status = { notIn: ['FINISHED', 'RESOLVED', 'CANCELLED', 'NO_RESPONSE'] };
            }
            if (params.assignedUserId) {
                where.assignedUserId = params.assignedUserId;
            }
        }
        if (params.category) {
            where.category = params.category;
        }
        if (params.search) {
            andConditions.push({
                OR: [
                    { contact: { name: { contains: params.search, mode: 'insensitive' } } },
                    { contact: { phone: { contains: params.search } } },
                    { ticketNumber: { contains: params.search } },
                    { currentProtocolNumber: { contains: params.search } },
                ],
            });
        }
        if (params.userRole === 'ATTENDANT') {
            if (params.assignedUserId && params.assignedUserId !== params.currentUserId) {
                where.assignedUserId = params.currentUserId || '__none__';
            }
            andConditions.push({
                OR: [
                    { assignedUserId: params.currentUserId || '__none__' },
                    { assignedUserId: null },
                ],
            });
        }
        if (andConditions.length > 0) {
            where.AND = andConditions;
        }
        const conversations = await prisma_1.default.conversation.findMany({
            where,
            include: {
                contact: true,
                assignedUser: { select: { id: true, name: true, email: true, department: true } },
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
                _count: {
                    select: {
                        messages: {
                            where: {
                                OR: [
                                    { senderType: 'AI' },
                                    { aiGenerated: true },
                                ],
                            },
                        },
                    },
                },
            },
            orderBy: { lastMessageAt: 'desc' },
        });
        const seenContacts = new Set();
        const deduplicated = [];
        for (const conv of conversations) {
            if (params.userRole === 'ATTENDANT') {
                if (conv.assignedUserId && conv.assignedUserId !== params.currentUserId) {
                    continue;
                }
            }
            if (!seenContacts.has(conv.contactId)) {
                seenContacts.add(conv.contactId);
                deduplicated.push({
                    ...conv,
                    hasAiParticipation: Boolean(conv._count?.messages && conv._count.messages > 0) ||
                        conv.mode === 'AI_AUTOMATIC' ||
                        conv.status === 'AI_ACTIVE',
                });
            }
        }
        return deduplicated;
    }
    async getConversationById(id) {
        const conv = await prisma_1.default.conversation.findUnique({
            where: { id },
            include: {
                contact: true,
                assignedUser: { select: { id: true, name: true, email: true, department: true } },
                messages: {
                    orderBy: { createdAt: 'asc' },
                    include: {
                        user: { select: { id: true, name: true, role: true, department: true } },
                    },
                },
                currentFlow: { include: { nodes: true } },
                _count: {
                    select: {
                        messages: {
                            where: {
                                OR: [
                                    { senderType: 'AI' },
                                    { aiGenerated: true },
                                ],
                            },
                        },
                    },
                },
            },
        });
        if (conv) {
            conv.hasAiParticipation =
                Boolean(conv._count?.messages && conv._count.messages > 0) ||
                    conv.messages.some((m) => m.senderType === 'AI' || m.aiGenerated) ||
                    conv.mode === 'AI_AUTOMATIC' ||
                    conv.status === 'AI_ACTIVE';
        }
        return conv;
    }
    async getInitialFlow() {
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        if (settings.priorityFlowEnabled && settings.priorityFlowId) {
            const priorityFlow = await prisma_1.default.flow.findUnique({
                where: { id: settings.priorityFlowId },
            });
            if (priorityFlow && priorityFlow.active) {
                return priorityFlow;
            }
        }
        return prisma_1.default.flow.findFirst({
            where: { active: true },
            orderBy: [{ priorityLevel: 'asc' }, { createdAt: 'desc' }],
        });
    }
    async getOrCreateActiveConversation(contactId, isSimulated = false) {
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        let conversation = await prisma_1.default.conversation.findFirst({
            where: {
                contactId,
                isSimulated,
                OR: [
                    { satisfactionSurveyStatus: { in: ['PENDING_RATING', 'ASKED_REASON', 'PENDING_REASON'] } },
                    { status: { in: ['NEW', 'WAITING_HUMAN', 'HUMAN_ACTIVE', 'AI_ACTIVE', 'WAITING_USER', 'PAUSED'] } },
                ],
            },
            include: {
                contact: true,
                currentFlow: true,
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
            },
            orderBy: { updatedAt: 'desc' },
        });
        if (!conversation) {
            const contactObj = await prisma_1.default.contact.findUnique({ where: { id: contactId } });
            const contactIsGroup = Boolean(contactObj?.department === 'Grupo WhatsApp' ||
                contactObj?.whatsappId?.includes('@g.us') ||
                contactObj?.phone?.includes('@g.us'));
            const shouldCreateProtocol = !contactIsGroup && sysSettings.botEnabled;
            const protocolNumber = shouldCreateProtocol ? await generateProtocolNumber() : null;
            const initialFlow = await this.getInitialFlow();
            conversation = await prisma_1.default.conversation.create({
                data: {
                    contactId,
                    status: 'NEW',
                    mode: contactIsGroup || !sysSettings.botEnabled ? 'MANUAL' : 'AI_AUTOMATIC',
                    currentFlowId: contactIsGroup || !sysSettings.botEnabled ? null : initialFlow?.id,
                    currentNodeId: contactIsGroup || !sysSettings.botEnabled ? null : (initialFlow?.initialNodeId || 'node_start'),
                    currentProtocolNumber: protocolNumber,
                    priority: 'NORMAL',
                    isSimulated,
                    startedAt: new Date(),
                },
                include: {
                    contact: true,
                    currentFlow: true,
                    messages: { orderBy: { createdAt: 'desc' }, take: 1 },
                },
            });
            if (shouldCreateProtocol && protocolNumber) {
                await prisma_1.default.protocol.create({
                    data: {
                        number: protocolNumber,
                        contactId,
                        conversationId: conversation.id,
                        status: 'OPEN',
                        startedAt: new Date(),
                        isSimulated: Boolean(isSimulated),
                    },
                });
            }
            if (!isSimulated) {
                (0, socket_1.emitConversationUpdated)(conversation);
            }
        }
        return conversation;
    }
    async preserveTranscriptsForConversations(conversationIds) {
        if (!conversationIds || conversationIds.length === 0)
            return;
        const protocols = await prisma_1.default.protocol.findMany({
            where: { conversationId: { in: conversationIds }, transcript: null },
            select: { id: true, conversationId: true }
        });
        if (protocols.length === 0)
            return;
        for (const prot of protocols) {
            if (!prot.conversationId)
                continue;
            const messages = await prisma_1.default.message.findMany({
                where: { conversationId: prot.conversationId },
                orderBy: { createdAt: 'asc' },
                include: { conversation: { include: { contact: true } } }
            });
            if (messages.length > 0) {
                const conversation = messages[0].conversation;
                const transcript = messages
                    .map((m) => `[${m.createdAt.toISOString().slice(0, 16).replace('T', ' ')}] ${m.senderType === 'USER' ? conversation.contact?.name || 'Colaborador' : m.senderName || 'Atendente/IA'}: ${m.content}`)
                    .join('\n');
                await prisma_1.default.protocol.update({
                    where: { id: prot.id },
                    data: { transcript }
                });
            }
        }
    }
    async deleteConversation(id) {
        await this.preserveTranscriptsForConversations([id]);
        await prisma_1.default.protocol.updateMany({
            where: { conversationId: id },
            data: { conversationId: null },
        });
        await prisma_1.default.notification.deleteMany({ where: { conversationId: id } });
        await prisma_1.default.message.deleteMany({ where: { conversationId: id } });
        return prisma_1.default.conversation.delete({
            where: { id },
        });
    }
    async purgeConversations(options) {
        let scope = 'empty';
        let includeGroups = false;
        if (typeof options === 'string') {
            scope = options;
        }
        else if (options && typeof options === 'object') {
            scope = options.scope || 'empty';
            includeGroups = Boolean(options.includeGroups);
        }
        let totalDeletedConvs = 0;
        let totalDeletedMsgs = 0;
        const groupWhere = {
            OR: [
                { contact: { department: 'Grupo WhatsApp' } },
                { contact: { whatsappId: { contains: '@g.us' } } },
            ],
        };
        if (scope === 'clear_groups' || scope === 'delete_groups' || scope === 'groups' || includeGroups) {
            const groupConvs = await prisma_1.default.conversation.findMany({
                where: groupWhere,
                select: { id: true },
            });
            const groupIds = groupConvs.map((g) => g.id);
            if (groupIds.length > 0) {
                await this.preserveTranscriptsForConversations(groupIds);
                if (scope === 'delete_groups') {
                    await prisma_1.default.protocol.updateMany({
                        where: { conversationId: { in: groupIds } },
                        data: { conversationId: null },
                    });
                    await prisma_1.default.notification.deleteMany({ where: { conversationId: { in: groupIds } } });
                    const resMsgs = await prisma_1.default.message.deleteMany({ where: { conversationId: { in: groupIds } } });
                    totalDeletedMsgs += resMsgs.count;
                    const resConvs = await prisma_1.default.conversation.deleteMany({ where: { id: { in: groupIds } } });
                    totalDeletedConvs += resConvs.count;
                }
                else {
                    const resMsgs = await prisma_1.default.message.deleteMany({
                        where: { conversationId: { in: groupIds } },
                    });
                    totalDeletedMsgs += resMsgs.count;
                }
            }
            if (scope === 'clear_groups' || scope === 'delete_groups' || scope === 'groups') {
                return { deletedCount: totalDeletedConvs, deletedMessagesCount: totalDeletedMsgs };
            }
        }
        let groupIdsForExclude = [];
        if (scope !== 'groups' && scope !== 'clear_groups' && scope !== 'delete_groups') {
            const gConvs = await prisma_1.default.conversation.findMany({
                where: groupWhere,
                select: { id: true },
            });
            groupIdsForExclude = gConvs.map((g) => g.id);
        }
        const directWhere = {
            id: { notIn: groupIdsForExclude },
        };
        if (scope === 'finished') {
            directWhere.status = { in: ['FINISHED', 'CANCELLED', 'RESOLVED', 'NO_RESPONSE'] };
        }
        else if (scope === 'empty') {
            directWhere.messages = { none: {} };
        }
        const directConvs = await prisma_1.default.conversation.findMany({
            where: directWhere,
            select: { id: true },
        });
        const directIds = directConvs.map((c) => c.id);
        if (directIds.length > 0) {
            await this.preserveTranscriptsForConversations(directIds);
            if (scope === 'messages_only') {
                const resMsgs = await prisma_1.default.message.deleteMany({
                    where: { conversationId: { in: directIds } },
                });
                totalDeletedMsgs += resMsgs.count;
            }
            else {
                await prisma_1.default.protocol.updateMany({
                    where: { conversationId: { in: directIds } },
                    data: { conversationId: null },
                });
                await prisma_1.default.notification.deleteMany({ where: { conversationId: { in: directIds } } });
                await prisma_1.default.message.deleteMany({ where: { conversationId: { in: directIds } } });
                const resConvs = await prisma_1.default.conversation.deleteMany({ where: { id: { in: directIds } } });
                totalDeletedConvs += resConvs.count;
            }
        }
        return { deletedCount: totalDeletedConvs, deletedMessagesCount: totalDeletedMsgs };
    }
    async takeoverConversation(id, userId) {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id },
            include: { contact: true },
        });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const attendant = await prisma_1.default.user.findUnique({ where: { id: userId } });
        const attendantName = attendant?.name || 'Atendente';
        state_machine_service_1.stateMachineService.validateTransition(conversation.status, 'HUMAN_ACTIVE');
        const updated = await prisma_1.default.conversation.update({
            where: { id },
            data: {
                status: 'HUMAN_ACTIVE',
                mode: 'MANUAL',
                assignedUserId: userId,
                lastMessageAt: new Date(),
            },
            include: { contact: true, assignedUser: true },
        });
        const isGroup = Boolean(conversation.contact?.department === 'Grupo WhatsApp' ||
            conversation.contact?.whatsappId?.includes('@g.us') ||
            conversation.contact?.phone?.includes('@g.us'));
        const sysMsg = await prisma_1.default.message.create({
            data: {
                conversationId: id,
                content: `👤 Atendimento assumido por ${attendantName}`,
                direction: 'OUTGOING',
                senderType: 'SYSTEM',
                senderName: 'Sistema',
                type: 'SYSTEM',
            },
        });
        (0, socket_1.emitNewMessage)(id, sysMsg);
        if (!conversation.isSimulated && conversation.contact?.phone && !isGroup) {
            try {
                const welcomeText = `👋 Olá! O(a) atendente *${attendantName}* assumiu seu atendimento e já vai te responder.`;
                await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, welcomeText);
                const noticeMsg = await prisma_1.default.message.create({
                    data: {
                        conversationId: id,
                        content: welcomeText,
                        direction: 'OUTGOING',
                        senderType: 'SYSTEM',
                        senderName: attendantName,
                        type: 'TEXT',
                    },
                });
                (0, socket_1.emitNewMessage)(id, noticeMsg);
            }
            catch (err) {
                console.error('Erro ao notificar início de atendimento humano:', err);
            }
        }
        (0, socket_1.emitConversationUpdated)(updated);
        return updated;
    }
    async pauseAI(id) {
        const conversation = await prisma_1.default.conversation.findUnique({ where: { id } });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const updated = await prisma_1.default.conversation.update({
            where: { id },
            data: {
                status: 'PAUSED',
                mode: 'MANUAL',
            },
            include: { contact: true, assignedUser: true },
        });
        (0, socket_1.emitConversationUpdated)(updated);
        return updated;
    }
    async resumeAI(id) {
        const conversation = await prisma_1.default.conversation.findUnique({ where: { id } });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const updated = await prisma_1.default.conversation.update({
            where: { id },
            data: {
                status: 'AI_ACTIVE',
                mode: 'AI_AUTOMATIC',
            },
            include: { contact: true, assignedUser: true },
        });
        (0, socket_1.emitConversationUpdated)(updated);
        return updated;
    }
    async transferConversation(id, targetUserId, notes, transferByUserName) {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id },
            include: { contact: true, assignedUser: true },
        });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const isQueue = !targetUserId || targetUserId === 'QUEUE' || targetUserId === 'null';
        let targetUser = null;
        let transferNoticeText = '';
        let sysLogText = '';
        if (isQueue) {
            transferNoticeText =
                '📋 *Atendimento Transferido*\n\nVocê foi transferido para a nossa lista de espera. Em breve um de nossos atendentes irá te atender. Por favor, aguarde um momento!';
            sysLogText = transferByUserName
                ? `🔄 Atendimento transferido para a Lista de Espera por ${transferByUserName}${notes ? ` (Motivo: ${notes})` : ''}`
                : `🔄 Atendimento transferido para a Lista de Espera${notes ? ` (Motivo: ${notes})` : ''}`;
        }
        else {
            targetUser = await prisma_1.default.user.findUnique({ where: { id: targetUserId } });
            if (!targetUser)
                throw new Error('Atendente de destino não encontrado.');
            // Transferência permitida mesmo que o atendente esteja ocupado/offline
            transferNoticeText = `👤 *Atendimento Transferido*\n\nSeu atendimento foi transferido para o(a) atendente *${targetUser.name}*${targetUser.department ? ` (${targetUser.department})` : ''}, que dará continuidade ao seu chamado em instantes.`;
            sysLogText = transferByUserName
                ? `🔄 Atendimento transferido para ${targetUser.name} por ${transferByUserName}${notes ? ` (Motivo: ${notes})` : ''}`
                : `🔄 Atendimento transferido para ${targetUser.name}${notes ? ` (Motivo: ${notes})` : ''}`;
        }
        const updated = await prisma_1.default.conversation.update({
            where: { id },
            data: {
                assignedUserId: isQueue ? null : targetUser.id,
                status: isQueue ? 'WAITING_HUMAN' : 'HUMAN_ACTIVE',
                mode: 'MANUAL',
                lastMessageAt: new Date(),
            },
            include: { contact: true, assignedUser: true },
        });
        const sysMsg = await prisma_1.default.message.create({
            data: {
                conversationId: id,
                content: sysLogText,
                direction: 'OUTGOING',
                senderType: 'SYSTEM',
                senderName: 'Sistema',
                type: 'SYSTEM',
            },
        });
        (0, socket_1.emitNewMessage)(id, sysMsg);
        const isGroup = Boolean(conversation.contact?.department === 'Grupo WhatsApp' ||
            conversation.contact?.whatsappId?.includes('@g.us') ||
            conversation.contact?.phone?.includes('@g.us'));
        if (!conversation.isSimulated && conversation.contact?.phone && !isGroup) {
            try {
                await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, transferNoticeText);
                const clientNoticeMsg = await prisma_1.default.message.create({
                    data: {
                        conversationId: id,
                        content: transferNoticeText,
                        direction: 'OUTGOING',
                        senderType: 'SYSTEM',
                        senderName: 'Central de Atendimento',
                        type: 'TEXT',
                    },
                });
                (0, socket_1.emitNewMessage)(id, clientNoticeMsg);
            }
            catch (err) {
                console.error('Erro ao enviar aviso de transferência no WhatsApp:', err);
            }
        }
        (0, socket_1.emitConversationUpdated)(updated);
        return updated;
    }
    async handleManualAttendantFinalize(conversationId, attendantUserId, notes, closedBy = 'Atendente') {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id: conversationId },
            include: { contact: true, assignedUser: true },
        });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const isGroup = Boolean(conversation.contact?.department === 'Grupo WhatsApp' ||
            conversation.contact?.whatsappId?.includes('@g.us') ||
            conversation.contact?.phone?.includes('@g.us'));
        if (isGroup) {
            return this.finalizeConversation(conversationId, notes, closedBy);
        }
        const targetUserId = attendantUserId || conversation.assignedUserId;
        let attendant = null;
        if (targetUserId) {
            attendant = await prisma_1.default.user.findUnique({
                where: { id: targetUserId },
                select: { id: true, name: true, department: true, signatureCardUrl: true, phone: true, role: true },
            });
        }
        const attendantName = attendant?.name || closedBy || 'Atendente';
        const attendantDept = attendant?.department ? ` • ${attendant.department}` : '';
        const activeProtocol = await prisma_1.default.protocol.findFirst({
            where: { conversationId, status: 'OPEN' },
            orderBy: { createdAt: 'desc' },
        });
        const protocolNumber = activeProtocol?.number || conversation.currentProtocolNumber || '';
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        const isNoticeEnabled = sysSettings.attendantFinalizeMessageEnabled !== false;
        let finalizeNotice = '';
        if (isNoticeEnabled) {
            const template = sysSettings.attendantFinalizeMessageTemplate ||
                '✅ *Atendimento Finalizado*\n\nSeu atendimento foi concluído por *{atendente}*{departamento}.';
            let rendered = template
                .replace(/\{atendente\}/gi, attendantName)
                .replace(/\{departamento\}/gi, attendantDept)
                .replace(/\{setor\}/gi, attendant?.department || '')
                .replace(/\{cargo\}/gi, attendant?.role ? (attendant.role === 'ADMIN' ? 'Administrador' : 'Atendente') : '')
                .replace(/\{ramal\}/gi, attendant?.phone ? `Ramal: ${attendant.phone}` : '')
                .replace(/\{telefone\}/gi, attendant?.phone || '');
            if (sysSettings.attendantFinalizeIncludeProtocol && protocolNumber) {
                rendered = rendered.replace(/\{protocolo\}/gi, `\nProtocolo: *#${protocolNumber}*`);
                if (!rendered.includes(protocolNumber)) {
                    rendered += `\nProtocolo: *#${protocolNumber}*`;
                }
            }
            else {
                rendered = rendered.replace(/\{protocolo\}/gi, '').trim();
            }
            finalizeNotice = rendered.trim();
        }
        let targetJid;
        if (conversation.contact?.whatsappId) {
            const wid = conversation.contact.whatsappId.trim();
            if (wid.includes('@'))
                targetJid = wid;
            else if (wid.length > 13 || (!wid.startsWith('55') && wid.length >= 14))
                targetJid = `${wid}@lid`;
            else
                targetJid = `${wid.replace(/\D/g, '')}@s.whatsapp.net`;
        }
        if (attendant?.signatureCardUrl) {
            const mediaUrl = attendant.signatureCardUrl;
            if (!conversation.isSimulated && conversation.contact?.phone) {
                await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, finalizeNotice, undefined, targetJid, {
                    url: mediaUrl,
                    type: 'image',
                    name: `assinatura_${attendantName.toLowerCase().replace(/\s+/g, '_')}.png`,
                });
            }
            const signatureMsg = await prisma_1.default.message.create({
                data: {
                    conversationId,
                    userId: attendant.id,
                    senderType: 'ATTENDANT',
                    senderName: attendantName,
                    type: 'IMAGE',
                    direction: 'OUTGOING',
                    content: finalizeNotice,
                    mediaUrl: attendant.signatureCardUrl,
                    mediaName: `assinatura_${attendantName.toLowerCase().replace(/\s+/g, '_')}.png`,
                    createdAt: new Date(),
                },
            });
            (0, socket_1.emitNewMessage)(conversationId, signatureMsg);
            console.log(`✅ [Encarte] Enviado para ${conversation.contact.phone} por ${attendantName}`);
        }
        else if (finalizeNotice) {
            if (!conversation.isSimulated && conversation.contact?.phone) {
                await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, finalizeNotice, undefined, targetJid);
            }
            const textMsg = await prisma_1.default.message.create({
                data: {
                    conversationId,
                    userId: attendant?.id || null,
                    senderType: 'ATTENDANT',
                    senderName: attendantName,
                    type: 'TEXT',
                    direction: 'OUTGOING',
                    content: finalizeNotice,
                    createdAt: new Date(),
                },
            });
            (0, socket_1.emitNewMessage)(conversationId, textMsg);
            console.log(`✅ [Encerramento] Mensagem enviada para ${conversation.contact.phone} por ${attendantName}`);
        }
        if (activeProtocol) {
            await prisma_1.default.protocol.update({
                where: { id: activeProtocol.id },
                data: { closedBy: attendantName },
            });
        }
        const shouldSendCsat = sysSettings.csatEnabled !== false && sysSettings.csatTrigger !== 'AI_ONLY';
        if (shouldSendCsat) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            await this.requestSatisfactionSurvey(conversationId);
            const now = new Date();
            const updated = await prisma_1.default.conversation.update({
                where: { id: conversationId },
                data: {
                    status: 'FINISHED',
                    mode: 'AI_AUTOMATIC',
                    satisfactionSurveyStatus: 'PENDING_RATING',
                    closedAt: now,
                    lastMessageAt: now,
                },
                include: { contact: true, assignedUser: true },
            });
            (0, socket_1.emitConversationUpdated)(updated);
            return updated;
        }
        return this.finalizeConversation(conversationId, notes, attendantName);
    }
    async sendAttendantSignatureCard(conversationId, attendantUserId) {
        try {
            const conversation = await prisma_1.default.conversation.findUnique({
                where: { id: conversationId },
                include: { contact: true, assignedUser: true },
            });
            if (!conversation || !conversation.contact)
                return;
            const isGroup = Boolean(conversation.contact.department === 'Grupo WhatsApp' ||
                conversation.contact.whatsappId?.includes('@g.us') ||
                conversation.contact.phone?.includes('@g.us'));
            if (isGroup)
                return;
            const targetUserId = attendantUserId || conversation.assignedUserId;
            if (!targetUserId)
                return;
            const attendant = await prisma_1.default.user.findUnique({
                where: { id: targetUserId },
                select: { id: true, name: true, department: true, signatureCardUrl: true, phone: true },
            });
            if (!attendant || !attendant.signatureCardUrl)
                return;
            const mediaUrl = attendant.signatureCardUrl;
            const caption = `Atendimento finalizado por ${attendant.name} • ${attendant.department || 'Atendimento'}`;
            const sendResult = await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, caption, undefined, conversation.contact.whatsappId || undefined, {
                url: mediaUrl,
                type: 'image',
                name: `assinatura_${attendant.name.toLowerCase().replace(/\\s+/g, '_')}.png`,
            });
            const msg = await prisma_1.default.message.create({
                data: {
                    conversationId,
                    userId: attendant.id,
                    senderType: 'ATTENDANT',
                    senderName: attendant.name,
                    type: 'IMAGE',
                    direction: 'OUTGOING',
                    content: caption,
                    mediaUrl: attendant.signatureCardUrl,
                    mediaName: `assinatura_${attendant.name.toLowerCase().replace(/\\s+/g, '_')}.png`,
                    externalId: sendResult?.messageId || null,
                    createdAt: new Date(),
                },
            });
            (0, socket_1.emitNewMessage)(conversationId, msg);
            console.log(`✅ [Assinatura Digital] Encarte enviado para ${conversation.contact.phone} por ${attendant.name}`);
        }
        catch (err) {
            console.error('⚠️ [Assinatura Digital] Erro ao enviar encarte do atendente:', err.message);
        }
    }
    async finalizeConversation(id, notes, closedBy = 'Atendente') {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id },
            include: { contact: true },
        });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const activeProtocol = await prisma_1.default.protocol.findFirst({
            where: {
                conversationId: id,
                status: 'OPEN',
            },
            orderBy: { createdAt: 'desc' },
        });
        let protocolNum = activeProtocol?.number;
        if (!protocolNum) {
            if (conversation.currentProtocolNumber) {
                const existingProto = await prisma_1.default.protocol.findUnique({ where: { number: conversation.currentProtocolNumber } });
                if (!existingProto) {
                    protocolNum = conversation.currentProtocolNumber;
                }
            }
            if (!protocolNum) {
                protocolNum = await generateProtocolNumber();
            }
        }
        let problemSummary = '';
        try {
            const vars = JSON.parse(conversation.flowVariables || '{}');
            problemSummary = vars.problema || vars.motivo || '';
        }
        catch { }
        const now = new Date();
        const startTime = activeProtocol?.startedAt || conversation.startedAt || conversation.createdAt;
        const durationSeconds = Math.max(1, Math.round((now.getTime() - new Date(startTime).getTime()) / 1000));
        const messages = await prisma_1.default.message.findMany({
            where: { conversationId: id },
            orderBy: { createdAt: 'asc' },
        });
        const transcript = messages
            .map((m) => `[${m.createdAt.toISOString().slice(0, 16).replace('T', ' ')}] ${m.senderType === 'USER' ? conversation.contact?.name || 'Colaborador' : m.senderName || 'Atendente/IA'}: ${m.content}`)
            .join('\n');
        let aiSummary = '';
        try {
            aiSummary = await ai_service_1.aiService.generateConversationSummary(messages, conversation.contact);
        }
        catch (err) {
            console.error('Erro ao gerar resumo da IA:', err);
            aiSummary = `Atendimento concluído. Total de ${messages.length} mensagens trocadas.`;
        }
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        const isGroup = Boolean(conversation.contact?.department === 'Grupo WhatsApp' ||
            conversation.contact?.whatsappId?.includes('@g.us') ||
            conversation.contact?.phone?.includes('@g.us'));
        const wasHuman = conversation.mode === 'MANUAL' || conversation.status === 'HUMAN_ACTIVE';
        const closedByStr = typeof closedBy === 'string' ? closedBy : 'Atendente';
        const shouldTriggerCSAT = settings.csatEnabled &&
            !isGroup &&
            closedByStr !== 'Pesquisa CSAT' &&
            closedByStr !== 'Fluxo de Avaliação' &&
            !closedByStr.includes('Avaliação') &&
            closedByStr !== 'Sistema (Inatividade)' &&
            closedByStr !== 'Sistema (Timeout CSAT)' &&
            Boolean(conversation.contact?.phone) &&
            (settings.csatTrigger === 'ALWAYS' ||
                (settings.csatTrigger === 'AI_ONLY' && !wasHuman) ||
                (settings.csatTrigger === 'HUMAN_ONLY' && wasHuman));
        if (shouldTriggerCSAT) {
            if (settings.evaluationFlowId) {
                try {
                    const { flowEngineService } = require('../flows/flow-engine.service');
                    const triggeredFlow = await flowEngineService.triggerEvaluationFlow(id);
                    if (triggeredFlow) {
                        const updated = await prisma_1.default.conversation.findUnique({
                            where: { id },
                            include: { contact: true, assignedUser: true },
                        });
                        return updated || conversation;
                    }
                }
                catch (err) {
                    console.error('Erro ao disparar fluxo de avaliação:', err);
                }
            }
            const updated = await prisma_1.default.conversation.update({
                where: { id },
                data: {
                    status: 'FINISHED',
                    closedAt: now,
                    lastMessageAt: now,
                },
                include: { contact: true, assignedUser: true },
            });
            (0, socket_1.emitConversationUpdated)(updated);
            try {
                await this.requestSatisfactionSurvey(id);
            }
            catch (err) {
                console.error('Erro ao disparar pesquisa de satisfação automática:', err);
            }
            return updated;
        }
        if (!isGroup) {
            if (activeProtocol) {
                await prisma_1.default.protocol.update({
                    where: { id: activeProtocol.id },
                    data: {
                        status: 'FINISHED',
                        closedAt: now,
                        durationSeconds,
                        closedBy: activeProtocol?.closedBy || closedBy,
                        ticketNumber: conversation.ticketNumber || undefined,
                        problemSummary: problemSummary || undefined,
                        flowVariables: conversation.flowVariables,
                        rating: conversation.rating || undefined,
                        feedbackReason: conversation.feedbackReason || undefined,
                        aiSummary,
                        transcript,
                        isSimulated: Boolean(conversation.isSimulated),
                    },
                });
            }
            else {
                await prisma_1.default.protocol.create({
                    data: {
                        number: protocolNum,
                        contactId: conversation.contactId,
                        conversationId: id,
                        status: 'FINISHED',
                        ticketNumber: conversation.ticketNumber || undefined,
                        problemSummary: problemSummary || undefined,
                        flowVariables: conversation.flowVariables,
                        rating: conversation.rating || undefined,
                        feedbackReason: conversation.feedbackReason || undefined,
                        aiSummary,
                        transcript,
                        startedAt: startTime,
                        closedAt: now,
                        durationSeconds,
                        closedBy: activeProtocol?.closedBy || closedBy,
                        isSimulated: Boolean(conversation.isSimulated),
                    },
                });
            }
        }
        const updated = await prisma_1.default.conversation.update({
            where: { id },
            data: {
                status: 'FINISHED',
                closedAt: now,
                lastMessageAt: now,
                currentProtocolNumber: protocolNum || conversation.currentProtocolNumber,
            },
            include: { contact: true, assignedUser: true },
        });
        (0, socket_1.emitConversationUpdated)(updated);
        if (!isGroup) {
            const ticketInfo = conversation.ticketNumber ? ` • Chamado #${conversation.ticketNumber}` : '';
            const sysMsg = await prisma_1.default.message.create({
                data: {
                    conversationId: id,
                    content: `🔒 Atendimento Finalizado • Protocolo #${protocolNum}${ticketInfo}`,
                    direction: 'OUTGOING',
                    senderType: 'SYSTEM',
                    type: 'SYSTEM',
                    createdAt: new Date(),
                },
            });
            (0, socket_1.emitNewMessage)(id, sysMsg);
        }
        return updated;
    }
    async requestSatisfactionSurvey(id) {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id },
            include: { contact: true },
        });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        if (conversation.contact?.department === 'Grupo WhatsApp' || conversation.contact?.whatsappId?.endsWith('@g.us')) {
            console.log(`👥 [CSAT Ignorado] A conversa ${id} é um Grupo WhatsApp. Pesquisa cancelada.`);
            return;
        }
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        if (settings.csatEnabled === false) {
            console.log(`⚠️ [CSAT Desativado] Pesquisa de satisfação desativada globalmente.`);
            return;
        }
        await prisma_1.default.conversation.update({
            where: { id },
            data: {
                satisfactionSurveyStatus: 'PENDING_RATING',
                lastMessageAt: new Date(),
            },
        });
        const fallbackText = `⭐ *Pesquisa de Satisfação de Atendimento*\n\n` +
            `Como você avalia o suporte que acabou de receber de 1 a 5 estrelas?\n\n` +
            `1️⃣ 1 - Muito Ruim\n` +
            `2️⃣ 2 - Ruim\n` +
            `3️⃣ 3 - Regular\n` +
            `4️⃣ 4 - Bom\n` +
            `5️⃣ 5 - Excelente!\n\n` +
            `_Basta nos responder com o número da sua nota (1 a 5)._`;
        const surveyText = settings.csatMessage || fallbackText;
        const surveyMsg = await prisma_1.default.message.create({
            data: {
                conversationId: id,
                content: surveyText,
                direction: 'OUTGOING',
                senderType: 'AI',
                senderName: 'Pesquisa de Satisfação',
                type: 'TEXT',
                aiGenerated: true,
            },
        });
        (0, socket_1.emitNewMessage)(id, surveyMsg);
        if (!conversation.isSimulated && conversation.contact?.phone) {
            let targetJid;
            if (conversation.contact.whatsappId) {
                const wid = conversation.contact.whatsappId.trim();
                if (wid.includes('@'))
                    targetJid = wid;
                else if (wid.length > 13 || (!wid.startsWith('55') && wid.length >= 14))
                    targetJid = `${wid}@lid`;
                else
                    targetJid = `${wid.replace(/\D/g, '')}@s.whatsapp.net`;
            }
            await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, surveyText, undefined, targetJid);
        }
        return surveyMsg;
    }
    async getConversationProtocols(conversationId) {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id: conversationId },
            select: { contactId: true, isSimulated: true },
        });
        if (!conversation)
            return [];
        return prisma_1.default.protocol.findMany({
            where: {
                isSimulated: Boolean(conversation.isSimulated),
                OR: [
                    { conversationId },
                    { contactId: conversation.contactId },
                ],
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async startManualConversation(params) {
        let contact = null;
        if (params.contactId) {
            contact = await prisma_1.default.contact.findUnique({ where: { id: params.contactId } });
        }
        if (!contact && (params.phone || params.whatsappId)) {
            const cleanPhone = (params.phone || '').replace(/\D/g, '') || (params.whatsappId || '').replace(/\D/g, '');
            contact = await contacts_service_1.contactsService.upsertContact({
                phone: cleanPhone,
                whatsappId: params.whatsappId,
                name: params.name || undefined,
            });
        }
        if (!contact) {
            throw new Error('Contato ou telefone válido é obrigatório para iniciar conversa.');
        }
        let conversation = await prisma_1.default.conversation.findFirst({
            where: {
                contactId: contact.id,
                status: { notIn: ['FINISHED', 'CANCELLED', 'RESOLVED'] },
                isSimulated: false,
            },
            orderBy: { createdAt: 'desc' },
        });
        const contactIsGroup = Boolean(contact.department === 'Grupo WhatsApp' ||
            contact.whatsappId?.includes('@g.us') ||
            contact.phone?.includes('@g.us'));
        if (conversation) {
            conversation = await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    mode: 'MANUAL',
                    status: 'HUMAN_ACTIVE',
                    assignedUserId: params.attendantId,
                },
                include: {
                    contact: true,
                    assignedUser: { select: { id: true, name: true, email: true } },
                    messages: { orderBy: { createdAt: 'desc' }, take: 1 },
                },
            });
        }
        else {
            const protocolNumber = contactIsGroup ? null : await generateProtocolNumber();
            conversation = await prisma_1.default.conversation.create({
                data: {
                    contactId: contact.id,
                    status: 'HUMAN_ACTIVE',
                    mode: 'MANUAL',
                    assignedUserId: params.attendantId,
                    currentProtocolNumber: protocolNumber,
                    isSimulated: false,
                },
                include: {
                    contact: true,
                    assignedUser: { select: { id: true, name: true, email: true } },
                    messages: { orderBy: { createdAt: 'desc' }, take: 1 },
                },
            });
            if (protocolNumber) {
                await prisma_1.default.protocol.create({
                    data: {
                        number: protocolNumber,
                        conversationId: conversation.id,
                        contactId: contact.id,
                        status: 'OPEN',
                        isSimulated: false,
                    },
                });
            }
        }
        (0, socket_1.emitConversationUpdated)(conversation);
        return conversation;
    }
}
exports.ConversationsService = ConversationsService;
exports.conversationsService = new ConversationsService();
//# sourceMappingURL=conversations.service.js.map