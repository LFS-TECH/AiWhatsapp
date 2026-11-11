"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../auth/auth.middleware");
const prisma_1 = __importDefault(require("../common/prisma"));
const ai_service_1 = require("../ai/ai.service");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/', async (req, res) => {
    try {
        const { search, contactId, status, rating, dateFrom, responsible, limit = '50', page = '1' } = req.query;
        const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
        const skip = Math.max(0, (parseInt(page, 10) - 1) * take);
        const where = {
            isSimulated: false,
        };
        if (dateFrom && dateFrom !== 'all') {
            const fromDate = new Date(String(dateFrom));
            if (!isNaN(fromDate.getTime())) {
                where.createdAt = { gte: fromDate };
            }
        }
        where.contact = {
            AND: [
                {
                    OR: [
                        { department: null },
                        { department: { not: 'Grupo WhatsApp' } },
                    ],
                },
                {
                    OR: [
                        { whatsappId: null },
                        { whatsappId: { not: { contains: '@g.us' } } },
                    ],
                },
            ],
        };
        if (contactId) {
            where.contact.id = String(contactId);
        }
        if (status) {
            where.status = String(status);
        }
        if (rating) {
            const parsedRating = parseInt(String(rating), 10);
            if (!isNaN(parsedRating)) {
                where.rating = parsedRating;
            }
        }
        if (responsible && String(responsible).trim() && String(responsible).trim().toUpperCase() !== 'ALL') {
            const resp = String(responsible).trim();
            if (resp.toUpperCase() === 'AI') {
                where.closedBy = 'IA';
                where.status = where.status ? where.status : { not: 'TRANSFERRED_HUMAN' };
                if (!where.AND) {
                    where.AND = [];
                }
                where.AND.push({
                    OR: [
                        { conversationId: null },
                        { conversation: { assignedUserId: null } },
                    ],
                });
            } else if (resp.toUpperCase() === 'HUMAN') {
                const humanConditions = [
                    { conversation: { assignedUserId: { not: null } } },
                    { status: 'TRANSFERRED_HUMAN' },
                    { closedBy: { not: 'IA' } },
                ];
                if (!where.AND) {
                    where.AND = [];
                }
                where.AND.push({ OR: humanConditions });
            } else {
                where.conversation = {
                    ...(where.conversation || {}),
                    assignedUserId: resp,
                };
            }
        }
        if (search && String(search).trim().length > 0) {
            const query = String(search).trim();
            const searchOr = [
                { number: { contains: query, mode: 'insensitive' } },
                { ticketNumber: { contains: query, mode: 'insensitive' } },
                { problemSummary: { contains: query, mode: 'insensitive' } },
                { feedbackReason: { contains: query, mode: 'insensitive' } },
                { aiSummary: { contains: query, mode: 'insensitive' } },
                {
                    contact: {
                        OR: [
                            { name: { contains: query, mode: 'insensitive' } },
                            { phone: { contains: query } },
                            { matricula: { contains: query, mode: 'insensitive' } },
                            { department: { contains: query, mode: 'insensitive' } },
                            { unit: { contains: query, mode: 'insensitive' } },
                        ],
                    },
                },
            ];
            if (where.AND) {
                where.AND.push({ OR: searchOr });
            } else {
                where.OR = searchOr;
            }
        }
        const [protocols, total] = await Promise.all([
            prisma_1.default.protocol.findMany({
                where,
                include: {
                    contact: {
                        select: {
                            id: true,
                            name: true,
                            phone: true,
                            matricula: true,
                            department: true,
                            unit: true,
                            isEmployee: true,
                        },
                    },
                    conversation: {
                        select: {
                            id: true,
                            status: true,
                            mode: true,
                            ticketNumber: true,
                            priority: true,
                            rating: true,
                            feedbackReason: true,
                            satisfactionSurveyStatus: true,
                            assignedUserId: true,
                            assignedUser: {
                                select: {
                                    id: true,
                                    name: true,
                                    department: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take,
                skip,
            }),
            prisma_1.default.protocol.count({ where }),
        ]);
        return res.json({
            data: protocols,
            pagination: {
                total,
                page: parseInt(page, 10),
                limit: take,
                pages: Math.ceil(total / take),
            },
        });
    }
    catch (err) {
        console.error('Erro ao listar protocolos:', err);
        return res.status(500).json({ error: err.message });
    }
});
router.get('/stats', async (req, res) => {
    try {
        const baseContactFilter = {
            AND: [
                {
                    OR: [
                        { department: null },
                        { department: { not: 'Grupo WhatsApp' } },
                    ],
                },
                {
                    OR: [
                        { whatsappId: null },
                        { whatsappId: { not: { contains: '@g.us' } } },
                    ],
                },
            ],
        };

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        const threeMonthsAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

        const allProtocols = await prisma_1.default.protocol.findMany({
            where: {
                isSimulated: false,
                contact: baseContactFilter,
            },
            select: {
                id: true,
                number: true,
                status: true,
                closedBy: true,
                rating: true,
                feedbackReason: true,
                problemSummary: true,
                createdAt: true,
                conversation: {
                    select: {
                        assignedUserId: true,
                    },
                },
                contact: {
                    select: {
                        name: true,
                        department: true,
                        unit: true,
                        matricula: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        const calculateCsatWindow = (list) => {
            const rated = list.filter((p) => typeof p.rating === 'number' && p.rating > 0);
            const totalRatings = rated.length;
            const starDistribution = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
            let sumRating = 0;

            for (const p of rated) {
                sumRating += p.rating;
                const starKey = String(p.rating);
                if (starDistribution[starKey] !== undefined) {
                    starDistribution[starKey]++;
                }
            }

            const averageRating = totalRatings > 0
                ? Number((sumRating / totalRatings).toFixed(1))
                : 0.0;

            return {
                averageRating,
                totalRatings,
                starDistribution,
            };
        };

        const monthProtocols = allProtocols.filter((p) => new Date(p.createdAt) >= startOfMonth);
        const threeMonthsProtocols = allProtocols.filter((p) => new Date(p.createdAt) >= threeMonthsAgo);

        const monthCsat = calculateCsatWindow(monthProtocols);
        const threeMonthsCsat = calculateCsatWindow(threeMonthsProtocols);
        const allCsat = calculateCsatWindow(allProtocols);

        const totalProtocols = allProtocols.length;
        const aiProtocols = [];
        let humanHandledCount = 0;

        for (const p of allProtocols) {
            const isHuman = (p.conversation && p.conversation.assignedUserId != null) ||
                (p.closedBy && p.closedBy !== 'IA') ||
                p.status === 'TRANSFERRED_HUMAN';

            if (isHuman) {
                humanHandledCount++;
            } else {
                aiProtocols.push(p);
            }
        }

        const aiHandledCount = aiProtocols.length;
        const aiAutonomyRate = totalProtocols > 0
            ? Number(((aiHandledCount / totalProtocols) * 100).toFixed(1))
            : 0.0;

        const aiRated = aiProtocols.filter((p) => typeof p.rating === 'number' && p.rating > 0);
        const aiAverageRating = aiRated.length > 0
            ? Number((aiRated.reduce((sum, p) => sum + p.rating, 0) / aiRated.length).toFixed(1))
            : 0.0;

        const aiImprovementOpportunities = aiProtocols
            .filter((p) => typeof p.rating === 'number' && p.rating >= 1 && p.rating <= 3)
            .slice(0, 10)
            .map((p) => ({
                id: p.id,
                number: p.number,
                rating: p.rating,
                feedbackReason: p.feedbackReason || null,
                problemSummary: p.problemSummary || null,
                contact: {
                    name: p.contact?.name || 'Não identificado',
                    department: p.contact?.department || null,
                    unit: p.contact?.unit || null,
                    matricula: p.contact?.matricula || null,
                },
                createdAt: p.createdAt,
            }));

        const responsePayload = {
            csat: {
                month: monthCsat,
                threeMonths: threeMonthsCsat,
                all: allCsat,
            },
            aiEfficacy: {
                totalProtocols,
                aiHandledCount,
                humanHandledCount,
                aiAutonomyRate,
                aiAverageRating,
                aiImprovementOpportunities,
            },
            month: monthCsat,
            threeMonths: threeMonthsCsat,
            all: allCsat,
            totalProtocols,
            aiHandledCount,
            humanHandledCount,
            aiAutonomyRate,
            aiAverageRating,
            aiImprovementOpportunities,
        };

        return res.json(responsePayload);
    } catch (err) {
        console.error('Erro ao calcular estatísticas de protocolos:', err);
        return res.status(500).json({ error: err.message });
    }
});
router.post('/reset-all', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        await prisma_1.default.message.deleteMany({});
        await prisma_1.default.protocol.deleteMany({});
        await prisma_1.default.notification.deleteMany({});
        await prisma_1.default.conversation.deleteMany({});
        await prisma_1.default.auditLog
            .create({
            data: {
                userId: req.user?.id,
                action: 'RESET_EVALUATIONS_AND_HISTORY',
                entity: 'SYSTEM',
                newValue: JSON.stringify({
                    resetAt: new Date().toISOString(),
                    requestedBy: req.user?.name || req.user?.email || 'Admin',
                }),
            },
        })
            .catch((err) => {
            console.warn('Falha ao registrar auditLog de reset:', err);
        });
        return res.json({
            success: true,
            message: 'Avaliações, histórico de chat e protocolos foram zerados com sucesso.',
        });
    }
    catch (err) {
        console.error('Erro ao zerar avaliações e histórico:', err);
        return res.status(500).json({ error: err.message || 'Erro ao zerar histórico e avaliações.' });
    }
});
router.get('/:id', async (req, res) => {
    try {
        const protocol = await prisma_1.default.protocol.findUnique({
            where: { id: req.params.id },
            include: {
                contact: true,
                conversation: {
                    include: {
                        assignedUser: {
                            select: { id: true, name: true, email: true, department: true },
                        },
                        messages: {
                            orderBy: { createdAt: 'asc' },
                            include: {
                                user: { select: { id: true, name: true, role: true } },
                            },
                        },
                    },
                },
            },
        });
        if (!protocol) {
            return res.status(404).json({ error: 'Protocolo não encontrado.' });
        }
        return res.json(protocol);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/generate-summary', async (req, res) => {
    try {
        const protocol = await prisma_1.default.protocol.findUnique({
            where: { id: req.params.id },
            include: {
                contact: true,
                conversation: {
                    include: {
                        messages: {
                            orderBy: { createdAt: 'asc' },
                        },
                    },
                },
            },
        });
        if (!protocol) {
            return res.status(404).json({ error: 'Protocolo não encontrado.' });
        }
        const messages = protocol.conversation?.messages || [];
        const aiSummary = await ai_service_1.aiService.generateConversationSummary(messages, protocol.contact);
        const updated = await prisma_1.default.protocol.update({
            where: { id: protocol.id },
            data: { aiSummary },
        });
        return res.json({ success: true, aiSummary: updated.aiSummary });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id/export', async (req, res) => {
    try {
        const protocol = await prisma_1.default.protocol.findUnique({
            where: { id: req.params.id },
            include: {
                contact: true,
                conversation: {
                    include: {
                        assignedUser: {
                            select: { id: true, name: true, email: true, department: true },
                        },
                        messages: {
                            orderBy: { createdAt: 'asc' },
                            include: {
                                user: { select: { id: true, name: true, role: true } },
                            },
                        },
                    },
                },
            },
        });
        if (!protocol) {
            return res.status(404).json({ error: 'Protocolo não encontrado.' });
        }
        const format = (req.query.format || 'txt').toString().toLowerCase();
        const contact = protocol.contact || {};
        const conversation = protocol.conversation || {};
        const messages = conversation.messages || [];

        if (format === 'json') {
            const jsonPackage = {
                pacoteGeradoEm: new Date().toISOString(),
                protocolo: {
                    id: protocol.id,
                    numero: protocol.number,
                    status: protocol.status,
                    abertoEm: protocol.createdAt,
                    fechadoEm: protocol.closedAt,
                    duracaoSegundos: protocol.durationSeconds,
                    fechadoPor: protocol.closedBy,
                    chamadoTotvs: protocol.ticketNumber,
                    notaCsat: protocol.rating,
                    justificativaCsat: protocol.feedbackReason,
                    resumoIa: protocol.aiSummary,
                    demandaDeclarada: protocol.problemSummary,
                },
                solicitante: {
                    id: contact.id,
                    nome: contact.name,
                    telefone: contact.phone,
                    whatsappId: contact.whatsappId,
                    matricula: contact.matricula,
                    setor: contact.department,
                    unidade: contact.unit,
                    colaboradorInterno: contact.isEmployee,
                },
                totalMensagens: messages.length,
                mensagens: messages.map(m => ({
                    id: m.id,
                    dataHora: m.createdAt,
                    direcao: m.direction,
                    tipoRemetente: m.senderType,
                    nomeRemetente: m.senderName || (m.senderType === 'USER' ? contact.name : 'Atendente / IA'),
                    tipoMensagem: m.type,
                    conteudo: m.content,
                    mediaUrl: m.mediaUrl,
                    mediaName: m.mediaName,
                })),
                transcricaoTexto: protocol.transcript || null,
            };
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="protocolo_${protocol.number || protocol.id}.json"`);
            return res.send(JSON.stringify(jsonPackage, null, 2));
        }

        const formatDate = (dt) => {
            if (!dt) return 'N/A';
            try {
                return new Date(dt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
            } catch (e) {
                return String(dt);
            }
        };

        const formatDuration = (seconds) => {
            if (!seconds || seconds <= 0) return 'Menos de 1 min';
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return mins === 0 ? `${secs}s` : `${mins}m ${secs}s`;
        };

        let report = '';
        report += '================================================================================\n';
        report += '      PACOTE DE AUDITORIA E HISTÓRICO DE ATENDIMENTO - PROTOCOLO                \n';
        report += '                       CENTRAL WHATSAPP AI TI                                   \n';
        report += '================================================================================\n';
        report += `Arquivo Gerado Em:      ${formatDate(new Date())}\n`;
        report += `Identificador Único ID: ${protocol.id}\n\n`;

        report += '--------------------------------------------------------------------------------\n';
        report += '[1] DADOS GERAIS DO PROTOCOLO\n';
        report += '--------------------------------------------------------------------------------\n';
        report += `Número do Protocolo:    #${protocol.number}\n`;
        report += `Status do Atendimento:  ${protocol.status}\n`;
        report += `Data de Abertura:       ${formatDate(protocol.createdAt)}\n`;
        report += `Data de Encerramento:   ${formatDate(protocol.closedAt)}\n`;
        report += `Duração do Atendimento: ${formatDuration(protocol.durationSeconds)}\n`;
        report += `Encerrado Por:          ${protocol.closedBy || 'IA Central'}\n`;
        report += `Chamado TOTVS Protheus: ${protocol.ticketNumber ? '#' + protocol.ticketNumber : 'Nenhum chamado aberto'}\n`;
        report += `Demanda Declarada:      ${protocol.problemSummary || 'Atendimento via WhatsApp'}\n\n`;

        report += '--------------------------------------------------------------------------------\n';
        report += '[2] IDENTIFICAÇÃO DO COLABORADOR / SOLICITANTE\n';
        report += '--------------------------------------------------------------------------------\n';
        report += `Nome Completo:          ${contact.name || 'Não identificado'}\n`;
        report += `Telefone:               ${contact.phone || 'N/A'}\n`;
        report += `WhatsApp ID:            ${contact.whatsappId || 'N/A'}\n`;
        report += `Matrícula:              ${contact.matricula || 'Não informada'}\n`;
        report += `Setor / Departamento:   ${contact.department || 'Geral'}\n`;
        report += `Unidade Fabril:         ${contact.unit || 'Linhares-ES'}\n`;
        report += `Tipo de Contato:        ${contact.isEmployee ? 'Colaborador Interno' : 'Externo'}\n\n`;

        report += '--------------------------------------------------------------------------------\n';
        report += '[3] AVALIAÇÃO DE SATISFAÇÃO DO USUÁRIO (CSAT)\n';
        report += '--------------------------------------------------------------------------------\n';
        if (protocol.rating) {
            report += `Nota de Satisfação:     ${protocol.rating} de 5 estrelas (${'★'.repeat(protocol.rating)}${'☆'.repeat(5 - protocol.rating)})\n`;
            report += `Justificativa/Feedback: ${protocol.feedbackReason || 'Colaborador não forneceu justificativa escrita.'}\n\n`;
        } else {
            report += 'Nota de Satisfação:     Não avaliado pelo colaborador / Sem resposta\n\n';
        }

        report += '--------------------------------------------------------------------------------\n';
        report += '[4] SÍNTESE EXECUTIVA POR INTELIGÊNCIA ARTIFICIAL (IA)\n';
        report += '--------------------------------------------------------------------------------\n';
        report += (protocol.aiSummary || 'Nenhum resumo executivo gerado até o momento.').trim() + '\n\n';

        report += '--------------------------------------------------------------------------------\n';
        report += '[5] TRANSCRIÇÃO INTEGRAL DAS MENSAGENS\n';
        report += '--------------------------------------------------------------------------------\n';
        if (messages.length > 0) {
            report += `Total de Mensagens: ${messages.length}\n\n`;
            messages.forEach((msg, idx) => {
                const isUser = msg.senderType === 'USER';
                const senderLabel = isUser ? (contact.name || 'Colaborador') : (msg.senderName || 'Atendente / IA');
                const timeStr = formatDate(msg.createdAt);
                report += `[#${idx + 1}] [${timeStr}] [${msg.senderType}] ${senderLabel}:\n`;
                if (msg.type && msg.type !== 'TEXT') {
                    report += `[Mídia/Anexo: ${msg.type}${msg.mediaName ? ` - ${msg.mediaName}` : ''}${msg.mediaUrl ? ` (${msg.mediaUrl})` : ''}]\n`;
                }
                report += `${msg.content || '(Sem conteúdo em texto)'}\n\n`;
            });
        } else if (protocol.transcript) {
            report += 'Transcrição da Conversa:\n\n';
            report += protocol.transcript + '\n\n';
        } else {
            report += 'Nenhuma mensagem gravada para este protocolo.\n\n';
        }

        report += '================================================================================\n';
        report += '                       FIM DO PACOTE DO PROTOCOLO                               \n';
        report += '================================================================================\n';

        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="protocolo_${protocol.number || protocol.id}.txt"`);
        return res.send(report);
    } catch (err) {
        console.error('Erro ao exportar pacote do protocolo:', err);
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id/package', (req, res) => {
    req.url = req.url.replace('/package', '/export');
    return router.handle(req, res);
});
router.delete('/:id', (req, res) => {
    return res.status(403).json({
        error: 'A exclusão de protocolos e histórico de atendimentos não é permitida por razões de governança e auditoria.',
    });
});
exports.default = router;
//# sourceMappingURL=protocols.controller.js.map