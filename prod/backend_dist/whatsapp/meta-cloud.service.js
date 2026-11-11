"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.metaCloudService = exports.MetaCloudService = void 0;
const axios_1 = __importDefault(require("axios"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const system_settings_service_1 = require("../settings/system-settings.service");
const messages_service_1 = require("../messages/messages.service");
class MetaCloudService {
    constructor() {
        this.recentMessageIds = new Set();
        this.maxCacheSize = 2000;
    }
    getConfig() {
        const s = system_settings_service_1.systemSettingsService.getSettings();
        const accessToken = s.metaCloudAccessToken || process.env.META_CLOUD_ACCESS_TOKEN || '';
        const phoneNumberId = s.metaCloudPhoneNumberId || process.env.META_CLOUD_PHONE_NUMBER_ID || '';
        const wabaId = s.metaCloudWabaId || process.env.META_CLOUD_WABA_ID || '';
        const verifyToken = s.metaCloudVerifyToken || process.env.META_CLOUD_VERIFY_TOKEN || 'tocantins_meta_token_secret';
        const apiVersion = s.metaCloudApiVersion || process.env.META_CLOUD_API_VERSION || 'v20.0';
        const publicUrl = s.metaCloudPublicUrl || process.env.BACKEND_URL || 'http://localhost:3001';
        return {
            accessToken,
            phoneNumberId,
            wabaId,
            verifyToken,
            apiVersion,
            publicUrl: publicUrl.replace(/\/$/, ''),
        };
    }
    verifyWebhookToken(mode, token, challenge) {
        const config = this.getConfig();
        if (mode === 'subscribe' && token === config.verifyToken) {
            console.log('✅ [Meta Cloud] Webhook validado com sucesso pela Meta!');
            return challenge;
        }
        console.warn('⚠️ [Meta Cloud] Falha na validação do Webhook. Token incorreto ou modo inválido:', { mode, token });
        return null;
    }
    async getStatus() {
        const { accessToken, phoneNumberId, apiVersion } = this.getConfig();
        if (!accessToken || !phoneNumberId) {
            return {
                connected: false,
                status: 'NOT_CONFIGURED',
                provider: 'META_CLOUD',
                error: 'Credenciais da Meta Cloud API (Token de Acesso ou Phone Number ID) não configuradas.',
                qr: null,
            };
        }
        try {
            const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}?fields=display_phone_number,verified_name,code_verification_status,quality_rating`;
            const res = await axios_1.default.get(url, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
                timeout: 8000,
            });
            const data = res.data;
            return {
                connected: true,
                status: 'CONNECTED',
                provider: 'META_CLOUD',
                phone: data.display_phone_number || '',
                verifiedName: data.verified_name || '',
                qualityRating: data.quality_rating || 'UNKNOWN',
                codeVerificationStatus: data.code_verification_status,
                qr: null,
            };
        }
        catch (err) {
            const errorMsg = err.response?.data?.error?.message || err.message || 'Erro de comunicação com a Meta Graph API';
            console.error('❌ [Meta Cloud] Erro ao consultar status da Meta:', errorMsg);
            return {
                connected: false,
                status: 'ERROR',
                provider: 'META_CLOUD',
                error: errorMsg,
                qr: null,
            };
        }
    }
    async testConnection(credentials) {
        const current = this.getConfig();
        const token = credentials?.accessToken || current.accessToken;
        const phoneId = credentials?.phoneNumberId || current.phoneNumberId;
        const version = credentials?.apiVersion || current.apiVersion || 'v20.0';
        if (!token || !phoneId) {
            return {
                success: false,
                error: 'Informe o Token de Acesso e o ID do Número de Telefone (Phone Number ID).',
            };
        }
        try {
            const url = `https://graph.facebook.com/${version}/${phoneId}?fields=display_phone_number,verified_name,code_verification_status,quality_rating`;
            const res = await axios_1.default.get(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                timeout: 10000,
            });
            return {
                success: true,
                data: res.data,
            };
        }
        catch (err) {
            return {
                success: false,
                error: err.response?.data?.error?.message || err.message,
            };
        }
    }
    formatPhoneNumber(phone) {
        const digits = phone.replace(/\D/g, '');
        if (digits.length === 10 || digits.length === 11) {
            return `55${digits}`;
        }
        return digits;
    }
    async downloadAndSaveMedia(mediaId, mimeTypeHint) {
        const { accessToken, apiVersion } = this.getConfig();
        const storageDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage');
        if (!fs_1.default.existsSync(storageDir)) {
            fs_1.default.mkdirSync(storageDir, { recursive: true });
        }
        const metaUrl = `https://graph.facebook.com/${apiVersion}/${mediaId}`;
        const infoRes = await axios_1.default.get(metaUrl, {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 15000,
        });
        const fileDownloadUrl = infoRes.data?.url;
        const mimeType = infoRes.data?.mime_type || mimeTypeHint || 'application/octet-stream';
        if (!fileDownloadUrl) {
            throw new Error(`Não foi possível recuperar a URL de download da mídia ID ${mediaId}`);
        }
        let ext = '.bin';
        let mediaType = 'document';
        if (mimeType.includes('image')) {
            mediaType = 'image';
            ext = mimeType.includes('png') ? '.png' : mimeType.includes('webp') ? '.webp' : '.jpg';
        }
        else if (mimeType.includes('audio') || mimeType.includes('ogg')) {
            mediaType = 'audio';
            ext = mimeType.includes('ogg') ? '.ogg' : mimeType.includes('mp4') ? '.m4a' : '.mp3';
        }
        else if (mimeType.includes('video')) {
            mediaType = 'video';
            ext = '.mp4';
        }
        else if (mimeType.includes('pdf')) {
            mediaType = 'document';
            ext = '.pdf';
        }
        const filename = `meta_${mediaId}_${Date.now()}${ext}`;
        const fullPath = path_1.default.join(storageDir, filename);
        const streamRes = await axios_1.default.get(fileDownloadUrl, {
            headers: { Authorization: `Bearer ${accessToken}` },
            responseType: 'arraybuffer',
            timeout: 30000,
        });
        fs_1.default.writeFileSync(fullPath, Buffer.from(streamRes.data));
        console.log(`📥 [Meta Cloud] Mídia baixada com sucesso: ${filename} (${mediaType}, ${streamRes.data.length} bytes)`);
        return {
            mediaUrl: `/storage/${filename}`,
            mediaType,
            filename,
        };
    }
    async sendMessage(phone, text, buttons, media, contactCards, buttonMode) {
        const { accessToken, phoneNumberId, apiVersion, publicUrl } = this.getConfig();
        if (!accessToken || !phoneNumberId) {
            console.warn('⚠️ [Meta Cloud] Impossível enviar mensagem: credenciais da Meta não configuradas.');
            return { sent: false, error: 'Credenciais não configuradas' };
        }
        const formattedTo = this.formatPhoneNumber(phone);
        const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
        let payload = {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: formattedTo,
        };
        if (contactCards && contactCards.length > 0) {
            payload.type = 'contacts';
            payload.contacts = contactCards.map((c) => ({
                name: {
                    formatted_name: c.name,
                    first_name: c.name.split(' ')[0] || c.name,
                },
                phones: [
                    {
                        phone: c.phone.startsWith('+') ? c.phone : `+${this.formatPhoneNumber(c.phone)}`,
                        type: 'WORK',
                    },
                ],
                org: {
                    company: c.organization || 'Tocantins Embalagens',
                    title: c.role || 'Suporte Técnico',
                },
            }));
        }
        else if (media && media.url) {
            let mediaType = (media.type || '').toLowerCase();
            if (!['image', 'video', 'audio', 'document'].includes(mediaType)) {
                if (media.url.match(/\.(png|jpg|jpeg|webp)$/i))
                    mediaType = 'image';
                else if (media.url.match(/\.(mp3|ogg|m4a|wav)$/i))
                    mediaType = 'audio';
                else if (media.url.match(/\.(mp4|mov)$/i))
                    mediaType = 'video';
                else
                    mediaType = 'document';
            }
            let fullMediaUrl = media.url;
            if (media.url.startsWith('/') || !media.url.startsWith('http')) {
                fullMediaUrl = `${publicUrl}${media.url.startsWith('/') ? '' : '/'}${media.url}`;
            }
            payload.type = mediaType;
            payload[mediaType] = {
                link: fullMediaUrl,
                ...(text && mediaType !== 'audio' ? { caption: text } : {}),
                ...(mediaType === 'document' && media.name ? { filename: media.name } : {}),
            };
        }
        else if (buttons && buttons.length > 0 && buttonMode !== 'text') {
            if (buttons.length <= 3) {
                payload.type = 'interactive';
                payload.interactive = {
                    type: 'button',
                    body: {
                        text: text || 'Por favor, selecione uma opção:',
                    },
                    action: {
                        buttons: buttons.map((b, idx) => ({
                            type: 'reply',
                            reply: {
                                id: (b.value || `btn_${idx}`).slice(0, 256),
                                title: (b.text || `Opção ${idx + 1}`).slice(0, 20),
                            },
                        })),
                    },
                };
            }
            else if (buttons.length <= 10) {
                payload.type = 'interactive';
                payload.interactive = {
                    type: 'list',
                    body: {
                        text: text || 'Selecione uma das opções abaixo:',
                    },
                    action: {
                        button: 'Ver Opções',
                        sections: [
                            {
                                title: 'Opções Disponíveis',
                                rows: buttons.map((b, idx) => ({
                                    id: (b.value || `opt_${idx}`).slice(0, 200),
                                    title: (b.text || `Opção ${idx + 1}`).slice(0, 24),
                                    description: b.number ? `Opção ${b.number}` : undefined,
                                })),
                            },
                        ],
                    },
                };
            }
            else {
                let formattedText = text ? `${text}\n\n` : '';
                buttons.forEach((b, idx) => {
                    formattedText += `*${b.number || idx + 1}* - ${b.text}\n`;
                });
                payload.type = 'text';
                payload.text = { preview_url: false, body: formattedText.trim() };
            }
        }
        else {
            let finalText = text || '';
            if (buttons && buttons.length > 0 && buttonMode === 'text') {
                finalText += '\n\n';
                buttons.forEach((b, idx) => {
                    finalText += `*${b.number || idx + 1}* - ${b.text}\n`;
                });
                finalText = finalText.trim();
            }
            payload.type = 'text';
            payload.text = {
                preview_url: false,
                body: finalText,
            };
        }
        try {
            const res = await axios_1.default.post(url, payload, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
                timeout: 20000,
            });
            const messageId = res.data?.messages?.[0]?.id;
            console.log(`📤 [Meta Cloud] Mensagem enviada com sucesso para +${formattedTo} (ID: ${messageId})`);
            return { sent: true, messageId };
        }
        catch (err) {
            const metaError = err.response?.data?.error;
            console.error('❌ [Meta Cloud] Falha ao enviar mensagem:', {
                status: err.response?.status,
                code: metaError?.code,
                message: metaError?.message,
                details: metaError?.error_data?.details,
            });
            if (payload.type === 'interactive' && text) {
                console.warn('⚠️ [Meta Cloud] Tentando envio de fallback em texto simples...');
                try {
                    let fallbackBody = text;
                    if (buttons && buttons.length > 0) {
                        fallbackBody += '\n\n' + buttons.map((b, i) => `*${b.number || i + 1}* - ${b.text}`).join('\n');
                    }
                    const retryRes = await axios_1.default.post(url, {
                        messaging_product: 'whatsapp',
                        recipient_type: 'individual',
                        to: formattedTo,
                        type: 'text',
                        text: { preview_url: false, body: fallbackBody },
                    }, {
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            'Content-Type': 'application/json',
                        },
                        timeout: 15000,
                    });
                    return { sent: true, messageId: retryRes.data?.messages?.[0]?.id };
                }
                catch (retryErr) {
                    console.error('❌ [Meta Cloud] Fallback em texto também falhou:', retryErr.message);
                }
            }
            return {
                sent: false,
                error: metaError?.message || err.message,
            };
        }
    }
    async processWebhookPayload(body) {
        if (!body || body.object !== 'whatsapp_business_account') {
            return { received: false, count: 0 };
        }
        let processedCount = 0;
        const entries = body.entry || [];
        for (const entry of entries) {
            const changes = entry.changes || [];
            for (const change of changes) {
                if (change.field !== 'messages')
                    continue;
                const value = change.value || {};
                const contacts = value.contacts || [];
                const messages = value.messages || [];
                const contactProfileMap = new Map();
                for (const c of contacts) {
                    if (c.wa_id && c.profile?.name) {
                        contactProfileMap.set(c.wa_id, c.profile.name);
                    }
                }
                for (const msg of messages) {
                    const msgId = msg.id;
                    if (!msgId)
                        continue;
                    if (this.recentMessageIds.has(msgId)) {
                        console.log(`⏩ [Meta Cloud] Mensagem ${msgId} já processada. Ignorando.`);
                        continue;
                    }
                    this.recentMessageIds.add(msgId);
                    if (this.recentMessageIds.size > this.maxCacheSize) {
                        const first = this.recentMessageIds.values().next().value;
                        if (first)
                            this.recentMessageIds.delete(first);
                    }
                    const rawFrom = msg.from || '';
                    const phone = this.formatPhoneNumber(rawFrom);
                    const contactName = contactProfileMap.get(rawFrom) || contactProfileMap.get(phone) || phone;
                    let content = '';
                    let msgType = 'TEXT';
                    let mediaUrl = undefined;
                    if (msg.type === 'text') {
                        content = msg.text?.body || '';
                        msgType = 'TEXT';
                    }
                    else if (msg.type === 'interactive') {
                        msgType = 'BUTTON';
                        if (msg.interactive?.type === 'button_reply') {
                            content = msg.interactive.button_reply.id || msg.interactive.button_reply.title || '';
                        }
                        else if (msg.interactive?.type === 'list_reply') {
                            content = msg.interactive.list_reply.id || msg.interactive.list_reply.title || '';
                        }
                    }
                    else if (msg.type === 'button') {
                        msgType = 'BUTTON';
                        content = msg.button?.payload || msg.button?.text || '';
                    }
                    else if (['image', 'video', 'audio', 'document'].includes(msg.type)) {
                        const mediaObj = msg[msg.type];
                        if (mediaObj?.id) {
                            try {
                                const downloaded = await this.downloadAndSaveMedia(mediaObj.id, mediaObj.mime_type);
                                mediaUrl = downloaded.mediaUrl;
                                msgType = msg.type.toUpperCase();
                                content = mediaObj.caption || (msg.type === 'audio' ? '🎵 Áudio' : 'Anexo recebido');
                            }
                            catch (err) {
                                console.error(`❌ [Meta Cloud] Falha ao baixar mídia ${mediaObj.id}:`, err.message);
                                content = `[Mídia não carregada: ${err.message}]`;
                            }
                        }
                    }
                    else if (msg.type === 'contacts') {
                        msgType = 'CONTACT';
                        const firstContact = msg.contacts?.[0];
                        content = firstContact?.name?.formatted_name
                            ? `Contato: ${firstContact.name.formatted_name}`
                            : 'Cartão de contato recebido';
                    }
                    else {
                        content = `[Mensagem do tipo ${msg.type}]`;
                    }
                    if (phone && (content || mediaUrl)) {
                        console.log(`💬 [Meta Cloud] Nova mensagem recebida de +${phone} (${contactName}): "${content.slice(0, 60)}"`);
                        messages_service_1.messagesService
                            .handleIncomingMessage({
                            phone,
                            name: contactName,
                            content,
                            externalId: msgId,
                            isSimulated: false,
                            remoteJid: `${phone}@s.whatsapp.net`,
                            type: msgType,
                            mediaUrl,
                            isGroup: false,
                            fromMe: false,
                        })
                            .catch((err) => console.error('Erro no processamento da mensagem Meta incoming:', err));
                        processedCount++;
                    }
                }
            }
        }
        return { received: true, count: processedCount };
    }
}
exports.MetaCloudService = MetaCloudService;
exports.metaCloudService = new MetaCloudService();
//# sourceMappingURL=meta-cloud.service.js.map