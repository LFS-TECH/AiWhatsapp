"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.whatsappService = exports.WhatsAppService = void 0;
const axios_1 = __importDefault(require("axios"));
const socket_1 = require("../gateway/socket");
const meta_cloud_service_1 = require("./meta-cloud.service");
const system_settings_service_1 = require("../settings/system-settings.service");
const WHATSAPP_GATEWAY_URL = process.env.WHATSAPP_GATEWAY_URL || 'http://localhost:3002';
class WhatsAppService {
    constructor() {
        this.lastStatus = {
            connected: false,
            phone: '',
            qr: '',
            status: 'DISCONNECTED',
        };
        this.phoneToJidMap = new Map();
    }
    getActiveProvider() {
        const s = system_settings_service_1.systemSettingsService.getSettings();
        return s.whatsappProvider || process.env.WHATSAPP_PROVIDER || 'BAILEYS';
    }
    getLocalStatus() {
        return { ...this.lastStatus, provider: this.getActiveProvider() };
    }
    registerJid(phone, remoteJid) {
        if (phone && remoteJid) {
            const clean = phone.replace(/\D/g, '');
            this.phoneToJidMap.set(clean, remoteJid);
            if (clean.length === 10 || clean.length === 11) {
                this.phoneToJidMap.set(`55${clean}`, remoteJid);
            }
            this.phoneToJidMap.set(phone, remoteJid);
        }
    }
    async getStatus() {
        if (this.getActiveProvider() === 'META_CLOUD') {
            const metaStatus = await meta_cloud_service_1.metaCloudService.getStatus();
            this.lastStatus = {
                connected: metaStatus.connected,
                phone: metaStatus.phone || '',
                qr: '',
                status: metaStatus.status,
            };
            return {
                ...metaStatus,
                provider: 'META_CLOUD',
            };
        }
        try {
            const res = await axios_1.default.get(`${WHATSAPP_GATEWAY_URL}/status`, { timeout: 2500 });
            this.lastStatus = { ...res.data, provider: 'BAILEYS' };
            return this.lastStatus;
        }
        catch {
            return { ...this.lastStatus, provider: 'BAILEYS' };
        }
    }
    async getQrCode() {
        if (this.getActiveProvider() === 'META_CLOUD') {
            return {
                qr: null,
                provider: 'META_CLOUD',
                message: 'A API Oficial da Meta opera via Token/Webhook e não necessita de leitura de QR Code.',
            };
        }
        try {
            const res = await axios_1.default.get(`${WHATSAPP_GATEWAY_URL}/qr`, { timeout: 2500 });
            return { ...res.data, qr: this.lastStatus.connected ? null : res.data?.qr, provider: 'BAILEYS' };
        }
        catch {
            return { qr: this.lastStatus.connected ? null : (this.lastStatus.qr || null), provider: 'BAILEYS' };
        }
    }
    async syncGroups() {
        try {
            const res = await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/groups/sync`, {}, { timeout: 30000 });
            return res.data;
        }
        catch (err) {
            return { success: false, error: err.message };
        }
    }
    async getGroupMetadata(jid) {
        try {
            const res = await axios_1.default.get(`${WHATSAPP_GATEWAY_URL}/groups/${encodeURIComponent(jid)}/metadata`, { timeout: 10000 });
            return res.data;
        }
        catch (err) {
            console.error(`Erro ao buscar metadados do grupo ${jid}:`, err.message);
            return null;
        }
    }
    async sendMessage(phone, text, buttons, jid, media, contactCard, contactCards, buttonMode, buttonStartIndex) {
        const cleanPhone = phone.replace(/\D/g, '');
        let normalizedPhone = cleanPhone;
        if (normalizedPhone.length === 10 || normalizedPhone.length === 11) {
            normalizedPhone = `55${normalizedPhone}`;
        }
        let resolvedJid = jid ||
            this.phoneToJidMap.get(cleanPhone) ||
            this.phoneToJidMap.get(normalizedPhone) ||
            this.phoneToJidMap.get(phone);
        if (resolvedJid && resolvedJid.endsWith('@s.whatsapp.net')) {
            const userPart = resolvedJid.replace('@s.whatsapp.net', '');
            if (userPart.length > 13 && !userPart.startsWith('55')) {
                resolvedJid = `${userPart}@lid`;
            }
        }
        const cardsList = Array.isArray(contactCards) && contactCards.length > 0
            ? contactCards
            : Array.isArray(contactCard)
                ? contactCard
                : contactCard && contactCard.phone
                    ? [contactCard]
                    : [];
        if (this.getActiveProvider() === 'META_CLOUD') {
            const result = await meta_cloud_service_1.metaCloudService.sendMessage(phone, text, buttons, media, cardsList, buttonMode);
            return result;
        }
        try {
            const resp = await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/send`, {
                phone,
                text,
                buttons,
                buttonMode,
                buttonStartIndex,
                jid: resolvedJid,
                mediaUrl: media?.url,
                mediaType: media?.type,
                mediaName: media?.name,
                contactCards: cardsList,
                contactCard: cardsList[0],
            }, { timeout: 30000 });
            return { sent: true, messageId: resp.data?.messageId };
        }
        catch (err) {
            console.warn(`ℹ️ Gateway WhatsApp em ${WHATSAPP_GATEWAY_URL} inacessível no momento. Mensagem registrada internamente.`);
            return { sent: false, error: err.message };
        }
    }
    async sendPresence(phone, presence = 'composing', jid) {
        const cleanPhone = phone.replace(/\D/g, '');
        const resolvedJid = jid || this.phoneToJidMap.get(cleanPhone);
        try {
            await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/presence`, { phone: cleanPhone, jid: resolvedJid, presence }, { timeout: 3000 });
        }
        catch { }
    }
    updateLocalStatus(status) {
        this.lastStatus = { ...this.lastStatus, ...status };
        (0, socket_1.emitWhatsAppStatus)(this.lastStatus);
    }
    async getSyncSettings() {
        const s = system_settings_service_1.systemSettingsService.getSettings();
        try {
            const res = await axios_1.default.get(`${WHATSAPP_GATEWAY_URL}/sync-settings`, { timeout: 2500 });
            return {
                syncOldMessages: s.syncOldMessages !== undefined ? s.syncOldMessages : (res.data?.syncOldMessages ?? true),
                syncPeriodDays: s.syncPeriodDays !== undefined ? s.syncPeriodDays : (res.data?.syncPeriodDays ?? 7),
            };
        }
        catch {
            return {
                syncOldMessages: s.syncOldMessages ?? true,
                syncPeriodDays: s.syncPeriodDays ?? 7,
            };
        }
    }
    async updateSyncSettings(syncOldMessages, syncPeriodDays) {
        const updated = system_settings_service_1.systemSettingsService.updateSettings({
            syncOldMessages,
            ...(syncPeriodDays !== undefined ? { syncPeriodDays } : {}),
        });
        try {
            const res = await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/sync-settings`, { syncOldMessages, syncPeriodDays: updated.syncPeriodDays }, { timeout: 2500 });
            return res.data;
        }
        catch {
            return { syncOldMessages, syncPeriodDays: updated.syncPeriodDays };
        }
    }
    async reconnect(options) {
        try {
            const res = await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/reconnect`, options || {}, {
                timeout: 6000,
            });
            return res.data;
        }
        catch (err) {
            console.error('Erro ao chamar /reconnect no gateway:', err.message);
            return { success: false, error: err.message };
        }
    }
    async disconnect() {
        try {
            const res = await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/disconnect`, {}, {
                timeout: 6000,
            });
            return res.data;
        }
        catch (err) {
            console.error('Erro ao chamar /disconnect no gateway:', err.message);
            return { success: false, error: err.message };
        }
    }
    async requestHistorySync(syncPeriodDays) {
        try {
            const res = await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/sync-history`, { syncPeriodDays }, { timeout: 6000 });
            return res.data;
        }
        catch (err) {
            console.error('Erro ao chamar /sync-history no gateway:', err.message);
            return { success: false, error: err.message };
        }
    }
    async getDeviceContacts() {
        return { total: 0, contacts: [] };
    }
    async getProfilePicture(phone, jid) {
        try {
            const res = await axios_1.default.get(`${WHATSAPP_GATEWAY_URL}/profile-picture`, {
                params: { phone, jid },
                timeout: 8000,
            });
            return res.data?.url || null;
        }
        catch {
            return null;
        }
    }
    async syncCallSettings(autoReject) {
        try {
            await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/call-settings`, { autoReject }, { timeout: 3000 });
        }
        catch {
        }
    }
    async clearDeviceContacts() {
        try {
            await axios_1.default.post(`${WHATSAPP_GATEWAY_URL}/clear-device-contacts`, {}, { timeout: 5000 });
        }
        catch (err) {
            console.warn('⚠️ Não foi possível limpar cache de contatos no gateway:', err.message);
        }
    }
}
exports.WhatsAppService = WhatsAppService;
exports.whatsappService = new WhatsAppService();
//# sourceMappingURL=whatsapp.service.js.map