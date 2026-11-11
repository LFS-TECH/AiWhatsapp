"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.audioTranscriptionService = exports.AudioTranscriptionService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const axios_1 = __importDefault(require("axios"));
const form_data_1 = __importDefault(require("form-data"));
const system_settings_service_1 = require("../settings/system-settings.service");
class AudioTranscriptionService {
    async transcribeAudio(audioPathOrUrl) {
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        if (!settings.transcriptionEnabled) {
            console.log('ℹ️ Transcrição de áudio desativada nas configurações.');
            return null;
        }
        const apiKey = settings.transcriptionApiKey ||
            process.env.GROQ_API_KEY ||
            process.env.OPENAI_API_KEY ||
            process.env.GEMINI_API_KEY;
        let filePath = audioPathOrUrl;
        if (audioPathOrUrl.startsWith('/storage/')) {
            const storageDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage');
            const cleanRelative = path_1.default.normalize(audioPathOrUrl.replace('/storage/', '')).replace(/^(\.\.[\/\\])+/, '');
            filePath = path_1.default.resolve(storageDir, cleanRelative);
            if (!filePath.startsWith(storageDir)) {
                console.warn(`⚠️ [SECURITY] Tentativa de Path Traversal bloqueada no áudio: "${audioPathOrUrl}"`);
                return null;
            }
        }
        if (!fs_1.default.existsSync(filePath)) {
            console.warn(`⚠️ Arquivo de áudio para transcrição não encontrado no caminho: ${filePath}`);
            return null;
        }
        const provider = settings.transcriptionProvider || 'groq';
        if (apiKey && provider !== 'local') {
            console.log(`🎙️ Tentando transcrição em nuvem [${provider.toUpperCase()}] para: ${path_1.default.basename(filePath)}...`);
            try {
                let cloudResult = null;
                if (provider === 'groq') {
                    cloudResult = await this.transcribeWithGroq(filePath, apiKey, settings.transcriptionPrompt);
                }
                else if (provider === 'openai') {
                    cloudResult = await this.transcribeWithOpenAI(filePath, apiKey, settings.transcriptionPrompt);
                }
                else if (provider === 'gemini') {
                    cloudResult = await this.transcribeWithGemini(filePath, apiKey);
                }
                if (cloudResult)
                    return cloudResult;
            }
            catch (err) {
                console.warn(`⚠️ Transcrição em nuvem (${provider}) falhou: ${err.message}. Alternando para serviço local...`);
            }
        }
        console.log(`🎙️ Tentando transcritor local de voz (pt-BR) para: ${path_1.default.basename(filePath)}...`);
        try {
            const localText = await this.transcribeWithLocalService(audioPathOrUrl);
            if (localText)
                return localText;
        }
        catch (localErr) {
            console.warn(`⚠️ Serviço local de transcrição falhou: ${localErr.message}`);
        }
        if (provider === 'local' || process.env.WHISPER_URL) {
            try {
                return await this.transcribeWithLocalWhisper(filePath);
            }
            catch (e) {
                console.warn(`⚠️ Local Whisper falhou: ${e.message}`);
            }
        }
        return null;
    }
    async transcribeWithGroq(filePath, apiKey, prompt) {
        const formData = new form_data_1.default();
        formData.append('file', fs_1.default.createReadStream(filePath), {
            filename: path_1.default.basename(filePath),
            contentType: 'audio/ogg',
        });
        formData.append('model', 'whisper-large-v3');
        formData.append('language', 'pt');
        formData.append('response_format', 'json');
        if (prompt) {
            formData.append('prompt', prompt);
        }
        const response = await axios_1.default.post('https://api.groq.com/openai/v1/audio/transcriptions', formData, {
            headers: {
                ...formData.getHeaders(),
                Authorization: `Bearer ${apiKey}`,
            },
            timeout: 30000,
        });
        if (response.data?.text) {
            const text = response.data.text.trim();
            console.log(`✅ [Groq Whisper] Áudio transcrito com sucesso: "${text}"`);
            return text;
        }
        return null;
    }
    async transcribeWithOpenAI(filePath, apiKey, prompt) {
        const formData = new form_data_1.default();
        formData.append('file', fs_1.default.createReadStream(filePath), {
            filename: path_1.default.basename(filePath),
            contentType: 'audio/ogg',
        });
        formData.append('model', 'whisper-1');
        formData.append('language', 'pt');
        formData.append('response_format', 'json');
        if (prompt) {
            formData.append('prompt', prompt);
        }
        const response = await axios_1.default.post('https://api.openai.com/v1/audio/transcriptions', formData, {
            headers: {
                ...formData.getHeaders(),
                Authorization: `Bearer ${apiKey}`,
            },
            timeout: 30000,
        });
        if (response.data?.text) {
            const text = response.data.text.trim();
            console.log(`✅ [OpenAI Whisper] Áudio transcrito com sucesso: "${text}"`);
            return text;
        }
        return null;
    }
    async transcribeWithGemini(filePath, apiKey) {
        const fileBuffer = fs_1.default.readFileSync(filePath);
        const base64Audio = fileBuffer.toString('base64');
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        const payload = {
            contents: [
                {
                    parts: [
                        {
                            text: 'Transcreva exatamente e apenas o áudio a seguir em português do Brasil, sem adicionar comentários ou pontuações extras:',
                        },
                        {
                            inline_data: {
                                mime_type: 'audio/ogg',
                                data: base64Audio,
                            },
                        },
                    ],
                },
            ],
        };
        const response = await axios_1.default.post(url, payload, { timeout: 30000 });
        const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
            console.log(`✅ [Gemini Audio] Áudio transcrito com sucesso: "${text}"`);
            return text;
        }
        return null;
    }
    async transcribeWithLocalService(audioPathOrUrl) {
        const endpoints = [
            process.env.AI_MEDIA_URL ? `${process.env.AI_MEDIA_URL}/transcribe` : undefined,
            'http://ai_media:9005/transcribe',
            process.env.TRANSCRIBE_LOCAL_URL,
            'http://localhost:9005/transcribe',
            'http://host.docker.internal:9005/transcribe',
            'http://localhost:9005',
            'http://host.docker.internal:9005',
        ].filter(Boolean);
        for (const url of endpoints) {
            try {
                const response = await axios_1.default.post(url, { audioPath: audioPathOrUrl }, {
                    headers: { 'Content-Type': 'application/json' },
                    timeout: 25000,
                });
                if (response.data && response.data.text) {
                    const text = response.data.text.trim();
                    console.log(`✅ [Serviço Local pt-BR] Áudio transcrito com sucesso via ${url}: "${text}"`);
                    return text;
                }
            }
            catch (err) {
            }
        }
        return null;
    }
    async transcribeWithLocalWhisper(filePath) {
        const whisperUrl = process.env.WHISPER_URL || 'http://localhost:9000/asr';
        const formData = new form_data_1.default();
        formData.append('audio_file', fs_1.default.createReadStream(filePath));
        const response = await axios_1.default.post(whisperUrl, formData, {
            headers: formData.getHeaders(),
            timeout: 45000,
        });
        const text = (typeof response.data === 'string' ? response.data : response.data?.text)?.trim();
        if (text) {
            console.log(`✅ [Local Whisper] Áudio transcrito com sucesso: "${text}"`);
            return text;
        }
        return null;
    }
}
exports.AudioTranscriptionService = AudioTranscriptionService;
exports.audioTranscriptionService = new AudioTranscriptionService();
//# sourceMappingURL=audio-transcription.service.js.map