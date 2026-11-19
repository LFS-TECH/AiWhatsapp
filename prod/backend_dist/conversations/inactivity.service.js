"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inactivityService = exports.InactivityService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const prisma_1 = __importDefault(require("../common/prisma"));
const socket_1 = require("../gateway/socket");
const whatsapp_service_1 = require("../whatsapp/whatsapp.service");
const conversations_service_1 = require("./conversations.service");
const system_settings_service_1 = require("../settings/system-settings.service");
const DEFAULT_SETTINGS = {
    enabled: true,
    timeoutMinutes: 5,
    message: 'Olá! Notamos que você não respondeu há algum tempo. Você ainda está aí? Deseja continuar com o seu atendimento?',
    buttons: [
        { text: 'Sim, continuar', value: 'CONTINUAR' },
        { text: 'Encerrar atendimento', value: 'ENCERRAR' },
    ],
    autoCloseMinutes: 10,
    autoCloseMessage: 'Atendimento finalizado automaticamente por inatividade. Caso precise de suporte novamente, basta mandar uma mensagem ou dizer "Oi"!',
    manualCloseMessage: 'Atendimento encerrado a seu pedido. Caso precise de nova ajuda com o Protheus ou TI, basta nos enviar um "Oi"! Tenha um ótimo dia.',
};
class InactivityService {
    constructor() {
        this.workerInterval = null;
        this.isChecking = false;
        const storageDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage');
        if (!fs_1.default.existsSync(storageDir)) {
            fs_1.default.mkdirSync(storageDir, { recursive: true });
        }
        this.configPath = path_1.default.join(storageDir, 'inactivity-config.json');
        this.settings = this.loadSettings();
    }
    loadSettings() {
        try {
            if (fs_1.default.existsSync(this.configPath)) {
                const raw = fs_1.default.readFileSync(this.configPath, 'utf-8');
                return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
            }
        }
        catch (err) {
            console.error('Erro ao ler inactivity-config.json:', err);
        }
        return DEFAULT_SETTINGS;
    }
    getSettings() {
        return this.settings;
    }
    updateSettings(newSettings) {
        this.settings = {
            ...this.settings,
            ...newSettings,
            timeoutMinutes: Math.max(1, Number(newSettings.timeoutMinutes) || 5),
            autoCloseMinutes: Math.max(1, Number(newSettings.autoCloseMinutes) || 10),
        };
        try {
            fs_1.default.writeFileSync(this.configPath, JSON.stringify(this.settings, null, 2), 'utf-8');
        }
        catch (err) {
            console.error('Erro ao gravar inactivity-config.json:', err);
        }
        return this.settings;
    }
    async checkInactivity() {
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        if (!sysSettings.botEnabled || !this.settings.enabled)
            return;
        if (this.isChecking) {
            console.log('⏱️ [InactivityWorker] Checagem anterior ainda em execução. Ignorando disparo concorrente.');
            return;
        }
        this.isChecking = true;
        try {
            const timeoutMs = this.settings.timeoutMinutes * 60 * 1000;
            const autoCloseMs = this.settings.autoCloseMinutes * 60 * 1000;
            const now = Date.now();
            const cutoffTime = new Date(now - timeoutMs);
            const csatTimeoutMinutes = sysSettings.csatMaxResponseMinutes ? Math.max(1, sysSettings.csatMaxResponseMinutes) : 30;
            const csatCutoffTime = new Date(now - csatTimeoutMinutes * 60 * 1000);
            const pendingSurveys = await prisma_1.default.conversation.findMany({
                where: {
                    satisfactionSurveyStatus: { in: ['PENDING_RATING', 'PENDING_REASON'] },
                    lastMessageAt: { lte: csatCutoffTime },
                },
                include: {
                    contact: true,
                },
            });
            for (const conv of pendingSurveys) {
                await prisma_1.default.conversation.update({
                    where: { id: conv.id },
                    data: {
                        satisfactionSurveyStatus: 'EXPIRED',
                        lastMessageAt: new Date(),
                    },
                });
                const feedbackCloseMsg = sysSettings.csatTimeoutMessage ||
                    '🔒 *Atendimento Finalizado por Inatividade*\n\n' +
                        'Informamos que o seu atendimento foi finalizado. O seu feedback é muito importante para a melhoria contínua dos nossos serviços e procedimentos.\n\n' +
                        'Caso necessite de novo suporte, basta nos enviar uma mensagem ou dizer "Oi"! Tenha um ótimo dia.';
                const sysMsg = await prisma_1.default.message.create({
                    data: {
                        conversationId: conv.id,
                        content: feedbackCloseMsg,
                        direction: 'OUTGOING',
                        senderType: 'AI',
                        senderName: 'Pesquisa de Satisfação',
                        type: 'TEXT',
                        aiGenerated: true,
                        aiModel: 'Encerramento Automático (Inatividade)',
                    },
                });
                (0, socket_1.emitNewMessage)(conv.id, sysMsg);
                if (!conv.isSimulated && conv.contact?.phone) {
                    await whatsapp_service_1.whatsappService.sendMessage(conv.contact.phone, feedbackCloseMsg);
                }
                const openProtocol = await prisma_1.default.protocol.findFirst({
                    where: { conversationId: conv.id, status: 'OPEN' },
                });
                if (openProtocol) {
                    await conversations_service_1.conversationsService.finalizeConversation(conv.id, 'Finalizado por inatividade durante a pesquisa de satisfação', 'Sistema (Timeout CSAT)');
                }
                else if (conv.status !== 'FINISHED') {
                    await conversations_service_1.conversationsService.finalizeConversation(conv.id, 'Finalizado por inatividade durante a pesquisa de satisfação', 'Sistema (Inatividade)');
                }
            }
            const idleConversations = await prisma_1.default.conversation.findMany({
                where: {
                    status: {
                        in: [
                            'NEW',
                            'IDENTIFICATION',
                            'WAITING_USER',
                            'AI_ACTIVE',
                            'WAITING_TICKET',
                        ],
                    },
                    mode: 'AI_AUTOMATIC',
                    lastMessageAt: { lte: cutoffTime },
                },
                include: {
                    contact: true,
                    messages: {
                        orderBy: { createdAt: 'desc' },
                        take: 1,
                    },
                },
            });
            for (const conv of idleConversations) {
                const lastMsg = conv.messages[0];
                if (!lastMsg)
                    continue;
                if (lastMsg.direction === 'INCOMING')
                    continue;
                const timeSinceLastMsg = now - new Date(lastMsg.createdAt).getTime();
                const isFollowUpMsg = lastMsg.content.includes('Você ainda está aí?') ||
                    lastMsg.content.includes(this.settings.message.slice(0, 30));
                if (isFollowUpMsg) {
                    if (timeSinceLastMsg >= autoCloseMs) {
                        const autoCloseText = this.settings.autoCloseMessage ||
                            DEFAULT_SETTINGS.autoCloseMessage;
                        const closingMsg = await prisma_1.default.message.create({
                            data: {
                                conversationId: conv.id,
                                content: autoCloseText,
                                direction: 'OUTGOING',
                                senderType: 'AI',
                                senderName: 'IA Central TI',
                                type: 'TEXT',
                                aiGenerated: true,
                                aiModel: 'Encerramento Automático (Inatividade)',
                            },
                        });
                        (0, socket_1.emitNewMessage)(conv.id, closingMsg);
                        if (!conv.isSimulated && conv.contact?.phone) {
                            const sendResult = await whatsapp_service_1.whatsappService.sendMessage(conv.contact.phone, autoCloseText).catch(() => null);
                            if (sendResult?.messageId) {
                                await prisma_1.default.message.update({
                                    where: { id: closingMsg.id },
                                    data: { externalId: sendResult.messageId },
                                }).catch(() => { });
                            }
                        }
                        await conversations_service_1.conversationsService.finalizeConversation(conv.id, 'Finalizado por inatividade', 'Sistema (Inatividade)');
                    }
                    continue;
                }
                const followUpMsg = await prisma_1.default.message.create({
                    data: {
                        conversationId: conv.id,
                        content: this.settings.message,
                        direction: 'OUTGOING',
                        senderType: 'AI',
                        type: 'BUTTON',
                        aiGenerated: true,
                        aiModel: 'Lembrete de Inatividade',
                        buttons: JSON.stringify(this.settings.buttons),
                    },
                });
                await prisma_1.default.conversation.update({
                    where: { id: conv.id },
                    data: {
                        status: 'WAITING_USER',
                        lastMessageAt: new Date(),
                    },
                });
                (0, socket_1.emitNewMessage)(conv.id, followUpMsg);
                if (!conv.isSimulated && conv.contact?.phone) {
                    const sendResult = await whatsapp_service_1.whatsappService.sendMessage(conv.contact.phone, this.settings.message, this.settings.buttons).catch(() => null);
                    if (sendResult?.messageId) {
                        await prisma_1.default.message.update({
                            where: { id: followUpMsg.id },
                            data: { externalId: sendResult.messageId },
                        }).catch(() => { });
                    }
                }
            }
        }
        catch (err) {
            console.error('Erro na checagem de inatividade:', err);
        }
        finally {
            this.isChecking = false;
        }
    }
    startWorker(intervalMs = 30000) {
        if (this.workerInterval)
            return;
        this.workerInterval = setInterval(() => {
            this.checkInactivity().catch((e) => console.error('Erro no worker de inatividade:', e));
        }, intervalMs);
        console.log(`⏱️ Worker de Inatividade iniciado (intervalo de checagem: ${intervalMs / 1000}s)`);
    }
    stopWorker() {
        if (this.workerInterval) {
            clearInterval(this.workerInterval);
            this.workerInterval = null;
        }
    }
}
exports.InactivityService = InactivityService;
exports.inactivityService = new InactivityService();
//# sourceMappingURL=inactivity.service.js.map