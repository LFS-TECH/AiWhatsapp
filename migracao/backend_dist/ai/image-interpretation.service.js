"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.imageInterpretationService = exports.ImageInterpretationService = void 0;
const axios_1 = __importDefault(require("axios"));
const system_settings_service_1 = require("../settings/system-settings.service");
class ImageInterpretationService {
    async interpretImage(imagePathOrUrl, caption) {
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        const baseUrl = process.env.AI_MEDIA_URL || 'http://ai_media:9005';
        const endpoints = [
            baseUrl,
            'http://localhost:9005',
            'http://host.docker.internal:9005',
        ];
        for (const url of endpoints) {
            try {
                const res = await axios_1.default.post(`${url}/interpret-image`, {
                    imagePath: imagePathOrUrl,
                    caption: caption,
                    apiKey: settings.transcriptionApiKey,
                    provider: settings.transcriptionProvider,
                }, { timeout: 35000 });
                if (res.data && res.data.success) {
                    console.log(`✅ [AI Image Interpretation] Imagem analisada via ${url}: ${res.data.summary}`);
                    return res.data;
                }
            }
            catch (err) {
            }
        }
        return {
            hasText: false,
            ocrText: '',
            summary: caption || 'Imagem/Anexo recebido',
            formattedPrompt: `📷 [Imagem Recebida]: ${caption || 'Anexo de imagem'}`,
            hasError: false,
        };
    }
}
exports.ImageInterpretationService = ImageInterpretationService;
exports.imageInterpretationService = new ImageInterpretationService();
//# sourceMappingURL=image-interpretation.service.js.map