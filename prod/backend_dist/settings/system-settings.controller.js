"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const system_settings_service_1 = require("./system-settings.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const prisma_1 = __importDefault(require("../common/prisma"));
const whatsapp_service_1 = require("../whatsapp/whatsapp.service");
const router = (0, express_1.Router)();
router.get('/public', (req, res) => {
    const s = system_settings_service_1.systemSettingsService.getSettings();
    return res.json({
        systemName: s.systemName || s.primarySystemName || 'Central WhatsApp IA',
        companyName: '',
        systemLogoUrl: s.systemLogoUrl || null,
        systemSubtitle: s.systemSubtitle || '',
    });
});
router.use(auth_middleware_1.authMiddleware);
router.get('/', async (req, res) => {
    const settings = system_settings_service_1.systemSettingsService.getSettings();
    if (req.user?.role !== 'ADMIN') {
        return res.json({
            ...settings,
            aiApiKey: settings.aiApiKey ? '••••••••' : '',
            transcriptionApiKey: settings.transcriptionApiKey ? '••••••••' : '',
            metaCloudAccessToken: settings.metaCloudAccessToken ? '••••••••' : '',
            metaCloudVerifyToken: settings.metaCloudVerifyToken ? '••••••••' : '',
        });
    }
    return res.json(settings);
});
router.get('/protheus-maintenance/status', async (req, res) => {
    return res.json(system_settings_service_1.systemSettingsService.getProtheusMaintenanceContext());
});
function getAiBaseUrl() {
    let aiBaseUrl = process.env.AI_BASE_URL || 'http://localhost:11434';
    if (process.env.NODE_ENV === 'production' && (aiBaseUrl.includes('localhost') || aiBaseUrl.includes('127.0.0.1'))) {
        aiBaseUrl = 'http://ia_texto:11434';
    }
    return aiBaseUrl;
}
const RECOMMENDED_MODELS = [
    {
        name: 'qwen2.5:3b',
        displayName: 'Qwen 2.5 3B',
        badge: 'Recomendado / Equilibrado',
        badgeColor: 'emerald',
        sizeFormatted: '1.9 GB',
        estimatedRam: '2.5 GB',
        description: 'Melhor compreensão e escrita em português, excelente obediência a regras e fluxos de suporte.',
        isDefault: true
    },
    {
        name: 'qwen2.5:1.5b',
        displayName: 'Qwen 2.5 1.5B',
        badge: 'Ultra Rápido / CPU Leve',
        badgeColor: 'blue',
        sizeFormatted: '1.0 GB',
        estimatedRam: '1.5 GB',
        description: 'Velocidade máxima e metade do consumo de RAM. Ideal para triagens diretas e resposta instantânea.',
        isDefault: false
    },
    {
        name: 'llama3.2:3b',
        displayName: 'Llama 3.2 3B',
        badge: 'Padrão Meta AI',
        badgeColor: 'purple',
        sizeFormatted: '2.0 GB',
        estimatedRam: '2.6 GB',
        description: 'Modelo oficial da Meta, rápido, conciso e com excelente raciocínio geral.',
        isDefault: false
    },
    {
        name: 'llama3.2:1b',
        displayName: 'Llama 3.2 1B',
        badge: 'Ultra Compacto',
        badgeColor: 'amber',
        sizeFormatted: '1.3 GB',
        estimatedRam: '1.4 GB',
        description: 'Modelo mais leve da Meta para respostas curtas, classificação e máquinas muito restritas.',
        isDefault: false
    }
];
const OLLAMA_CATALOG = [
    {
        name: 'ministral-3:8b',
        displayName: 'Ministral 3 8B',
        family: 'mistral',
        badge: 'Mistral AI • Borda & Raciocínio',
        badgeColor: 'amber',
        sizeFormatted: '4.9 GB',
        estimatedRam: '6.5 GB',
        description: 'Lançamento compacto de alta performance da Mistral AI. Excelente raciocínio, ferramentas e conversação humanizada.',
        keywords: ['ministral', 'ministral 3', 'ministral 3 8b', 'mistral', '8b']
    },
    {
        name: 'ministral-3:3b',
        displayName: 'Ministral 3 3B',
        family: 'mistral',
        badge: 'Mistral AI • Ultra Leve',
        badgeColor: 'amber',
        sizeFormatted: '2.1 GB',
        estimatedRam: '3.2 GB',
        description: 'Versão ultra compacta da Mistral AI para respostas instantâneas em servidores leves sem placa de vídeo.',
        keywords: ['ministral', 'ministral 3', 'ministral 3 3b', 'mistral', '3b']
    },
    {
        name: 'mistral:7b',
        displayName: 'Mistral 7B Instruct',
        family: 'mistral',
        badge: 'Mistral AI • Clássico',
        badgeColor: 'amber',
        sizeFormatted: '4.1 GB',
        estimatedRam: '5.5 GB',
        description: 'Um dos modelos open-source mais consagrados do mundo para atendimento, regras e suporte.',
        keywords: ['mistral', 'mistral 7b', 'instruct', '7b']
    },
    {
        name: 'mistral-nemo:12b',
        displayName: 'Mistral NeMo 12B',
        family: 'mistral',
        badge: 'Mistral AI + NVIDIA',
        badgeColor: 'emerald',
        sizeFormatted: '7.1 GB',
        estimatedRam: '9.5 GB',
        description: 'Modelo desenvolvido com a NVIDIA com suporte a contexto gigante de até 128k tokens.',
        keywords: ['mistral nemo', 'nemo', '12b', 'nvidia']
    },
    {
        name: 'deepseek-r1:1.5b',
        displayName: 'DeepSeek R1 1.5B',
        family: 'deepseek',
        badge: 'DeepSeek • Raciocínio Leve',
        badgeColor: 'blue',
        sizeFormatted: '1.1 GB',
        estimatedRam: '1.8 GB',
        description: 'Modelo de raciocínio passo a passo (Chain-of-Thought) ultra leve, roda com folga em qualquer CPU.',
        keywords: ['deepseek', 'deepseek r1', 'r1', '1.5b']
    },
    {
        name: 'deepseek-r1:7b',
        displayName: 'DeepSeek R1 7B',
        family: 'deepseek',
        badge: 'DeepSeek • Raciocínio Avançado',
        badgeColor: 'blue',
        sizeFormatted: '4.7 GB',
        estimatedRam: '6.5 GB',
        description: 'Poder de raciocínio lógico avançado destilado do modelo R1 no Llama, excelente para problemas complexos.',
        keywords: ['deepseek', 'deepseek r1', 'r1', '7b']
    },
    {
        name: 'deepseek-r1:8b',
        displayName: 'DeepSeek R1 8B',
        family: 'deepseek',
        badge: 'DeepSeek • Llama 3.1 Destilado',
        badgeColor: 'blue',
        sizeFormatted: '4.9 GB',
        estimatedRam: '7.0 GB',
        description: 'Versão destilada baseada no Llama 3.1 8B com alta precisão e raciocínio estruturado.',
        keywords: ['deepseek', 'deepseek r1', 'r1', '8b']
    },
    {
        name: 'deepseek-r1:14b',
        displayName: 'DeepSeek R1 14B',
        family: 'deepseek',
        badge: 'DeepSeek • Alta Capacidade',
        badgeColor: 'blue',
        sizeFormatted: '9.0 GB',
        estimatedRam: '12.0 GB',
        description: 'Excelente para consultas complexas e análise densa de documentos em servidores robustos.',
        keywords: ['deepseek', 'deepseek r1', 'r1', '14b']
    },
    {
        name: 'qwen2.5:3b',
        displayName: 'Qwen 2.5 3B',
        family: 'qwen',
        badge: 'Recomendado / Equilibrado',
        badgeColor: 'emerald',
        sizeFormatted: '1.9 GB',
        estimatedRam: '2.5 GB',
        description: 'Melhor compreensão e escrita em português, excelente obediência a regras e fluxos de suporte.',
        keywords: ['qwen', 'qwen 2.5', '3b', 'recomendado']
    },
    {
        name: 'qwen2.5:1.5b',
        displayName: 'Qwen 2.5 1.5B',
        family: 'qwen',
        badge: 'Ultra Rápido / CPU Leve',
        badgeColor: 'emerald',
        sizeFormatted: '1.0 GB',
        estimatedRam: '1.5 GB',
        description: 'Velocidade máxima e metade do consumo de RAM. Ideal para triagens diretas e resposta instantânea.',
        keywords: ['qwen', 'qwen 2.5', '1.5b', 'rapido']
    },
    {
        name: 'qwen2.5:7b',
        displayName: 'Qwen 2.5 7B',
        family: 'qwen',
        badge: 'Alibaba Cloud • Alta Capacidade',
        badgeColor: 'emerald',
        sizeFormatted: '4.7 GB',
        estimatedRam: '6.5 GB',
        description: 'Modelo potente da Alibaba com excelente raciocínio em múltiplos idiomas e suporte amplo.',
        keywords: ['qwen', 'qwen 2.5', '7b']
    },
    {
        name: 'qwen2.5-coder:7b',
        displayName: 'Qwen 2.5 Coder 7B',
        family: 'qwen',
        badge: 'Alibaba • Código & Dados',
        badgeColor: 'emerald',
        sizeFormatted: '4.7 GB',
        estimatedRam: '6.5 GB',
        description: 'Especialista em lógica técnica, integração de sistemas, APIs e extração de dados.',
        keywords: ['qwen coder', 'coder', 'codigo', '7b']
    },
    {
        name: 'llama3.2:3b',
        displayName: 'Llama 3.2 3B',
        family: 'llama',
        badge: 'Padrão Meta AI',
        badgeColor: 'purple',
        sizeFormatted: '2.0 GB',
        estimatedRam: '2.6 GB',
        description: 'Modelo oficial da Meta, rápido, conciso e com excelente raciocínio geral.',
        keywords: ['llama', 'llama 3.2', '3b', 'meta']
    },
    {
        name: 'llama3.2:1b',
        displayName: 'Llama 3.2 1B',
        family: 'llama',
        badge: 'Ultra Compacto',
        badgeColor: 'purple',
        sizeFormatted: '1.3 GB',
        estimatedRam: '1.4 GB',
        description: 'Modelo mais leve da Meta para respostas curtas, classificação e máquinas muito restritas.',
        keywords: ['llama', 'llama 3.2', '1b', 'meta']
    },
    {
        name: 'llama3.1:8b',
        displayName: 'Llama 3.1 8B',
        family: 'llama',
        badge: 'Meta AI • Padrão Global',
        badgeColor: 'purple',
        sizeFormatted: '4.7 GB',
        estimatedRam: '6.5 GB',
        description: 'O modelo de 8 bilhões de parâmetros mais utilizado globalmente para assistentes virtuais.',
        keywords: ['llama', 'llama 3.1', '8b', 'meta']
    },
    {
        name: 'gemma2:2b',
        displayName: 'Gemma 2 2B',
        family: 'gemma',
        badge: 'Google • Compacto',
        badgeColor: 'blue',
        sizeFormatted: '1.6 GB',
        estimatedRam: '2.2 GB',
        description: 'Arquitetura de última geração do Google para respostas bem fundamentadas e rápidas.',
        keywords: ['gemma', 'gemma 2', '2b', 'google']
    },
    {
        name: 'gemma2:9b',
        displayName: 'Gemma 2 9B',
        family: 'gemma',
        badge: 'Google • Alta Precisão',
        badgeColor: 'blue',
        sizeFormatted: '5.5 GB',
        estimatedRam: '7.5 GB',
        description: 'Desempenho comparável a modelos grandes com excelente precisão factual.',
        keywords: ['gemma', 'gemma 2', '9b', 'google']
    },
    {
        name: 'phi3.5:3.8b',
        displayName: 'Phi-3.5 Mini 3.8B',
        family: 'phi',
        badge: 'Microsoft • Lógica & Síntese',
        badgeColor: 'indigo',
        sizeFormatted: '2.2 GB',
        estimatedRam: '3.0 GB',
        description: 'Otimizado pela Microsoft para raciocínio denso e síntese concisa de respostas.',
        keywords: ['phi', 'phi 3.5', 'phi3', 'mini', 'microsoft']
    },
    {
        name: 'aya:8b',
        displayName: 'Aya 23 8B',
        family: 'aya',
        badge: 'Cohere • Multilíngue BR',
        badgeColor: 'teal',
        sizeFormatted: '5.1 GB',
        estimatedRam: '7.0 GB',
        description: 'Especialista em português brasileiro e nuances culturais, treinado pela Cohere For AI.',
        keywords: ['aya', 'aya 23', '8b', 'cohere', 'portugues']
    }
];
function normalizeOllamaModelName(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let name = raw.trim();
    const lower = name.toLowerCase();
    for (const m of OLLAMA_CATALOG) {
        if (m.name.toLowerCase() === lower || m.displayName.toLowerCase() === lower) {
            return m.name;
        }
        if (Array.isArray(m.keywords) && m.keywords.some((k) => k.toLowerCase() === lower)) {
            return m.name;
        }
    }
    if (lower === 'ministral 3 8b' || lower === 'ministral 8b' || lower === 'ministral 3') return 'ministral-3:8b';
    if (lower === 'ministral 3 3b' || lower === 'ministral 3b') return 'ministral-3:3b';
    if (lower === 'mistral 7b' || lower === 'mistral') return 'mistral:7b';
    if (lower === 'deepseek r1 1.5b' || lower === 'deepseek 1.5b') return 'deepseek-r1:1.5b';
    if (lower === 'deepseek r1 7b' || lower === 'deepseek 7b') return 'deepseek-r1:7b';
    if (lower === 'deepseek r1 8b' || lower === 'deepseek 8b') return 'deepseek-r1:8b';
    if (lower === 'deepseek r1 14b' || lower === 'deepseek 14b') return 'deepseek-r1:14b';
    if (lower === 'llama 3.2 3b' || lower === 'llama 3b') return 'llama3.2:3b';
    if (lower === 'llama 3.2 1b' || lower === 'llama 1b') return 'llama3.2:1b';
    if (lower === 'llama 3.1 8b' || lower === 'llama 8b') return 'llama3.1:8b';
    if (lower === 'qwen 2.5 3b' || lower === 'qwen 3b') return 'qwen2.5:3b';
    if (lower === 'qwen 2.5 1.5b' || lower === 'qwen 1.5b') return 'qwen2.5:1.5b';
    if (lower === 'qwen 2.5 7b' || lower === 'qwen 7b') return 'qwen2.5:7b';
    name = name.toLowerCase().replace(/\s+/g, '-');
    return name;
}
router.get('/ollama/catalog', async (req, res) => {
    const q = (req.query?.q || '').toString().toLowerCase().trim();
    if (!q) {
        return res.json({ total: OLLAMA_CATALOG.length, models: OLLAMA_CATALOG });
    }
    const words = q.split(/\s+/).filter(Boolean);
    const filtered = OLLAMA_CATALOG.filter((m) => {
        const text = `${m.name} ${m.displayName} ${m.family} ${m.description} ${(m.keywords || []).join(' ')}`.toLowerCase();
        return words.every((w) => text.includes(w));
    });
    return res.json({ total: filtered.length, models: filtered });
});
router.get('/ollama/models', async (req, res) => {
    try {
        const aiBaseUrl = getAiBaseUrl();
        const axios = require('axios');
        const [tagsRes, psRes] = await Promise.all([
            axios.get(`${aiBaseUrl}/api/tags`, { timeout: 4000 }).catch(() => ({ data: { models: [] } })),
            axios.get(`${aiBaseUrl}/api/ps`, { timeout: 4000 }).catch(() => ({ data: { models: [] } })),
        ]);
        const activeSettings = system_settings_service_1.systemSettingsService.getSettings();
        const currentConfiguredModel = (activeSettings.aiLocalModel || process.env.AI_MODEL || 'qwen2.5:3b').trim();
        const activeModelNames = new Set((psRes.data?.models || []).map((m) => m.name));
        const models = (tagsRes.data?.models || []).map((m) => {
            const isCurrent = m.name === currentConfiguredModel || m.name.replace(':latest', '') === currentConfiguredModel.replace(':latest', '');
            return {
                name: m.name,
                sizeBytes: m.size,
                sizeFormatted: `${(m.size / (1024 * 1024 * 1024)).toFixed(1)} GB`,
                modifiedAt: m.modified_at,
                isActiveInRam: activeModelNames.has(m.name),
                isCurrentActive: isCurrent
            };
        });
        return res.json({
            connected: true,
            baseUrl: aiBaseUrl,
            models,
            currentActive: currentConfiguredModel,
            activeInRam: (psRes.data?.models || [])[0]?.name || null,
            recommendedModels: RECOMMENDED_MODELS,
            catalog: OLLAMA_CATALOG
        });
    }
    catch (err) {
        return res.json({
            connected: false,
            error: err.message,
            models: [],
            currentActive: (system_settings_service_1.systemSettingsService.getSettings().aiLocalModel || process.env.AI_MODEL || 'qwen2.5:3b'),
            recommendedModels: RECOMMENDED_MODELS,
            catalog: OLLAMA_CATALOG
        });
    }
});
router.post('/ollama/select', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { name } = req.body;
        if (!name || typeof name !== 'string') {
            return res.status(400).json({ error: 'Nome do modelo é obrigatório.' });
        }
        const cleanName = normalizeOllamaModelName(name);
        const updated = system_settings_service_1.systemSettingsService.updateSettings({ aiLocalModel: cleanName });
        const aiBaseUrl = getAiBaseUrl();
        const axios = require('axios');
        axios.post(`${aiBaseUrl}/api/generate`, {
            model: cleanName,
            prompt: '',
            keep_alive: '24h'
        }, { timeout: 15000 }).catch(() => {});
        try {
            const { emitSystemSettingsUpdated } = require('../gateway/socket');
            emitSystemSettingsUpdated({
                ...updated,
                aiApiKey: updated.aiApiKey ? '••••••••' : '',
                transcriptionApiKey: updated.transcriptionApiKey ? '••••••••' : '',
                metaCloudAccessToken: updated.metaCloudAccessToken ? '••••••••' : '',
                metaCloudVerifyToken: updated.metaCloudVerifyToken ? '••••••••' : '',
            });
        }
        catch { }
        return res.json({
            success: true,
            message: `Modelo ${cleanName} ativado com sucesso!`,
            aiLocalModel: updated.aiLocalModel
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/ollama/pull', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    const { name } = req.body;
    if (!name || typeof name !== 'string') {
        return res.status(400).json({ error: 'Nome do modelo é obrigatório.' });
    }
    const cleanName = normalizeOllamaModelName(name);
    const aiBaseUrl = getAiBaseUrl();
    const axios = require('axios');
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
    });
    if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
    }
    try {
        const ollamaStream = await axios.post(`${aiBaseUrl}/api/pull`, {
            name: cleanName,
            stream: true
        }, {
            responseType: 'stream',
            timeout: 600000
        });
        let buffer = '';
        ollamaStream.data.on('data', (chunk) => {
            buffer += chunk.toString();
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (!line.trim()) continue;
                try {
                    const parsed = JSON.parse(line);
                    let percent = 0;
                    if (parsed.total && parsed.completed) {
                        percent = Math.min(100, Math.round((parsed.completed / parsed.total) * 100));
                    }
                    const payload = {
                        status: parsed.status || 'Baixando...',
                        total: parsed.total || 0,
                        completed: parsed.completed || 0,
                        percent: percent,
                        digest: parsed.digest || ''
                    };
                    res.write(`data: ${JSON.stringify(payload)}\n\n`);
                }
                catch { }
            }
        });
        ollamaStream.data.on('end', () => {
            res.write(`data: ${JSON.stringify({ status: 'success', percent: 100, message: 'Modelo baixado com sucesso!' })}\n\n`);
            res.end();
        });
        ollamaStream.data.on('error', (err) => {
            res.write(`data: ${JSON.stringify({ status: 'error', error: err.message })}\n\n`);
            res.end();
        });
        req.on('close', () => {
            ollamaStream.data?.destroy?.();
        });
    }
    catch (err) {
        const msg = err.response?.data?.error || err.message;
        res.write(`data: ${JSON.stringify({ status: 'error', error: msg })}\n\n`);
        res.end();
    }
});
router.delete('/ollama/models', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const name = (req.body?.name || req.query?.name || '').toString().trim();
        if (!name) {
            return res.status(400).json({ error: 'Nome do modelo a ser excluído é obrigatório.' });
        }
        const activeSettings = system_settings_service_1.systemSettingsService.getSettings();
        const currentActive = (activeSettings.aiLocalModel || process.env.AI_MODEL || 'qwen2.5:3b').trim();
        const normName = name.toLowerCase().replace(':latest', '');
        const normActive = currentActive.toLowerCase().replace(':latest', '');
        if (normName === normActive) {
            return res.status(400).json({
                error: `Não é permitido excluir o modelo "${name}" pois ele está atualmente em uso pelo sistema.`
            });
        }
        const aiBaseUrl = getAiBaseUrl();
        const axios = require('axios');
        await axios.delete(`${aiBaseUrl}/api/delete`, {
            data: { name, model: name },
            timeout: 15000
        });
        return res.json({
            success: true,
            message: `Modelo "${name}" excluído com sucesso do servidor.`,
            deleted: name
        });
    }
    catch (err) {
        const errorMsg = err.response?.data?.error || err.message;
        return res.status(500).json({ error: `Erro ao excluir modelo: ${errorMsg}` });
    }
});
router.post('/ai/test', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        const provider = (req.body?.provider || settings.aiProvider || 'LOCAL_OLLAMA').toString().trim().toUpperCase();
        let apiKey = req.body?.apiKey;
        if (!apiKey || apiKey === '••••••••' || (typeof apiKey === 'string' && apiKey.trim() === '')) {
            apiKey = settings.aiApiKey || '';
        }
        apiKey = typeof apiKey === 'string' ? apiKey.trim() : '';
        let model = req.body?.model;
        if (!model || (typeof model === 'string' && model.trim() === '')) {
            model = provider === 'LOCAL_OLLAMA'
                ? (settings.aiLocalModel || process.env.AI_MODEL || 'qwen2.5:3b')
                : (settings.aiExternalModel || (provider === 'CLAUDE' ? 'claude-3-5-haiku-20241022' : provider === 'GEMINI' ? 'gemini-1.5-flash' : 'gpt-4o-mini'));
        }
        model = typeof model === 'string' ? model.trim() : '';
        const testPrompt = 'Teste de conexao do WhatsApp AI. Responda apenas: Conexao OK!';
        const start = Date.now();
        const axios = require('axios');
        let reply = '';
        if (provider === 'LOCAL_OLLAMA') {
            const aiBaseUrl = getAiBaseUrl();
            const response = await axios.post(`${aiBaseUrl}/api/chat`, {
                model: model,
                messages: [{ role: 'user', content: testPrompt }],
                stream: false,
                options: { temperature: 0.3 }
            }, { timeout: 25000 });
            reply = response.data?.message?.content || 'Conexão Ollama Local OK';
        }
        else if (provider === 'CLAUDE') {
            if (!apiKey) {
                return res.status(400).json({ success: false, error: 'Chave de API (Anthropic API Key) não informada.' });
            }
            const response = await axios.post('https://api.anthropic.com/v1/messages', {
                model: model,
                max_tokens: 100,
                messages: [{ role: 'user', content: testPrompt }]
            }, {
                headers: {
                    'x-api-key': apiKey,
                    'anthropic-version': '2023-06-01',
                    'content-type': 'application/json'
                },
                timeout: 25000
            });
            reply = response.data?.content?.[0]?.text || 'Conexão Anthropic Claude OK';
        }
        else if (provider === 'OPENAI') {
            if (!apiKey) {
                return res.status(400).json({ success: false, error: 'Chave de API (OpenAI API Key) não informada.' });
            }
            const response = await axios.post('https://api.openai.com/v1/chat/completions', {
                model: model,
                messages: [{ role: 'user', content: testPrompt }],
                max_tokens: 100
            }, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 25000
            });
            reply = response.data?.choices?.[0]?.message?.content || 'Conexão OpenAI OK';
        }
        else if (provider === 'GEMINI') {
            if (!apiKey) {
                return res.status(400).json({ success: false, error: 'Chave de API (Google Gemini API Key) não informada.' });
            }
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            const response = await axios.post(geminiUrl, {
                contents: [{ role: 'user', parts: [{ text: testPrompt }] }]
            }, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 25000
            });
            reply = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Conexão Google Gemini OK';
        }
        else {
            return res.status(400).json({ success: false, error: `Provedor desconhecido: ${provider}` });
        }
        const latencyMs = Date.now() - start;
        return res.json({
            success: true,
            provider,
            model,
            latencyMs,
            reply: reply.trim(),
            message: `Comunicação com ${provider} (${model}) realizada com sucesso em ${latencyMs}ms!`
        });
    }
    catch (err) {
        const errorDetail = err.response?.data?.error?.message || err.response?.data?.error || err.message;
        return res.status(err.response?.status || 500).json({
            success: false,
            error: typeof errorDetail === 'string' ? errorDetail : JSON.stringify(errorDetail)
        });
    }
});
const updateSettingsHandler = async (req, res) => {
    try {
        const prevSettings = { ...system_settings_service_1.systemSettingsService.getSettings() };
        const updated = system_settings_service_1.systemSettingsService.updateSettings(req.body);
        if (updated.missedCallAutoReject !== undefined) {
            whatsapp_service_1.whatsappService.syncCallSettings(updated.missedCallAutoReject).catch(() => { });
        }
        if (prevSettings.botEnabled && !updated.botEnabled) {
            console.log(`⏸️ [Bot Pausado] Pausando conversas ativas (mantendo pesquisas CSAT pendentes)...`);
            const activeConvs = await prisma_1.default.conversation.findMany({
                where: {
                    status: { not: 'FINISHED' },
                    satisfactionSurveyStatus: { notIn: ['PENDING_RATING', 'ASKED_REASON', 'PENDING_REASON'] }
                }
            });
            if (activeConvs.length > 0) {
                await prisma_1.default.conversation.updateMany({
                    where: {
                        status: { not: 'FINISHED' },
                        satisfactionSurveyStatus: { notIn: ['PENDING_RATING', 'ASKED_REASON', 'PENDING_REASON'] }
                    },
                    data: {
                        status: 'PAUSED',
                        mode: 'MANUAL',
                        currentFlowId: null,
                        currentNodeId: null,
                    }
                });
                const { emitConversationUpdated } = require('../gateway/socket');
                for (const conv of activeConvs) {
                    emitConversationUpdated({ ...conv, status: 'PAUSED', mode: 'MANUAL' });
                }
            }
            console.log(`✅ [Bot Pausado] Conversas ativas foram pausadas preservando pesquisas CSAT.`);
        }
        try {
            const { emitSystemSettingsUpdated } = require('../gateway/socket');
            emitSystemSettingsUpdated({
                ...updated,
                aiApiKey: updated.aiApiKey ? '••••••••' : '',
                transcriptionApiKey: updated.transcriptionApiKey ? '••••••••' : '',
                metaCloudAccessToken: updated.metaCloudAccessToken ? '••••••••' : '',
                metaCloudVerifyToken: updated.metaCloudVerifyToken ? '••••••••' : '',
            });
        }
        catch { }
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
};
router.put('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), updateSettingsHandler);
router.patch('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), updateSettingsHandler);
exports.default = router;
//# sourceMappingURL=system-settings.controller.js.map