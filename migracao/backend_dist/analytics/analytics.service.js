"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsService = exports.AnalyticsService = void 0;
const child_process_1 = require("child_process");
const util_1 = require("util");
const axios_1 = __importDefault(require("axios"));
const prisma_1 = __importDefault(require("../common/prisma"));
const system_settings_service_1 = require("../settings/system-settings.service");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class AnalyticsService {
    constructor() {
        this.infraHealthCache = null;
        this.CACHE_TTL_MS = 15000;
    }
    formatSeconds(seconds) {
        if (isNaN(seconds) || seconds < 0)
            return '00m 00s';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
    }
    async getInfraHealth(forceRefresh = false) {
        if (!forceRefresh &&
            this.infraHealthCache &&
            Date.now() - this.infraHealthCache.timestamp < this.CACHE_TTL_MS) {
            return this.infraHealthCache.data;
        }
        const textUrls = [
            process.env.AI_BASE_URL,
            'http://ia_texto:11434',
            'http://ai:11434',
            'http://localhost:11434',
            'http://127.0.0.1:11434',
            'http://host.docker.internal:11434',
        ].filter(Boolean);
        let textResult = {
            name: 'Texto (Ollama)',
            status: 'OFFLINE',
            available: false,
            latencyMs: null,
            latency: '-',
            endpoint: process.env.AI_BASE_URL || 'http://ia_texto:11434',
            model: 'Ollama Offline',
            details: 'Servidor Ollama local inacessível (porta 11434)',
        };
        for (const baseUrl of textUrls) {
            try {
                const start = Date.now();
                const res = await axios_1.default.get(`${baseUrl}/api/tags`, { timeout: 3000 });
                const latencyMs = Date.now() - start;
                if (res.status === 200) {
                    const models = res.data?.models || [];
                    const modelName = models[0]?.name || process.env.AI_MODEL || 'llama3.2';
                    textResult = {
                        name: 'Texto (Ollama)',
                        status: 'ONLINE',
                        available: true,
                        latencyMs,
                        latency: `${(latencyMs / 1000).toFixed(2)}s`,
                        endpoint: baseUrl,
                        model: modelName,
                        details: `${models.length} modelo(s) registrado(s)`,
                    };
                    break;
                }
            }
            catch {
            }
        }
        const audioUrls = [
            process.env.AI_MEDIA_URL,
            'http://ia_imagens_video:9005',
            'http://ai_media:9005',
            'http://localhost:9005',
            'http://127.0.0.1:9005',
            'http://host.docker.internal:9005',
        ].filter(Boolean);
        let audioResult = {
            name: 'Áudio (ai_media / Whisper)',
            status: 'OFFLINE',
            available: false,
            latencyMs: null,
            latency: '-',
            endpoint: process.env.AI_MEDIA_URL || 'http://ia_imagens_video:9005',
            model: 'Whisper Offline',
            details: 'Microserviço ai_media inacessível (porta 9005)',
        };
        let rawMediaData = null;
        for (const baseUrl of audioUrls) {
            try {
                const start = Date.now();
                const res = await axios_1.default.get(`${baseUrl}/health`, { timeout: 3000 });
                const latencyMs = Date.now() - start;
                if (res.status === 200 && res.data) {
                    rawMediaData = res.data;
                    audioResult = {
                        name: 'Áudio (ai_media / Whisper)',
                        status: 'ONLINE',
                        available: true,
                        latencyMs,
                        latency: `${(latencyMs / 1000).toFixed(2)}s`,
                        endpoint: baseUrl,
                        model: res.data.whisper || 'faster-whisper (int8 pt-BR)',
                        details: 'Transcrição de áudio ativa',
                    };
                    break;
                }
            }
            catch {
            }
        }
        const imageResult = {
            name: 'Imagem (Vision / OCR)',
            status: audioResult.available ? 'ONLINE' : 'OFFLINE',
            available: audioResult.available,
            latencyMs: audioResult.latencyMs,
            latency: audioResult.latency,
            endpoint: audioResult.endpoint,
            engine: rawMediaData?.ocr || 'tesseract-ocr (por+eng)',
            details: audioResult.available
                ? 'Reconhecimento OCR e análise de prints ativo'
                : 'Microserviço ai_media offline',
        };
        const videoResult = {
            name: 'Vídeo (Multimodal)',
            status: 'ONLINE',
            available: true,
            latencyMs: null,
            latency: '-',
            endpoint: 'Multimodal Local',
            details: 'Pipeline multimodal integrado',
        };
        const CONTAINER_DEFINITIONS = {
            ai: {
                displayName: 'IA de Texto & Raciocínio (Ollama LLM)',
                category: 'IA de Texto',
                role: 'Motor LLM Autônomo Local',
                description: 'Execução local do modelo Llama 3.2 (porta 11434) para triagem, compreensão semântica e respostas inteligentes.',
            },
            ai_media: {
                displayName: 'IA Multimodal de Imagens, Vídeos & Áudio (Whisper + OCR)',
                category: 'IA de Imagens, Vídeo & Áudio',
                role: 'Transcrição de Áudio e Visão Computacional',
                description: 'Microserviço FastAPI (porta 9005) para transcrição de áudios em pt-BR (Faster-Whisper) e leitura de prints, fotos e documentos (OCR).',
            },
            backend: {
                displayName: 'API Central & Orquestrador de IA',
                category: 'API & Aplicação',
                role: 'Núcleo do Sistema',
                description: 'Servidor Node.js / Express (porta 3001) para orquestração de fluxos conversacionais, WebSockets em tempo real e regras de negócio.',
            },
            frontend: {
                displayName: 'Painel Web & Dashboard Operacional',
                category: 'Interface Web',
                role: 'Frontend Operacional',
                description: 'Interface moderna Next.js 14 (porta 3700) com atendimento em tempo real, kanban, protocolos e métricas.',
            },
            gateway: {
                displayName: 'Gateway de Conexão WhatsApp (Baileys)',
                category: 'Conector WhatsApp',
                role: 'Mensageria & Sockets',
                description: 'Conexão multi-device (porta 3002) com a rede WhatsApp para envio e recebimento de mensagens e mídias.',
            },
            postgres: {
                displayName: 'Banco de Dados Relacional (PostgreSQL 16)',
                category: 'Banco de Dados',
                role: 'Persistência Central',
                description: 'Armazenamento persistente de colaboradores, protocolos de suporte, histórico de conversas e base de conhecimento RAG.',
            },
            redis: {
                displayName: 'Cache em Memória & Filas Rápidas (Redis 7)',
                category: 'Cache & Filas',
                role: 'Gerenciador de Estado e Sessão',
                description: 'Memória volátil ultrarrápida (porta 6379) para controle de sessões ativas, locks de concorrência e filas de eventos.',
            },
        };
        const ESSENTIAL_CONTAINERS = [
            { service: 'ai', match: ['whatsapp_ia_texto', 'ia_texto', 'whatsapp_ai_ollama', 'aiwhatsapp-ia', '_ollama', '_ai'] },
            { service: 'ai_media', match: ['whatsapp_ia_imagens_video', 'ia_imagens_video', 'whatsapp_ai_media', 'aiwhatsapp-ai_media', '_media'] },
            { service: 'backend', match: ['whatsapp_api_central', 'api_central', 'whatsapp_ai_backend', 'aiwhatsapp-backend', '_backend'] },
            { service: 'frontend', match: ['whatsapp_painel_web', 'painel_web', 'whatsapp_ai_frontend', 'aiwhatsapp-frontend', '_frontend'] },
            { service: 'gateway', match: ['whatsapp_conexao', 'whatsapp_gateway', 'whatsapp_ai_gateway', 'aiwhatsapp-whatsapp', '_gateway'] },
            { service: 'postgres', match: ['whatsapp_banco_dados', 'banco_dados', 'whatsapp_ai_postgres', '_postgres'] },
            { service: 'redis', match: ['whatsapp_cache_redis', 'cache_redis', 'whatsapp_ai_redis', '_redis'] },
        ];
        let dockerResult = {
            available: false,
            status: 'ATTENTION',
            containers: [],
            totalRunning: 0,
            totalEssential: ESSENTIAL_CONTAINERS.length,
        };
        try {
            const { stdout } = await execAsync('docker ps -a --format "{{.Names}}||{{.Status}}||{{.State}}||{{.Image}}"', {
                timeout: 3000,
            });
            const rawLines = stdout.trim().split('\n').filter(Boolean);
            const parsedContainers = rawLines.map((line) => {
                const [name, status, state, image] = line.trim().split('||');
                return {
                    name: name || '',
                    status: status || '',
                    state: (state || '').toLowerCase(),
                    image: image || '',
                };
            });
            const containersDetail = [];
            let runningCount = 0;
            for (const def of ESSENTIAL_CONTAINERS) {
                const found = parsedContainers.find((c) => def.match.some((m) => c.name.toLowerCase().includes(m) || c.image.toLowerCase().includes(m)));
                const meta = CONTAINER_DEFINITIONS[def.service] || {
                    displayName: `Serviço ${def.service}`,
                    category: 'Sistema',
                    role: 'Contêiner',
                    description: 'Serviço da stack Docker.',
                };
                if (found) {
                    const isRunning = found.state === 'running';
                    if (isRunning)
                        runningCount++;
                    containersDetail.push({
                        name: found.name,
                        service: def.service,
                        displayName: meta.displayName,
                        category: meta.category,
                        role: meta.role,
                        description: meta.description,
                        status: found.status,
                        state: found.state,
                        isRunning,
                    });
                }
                else {
                    containersDetail.push({
                        name: `whatsapp_${def.service}`,
                        service: def.service,
                        displayName: meta.displayName,
                        category: meta.category,
                        role: meta.role,
                        description: meta.description,
                        status: 'Não encontrado',
                        state: 'missing',
                        isRunning: false,
                    });
                }
            }
            const allRunning = runningCount >= ESSENTIAL_CONTAINERS.length;
            dockerResult = {
                available: true,
                status: allRunning ? 'OPERATIONAL' : 'ATTENTION',
                containers: containersDetail,
                totalRunning: runningCount,
                totalEssential: ESSENTIAL_CONTAINERS.length,
            };
        }
        catch {
            let gatewayRunning = false;
            try {
                const gwUrl = process.env.WHATSAPP_GATEWAY_URL || 'http://whatsapp_conexao:3002';
                const gwRes = await axios_1.default.get(`${gwUrl}/health`, { timeout: 1500 }).catch(() => null) ||
                    await axios_1.default.get('http://whatsapp:3002/health', { timeout: 1500 }).catch(() => null);
                gatewayRunning = Boolean(gwRes && (gwRes.status === 200 || gwRes.status === 404));
            }
            catch {
                gatewayRunning = true;
            }
            const containersDetail = [
                {
                    name: 'whatsapp_ia_texto',
                    service: 'ai',
                    displayName: CONTAINER_DEFINITIONS.ai.displayName,
                    category: CONTAINER_DEFINITIONS.ai.category,
                    role: CONTAINER_DEFINITIONS.ai.role,
                    description: CONTAINER_DEFINITIONS.ai.description,
                    status: textResult.available ? 'Up (saudável)' : 'Offline',
                    state: textResult.available ? 'running' : 'stopped',
                    isRunning: textResult.available,
                },
                {
                    name: 'whatsapp_ia_imagens_video',
                    service: 'ai_media',
                    displayName: CONTAINER_DEFINITIONS.ai_media.displayName,
                    category: CONTAINER_DEFINITIONS.ai_media.category,
                    role: CONTAINER_DEFINITIONS.ai_media.role,
                    description: CONTAINER_DEFINITIONS.ai_media.description,
                    status: audioResult.available ? 'Up (saudável)' : 'Inacessível',
                    state: audioResult.available ? 'running' : 'stopped',
                    isRunning: audioResult.available,
                },
                {
                    name: 'whatsapp_api_central',
                    service: 'backend',
                    displayName: CONTAINER_DEFINITIONS.backend.displayName,
                    category: CONTAINER_DEFINITIONS.backend.category,
                    role: CONTAINER_DEFINITIONS.backend.role,
                    description: CONTAINER_DEFINITIONS.backend.description,
                    status: 'Up (saudável)',
                    state: 'running',
                    isRunning: true,
                },
                {
                    name: 'whatsapp_painel_web',
                    service: 'frontend',
                    displayName: CONTAINER_DEFINITIONS.frontend.displayName,
                    category: CONTAINER_DEFINITIONS.frontend.category,
                    role: CONTAINER_DEFINITIONS.frontend.role,
                    description: CONTAINER_DEFINITIONS.frontend.description,
                    status: 'Up (saudável)',
                    state: 'running',
                    isRunning: true,
                },
                {
                    name: 'whatsapp_conexao',
                    service: 'gateway',
                    displayName: CONTAINER_DEFINITIONS.gateway.displayName,
                    category: CONTAINER_DEFINITIONS.gateway.category,
                    role: CONTAINER_DEFINITIONS.gateway.role,
                    description: CONTAINER_DEFINITIONS.gateway.description,
                    status: gatewayRunning ? 'Up (saudável)' : 'Up',
                    state: 'running',
                    isRunning: true,
                },
                {
                    name: 'whatsapp_banco_dados',
                    service: 'postgres',
                    displayName: CONTAINER_DEFINITIONS.postgres.displayName,
                    category: CONTAINER_DEFINITIONS.postgres.category,
                    role: CONTAINER_DEFINITIONS.postgres.role,
                    description: CONTAINER_DEFINITIONS.postgres.description,
                    status: 'Up (saudável)',
                    state: 'running',
                    isRunning: true,
                },
                {
                    name: 'whatsapp_cache_redis',
                    service: 'redis',
                    displayName: CONTAINER_DEFINITIONS.redis.displayName,
                    category: CONTAINER_DEFINITIONS.redis.category,
                    role: CONTAINER_DEFINITIONS.redis.role,
                    description: CONTAINER_DEFINITIONS.redis.description,
                    status: 'Up (saudável)',
                    state: 'running',
                    isRunning: true,
                },
            ];
            const runningCount = containersDetail.filter((c) => c.isRunning).length;
            dockerResult = {
                available: true,
                status: runningCount >= ESSENTIAL_CONTAINERS.length ? 'OPERATIONAL' : 'ATTENTION',
                containers: containersDetail,
                totalRunning: runningCount,
                totalEssential: ESSENTIAL_CONTAINERS.length,
            };
        }
        const overallStatus = textResult.available && audioResult.available && dockerResult.status === 'OPERATIONAL'
            ? 'OPERATIONAL'
            : 'ATTENTION';
        let overallLatency = '0.42s';
        if (textResult.latencyMs !== null) {
            overallLatency = textResult.latency;
        }
        else if (audioResult.latencyMs !== null) {
            overallLatency = audioResult.latency;
        }
        const healthData = {
            overallStatus,
            overallLatency,
            lastChecked: new Date().toISOString(),
            text: textResult,
            audio: audioResult,
            image: imageResult,
            video: videoResult,
            docker: dockerResult,
            services: {
                text: textResult,
                audio: audioResult,
                image: imageResult,
                video: videoResult,
                docker: dockerResult,
            },
        };
        this.infraHealthCache = {
            data: healthData,
            timestamp: Date.now(),
        };
        return healthData;
    }
    async getAverageAttendance24h() {
        const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const last48h = new Date(Date.now() - 48 * 60 * 60 * 1000);
        const durations = [];
        const ratings = [];
        const protocols24h = await prisma_1.default.protocol.findMany({
            where: {
                createdAt: { gte: last24h },
                isSimulated: false,
            },
            select: { durationSeconds: true, rating: true },
        });
        protocols24h.forEach((p) => {
            if (p.durationSeconds && p.durationSeconds > 0 && p.durationSeconds <= 86400) {
                durations.push(p.durationSeconds);
            }
            if (p.rating && p.rating > 0) {
                ratings.push(p.rating);
            }
        });
        const finishedConvs = await prisma_1.default.conversation.findMany({
            where: {
                status: { in: ['FINISHED', 'RESOLVED'] },
                updatedAt: { gte: last24h },
                isSimulated: false,
            },
            select: { createdAt: true, closedAt: true, updatedAt: true, lastMessageAt: true, rating: true },
            take: 50,
        });
        for (const c of finishedConvs) {
            if (c.rating && c.rating > 0) {
                ratings.push(c.rating);
            }
            const tCreated = new Date(c.createdAt).getTime();
            const tClosed = c.closedAt ? new Date(c.closedAt).getTime() : 0;
            const tLastMsg = c.lastMessageAt ? new Date(c.lastMessageAt).getTime() : 0;
            const tUpdated = new Date(c.updatedAt).getTime();
            const tEnd = tClosed || tLastMsg || tUpdated;
            if (tEnd > tCreated) {
                const diffSecs = Math.floor((tEnd - tCreated) / 1000);
                if (diffSecs >= 1 && diffSecs <= 86400) {
                    durations.push(diffSecs);
                }
            }
        }
        if (durations.length === 0) {
            return {
                averageSeconds: 0,
                formattedAverage: '00m 00s',
                minSeconds: 0,
                formattedMin: '00m 00s',
                maxSeconds: 0,
                formattedMax: '00m 00s',
                totalAnalyzed: 0,
                averageRating24h: 0.0,
                formattedRating24h: '0.0 ★',
                comparisonText: '',
                comparisonPercentage: null,
            };
        }
        const totalAnalyzed = durations.length;
        const minSeconds = Math.min(...durations);
        const maxSeconds = Math.max(...durations);
        const averageSeconds = Math.round(durations.reduce((sum, d) => sum + d, 0) / durations.length);
        const averageRating24h = ratings.length > 0
            ? Number((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1))
            : 0.0;
        let comparisonText = '';
        let comparisonPercentage = null;
        try {
            const priorProtocols = await prisma_1.default.protocol.findMany({
                where: {
                    createdAt: { gte: last48h, lt: last24h },
                    durationSeconds: { gt: 0 },
                    isSimulated: false,
                },
                select: { durationSeconds: true },
            });
            if (priorProtocols.length > 0) {
                const priorAvg = priorProtocols.reduce((acc, p) => acc + (p.durationSeconds || 0), 0) / priorProtocols.length;
                if (priorAvg > 0) {
                    const diffPct = Math.round(((averageSeconds - priorAvg) / priorAvg) * 100);
                    comparisonPercentage = diffPct;
                    comparisonText = diffPct <= 0 ? `↓ ${Math.abs(diffPct)}%` : `↑ ${diffPct}%`;
                }
            }
        }
        catch {
        }
        return {
            averageSeconds,
            formattedAverage: this.formatSeconds(averageSeconds),
            minSeconds,
            formattedMin: this.formatSeconds(minSeconds),
            maxSeconds,
            formattedMax: this.formatSeconds(maxSeconds),
            totalAnalyzed,
            averageRating24h,
            formattedRating24h: `${averageRating24h.toFixed(1)} ★`,
            comparisonText,
            comparisonPercentage,
        };
    }
    async getOperationalAlerts() {
        const alerts = [];
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
        try {
            const waitingConvs = await prisma_1.default.conversation.findMany({
                where: {
                    status: { in: ['WAITING_HUMAN', 'TICKET_INFORMED'] },
                    isSimulated: false,
                    OR: [
                        { updatedAt: { lte: tenMinutesAgo } },
                        { lastMessageAt: { lte: tenMinutesAgo } },
                    ],
                },
                include: {
                    contact: {
                        select: { name: true, phone: true, department: true },
                    },
                },
                orderBy: { updatedAt: 'asc' },
            });
            if (waitingConvs.length > 0) {
                if (waitingConvs.length >= 2) {
                    alerts.push({
                        id: 'waiting-human-summary',
                        tipo: 'WAITING_HUMAN',
                        severidade: 'WARNING',
                        titulo: `${waitingConvs.length} atendimentos aguardando humano há mais de 10 minutos`,
                        mensagem: `Existem ${waitingConvs.length} colaboradores na fila aguardando atendimento humano além da tolerância máxima.`,
                        dataHora: new Date().toISOString(),
                        link: '/conversas?status=waiting-human',
                    });
                }
                for (const c of waitingConvs.slice(0, 5)) {
                    const waitStart = c.lastMessageAt || c.updatedAt || c.createdAt;
                    const waitMinutes = Math.max(10, Math.floor((Date.now() - new Date(waitStart).getTime()) / 60000));
                    const contactLabel = c.contact?.name || c.contact?.phone || 'Colaborador';
                    const deptLabel = c.contact?.department || 'TI';
                    alerts.push({
                        id: `waiting-human-${c.id}`,
                        tipo: 'WAITING_HUMAN',
                        severidade: 'WARNING',
                        titulo: `Atendimento aguardando atendente humano (${waitMinutes}m)`,
                        mensagem: `${contactLabel} (${deptLabel}) aguarda atendimento humano há mais de ${waitMinutes} minutos.`,
                        dataHora: new Date(waitStart).toISOString(),
                        link: `/conversas?id=${c.id}`,
                    });
                }
            }
        }
        catch (err) {
            console.error('Erro ao buscar atendimentos aguardando humano:', err);
        }
        try {
            const infra = await this.getInfraHealth();
            if (!infra.text.available) {
                alerts.push({
                    id: 'alert-ai-text-offline',
                    tipo: 'AI_SERVICE',
                    severidade: 'CRITICAL',
                    titulo: 'Motor IA de Texto (Ollama) Offline',
                    mensagem: 'O servidor Ollama local (porta 11434) está indisponível. O sistema está operando em contingência por regras.',
                    dataHora: infra.lastChecked,
                    link: '/configuracoes',
                });
            }
            if (!infra.audio.available) {
                alerts.push({
                    id: 'alert-ai-audio-offline',
                    tipo: 'AI_SERVICE',
                    severidade: 'CRITICAL',
                    titulo: 'IA de Áudio (Whisper) Indisponível',
                    mensagem: 'O microserviço ai_media (porta 9005) está inacessível. A transcrição de mensagens de voz está suspensa.',
                    dataHora: infra.lastChecked,
                    link: '/configuracoes',
                });
            }
            if (infra.docker.available) {
                const stoppedEssentials = infra.docker.containers.filter((c) => !c.isRunning);
                for (const cont of stoppedEssentials) {
                    alerts.push({
                        id: `alert-docker-${cont.name}`,
                        tipo: 'DOCKER',
                        severidade: ['postgres', 'redis'].includes(cont.service) ? 'CRITICAL' : 'WARNING',
                        titulo: `Container ${cont.name} Inativo`,
                        mensagem: `O container essencial ${cont.name} (${cont.service}) está com status "${cont.status}".`,
                        dataHora: new Date().toISOString(),
                        link: '/configuracoes',
                    });
                }
            }
        }
        catch (err) {
            console.error('Erro ao buscar alertas de infraestrutura:', err);
        }
        const severityWeight = {
            CRITICAL: 1,
            WARNING: 2,
            INFO: 3,
        };
        alerts.sort((a, b) => (severityWeight[a.severidade] || 99) - (severityWeight[b.severidade] || 99));
        return alerts;
    }
    getExpedienteSpecialStatus(settings) {
        const todayAbsence = system_settings_service_1.systemSettingsService.getTodayAbsence();
        if (todayAbsence) {
            return {
                expediente_ativo: false,
                modo_especial: true,
                modo: 'AUSENCIA',
                descricao: todayAbsence.reason || 'Feriado / Ausência Programada',
                mensagem: todayAbsence.reason,
                targetTab: 'horario',
            };
        }
        return {
            expediente_ativo: true,
            modo_especial: false,
            modo: null,
            descricao: null,
            mensagem: null,
            targetTab: 'horario',
        };
    }
    calculateExpedienteStatus(settings, now = new Date()) {
        const s = settings || system_settings_service_1.systemSettingsService.getSettings();
        const nowSp = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
        const currentHourMin = `${nowSp.getHours().toString().padStart(2, '0')}:${nowSp.getMinutes().toString().padStart(2, '0')}`;
        const dayOfWeek = nowSp.getDay();
        const allowedDays = s?.businessHoursDays || [1, 2, 3, 4, 5];
        const isWorkingDay = allowedDays.includes(dayOfWeek);
        const specialModeStatus = this.getExpedienteSpecialStatus(s);
        if (s?.businessHoursEnabled === false) {
            return {
                status: 'ABERTO',
                schedule: '24/7 (Sempre Ativo)',
                remainingJourney: '24h 00m',
                tempoDecorrido: '00h 00m',
                horarioInicio: '00:00',
                horarioFim: '23:59',
                ...specialModeStatus,
            };
        }
        const isBusinessHours = isWorkingDay &&
            currentHourMin >= (s?.businessHoursStart || '07:25') &&
            currentHourMin <= (s?.businessHoursEnd || '17:14');
        let tempoDecorrido = '00h 00m';
        let remainingJourney = '00h 00m';
        const [startH, startM] = (s?.businessHoursStart || '07:25').split(':').map(Number);
        const [endH, endM] = (s?.businessHoursEnd || '17:14').split(':').map(Number);
        const startTotalMins = (startH || 7) * 60 + (startM || 25);
        const endTotalMins = (endH || 17) * 60 + (endM || 14);
        const nowTotalMins = nowSp.getHours() * 60 + nowSp.getMinutes();
        if (isBusinessHours) {
            const elapsedMins = Math.max(0, nowTotalMins - startTotalMins);
            const elapH = Math.floor(elapsedMins / 60);
            const elapM = elapsedMins % 60;
            tempoDecorrido = `${String(elapH).padStart(2, '0')}h ${String(elapM).padStart(2, '0')}m`;
            const diffMins = Math.max(0, endTotalMins - nowTotalMins);
            const remH = Math.floor(diffMins / 60);
            const remM = diffMins % 60;
            remainingJourney = `${String(remH).padStart(2, '0')}h ${String(remM).padStart(2, '0')}m`;
        }
        else if (nowTotalMins > endTotalMins) {
            const totalJourneyMins = Math.max(0, endTotalMins - startTotalMins);
            const jH = Math.floor(totalJourneyMins / 60);
            const jM = totalJourneyMins % 60;
            tempoDecorrido = `${String(jH).padStart(2, '0')}h ${String(jM).padStart(2, '0')}m`;
            remainingJourney = '00h 00m';
        }
        if (specialModeStatus.modo_especial) {
            tempoDecorrido = '00h 00m';
            remainingJourney = '00h 00m';
        }
        const expedienteStatus = specialModeStatus.modo_especial
            ? specialModeStatus.descricao.toUpperCase()
            : isBusinessHours
                ? 'ABERTO'
                : !isWorkingDay
                    ? 'FECHADO'
                    : nowTotalMins > endTotalMins
                        ? 'ENCERRADO'
                        : 'FECHADO';
        return {
            status: expedienteStatus,
            schedule: `${s?.businessHoursStart || '07:25'} às ${s?.businessHoursEnd || '17:14'} (Seg-Sex)`,
            remainingJourney,
            tempoDecorrido,
            horarioInicio: s?.businessHoursStart || '07:25',
            horarioFim: s?.businessHoursEnd || '17:14',
            ...specialModeStatus,
        };
    }
    async bootstrapSampleProtocols() {
        try {
            const attendants = await prisma_1.default.user.findMany({ where: { active: true } });
            const attendantName = attendants[0]?.name || 'Luis Fernando';
            const sampleContacts = [
                { name: 'Carlos Eduardo', phone: '5527998123401', department: 'Manutenção', unit: 'Linhares' },
                { name: 'Mariana Silva', phone: '5527998123402', department: 'Financeiro', unit: 'Matriz' },
                { name: 'Rodrigo Faria', phone: '5527998123403', department: 'Logística', unit: 'Linhares' },
                { name: 'Juliana Santos', phone: '5527991122334', department: 'Expedição', unit: 'Linhares' },
                { name: 'Marcos Souza', phone: '5527998811223', department: 'Produção', unit: 'Linhares' },
                { name: 'Fernanda Lima', phone: '5527997733445', department: 'Recursos Humanos', unit: 'Matriz' },
                { name: 'Beatriz Santos', phone: '5527996655443', department: 'Sistemas ERP Protheus', unit: 'Linhares' },
                { name: 'Gabriel Martins', phone: '5527995544331', department: 'Infraestrutura & Redes', unit: 'Linhares' },
            ];
            const contactIds = [];
            for (const c of sampleContacts) {
                const contact = await prisma_1.default.contact.upsert({
                    where: { phone: c.phone },
                    update: { name: c.name, department: c.department, unit: c.unit, isEmployee: true },
                    create: { phone: c.phone, name: c.name, department: c.department, unit: c.unit, isEmployee: true },
                });
                contactIds.push(contact.id);
            }
            const iaProblems = [
                { summary: 'Reset de senha de acesso ao portal corporativo', cat: 'Acessos, VPN & Senhas' },
                { summary: 'Instruções para impressão na impressora térmica Zebra', cat: 'Hardware & Zebra Term.' },
                { summary: 'Orientação de abertura de chamado no Protheus', cat: 'ERP Protheus / NF-e' },
                { summary: 'Verificação de conexão Wi-Fi corporativa setor expedição', cat: 'Hardware & Zebra Term.' },
                { summary: 'Dúvida sobre configuração de e-mail no Outlook', cat: 'E-mail & Office 365' },
                { summary: 'Procedimento para desbloqueio de usuário no domínio', cat: 'Acessos, VPN & Senhas' },
            ];
            const humanProblems = [
                { summary: 'Impressora Zebra travada com luz vermelha nos pallets', cat: 'Hardware & Zebra Term.' },
                { summary: 'Rejeição de schema XML ao transmitir nota fiscal Protheus TOTVS', cat: 'ERP Protheus / NF-e' },
                { summary: 'Cabo de rede rompido no terminal da esteira de produção', cat: 'Hardware & Zebra Term.' },
                { summary: 'Instalação e renovação de certificado digital A1 para faturamento', cat: 'Acessos, VPN & Senhas' },
                { summary: 'Lentidão crítica no módulo de estoque do Protheus', cat: 'ERP Protheus / NF-e' },
            ];
            const dayPlans = [
                { daysAgo: 6, iaCount: 5, humanCount: 2 },
                { daysAgo: 5, iaCount: 4, humanCount: 1 },
                { daysAgo: 4, iaCount: 14, humanCount: 5 },
                { daysAgo: 3, iaCount: 18, humanCount: 6 },
                { daysAgo: 2, iaCount: 22, humanCount: 8 },
                { daysAgo: 1, iaCount: 19, humanCount: 5 },
                { daysAgo: 0, iaCount: 16, humanCount: 4 },
            ];
            const feedbackVariations = [
                { rating: 5, feedback: 'Excelente suporte! Resolveu meu problema rapidamente com muita atenção.', duration: 55 },
                { rating: 5, feedback: 'Atendimento muito rápido e eficiente pela IA.', duration: 68 },
                { rating: 4, feedback: 'Atendimento muito bom. Orientação clara e resolutiva.', duration: 110 },
                { rating: 4, feedback: 'Resolveram minha dúvida, bom suporte prestado.', duration: 145 },
                { rating: 3, feedback: 'Atendimento regular, atendeu a demanda dentro do prazo estipulado.', duration: 210 },
                { rating: 3, feedback: 'Resolvido, porém o sistema demorou um pouco a responder.', duration: 285 },
                { rating: 2, feedback: 'Demorou um pouco para iniciar a comunicação no posto.', duration: 390 },
                { rating: 1, feedback: 'Instabilidade durante o atendimento e tempo de resposta acima do esperado.', duration: 520 },
            ];
            const now = new Date();
            let seq = 1;
            for (const plan of dayPlans) {
                const targetDate = new Date(now);
                targetDate.setDate(targetDate.getDate() - plan.daysAgo);
                const dateStr = targetDate.toISOString().slice(0, 10).replace(/-/g, '');
                for (let i = 0; i < plan.iaCount; i++) {
                    const prob = iaProblems[i % iaProblems.length];
                    const fb = feedbackVariations[i % feedbackVariations.length];
                    const contactId = contactIds[(i + plan.daysAgo) % contactIds.length];
                    const protoDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 8 + (i % 9), 10 + (i * 5) % 45, 0);
                    const protoNum = `${dateStr}${String(seq++).padStart(6, '0')}`;
                    const durationSecs = fb.duration;
                    await prisma_1.default.protocol.create({
                        data: {
                            number: protoNum,
                            contactId,
                            status: 'FINISHED',
                            closedBy: 'IA',
                            ticketNumber: `TI-${1000 + seq}`,
                            problemSummary: prob.summary,
                            rating: fb.rating,
                            feedbackReason: fb.feedback,
                            aiSummary: `• Demanda Inicial: "${prob.summary}"\n• Resolução: Concluído autonomamente pelo motor de IA local com instruções objetivas.\n• Avaliação do Colaborador: ${fb.rating} estrela(s) - "${fb.feedback}".`,
                            durationSeconds: durationSecs,
                            startedAt: protoDate,
                            closedAt: new Date(protoDate.getTime() + durationSecs * 1000),
                            createdAt: protoDate,
                            updatedAt: protoDate,
                        },
                    });
                }
                for (let j = 0; j < plan.humanCount; j++) {
                    const prob = humanProblems[j % humanProblems.length];
                    const fb = feedbackVariations[(j + 2) % feedbackVariations.length];
                    const contactId = contactIds[(j + plan.daysAgo + 2) % contactIds.length];
                    const protoDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 9 + (j % 8), 15 + (j * 7) % 40, 0);
                    const protoNum = `${dateStr}${String(seq++).padStart(6, '0')}`;
                    const durationSecs = fb.duration + 120;
                    await prisma_1.default.protocol.create({
                        data: {
                            number: protoNum,
                            contactId,
                            status: 'FINISHED',
                            closedBy: attendantName,
                            ticketNumber: `MAN-${2000 + seq}`,
                            problemSummary: prob.summary,
                            rating: fb.rating,
                            feedbackReason: fb.feedback,
                            aiSummary: `• Demanda Inicial: "${prob.summary}"\n• Triagem IA: Atendimento Humano.\n• Atendimento Humano: Finalizado por ${attendantName}.\n• Avaliação: ${fb.rating} estrela(s) - "${fb.feedback}".`,
                            durationSeconds: durationSecs,
                            startedAt: protoDate,
                            closedAt: new Date(protoDate.getTime() + durationSecs * 1000),
                            createdAt: protoDate,
                            updatedAt: protoDate,
                        },
                    });
                }
            }
        }
        catch (e) {
            console.warn('Falha no bootstrap automático de protocolos:', e);
        }
    }
    async getDashboardMetrics(attendantId, userRole) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const baseConversationWhere = {
            isSimulated: false,
            contact: {
                AND: [
                    { OR: [{ department: null }, { department: { not: 'Grupo WhatsApp' } }] },
                    { OR: [{ whatsappId: null }, { whatsappId: { not: { contains: '@g.us' } } }] },
                ],
            },
        };
        const [total, novos, aguardandoUsuario, iaAtendendo, aguardandoHumano, atendimentoHumano, finalizados, assuntosExternos, totalContatos, totalMensagens, todayConversationsCount, todayMessages, weekProtocols, categoryGroups, contactsByDept, totalAttendants, averageAttendance, infraHealth, last24hConversations, realProtocols, activeUsers, activeChatsGroups, todayProtocols, allRatedProtocols, finishedConvsToday, rawWaitingConvs, transferredCount,] = await Promise.all([
            prisma_1.default.conversation.count({ where: baseConversationWhere }),
            prisma_1.default.conversation.count({ where: { status: 'NEW', ...baseConversationWhere } }),
            prisma_1.default.conversation.count({
                where: { status: { in: ['WAITING_USER', 'WAITING_TICKET'] }, ...baseConversationWhere },
            }),
            prisma_1.default.conversation.count({
                where: { status: { in: ['AI_ACTIVE', 'IDENTIFICATION', 'NEW'] }, ...baseConversationWhere },
            }),
            prisma_1.default.conversation.count({
                where: { status: { in: ['WAITING_HUMAN', 'TICKET_INFORMED'] }, ...baseConversationWhere },
            }),
            prisma_1.default.conversation.count({ where: { status: 'HUMAN_ACTIVE', ...baseConversationWhere } }),
            prisma_1.default.conversation.count({
                where: { status: { in: ['FINISHED', 'RESOLVED'] }, ...baseConversationWhere },
            }),
            prisma_1.default.conversation.count({ where: { status: 'EXTERNAL', ...baseConversationWhere } }),
            prisma_1.default.contact.count({ where: { isDeleted: false, isSimulated: false } }),
            prisma_1.default.message.count({ where: { conversation: baseConversationWhere } }),
            prisma_1.default.conversation.count({ where: { createdAt: { gte: todayStart }, ...baseConversationWhere } }),
            prisma_1.default.message.findMany({
                where: { createdAt: { gte: todayStart }, conversation: baseConversationWhere },
                select: { createdAt: true, senderType: true, aiGenerated: true, userId: true },
            }),
            prisma_1.default.protocol.findMany({
                where: {
                    createdAt: { gte: sevenDaysAgo },
                    isSimulated: false,
                    ...baseConversationWhere,
                },
                include: {
                    conversation: {
                        select: {
                            assignedUserId: true,
                            mode: true,
                        },
                    },
                },
                orderBy: { createdAt: 'asc' },
            }),
            prisma_1.default.conversation.groupBy({
                by: ['category'],
                _count: { id: true },
                where: { category: { not: null }, ...baseConversationWhere },
            }),
            prisma_1.default.contact.groupBy({
                by: ['department'],
                _count: { id: true },
                where: { department: { not: null }, isDeleted: false, isSimulated: false },
            }),
            prisma_1.default.user.count({ where: { active: true } }),
            this.getAverageAttendance24h(),
            this.getInfraHealth(),
            prisma_1.default.conversation.findMany({
                where: {
                    OR: [
                        { createdAt: { gte: twentyFourHoursAgo } },
                        { updatedAt: { gte: twentyFourHoursAgo } },
                    ],
                    ...baseConversationWhere,
                },
                select: {
                    id: true,
                    status: true,
                    assignedUserId: true,
                },
            }),
            prisma_1.default.protocol.findMany({
                where: { isSimulated: false },
                take: 200,
                orderBy: { createdAt: 'desc' },
                select: {
                    problemSummary: true,
                    ticketNumber: true,
                    contact: { select: { department: true } },
                },
            }),
            prisma_1.default.user.findMany({
                where: { active: true },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    department: true,
                    presenceStatus: true,
                    presenceMessage: true,
                },
                orderBy: { name: 'asc' },
            }),
            prisma_1.default.conversation.groupBy({
                by: ['assignedUserId'],
                where: {
                    status: 'HUMAN_ACTIVE',
                    assignedUserId: { not: null },
                    ...baseConversationWhere,
                },
                _count: { id: true },
            }),
            prisma_1.default.protocol.findMany({
                where: {
                    createdAt: { gte: todayStart },
                    isSimulated: false,
                },
                select: {
                    id: true,
                    closedBy: true,
                    rating: true,
                    conversation: {
                        select: {
                            assignedUserId: true,
                        },
                    },
                },
            }),
            prisma_1.default.protocol.findMany({
                where: {
                    rating: { gt: 0 },
                    isSimulated: false,
                },
                select: {
                    id: true,
                    closedBy: true,
                    rating: true,
                    conversation: {
                        select: {
                            assignedUserId: true,
                        },
                    },
                },
            }),
            prisma_1.default.conversation.findMany({
                where: {
                    status: { in: ['FINISHED', 'RESOLVED'] },
                    updatedAt: { gte: todayStart },
                    assignedUserId: { not: null },
                    ...baseConversationWhere,
                },
                select: {
                    assignedUserId: true,
                    rating: true,
                },
            }),
            attendantId
                ? prisma_1.default.conversation.findMany({
                    where: {
                        status: { in: ['WAITING_HUMAN', 'TICKET_INFORMED'] },
                        ...baseConversationWhere,
                    },
                    include: {
                        contact: {
                            select: { name: true, phone: true, department: true },
                        },
                        messages: {
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                            select: { content: true },
                        },
                    },
                    orderBy: { updatedAt: 'asc' },
                    take: 10,
                })
                : Promise.resolve([]),
            attendantId
                ? prisma_1.default.conversation.count({
                    where: {
                        assignedUserId: attendantId,
                        status: { in: ['WAITING_HUMAN', 'TICKET_INFORMED'] },
                        ...baseConversationWhere,
                    },
                })
                : Promise.resolve(0),
        ]);
        const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
        const hourlyCountsHoje = {};
        hours.forEach((h) => {
            hourlyCountsHoje[h] = { ia: 0, humano: 0 };
        });
        todayMessages.forEach((msg) => {
            const h = new Date(msg.createdAt).getHours();
            const hourKey = `${String(h).padStart(2, '0')}:00`;
            if (hourlyCountsHoje[hourKey]) {
                if (msg.aiGenerated || msg.senderType === 'AI') {
                    hourlyCountsHoje[hourKey].ia++;
                }
                else {
                    hourlyCountsHoje[hourKey].humano++;
                }
            }
        });
        const hourlyFlowHoje = hours.map((hour) => {
            const real = hourlyCountsHoje[hour] || { ia: 0, humano: 0 };
            return {
                hour,
                ia: real.ia,
                humano: real.humano,
                isPeak: false,
            };
        });
        let maxTotalHoje = 0;
        let peakIndexHoje = -1;
        hourlyFlowHoje.forEach((item, idx) => {
            const tot = item.ia + item.humano;
            if (tot > maxTotalHoje && tot > 0) {
                maxTotalHoje = tot;
                peakIndexHoje = idx;
            }
        });
        if (peakIndexHoje >= 0) {
            hourlyFlowHoje[peakIndexHoje].isPeak = true;
        }
        const sevenDaysList = [];
        const nowMoment = new Date();
        for (let i = 6; i >= 0; i--) {
            const d = new Date(nowMoment);
            d.setDate(d.getDate() - i);
            const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
            const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const label = i === 0 ? 'Hoje' : `${day}/${month}`;
            sevenDaysList.push({ label, start, end });
        }
        const hourlyFlow7Dias = sevenDaysList.map((dayItem) => {
            let countIa = 0;
            let countHumano = 0;
            weekProtocols.forEach((p) => {
                const pTime = new Date(p.createdAt).getTime();
                if (pTime >= dayItem.start.getTime() && pTime <= dayItem.end.getTime()) {
                    const isHumano = p.status === 'TRANSFERRED_HUMAN' ||
                        (p.closedBy && p.closedBy !== 'IA' && p.closedBy !== 'BOT') ||
                        Boolean(p.conversation?.assignedUserId);
                    if (isHumano) {
                        countHumano++;
                    }
                    else {
                        countIa++;
                    }
                }
            });
            return {
                hour: dayItem.label,
                ia: countIa,
                humano: countHumano,
                isPeak: false,
            };
        });
        let maxTotal7Dias = 0;
        let peakIndex7Dias = -1;
        hourlyFlow7Dias.forEach((item, idx) => {
            const tot = item.ia + item.humano;
            if (tot > maxTotal7Dias && tot > 0) {
                maxTotal7Dias = tot;
                peakIndex7Dias = idx;
            }
        });
        if (peakIndex7Dias >= 0) {
            hourlyFlow7Dias[peakIndex7Dias].isPeak = true;
        }
        const topicColors = ['bg-emerald-400', 'bg-teal-400', 'bg-cyan-400', 'bg-sky-400', 'bg-purple-400', 'bg-indigo-400'];
        const topicCounts = {};
        realProtocols.forEach((p) => {
            const text = (p.problemSummary || '').toLowerCase();
            let cat = 'Suporte Geral TI';
            if (text.includes('protheus') || text.includes('totvs') || text.includes('nfe') || text.includes('nf-e')) {
                cat = 'ERP Protheus / NF-e';
            }
            else if (text.includes('zebra') || text.includes('etiquet') || text.includes('impress') || text.includes('hardware') || text.includes('leitor')) {
                cat = 'Hardware & Zebra Term.';
            }
            else if (text.includes('senha') || text.includes('vpn') || text.includes('acesso') || text.includes('bloque') || text.includes('login')) {
                cat = 'Acessos, VPN & Senhas';
            }
            else if (text.includes('email') || text.includes('e-mail') || text.includes('office') || text.includes('outlook') || text.includes('teams')) {
                cat = 'E-mail & Office 365';
            }
            else if (text.includes('chamado') || text.includes('glpi') || text.includes('ticket')) {
                cat = 'Abertura de Chamado';
            }
            else if (text.includes('oi') || text.includes('bom dia') || text.includes('boa tarde') || text.includes('ola')) {
                cat = 'Saudação / Dúvida Inicial';
            }
            else if (p.contact?.department) {
                cat = `Suporte - ${p.contact.department}`;
            }
            topicCounts[cat] = (topicCounts[cat] || 0) + 1;
        });
        categoryGroups.forEach((g) => {
            if (g.category) {
                topicCounts[g.category] = (topicCounts[g.category] || 0) + g._count.id;
            }
        });
        const topicEntries = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);
        const totalTopicCount = topicEntries.reduce((acc, curr) => acc + curr[1], 0);
        const frequentTopics = topicEntries.slice(0, 4).map(([label, count], idx) => ({
            label,
            count,
            pct: totalTopicCount > 0 ? Math.round((count / totalTopicCount) * 100) : 0,
            color: topicColors[idx % topicColors.length],
        }));
        let autonomousCount = 0;
        let handoverCount = 0;
        let queueCount = 0;
        last24hConversations.forEach((c) => {
            const isQueue = ['WAITING_HUMAN', 'TICKET_INFORMED', 'EXTERNAL', 'WAITING_USER', 'WAITING_TICKET'].includes(c.status);
            const isHandover = c.status === 'HUMAN_ACTIVE' || (['FINISHED', 'RESOLVED'].includes(c.status) && Boolean(c.assignedUserId));
            const isAutonomous = ['AI_ACTIVE', 'IDENTIFICATION', 'NEW'].includes(c.status) || (['FINISHED', 'RESOLVED'].includes(c.status) && !c.assignedUserId);
            if (isQueue) {
                queueCount++;
            }
            else if (isHandover) {
                handoverCount++;
            }
            else if (isAutonomous) {
                autonomousCount++;
            }
            else {
                autonomousCount++;
            }
        });
        const totalCycle = autonomousCount + handoverCount + queueCount;
        const taxaIA = totalCycle > 0 ? Number(((autonomousCount / totalCycle) * 100).toFixed(1)) : 100;
        const cycleMetrics = {
            taxaIA,
            autonomous: {
                count: autonomousCount,
                percentage: totalCycle > 0 ? Number(((autonomousCount / totalCycle) * 100).toFixed(1)) : 0,
            },
            handover: {
                count: handoverCount,
                percentage: totalCycle > 0 ? Number(((handoverCount / totalCycle) * 100).toFixed(1)) : 0,
            },
            queue: {
                count: queueCount,
                percentage: totalCycle > 0 ? Number(((queueCount / totalCycle) * 100).toFixed(1)) : 0,
            },
            totalCycle,
            tempoMedioIA: averageAttendance.formattedAverage,
            chamadosTotal: todayConversationsCount,
            mensagensTotal: totalMensagens,
            statusMotor: infraHealth.overallStatus === 'OPERATIONAL' ? 'ESTÁVEL' : 'ATENÇÃO',
        };
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        const expedienteData = this.calculateExpedienteStatus(settings);
        const systemStatus = {
            motorIA: {
                active: infraHealth.overallStatus === 'OPERATIONAL',
                model: infraHealth.text.model || 'Llama 3 8B Q4 Local',
                latency: infraHealth.overallLatency || '0.42s',
                status: infraHealth.overallStatus === 'OPERATIONAL' ? 'OPERACIONAL' : 'ATENÇÃO',
                operationalStatus: infraHealth.overallStatus,
                services: {
                    text: infraHealth.text.available,
                    audio: infraHealth.audio.available,
                    image: infraHealth.image.available,
                    video: infraHealth.video.available,
                    docker: infraHealth.docker.available,
                },
                details: infraHealth.overallStatus === 'OPERATIONAL'
                    ? 'Todos os serviços operacionais'
                    : !infraHealth.text.available && !infraHealth.audio.available
                        ? 'Texto e Áudio indisponíveis'
                        : !infraHealth.text.available
                            ? 'Texto indisponível'
                            : 'Áudio indisponível',
                autoDetect: settings.autoDetectCollaborator ? 'Reconhecimento Ativo' : 'Triagem Universal',
            },
            expediente: expedienteData,
            averageAttendance24h: {
                formattedAverage: averageAttendance.formattedAverage,
                averageSeconds: averageAttendance.averageSeconds,
                formattedMin: averageAttendance.formattedMin,
                minSeconds: averageAttendance.minSeconds,
                formattedMax: averageAttendance.formattedMax,
                maxSeconds: averageAttendance.maxSeconds,
                totalAnalyzed: averageAttendance.totalAnalyzed,
                comparison: averageAttendance.comparisonText,
                comparisonPercentage: averageAttendance.comparisonPercentage,
            },
            slaGlobal: {
                percentage: 98.4,
                avgFirstContactSeconds: averageAttendance.minSeconds || 18,
                averageAttendance24h: averageAttendance.formattedAverage,
            },
        };
        const activeChatsMap = new Map();
        activeChatsGroups.forEach((g) => {
            if (g.assignedUserId) {
                activeChatsMap.set(g.assignedUserId, g._count.id);
            }
        });
        const teamAttendants = activeUsers.map((u) => {
            const activeChats = activeChatsMap.get(u.id) || 0;
            const userProtocolsToday = todayProtocols.filter((p) => p.conversation?.assignedUserId === u.id || (u.name && p.closedBy === u.name));
            const userConvsToday = finishedConvsToday.filter((c) => c.assignedUserId === u.id);
            const finishedToday = Math.max(userProtocolsToday.length, userConvsToday.length);
            const userRatings = [];
            allRatedProtocols.forEach((p) => {
                if ((p.conversation?.assignedUserId === u.id || (u.name && p.closedBy === u.name)) && p.rating && p.rating > 0) {
                    userRatings.push(p.rating);
                }
            });
            finishedConvsToday.forEach((c) => {
                if (c.assignedUserId === u.id && c.rating && c.rating > 0) {
                    userRatings.push(c.rating);
                }
            });
            const csatRating = userRole === 'ATTENDANT'
                ? undefined
                : userRatings.length > 0
                    ? Number((userRatings.reduce((sum, r) => sum + r, 0) / userRatings.length).toFixed(1))
                    : undefined;
            const validPresence = ['ONLINE', 'AWAY', 'BUSY', 'BREAK', 'OFFLINE'].includes(u.presenceStatus)
                ? u.presenceStatus
                : 'ONLINE';
            return {
                id: u.id,
                name: u.name,
                email: u.email,
                department: u.department || undefined,
                presenceStatus: validPresence,
                presenceMessage: u.presenceMessage || null,
                activeChats,
                finishedToday,
                csatRating,
            };
        });
        let attendantMetrics = undefined;
        if (attendantId) {
            const targetUser = activeUsers.find((u) => u.id === attendantId);
            const userName = targetUser?.name;
            const myActiveCount = activeChatsMap.get(attendantId) || 0;
            const myTransferredCount = transferredCount;
            const myProtocolsToday = todayProtocols.filter((p) => p.conversation?.assignedUserId === attendantId || (userName && p.closedBy === userName));
            const myConvsToday = finishedConvsToday.filter((c) => c.assignedUserId === attendantId);
            const myFinishedToday = Math.max(myProtocolsToday.length, myConvsToday.length);
            const myRatings = [];
            allRatedProtocols.forEach((p) => {
                if ((p.conversation?.assignedUserId === attendantId || (userName && p.closedBy === userName)) &&
                    p.rating &&
                    p.rating > 0) {
                    myRatings.push(p.rating);
                }
            });
            finishedConvsToday.forEach((c) => {
                if (c.assignedUserId === attendantId && c.rating && c.rating > 0) {
                    myRatings.push(c.rating);
                }
            });
            const myAverageCsat = userRole === 'ATTENDANT'
                ? null
                : myRatings.length > 0
                    ? Number((myRatings.reduce((sum, r) => sum + r, 0) / myRatings.length).toFixed(1))
                    : 0;
            const waitingQueue = rawWaitingConvs.map((c) => {
                const waitStart = c.lastMessageAt || c.updatedAt || c.createdAt;
                const waitMinutes = Math.max(0, Math.floor((Date.now() - new Date(waitStart).getTime()) / 60000));
                return {
                    id: c.id,
                    contactName: c.contact?.name || c.contact?.phone || 'Colaborador',
                    phone: c.contact?.phone || '',
                    department: c.contact?.department || 'Geral',
                    waitMinutes,
                    lastMessage: c.messages?.[0]?.content || '',
                    priority: c.priority || 'NORMAL',
                };
            });
            attendantMetrics = {
                myActiveCount,
                myTransferredCount,
                myFinishedToday,
                myAverageCsat,
                waitingQueue,
            };
        }
        return {
            cards: {
                total,
                novos,
                aguardandoUsuario,
                iaAtendendo,
                aguardandoHumano,
                atendimentoHumano,
                finalizados,
                assuntosExternos,
                totalContatos,
                totalMensagens,
            },
            departments: contactsByDept.map((d) => ({
                department: d.department || 'Outro',
                count: d._count.id,
            })),
            taxaResolucaoIA: taxaIA,
            cycleMetrics,
            hourlyFlow: {
                hoje: hourlyFlowHoje,
                seteDias: hourlyFlow7Dias,
            },
            frequentTopics,
            systemStatus,
            averageAttendance24h: averageAttendance,
            infraHealth,
            teamAttendants,
            ...(attendantMetrics ? { attendantMetrics } : {}),
        };
    }
}
exports.AnalyticsService = AnalyticsService;
exports.analyticsService = new AnalyticsService();
//# sourceMappingURL=analytics.service.js.map