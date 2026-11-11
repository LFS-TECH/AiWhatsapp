"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.messagesService = exports.MessagesService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
const contacts_service_1 = require("../contacts/contacts.service");
const conversations_service_1 = require("../conversations/conversations.service");
const flow_engine_service_1 = require("../flows/flow-engine.service");
const ai_service_1 = require("../ai/ai.service");
const audio_transcription_service_1 = require("../ai/audio-transcription.service");
const image_interpretation_service_1 = require("../ai/image-interpretation.service");
const tools_service_1 = require("../ai/tools.service");
const socket_1 = require("../gateway/socket");
const whatsapp_service_1 = require("../whatsapp/whatsapp.service");
const system_settings_service_1 = require("../settings/system-settings.service");
class MessagesService {
    constructor() {
        this.offHoursMessageCounters = new Map();
        this.aiFallbackCounters = new Map();
    }
    async listMessagesByConversation(conversationId) {
        const messages = await prisma_1.default.message.findMany({
            where: { conversationId },
            orderBy: { createdAt: 'asc' },
        });
        const docs = await prisma_1.default.knowledgeDocument.findMany({
            where: { attachmentUrl: { not: null } },
            select: { attachmentUrl: true, attachmentName: true },
        });
        const docMap = new Map();
        for (const d of docs) {
            if (d.attachmentUrl && d.attachmentName) {
                docMap.set(d.attachmentUrl, d.attachmentName);
            }
        }
        return messages.map((m) => {
            if (m.mediaUrl && !m.mediaName && docMap.has(m.mediaUrl)) {
                return { ...m, mediaName: docMap.get(m.mediaUrl) };
            }
            return m;
        });
    }
    async sendManualMessage(params) {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id: params.conversationId },
            include: { contact: true },
        });
        if (!conversation)
            throw new Error('Conversa não encontrada.');
        const cardsList = Array.isArray(params.contactCards) && params.contactCards.length > 0
            ? params.contactCards
            : params.contactCard && params.contactCard.phone
                ? [params.contactCard]
                : [];
        let msgType = 'TEXT';
        if (cardsList.length > 0) {
            msgType = 'CONTACT';
        }
        else if (params.mediaUrl) {
            const typeStr = (params.mediaType || '').toUpperCase();
            if (typeStr.includes('IMAGE') || typeStr.includes('FOTO'))
                msgType = 'IMAGE';
            else if (typeStr.includes('VIDEO'))
                msgType = 'VIDEO';
            else if (typeStr.includes('AUDIO'))
                msgType = 'AUDIO';
            else
                msgType = 'DOCUMENT';
        }
        let attendantName = 'Atendente';
        if (params.senderId) {
            const attendant = await prisma_1.default.user.findUnique({
                where: { id: params.senderId },
                select: { name: true, department: true },
            });
            if (attendant?.name) {
                attendantName = attendant.name;
            }
        }
        const message = await prisma_1.default.message.create({
            data: {
                conversationId: params.conversationId,
                content: params.content,
                direction: 'OUTGOING',
                senderType: 'ATTENDANT',
                senderName: attendantName,
                userId: params.senderId || null,
                type: msgType,
                mediaUrl: params.mediaUrl || null,
                mediaName: params.mediaName || null,
                contactCard: cardsList.length > 0 ? JSON.stringify(cardsList.length === 1 ? cardsList[0] : cardsList) : null,
            },
        });
        await prisma_1.default.conversation.update({
            where: { id: params.conversationId },
            data: { lastMessageAt: new Date() },
        });
        (0, socket_1.emitNewMessage)(params.conversationId, message);
        const targetJid = this.resolveTargetJid(conversation.contact);
        const mediaObj = params.mediaUrl
            ? {
                url: params.mediaUrl,
                type: params.mediaType || (msgType === 'IMAGE' ? 'image' : msgType === 'VIDEO' ? 'video' : 'document'),
                name: params.mediaName,
            }
            : undefined;
        const isGroup = conversation.contact?.department === 'Grupo WhatsApp' || conversation.contact?.whatsappId?.includes('@g.us');
        let whatsappText = params.content;
        if (!isGroup && whatsappText && !whatsappText.startsWith('*👤') && !whatsappText.includes(attendantName)) {
            whatsappText = `*👤 ${attendantName}:*\n\n${params.content}`;
        }
        await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, whatsappText, undefined, targetJid, mediaObj, cardsList);
        return message;
    }
    resolveTargetJid(contact, remoteJid) {
        if (contact.whatsappId) {
            const wid = contact.whatsappId.trim();
            if (wid.includes('@'))
                return wid;
            if (wid.includes('-') || contact.department === 'Grupo WhatsApp')
                return `${wid}@g.us`;
            if (wid.length > 13 || (!wid.startsWith('55') && wid.length >= 14)) {
                return `${wid}@lid`;
            }
            const cleanWid = wid.replace(/\D/g, '');
            if (cleanWid.length === 10 || cleanWid.length === 11) {
                return `55${cleanWid}@s.whatsapp.net`;
            }
            return `${cleanWid}@s.whatsapp.net`;
        }
        if (remoteJid && remoteJid.includes('@')) {
            return remoteJid;
        }
        if (remoteJid && remoteJid.includes('-')) {
            return `${remoteJid}@g.us`;
        }
        const clean = (contact.phone || '').replace(/\D/g, '');
        if (!clean)
            return undefined;
        if (contact.department === 'Grupo WhatsApp') {
            return `${clean}@g.us`;
        }
        if (clean.length > 13 && !clean.startsWith('55')) {
            return `${clean}@lid`;
        }
        if (clean.length === 10 || clean.length === 11) {
            return `55${clean}@s.whatsapp.net`;
        }
        return `${clean}@s.whatsapp.net`;
    }
    async applyResponseDelay(phone, isSimulated = false) {
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        if (!settings.responseDelayEnabled)
            return;
        const min = settings.responseDelayMinSeconds ?? 3;
        const max = Math.max(min, settings.responseDelayMaxSeconds ?? 5);
        const delaySec = Math.floor(Math.random() * (max - min + 1)) + min;
        const delayMs = delaySec * 1000;
        console.log(`⏳ [Tempo de Espera] Simulando digitação humana (${delaySec}s) para ${isSimulated ? 'Simulador' : `+${phone}`}...`);
        if (!isSimulated) {
            whatsapp_service_1.whatsappService.sendPresence(phone, 'composing').catch(() => { });
        }
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        if (!isSimulated) {
            whatsapp_service_1.whatsappService.sendPresence(phone, 'paused').catch(() => { });
        }
    }
    formatOffHoursNotice(template) {
        return system_settings_service_1.systemSettingsService.formatOffHoursNotice(template);
    }
    interpolateOffHoursMessage(template) {
        return this.formatOffHoursNotice(template);
    }
    async handleIncomingMessage(params) {
        const isSimulated = Boolean(params.isSimulated);
        const isGroup = Boolean(params.isGroup ||
            params.remoteJid?.endsWith('@g.us') ||
            (params.remoteJid && params.remoteJid.includes('-') && !params.remoteJid.includes('@s.whatsapp.net')));
        const cleanPhone = isSimulated
            ? params.phone
                ? params.phone.replace(/\D/g, '')
                : '5500000000000'
            : params.phone.replace(/\D/g, '');
        const groupDisplayName = isGroup ? (params.groupName || params.name || 'Grupo WhatsApp') : undefined;
        let contact = await contacts_service_1.contactsService.upsertContact({
            phone: cleanPhone,
            whatsappId: params.remoteJid ? params.remoteJid.replace(/@.*$/, '') : undefined,
            name: isSimulated
                ? (params.name || 'Colaborador de Teste')
                : (isGroup ? (groupDisplayName || 'Grupo WhatsApp') : (params.name || undefined)),
            department: isSimulated ? undefined : (isGroup ? 'Grupo WhatsApp' : undefined),
            isSimulated,
        });
        if (isGroup && groupDisplayName && groupDisplayName !== 'Grupo WhatsApp' && contact.name !== groupDisplayName) {
            contact = await prisma_1.default.contact.update({
                where: { id: contact.id },
                data: { name: groupDisplayName, department: 'Grupo WhatsApp' },
            });
        }
        if (params.remoteJid && !isSimulated) {
            whatsapp_service_1.whatsappService.registerJid(cleanPhone, params.remoteJid);
            whatsapp_service_1.whatsappService.registerJid(contact.phone, params.remoteJid);
            if (contact.whatsappId) {
                whatsapp_service_1.whatsappService.registerJid(contact.whatsappId, params.remoteJid);
            }
        }
        if (params.externalId) {
            const existing = await prisma_1.default.message.findFirst({
                where: { externalId: params.externalId },
            });
            if (existing) {
                return { handled: true, duplicate: true, message: existing, conversationId: existing.conversationId };
            }
        }
        let conversation = null;
        if (params.fromMe && !isGroup && contact.department !== 'Grupo WhatsApp') {
            conversation = await prisma_1.default.conversation.findFirst({
                where: {
                    contactId: contact.id,
                    isSimulated,
                    OR: [
                        { satisfactionSurveyStatus: { in: ['PENDING_RATING', 'ASKED_REASON', 'PENDING_REASON'] } },
                        { status: { in: ['NEW', 'WAITING_HUMAN', 'HUMAN_ACTIVE', 'AI_ACTIVE', 'WAITING_USER', 'PAUSED'] } },
                    ],
                },
                include: { contact: true, currentFlow: true },
                orderBy: { updatedAt: 'desc' },
            });
            const targetConv = conversation || await prisma_1.default.conversation.findFirst({
                where: { contactId: contact.id, isSimulated },
                orderBy: { updatedAt: 'desc' },
            });
            if (!targetConv) {
                return { handled: true, fromMe: true, ignored: true };
            }
            let isEcho = false;
            const recentOutgoingMessages = await prisma_1.default.message.findMany({
                where: {
                    conversationId: targetConv.id,
                    direction: 'OUTGOING',
                },
                orderBy: { createdAt: 'desc' },
                take: 5
            });
            const now = Date.now();
            for (const outMsg of recentOutgoingMessages) {
                const timeDiff = Math.abs(now - outMsg.createdAt.getTime());
                if (timeDiff > 60000) {
                    continue;
                }
                const outClean = (outMsg.content || '').replace(/[\W_]+/g, '').toLowerCase();
                const inClean = (params.content || '').replace(/[\W_]+/g, '').toLowerCase();
                const isContentSimilar = inClean && outClean && (outClean === inClean || outClean.includes(inClean) || inClean.includes(outClean));
                const mediaNameClean = (outMsg.mediaName || '').replace(/[\W_]+/g, '').toLowerCase();
                const isMediaNameMatch = Boolean(mediaNameClean && inClean && (inClean.includes(mediaNameClean) || mediaNameClean.includes(inClean)));
                if (isContentSimilar ||
                    isMediaNameMatch ||
                    (params.type === 'AUDIO' && outMsg.type === 'AUDIO') ||
                    (params.type === 'IMAGE' && outMsg.type === 'IMAGE') ||
                    (params.type === 'VIDEO' && outMsg.type === 'VIDEO') ||
                    (params.type === 'DOCUMENT' && outMsg.type === 'DOCUMENT')) {
                    isEcho = true;
                    if (params.externalId && !outMsg.externalId) {
                        await prisma_1.default.message.update({
                            where: { id: outMsg.id },
                            data: { externalId: params.externalId }
                        });
                    }
                    break;
                }
            }
            if (isEcho) {
                console.log(`♻️ [Eco Detectado] Mensagem de bot ignorada para não duplicar (ExternalID: ${params.externalId})`);
                return { handled: true, duplicate: true, echo: true };
            }
            if (!conversation) {
                return { handled: true, fromMe: true, ignored: true, reason: 'Conversation already finished' };
            }
            const outMsg = await prisma_1.default.message.create({
                data: {
                    conversationId: conversation.id,
                    content: params.content || 'Mensagem enviada',
                    direction: 'OUTGOING',
                    senderType: 'USER',
                    senderName: 'Atendente (WhatsApp Web/App)',
                    type: params.type || 'TEXT',
                    mediaUrl: params.mediaUrl || null,
                    externalId: params.externalId,
                },
            });
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { lastMessageAt: new Date() },
            });
            (0, socket_1.emitNewMessage)(conversation.id, outMsg);
            return { handled: true, message: outMsg, conversationId: conversation.id };
        }
        conversation = await conversations_service_1.conversationsService.getOrCreateActiveConversation(contact.id, isSimulated);
        if (isGroup || contact.department === 'Grupo WhatsApp') {
            const isFromMe = Boolean(params.fromMe);
            const memberSenderName = isFromMe
                ? 'Você'
                : (params.participantName || (params.participant ? `+${params.participant.replace(/\D/g, '')}` : 'Membro'));
            if (params.externalId) {
                const existing = await prisma_1.default.message.findFirst({
                    where: { externalId: params.externalId },
                });
                if (existing) {
                    return { handled: true, isGroup: true, message: existing, conversationId: conversation.id };
                }
            }
            console.log(`👥 [Grupo WhatsApp] Mensagem recebida no grupo ${params.remoteJid || cleanPhone} ("${contact.name}") enviada por "${memberSenderName}". O robô/IA NÃO responderá.`);
            const incomingMsgType = params.type ||
                (params.mediaUrl?.match(/\.(ogg|mp3|wav|m4a|opus)$/i)
                    ? 'AUDIO'
                    : params.mediaUrl?.match(/\.(jpg|jpeg|png|webp|gif)$/i)
                        ? 'IMAGE'
                        : 'TEXT');
            const incomingMsg = await prisma_1.default.message.create({
                data: {
                    conversationId: conversation.id,
                    content: params.content ||
                        (incomingMsgType === 'AUDIO'
                            ? '🎤 [Áudio]'
                            : incomingMsgType === 'IMAGE'
                                ? '🖼️ [Imagem]'
                                : 'Mensagem'),
                    direction: isFromMe ? 'OUTGOING' : 'INCOMING',
                    senderType: 'USER',
                    senderName: memberSenderName,
                    type: incomingMsgType,
                    mediaUrl: params.mediaUrl || null,
                    externalId: params.externalId,
                },
            });
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { lastMessageAt: new Date() },
            });
            (0, socket_1.emitNewMessage)(conversation.id, incomingMsg);
            return { handled: true, isGroup: true, message: incomingMsg, conversationId: conversation.id };
        }
        let forcedFlowId = params.forcedFlowId;
        let processedContent = params.content;
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        const isCSATPending = conversation.satisfactionSurveyStatus === 'PENDING_RATING' ||
            conversation.satisfactionSurveyStatus === 'ASKED_REASON' ||
            conversation.satisfactionSurveyStatus === 'PENDING_REASON';
        if (!isCSATPending && (contact.isIgnored || !settings.botEnabled)) {
            if (!settings.botEnabled) {
                console.log(`⏸️ [Bot Global Desativado] Mensagem de +${cleanPhone} recebida. O bot está pausado globalmente.`);
            }
            else {
                console.log(`🔇 [Contato Ignorado] Mensagem de +${cleanPhone} recebida em modo silenciado.`);
            }
            const incomingMsgType = params.type ||
                (params.mediaUrl?.match(/\.(ogg|mp3|wav|m4a|opus)$/i)
                    ? 'AUDIO'
                    : params.mediaUrl?.match(/\.(jpg|jpeg|png|webp|gif)$/i)
                        ? 'IMAGE'
                        : 'TEXT');
            const incomingMsg = await prisma_1.default.message.create({
                data: {
                    conversationId: conversation.id,
                    content: params.content ||
                        (incomingMsgType === 'AUDIO'
                            ? '🎤 [Áudio]'
                            : incomingMsgType === 'IMAGE'
                                ? '🖼️ [Imagem]'
                                : 'Mensagem'),
                    direction: 'INCOMING',
                    senderType: 'USER',
                    type: incomingMsgType,
                    mediaUrl: params.mediaUrl || null,
                    externalId: params.externalId,
                },
            });
            const updatedConv = await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { lastMessageAt: new Date() },
                include: { contact: true, assignedUser: true },
            });
            (0, socket_1.emitNewMessage)(conversation.id, incomingMsg);
            (0, socket_1.emitConversationUpdated)(updatedConv);
            return { handled: true, ignored: true, botDisabled: !settings.botEnabled, message: incomingMsg, conversationId: conversation.id };
        }
        let transcribedText = null;
        const isAudioMsg = params.type === 'AUDIO' ||
            Boolean(params.mediaUrl && params.mediaUrl.match(/\.(ogg|mp3|wav|m4a|opus)$/i));
        if (isAudioMsg && params.mediaUrl) {
            console.log(`🎧 Áudio detectado no atendimento (+${cleanPhone}). Iniciando transcrição por IA...`);
            try {
                transcribedText = await audio_transcription_service_1.audioTranscriptionService.transcribeAudio(params.mediaUrl);
                if (transcribedText) {
                    processedContent = `🎤 [Áudio Transcrito]: "${transcribedText}"`;
                }
            }
            catch (transcribeErr) {
                console.error('⚠️ Falha ao tentar transcrever áudio:', transcribeErr.message);
            }
        }
        let imageSummary = null;
        const isImageMsg = params.type === 'IMAGE' ||
            Boolean(params.mediaUrl && params.mediaUrl.match(/\.(jpg|jpeg|png|webp|gif)$/i));
        if (isImageMsg && params.mediaUrl) {
            console.log(`🖼️ Imagem detectada no atendimento (+${cleanPhone}). Interpretando via IA...`);
            try {
                const imgResult = await image_interpretation_service_1.imageInterpretationService.interpretImage(params.mediaUrl, params.content);
                if (imgResult) {
                    imageSummary = imgResult.summary;
                    processedContent = imgResult.formattedPrompt;
                }
            }
            catch (imgErr) {
                console.error('⚠️ Falha ao tentar interpretar imagem:', imgErr.message);
            }
        }
        const incomingMsgType = params.type || (isAudioMsg ? 'AUDIO' : 'TEXT');
        const incomingMsg = await prisma_1.default.message.create({
            data: {
                conversationId: conversation.id,
                content: processedContent,
                direction: 'INCOMING',
                senderType: 'USER',
                type: incomingMsgType,
                mediaUrl: params.mediaUrl || null,
                externalId: params.externalId,
                aiModel: isCSATPending ? 'CSAT_RESPONSE' : null,
            },
        });
        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: { lastMessageAt: new Date() },
        });
        (0, socket_1.emitNewMessage)(conversation.id, incomingMsg);
        if (isCSATPending) {
            const notaStr = String(params.content || '').trim();
            let rating = parseInt(notaStr, 10);
            if (isNaN(rating) || rating < 1 || rating > 5) {
                const match = notaStr.match(/[1-5]/);
                if (match) {
                    rating = parseInt(match[0], 10);
                }
                else {
                    const fallback = "Por favor, responda apenas com um número de 1 a 5 para registrarmos sua avaliação.";
                    const reply = await prisma_1.default.message.create({
                        data: {
                            conversationId: conversation.id,
                            content: fallback,
                            direction: 'OUTGOING',
                            senderType: 'AI',
                            type: 'TEXT',
                            aiGenerated: true
                        }
                    });
                    (0, socket_1.emitNewMessage)(conversation.id, reply);
                    if (!isSimulated) {
                        const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                        await whatsapp_service_1.whatsappService.sendMessage(contact.phone, fallback, undefined, targetJid);
                    }
                    return { handled: true, message: incomingMsg };
                }
            }
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    rating: rating,
                    satisfactionSurveyStatus: 'COMPLETED'
                }
            });
            const settings = system_settings_service_1.systemSettingsService.getSettings();
            const thanks = settings.csatThankYouMessage || "Agradecemos muito pela sua avaliação! Seu feedback é fundamental para continuarmos melhorando nosso atendimento. Tenha um excelente dia!";
            const reply = await prisma_1.default.message.create({
                data: {
                    conversationId: conversation.id,
                    content: thanks,
                    direction: 'OUTGOING',
                    senderType: 'AI',
                    type: 'TEXT',
                    aiGenerated: true
                }
            });
            (0, socket_1.emitNewMessage)(conversation.id, reply);
            if (!isSimulated) {
                const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                await whatsapp_service_1.whatsappService.sendMessage(contact.phone, thanks, undefined, targetJid);
            }
            try {
                await conversations_service_1.conversationsService.finalizeConversation(conversation.id, 'Avaliação concluída pelo colaborador', 'Pesquisa CSAT');
            }
            catch (finalErr) {
                console.error('⚠️ Erro ao finalizar protocolo após CSAT:', finalErr.message);
                await prisma_1.default.protocol.updateMany({
                    where: { conversationId: conversation.id, status: 'OPEN' },
                    data: { rating: rating, status: 'FINISHED', closedAt: new Date(), closedBy: 'Pesquisa CSAT' }
                });
            }
            return { handled: true, message: incomingMsg, ignored: true };
        }
        if (conversation.mode === 'MANUAL' ||
            conversation.status === 'HUMAN_ACTIVE' ||
            conversation.status === 'PAUSED') {
            console.log(`ℹ️ Mensagem recebida em conversa em atendimento humano/pausada (${conversation.id}). IA inativa.`);
            return { handled: false, message: incomingMsg };
        }
        const recentIncoming = await prisma_1.default.message.findMany({
            where: { conversationId: conversation.id, direction: 'INCOMING' },
            orderBy: { createdAt: 'desc' },
            take: 4,
        });
        if (recentIncoming.length >= 4) {
            const firstNormalized = recentIncoming[0].content.trim().toLowerCase();
            const isDigitOrMenuNav = /^\d+$/.test(firstNormalized) ||
                ['sim', 'nao', 'não', 'ok', 'voltar', 'inicio', 'menu', 'ajuda'].includes(firstNormalized);
            if (!isDigitOrMenuNav && firstNormalized.length >= 15) {
                const isRepeated4x = recentIncoming.every((m) => m.content.trim().toLowerCase() === firstNormalized);
                if (isRepeated4x) {
                    console.log(`🤖 [Anti-Loop] Bot detectado no número +${cleanPhone}: mesma mensagem repetida 4 vezes (${firstNormalized}). Finalizando chat automaticamente.`);
                    const botNotice = '🤖 *Atendimento Finalizado Automaticamente*\n\n' +
                        'Identificamos que este número pertence a outro robô ou sistema automatizado (a mesma mensagem foi enviada 4 vezes consecutivas).\n\n' +
                        'Para evitar loops infinitos entre sistemas, o atendimento foi finalizado. Caso seja um colaborador humano e necessite de suporte, por favor envie uma mensagem diferente.';
                    const botReplyMsg = await prisma_1.default.message.create({
                        data: {
                            conversationId: conversation.id,
                            content: botNotice,
                            direction: 'OUTGOING',
                            senderType: 'AI',
                            type: 'TEXT',
                            aiGenerated: true,
                            aiModel: 'Sistema Anti-Loop (Bot Detectado)',
                        },
                    });
                    (0, socket_1.emitNewMessage)(conversation.id, botReplyMsg);
                    if (!isSimulated) {
                        const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                        await whatsapp_service_1.whatsappService.sendMessage(contact.phone, botNotice, undefined, targetJid);
                    }
                    await conversations_service_1.conversationsService.finalizeConversation(conversation.id, 'Encerrado automaticamente: loop de robô detectado (mesma mensagem repetida 3 vezes consecutivas)', 'Sistema (Anti-Loop)');
                    return { handled: true, message: incomingMsg };
                }
            }
        }
        const inputForFlow = transcribedText || imageSummary || (isAudioMsg ? 'AUDIO_INPUT' : isImageMsg ? 'IMAGE_INPUT' : params.content);
        const flowResult = await flow_engine_service_1.flowEngineService.processInput({
            conversation,
            contact,
            userInput: inputForFlow,
            forcedFlowId: forcedFlowId || params.forcedFlowId,
            isAudio: isAudioMsg,
        });
        if (flowResult.handledByFlow) {
            if (!flowResult.replyMessage) {
                return { handled: true, flowResult, conversationId: conversation.id };
            }
            await this.applyResponseDelay(contact.phone, isSimulated);
            const flowName = flowResult.flowName || '';
            const modelName = flowResult.source === 'AI_KNOWLEDGE'
                ? 'IA Local (Base de Conhecimento)'
                : flowName
                    ? `Motor de Fluxos (${flowName})`
                    : 'Motor de Fluxos';
            const cardsList = Array.isArray(flowResult.contactCards) && flowResult.contactCards.length > 0
                ? flowResult.contactCards
                : flowResult.contactCard && flowResult.contactCard.phone
                    ? [flowResult.contactCard]
                    : [];
            let msgType = 'TEXT';
            if (flowResult.mediaUrl) {
                const t = String(flowResult.mediaType || '').toUpperCase();
                if (t === 'VIDEO')
                    msgType = 'VIDEO';
                else if (t === 'IMAGE')
                    msgType = 'IMAGE';
                else if (t === 'AUDIO')
                    msgType = 'AUDIO';
                else
                    msgType = 'DOCUMENT';
            }
            else if (cardsList.length > 0) {
                msgType = 'CONTACT';
            }
            else if (flowResult.buttons && flowResult.buttons.length > 0) {
                msgType = 'BUTTON';
            }
            else {
                msgType = 'TEXT';
            }
            const serializedCard = cardsList.length > 0
                ? JSON.stringify(cardsList.length === 1 ? cardsList[0] : cardsList)
                : null;
            if (flowResult.prefixMessage) {
                const prefixMsg = await prisma_1.default.message.create({
                    data: {
                        conversationId: conversation.id,
                        content: flowResult.prefixMessage,
                        direction: 'OUTGOING',
                        senderType: 'AI',
                        senderName: 'IA Central TI',
                        type: 'TEXT',
                        aiGenerated: true,
                        aiModel: modelName,
                        createdAt: new Date(),
                    },
                });
                (0, socket_1.emitNewMessage)(conversation.id, prefixMsg);
                if (!isSimulated) {
                    const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                    await whatsapp_service_1.whatsappService.sendMessage(contact.phone, flowResult.prefixMessage, undefined, targetJid);
                }
                await new Promise((resolve) => setTimeout(resolve, 1000));
            }
            const aiMsg = await prisma_1.default.message.create({
                data: {
                    conversationId: conversation.id,
                    content: flowResult.replyMessage,
                    direction: 'OUTGOING',
                    senderType: 'AI',
                    senderName: 'IA Central TI',
                    type: msgType,
                    mediaUrl: flowResult.mediaUrl || null,
                    mediaName: flowResult.mediaName || null,
                    aiGenerated: true,
                    aiModel: modelName,
                    buttons: flowResult.buttons ? JSON.stringify(flowResult.buttons) : null,
                    contactCard: serializedCard,
                    createdAt: new Date(Date.now() + 100),
                },
            });
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { lastMessageAt: new Date() },
            });
            (0, socket_1.emitNewMessage)(conversation.id, aiMsg);
            if (!isSimulated) {
                const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                const sendResult = await whatsapp_service_1.whatsappService.sendMessage(contact.phone, flowResult.replyMessage, flowResult.buttons, targetJid, flowResult.mediaUrl
                    ? {
                        url: flowResult.mediaUrl,
                        type: flowResult.mediaType,
                        name: flowResult.mediaName,
                    }
                    : undefined, cardsList, undefined, flowResult.buttonMode, flowResult.buttonStartIndex);
                if (sendResult?.messageId) {
                    aiMsg.externalId = sendResult.messageId;
                    await prisma_1.default.message.update({
                        where: { id: aiMsg.id },
                        data: { externalId: sendResult.messageId },
                    }).catch(() => { });
                }
            }
            return { handled: true, flowResult, message: aiMsg, conversationId: conversation.id };
        }
        const settings6 = system_settings_service_1.systemSettingsService.getSettings();
        const contextMsgs = settings6.contextMemoryMessages ?? 3;
        const history = await prisma_1.default.message.findMany({
            where: { conversationId: conversation.id },
            orderBy: { createdAt: 'desc' },
            take: contextMsgs * 2,
        });
        const formattedHistory = history
            .reverse()
            .slice(-contextMsgs)
            .map((m) => ({
            role: m.direction === 'INCOMING' ? 'user' : 'assistant',
            content: m.content,
        }));
        let variables = {};
        try {
            variables = JSON.parse(conversation.flowVariables || '{}');
        }
        catch { }
        const aiResult = await ai_service_1.aiService.generateResponse({
            userMessage: params.content,
            contact,
            conversation,
            variables,
            history: formattedHistory,
        });
        const settings6b = system_settings_service_1.systemSettingsService.getSettings();
        if (settings6b.kbConfirmBeforeReply &&
            aiResult._kbPending &&
            !aiResult._isConfirmReply) {
            const pendingDoc = aiResult._kbPending;
            const confirmMsg = (settings6b.kbConfirmMessage || 'Encontrei informações sobre *{title}*. Posso te ajudar com isso?')
                .replace('{title}', pendingDoc.title || 'este assunto');
            let fv = {};
            try {
                fv = JSON.parse(conversation.flowVariables || '{}');
            }
            catch { }
            fv._pendingKbDocId = pendingDoc.id;
            fv._pendingKbTitle = pendingDoc.title;
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { flowVariables: JSON.stringify(fv), lastMessageAt: new Date() }
            });
            this.aiFallbackCounters.delete(conversation.id);
            const confirmButtons = [
                { text: '✅ Sim, me ajude', value: 'KB_CONFIRM_YES' },
                { text: '❌ Não, outra dúvida', value: 'KB_CONFIRM_NO' },
            ];
            await this.applyResponseDelay(contact.phone, isSimulated);
            const confirmMsgDb = await prisma_1.default.message.create({
                data: {
                    conversationId: conversation.id,
                    content: confirmMsg,
                    direction: 'OUTGOING',
                    senderType: 'AI',
                    senderName: 'IA Central TI',
                    type: 'BUTTON',
                    aiGenerated: true,
                    aiModel: 'IA Local (Confirmação KB)',
                    buttons: JSON.stringify(confirmButtons),
                }
            });
            (0, socket_1.emitNewMessage)(conversation.id, confirmMsgDb);
            if (!isSimulated) {
                const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                await whatsapp_service_1.whatsappService.sendMessage(contact.phone, confirmMsg, confirmButtons, targetJid, undefined, undefined, undefined, 'interactive');
            }
            return { handled: true, message: incomingMsg, conversationId: conversation.id };
        }
        if (settings6b.aiFallbackEnabled && aiResult._isFallback) {
            const currentCount = (this.aiFallbackCounters.get(conversation.id) || 0) + 1;
            this.aiFallbackCounters.set(conversation.id, currentCount);
            if (currentCount >= (settings6b.aiFallbackMaxAttempts ?? 2)) {
                this.aiFallbackCounters.delete(conversation.id);
                if (settings6b.aiFallbackAction === 'TRANSFER_HUMAN') {
                    if (!system_settings_service_1.systemSettingsService.isWithinBusinessHours()) {
                        const offHoursNotice = this.formatOffHoursNotice(settings6b.businessHoursMessage);
                        const offHoursButtons = [
                            { text: '🚨 Plantão TI (Emergência)', value: 'PLANTAO_TI' },
                            { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                        ];
                        await this.applyResponseDelay(contact.phone, isSimulated);
                        const offHoursMsgDb = await prisma_1.default.message.create({
                            data: {
                                conversationId: conversation.id,
                                content: offHoursNotice,
                                direction: 'OUTGOING',
                                senderType: 'AI',
                                senderName: 'IA Central TI',
                                type: 'BUTTON',
                                aiGenerated: true,
                                aiModel: 'Aviso Fora do Horário Comercial',
                                buttons: JSON.stringify(offHoursButtons),
                            },
                        });
                        (0, socket_1.emitNewMessage)(conversation.id, offHoursMsgDb);
                        if (!isSimulated) {
                            const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                            await whatsapp_service_1.whatsappService.sendMessage(contact.phone, offHoursNotice, offHoursButtons, targetJid);
                        }
                        return { handled: true, message: offHoursMsgDb, conversationId: conversation.id };
                    }
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: { status: 'WAITING_HUMAN', mode: 'MANUAL', lastMessageAt: new Date() },
                    });
                    const transferMsg = settings6b.aiFallbackTransferMessage || 'Transferindo para um atendente...';
                    await this.applyResponseDelay(contact.phone, isSimulated);
                    const transferMsgDb = await prisma_1.default.message.create({
                        data: {
                            conversationId: conversation.id,
                            content: transferMsg,
                            direction: 'OUTGOING',
                            senderType: 'AI',
                            senderName: 'IA Central TI',
                            type: 'TEXT',
                            aiGenerated: true,
                            aiModel: 'IA Local (Fallback Transferência)',
                        }
                    });
                    try {
                        await tools_service_1.toolsService.createNotification({
                            recipientName: 'Luis Fernando',
                            title: 'Transferência por Falha da IA',
                            content: `A IA não conseguiu entender a solicitação de ${contact.name || contact.phone} após várias tentativas.`,
                            conversationId: conversation.id,
                        });
                    }
                    catch (err) {
                        console.error('Failed to create notification', err);
                    }
                    const updatedConversation = await prisma_1.default.conversation.findUnique({
                        where: { id: conversation.id },
                        include: { contact: true }
                    });
                    if (updatedConversation) {
                        (0, socket_1.emitConversationUpdated)(updatedConversation);
                    }
                    (0, socket_1.emitNewMessage)(conversation.id, transferMsgDb);
                    if (!isSimulated) {
                        const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                        await whatsapp_service_1.whatsappService.sendMessage(contact.phone, transferMsg, undefined, targetJid, undefined, undefined, undefined, 'text');
                    }
                    return { handled: true, message: incomingMsg, conversationId: conversation.id };
                }
                const menuMsg = settings6b.aiFallbackMenuMessage || 'Como posso te ajudar?';
                const menuButtons = settings6b.knowledgeFallbackButtons || [
                    { text: '💬 Falar com Atendente', value: 'FALAR_HUMANO' },
                    { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                    { text: '❌ Finalizar Chat', value: 'FINALIZAR_CHAT' },
                ];
                await this.applyResponseDelay(contact.phone, isSimulated);
                const menuMsgDb = await prisma_1.default.message.create({
                    data: {
                        conversationId: conversation.id,
                        content: menuMsg,
                        direction: 'OUTGOING',
                        senderType: 'AI',
                        senderName: 'IA Central TI',
                        type: 'BUTTON',
                        aiGenerated: true,
                        aiModel: 'IA Local (Menu Fallback)',
                        buttons: JSON.stringify(menuButtons),
                    }
                });
                (0, socket_1.emitNewMessage)(conversation.id, menuMsgDb);
                if (!isSimulated) {
                    const targetJid = this.resolveTargetJid(contact, params.remoteJid);
                    await whatsapp_service_1.whatsappService.sendMessage(contact.phone, menuMsg, menuButtons, targetJid, undefined, undefined, undefined, 'interactive');
                }
                return { handled: true, message: incomingMsg, conversationId: conversation.id };
            }
        }
        else if (!aiResult._isFallback) {
            this.aiFallbackCounters.delete(conversation.id);
        }
        await this.applyResponseDelay(contact.phone, isSimulated);
        let msgType = 'TEXT';
        if (aiResult.attachmentUrl) {
            const explicitType = String(aiResult.attachmentType || '').toUpperCase();
            const url = String(aiResult.attachmentUrl).toLowerCase();
            if (url.match(/\.(mp4|mov|webm|avi|mkv|3gp)$/i)) {
                msgType = 'VIDEO';
            }
            else if (explicitType === 'IMAGE' || url.match(/\.(jpg|jpeg|png|webp|gif|svg|bmp)$/i)) {
                msgType = 'IMAGE';
            }
            else if (explicitType === 'AUDIO' || url.match(/\.(ogg|mp3|wav|m4a|aac|opus)$/i)) {
                msgType = 'AUDIO';
            }
            else {
                msgType = 'DOCUMENT';
            }
        }
        else if (aiResult.buttons && aiResult.buttons.length > 0) {
            msgType = 'BUTTON';
        }
        else {
            msgType = 'TEXT';
        }
        const aiMsg = await prisma_1.default.message.create({
            data: {
                conversationId: conversation.id,
                content: aiResult.content,
                direction: 'OUTGOING',
                senderType: 'AI',
                senderName: 'IA Central TI',
                type: msgType,
                mediaUrl: aiResult.attachmentUrl || null,
                mediaName: aiResult.attachmentName || null,
                aiGenerated: true,
                aiModel: aiResult.modelUsed,
                buttons: aiResult.buttons ? JSON.stringify(aiResult.buttons) : null,
            },
        });
        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: { lastMessageAt: new Date() },
        });
        (0, socket_1.emitNewMessage)(conversation.id, aiMsg);
        if (!isSimulated) {
            const targetJid = this.resolveTargetJid(contact, params.remoteJid);
            const sendResult = await whatsapp_service_1.whatsappService.sendMessage(contact.phone, aiResult.content, aiResult.buttons, targetJid, aiResult.attachmentUrl
                ? {
                    url: aiResult.attachmentUrl,
                    type: aiResult.attachmentType || (msgType === 'IMAGE' ? 'image' : msgType === 'VIDEO' ? 'video' : 'document'),
                    name: aiResult.attachmentName || undefined,
                }
                : undefined);
            if (sendResult?.messageId) {
                aiMsg.externalId = sendResult.messageId;
                await prisma_1.default.message.update({
                    where: { id: aiMsg.id },
                    data: { externalId: sendResult.messageId },
                }).catch(() => { });
            }
        }
        return { handled: true, aiResult, message: aiMsg, conversationId: conversation.id };
    }
    async handleMissedCall(params) {
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        if (!settings.missedCallEnabled) {
            console.log(`📞 [Chamada Não Atendida] Módulo de chamadas desativado. Ignorando chamada de ${params.phone}.`);
            return { handled: false, reason: 'disabled' };
        }
        const cleanPhone = (params.phone || '').replace(/\D/g, '');
        if (!cleanPhone)
            return { handled: false, reason: 'invalid_phone' };
        console.log(`📞 [Chamada Não Atendida] Processando ligação de +${cleanPhone} (Vídeo: ${params.isVideo}, Status: ${params.status})...`);
        const contact = await contacts_service_1.contactsService.upsertContact({
            phone: cleanPhone,
            name: params.callerName,
            whatsappId: params.remoteJid ? params.remoteJid.replace(/@.*$/, '') : undefined,
        });
        if (params.remoteJid) {
            whatsapp_service_1.whatsappService.registerJid(cleanPhone, params.remoteJid);
            whatsapp_service_1.whatsappService.registerJid(contact.phone, params.remoteJid);
        }
        const conversation = await conversations_service_1.conversationsService.getOrCreateActiveConversation(contact.id, false);
        const isAutoRejected = params.status === 'rejected_auto';
        const callTypeDesc = params.isVideo ? 'vídeo' : 'voz';
        const incomingText = isAutoRejected
            ? `📞 Ligação de ${callTypeDesc} recusada automaticamente pelo sistema`
            : `📞 Chamada de ${callTypeDesc} não atendida`;
        const incomingMsg = await prisma_1.default.message.create({
            data: {
                conversationId: conversation.id,
                content: incomingText,
                direction: 'INCOMING',
                senderType: 'USER',
                senderName: contact.name || `Contato ${cleanPhone.slice(-4)}`,
                type: 'TEXT',
                externalId: params.callId,
            },
        });
        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: { lastMessageAt: new Date() },
        });
        (0, socket_1.emitNewMessage)(conversation.id, incomingMsg);
        if (contact.isIgnored) {
            console.log(`🔇 [Contato Ignorado] Ligação de +${cleanPhone} registrada no histórico em silêncio. Sem resposta automática.`);
            return { handled: true, ignored: true, message: incomingMsg };
        }
        (0, socket_1.emitNotification)({
            id: `call_${Date.now()}`,
            title: isAutoRejected ? '📞 Chamada Recusada Automaticamente' : '📞 Chamada Não Atendida',
            content: `Ligação de ${callTypeDesc} recebida de ${contact.name || cleanPhone} (${cleanPhone}) ${isAutoRejected ? 'foi recusada automaticamente pelo sistema' : 'não foi atendida'}.`,
            type: 'ALERT',
            createdAt: new Date().toISOString(),
            read: false,
        });
        if (conversation.mode === 'MANUAL' ||
            conversation.status === 'HUMAN_ACTIVE' ||
            conversation.status === 'PAUSED') {
            console.log(`📞 [Chamada Não Atendida] Conversa ${conversation.id} está em atendimento humano/pausada. Registrado apenas no histórico.`);
            return { handled: true, message: incomingMsg, humanActive: true };
        }
        const noticeContent = isAutoRejected
            ? (settings.missedCallAutoRejectMessage ||
                '📞 *Ligação Recusada - Suporte de TI Tocantins*\n\n' +
                    'Olá! Notamos que você tentou nos ligar por voz/vídeo pelo WhatsApp.\n\n' +
                    'ℹ️ *Aviso importante:*\n' +
                    'Este canal corporativo atende exclusivamente através de *mensagens de texto e áudio*, além da abertura de chamados no sistema.\n\n' +
                    'Por favor, digite aqui a sua dúvida, problema ou solicitação (ou envie mensagem de áudio). Nossa equipe e a IA irão te atender por aqui!')
            : (settings.missedCallMessage ||
                '📞 *Chamada Não Atendida - Suporte de TI Tocantins*\n\n' +
                    'Olá! Identificamos que você nos ligou e no momento não pudemos atender sua chamada de voz/vídeo.\n\n' +
                    'ℹ️ *Orientações:*\n' +
                    'Para agilizar seu atendimento, por favor descreva aqui por mensagem de texto ou áudio a sua necessidade ou solicitação. Nossa equipe de TI dará retorno assim que possível!');
        const hasRedirectFlow = Boolean(settings.missedCallRedirectFlowId);
        const missedCallButtons = hasRedirectFlow
            ? [{ text: '📋 Ver Opções de Atendimento', value: 'INICIAR_FLUXO_PERDIDA' }]
            : undefined;
        if (hasRedirectFlow) {
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { currentFlowId: settings.missedCallRedirectFlowId },
            });
        }
        const noticeMsg = await prisma_1.default.message.create({
            data: {
                conversationId: conversation.id,
                content: noticeContent,
                direction: 'OUTGOING',
                senderType: 'AI',
                senderName: 'Central de Suporte TI',
                type: missedCallButtons ? 'BUTTON' : 'TEXT',
                aiGenerated: true,
                aiModel: isAutoRejected ? 'Recusa Automática de Chamada' : 'Aviso de Chamada Não Atendida',
                buttons: missedCallButtons ? JSON.stringify(missedCallButtons) : null,
            },
        });
        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: { lastMessageAt: new Date() },
        });
        (0, socket_1.emitNewMessage)(conversation.id, noticeMsg);
        const targetJid = this.resolveTargetJid(contact, params.remoteJid);
        await whatsapp_service_1.whatsappService.sendMessage(contact.phone, noticeContent, missedCallButtons, targetJid, undefined, undefined, undefined, missedCallButtons ? 'interactive' : 'text');
        if (settings.missedCallAction === 'FLOW' && hasRedirectFlow) {
            try {
                const flowResult = await flow_engine_service_1.flowEngineService.processInput({
                    conversation,
                    contact,
                    userInput: '[CHAMADA_PERDIDA]',
                    forcedFlowId: settings.missedCallRedirectFlowId,
                });
                if (flowResult && flowResult.replyMessage) {
                    const flowMsg = await prisma_1.default.message.create({
                        data: {
                            conversationId: conversation.id,
                            content: flowResult.replyMessage,
                            direction: 'OUTGOING',
                            senderType: 'AI',
                            senderName: 'IA Central TI',
                            type: flowResult.buttons && flowResult.buttons.length > 0 ? 'BUTTON' : 'TEXT',
                            aiGenerated: true,
                            aiModel: 'Motor de Fluxos (Chamada Perdida)',
                            buttons: flowResult.buttons ? JSON.stringify(flowResult.buttons) : null,
                            mediaUrl: flowResult.mediaUrl || null,
                            mediaName: flowResult.mediaName || null,
                        },
                    });
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: { lastMessageAt: new Date() },
                    });
                    (0, socket_1.emitNewMessage)(conversation.id, flowMsg);
                    const sendResult = await whatsapp_service_1.whatsappService.sendMessage(contact.phone, flowResult.replyMessage, flowResult.buttons, targetJid, flowResult.mediaUrl ? { url: flowResult.mediaUrl } : undefined, undefined, undefined, flowResult.buttons && flowResult.buttons.length > 0 ? 'interactive' : 'text');
                    if (sendResult?.messageId) {
                        flowMsg.externalId = sendResult.messageId;
                        await prisma_1.default.message.update({
                            where: { id: flowMsg.id },
                            data: { externalId: sendResult.messageId },
                        }).catch(() => { });
                    }
                }
            }
            catch (flowErr) {
                console.error('Erro ao redirecionar para fluxo de chamada perdida:', flowErr.message);
            }
        }
        return { handled: true, action: settings.missedCallAction || 'MESSAGE', message: noticeMsg };
    }
}
exports.MessagesService = MessagesService;
exports.messagesService = new MessagesService();
//# sourceMappingURL=messages.service.js.map