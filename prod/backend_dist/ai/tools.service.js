"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.toolsService = exports.ToolsService = void 0;
exports.stripAccents = stripAccents;
exports.isProtheusAccessIssue = isProtheusAccessIssue;
exports.parseScheduleDays = parseScheduleDays;
exports.evaluateDocSchedule = evaluateDocSchedule;
exports.getContactDepartments = getContactDepartments;
exports.buildAccessFilter = buildAccessFilter;
exports.isDocAllowedForContact = isDocAllowedForContact;
const prisma_1 = __importDefault(require("../common/prisma"));
const socket_1 = require("../gateway/socket");
function stripAccents(str) {
    return (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function isProtheusAccessIssue(text) {
    if (!text)
        return false;
    const norm = stripAccents(text.toLowerCase());
    if (norm.includes('chamado') ||
        norm.includes('ticket') ||
        norm.includes('como abrir') ||
        norm.includes('abrir chamado') ||
        norm.includes('abertura de chamado') ||
        norm.includes('como faco para abrir') ||
        norm.includes('como eu faco para abrir') ||
        norm.includes('como que abre') ||
        norm.includes('tutorial') ||
        norm.includes('manual') ||
        norm.includes('video') ||
        norm.includes('ajuda')) {
        return false;
    }
    const mentionsProtheus = norm.includes('protheus') ||
        norm.includes('totvs') ||
        norm.includes('protheusweb') ||
        norm.includes('advpl') ||
        norm.includes('smartclient') ||
        norm.includes('erp');
    const connectionError = norm.includes('recusou a se conectar') ||
        norm.includes('se recusou a conectar') ||
        norm.includes('recusou conectar') ||
        norm.includes('nao consigo chegar a esta pagina') ||
        norm.includes('nao consigo chegar') ||
        norm.includes('nao carrega') ||
        norm.includes('nao entra') ||
        norm.includes('nao abre') ||
        norm.includes('fora do ar') ||
        norm.includes('fora') ||
        norm.includes('caiu') ||
        norm.includes('indisponivel') ||
        norm.includes('nao conecta') ||
        norm.includes('falha ao conectar') ||
        norm.includes('erro de conexao') ||
        norm.includes('erro conexao') ||
        norm.includes('nao consigo acessar') ||
        norm.includes('nao consigo logar') ||
        norm.includes('nao esta acessando') ||
        norm.includes('sem acesso') ||
        norm.includes('bloqueado') ||
        norm.includes('manutencao');
    if (mentionsProtheus && connectionError)
        return true;
    if (norm.includes('protheusweb') ||
        norm.includes('protheusweb.tocantins') ||
        norm.includes('tocantinsindbrooeo')) {
        return true;
    }
    if ((norm.includes('sistema') || norm.includes('portal') || norm.includes('erp')) && connectionError) {
        return true;
    }
    return false;
}
function parseScheduleDays(raw) {
    if (!raw)
        return [];
    const trimmed = raw.trim();
    try {
        if (trimmed.startsWith('[')) {
            const arr = JSON.parse(trimmed);
            if (Array.isArray(arr))
                return arr.map(Number).filter((n) => !isNaN(n));
        }
    }
    catch (_) { }
    return trimmed
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !isNaN(n));
}
const DAY_NAMES = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
function evaluateDocSchedule(doc, targetDate) {
    if (!doc.hasSchedule) {
        return {
            allowed: true,
            isInScheduleWindow: true,
            effectiveContent: doc.content || '',
        };
    }
    const tz = doc.scheduleTimezone || 'America/Sao_Paulo';
    const target = targetDate || new Date();
    let now;
    try {
        const nowStr = target.toLocaleString('en-US', { timeZone: tz });
        now = new Date(nowStr);
    }
    catch (_) {
        const nowStr = target.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' });
        now = new Date(nowStr);
    }
    const currentDay = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const allowedDays = parseScheduleDays(doc.scheduleDays);
    const dayMatches = allowedDays.length === 0 || allowedDays.includes(currentDay);
    let timeMatches = true;
    if (doc.scheduleStartTime) {
        const [sh, sm] = doc.scheduleStartTime.split(':').map((v) => parseInt(v, 10) || 0);
        const startMin = sh * 60 + sm;
        if (currentMinutes < startMin)
            timeMatches = false;
    }
    if (doc.scheduleEndTime) {
        const [eh, em] = doc.scheduleEndTime.split(':').map((v) => parseInt(v, 10) || 0);
        const endMin = eh * 60 + em;
        if (currentMinutes > endMin)
            timeMatches = false;
    }
    const isInWindow = dayMatches && timeMatches;
    if (isInWindow) {
        return {
            allowed: true,
            isInScheduleWindow: true,
            effectiveContent: doc.content || '',
        };
    }
    const behavior = doc.outOfScheduleBehavior || 'DIAGNOSTIC_OUTSIDE';
    if (behavior === 'HIDE') {
        return {
            allowed: false,
            isInScheduleWindow: false,
            effectiveContent: '',
        };
    }
    if (behavior === 'DIAGNOSTIC_OUTSIDE') {
        const outContent = doc.outOfScheduleContent && doc.outOfScheduleContent.trim()
            ? doc.outOfScheduleContent.trim()
            : doc.content || '';
        const formattedDays = allowedDays.length > 0
            ? allowedDays.map((d) => DAY_NAMES[d] || d).join(', ')
            : 'Todos os dias';
        return {
            allowed: true,
            isInScheduleWindow: false,
            effectiveContent: outContent,
            notice: `[STATUS TEMPORAL: FORA DA JANELA PROGRAMADA] O procedimento principal possui janela programada (${formattedDays} das ${doc.scheduleStartTime || '00:00'} às ${doc.scheduleEndTime || '23:59'}). No momento atual, utilize o diagnóstico/orientação alternativa informada acima.`,
        };
    }
    return {
        allowed: true,
        isInScheduleWindow: false,
        effectiveContent: doc.content || '',
    };
}
function getContactDepartments(contact) {
    if (!contact)
        return [];
    const list = [];
    if (contact.departments) {
        try {
            const parsed = typeof contact.departments === 'string' ? JSON.parse(contact.departments) : contact.departments;
            if (Array.isArray(parsed)) {
                list.push(...parsed.map((s) => String(s).trim()).filter(Boolean));
            }
        }
        catch { }
    }
    if (contact.department && !list.includes(contact.department.trim())) {
        list.unshift(contact.department.trim());
    }
    return Array.from(new Set(list));
}
function buildAccessFilter(allowPrivateKnowledge, contactDepartment) {
    if (!allowPrivateKnowledge) {
        return { accessLevel: 'PUBLIC' };
    }
    const depts = Array.isArray(contactDepartment)
        ? contactDepartment.map((d) => String(d).trim()).filter(Boolean)
        : contactDepartment && typeof contactDepartment === 'string'
            ? contactDepartment.split(',').map((d) => d.trim()).filter(Boolean)
            : [];
    if (depts.length === 0) {
        return {
            OR: [
                { accessLevel: 'PUBLIC' },
                { accessLevel: 'INTERNAL', isGlobalDepartment: true },
            ],
        };
    }
    return {
        OR: [
            { accessLevel: 'PUBLIC' },
            { accessLevel: 'INTERNAL', isGlobalDepartment: true },
            ...depts.map((d) => ({
                accessLevel: 'INTERNAL',
                targetDepartments: { contains: d, mode: 'insensitive' },
            })),
        ],
    };
}
function isDocAllowedForContact(doc, allowPrivateKnowledge, contactDepartment) {
    if (doc.accessLevel === 'PUBLIC')
        return true;
    if (!allowPrivateKnowledge)
        return false;
    if (doc.isGlobalDepartment !== false)
        return true;
    const depts = (Array.isArray(contactDepartment)
        ? contactDepartment
        : contactDepartment && typeof contactDepartment === 'string'
            ? contactDepartment.split(',')
            : [])
        .map((d) => String(d).trim().toLowerCase())
        .filter(Boolean);
    if (depts.length === 0)
        return false;
    if (!doc.targetDepartments)
        return false;
    try {
        const parsed = typeof doc.targetDepartments === 'string' ? JSON.parse(doc.targetDepartments) : doc.targetDepartments;
        if (Array.isArray(parsed)) {
            return parsed.some((d) => depts.includes(String(d).trim().toLowerCase()));
        }
    }
    catch {
        return depts.some((d) => doc.targetDepartments.toLowerCase().includes(d));
    }
    return false;
}
class ToolsService {
    async getEmployee(phone) {
        const cleanPhone = phone.replace(/\D/g, '');
        const contact = await prisma_1.default.contact.findFirst({
            where: {
                OR: [
                    { phone: cleanPhone },
                    { phone: { endsWith: cleanPhone.slice(-8) } },
                ],
            },
        });
        if (!contact) {
            return { found: false, message: 'Colaborador não encontrado.' };
        }
        return {
            found: true,
            id: contact.id,
            name: contact.name,
            phone: contact.phone,
            isEmployee: contact.isEmployee,
            matricula: contact.matricula,
            department: contact.department,
            departments: getContactDepartments(contact),
            unit: contact.unit,
            allowKnowledgeBase: contact.allowKnowledgeBase,
        };
    }
    async getTicket(ticketNumber) {
        const cleanNumber = ticketNumber.trim();
        const ticket = await prisma_1.default.ticket.findFirst({
            where: {
                OR: [
                    { number: { equals: cleanNumber, mode: 'insensitive' } },
                    { number: { contains: cleanNumber } },
                ],
            },
        });
        if (!ticket) {
            return { found: false, message: 'Chamado não encontrado no sistema Protheus.' };
        }
        return {
            found: true,
            number: ticket.number,
            description: ticket.description,
            status: ticket.status,
            requester: ticket.requesterName,
            responsible: ticket.assignedTo,
        };
    }
    async getEquipment(employeeIdOrName) {
        return {
            found: true,
            type: 'Notebook Dell Latitude 3420',
            patrimonio: 'PAT-08942',
            serial: 'BR-84920-LNH',
            status: 'Ativo',
            ip: '10.20.14.88',
            unit: 'Linhares',
        };
    }
    async getKnowledge(query, allowPrivateKnowledge = false, contactDepartment, targetDate) {
        const cleanQuery = query.trim().toLowerCase();
        if (cleanQuery.length < 2)
            return [];
        const pureStopWords = ['sim', 'nao', 'não', 'opa', 'ola', 'olá', 'bom dia', 'boa tarde', 'boa noite', 'valeu', 'obrigado', 'obrigada'];
        if (pureStopWords.includes(cleanQuery))
            return [];
        const normalizedQuery = cleanQuery.replace(/[?!.,;:_]/g, ' ').trim();
        const queryNoAccents = stripAccents(normalizedQuery);
        const accessFilter = buildAccessFilter(allowPrivateKnowledge, contactDepartment);
        if (isProtheusAccessIssue(cleanQuery)) {
            const maintDoc = await prisma_1.default.knowledgeDocument.findFirst({
                where: {
                    active: true,
                    OR: [
                        { tags: { contains: 'manutencao', mode: 'insensitive' } },
                        { title: { contains: 'manutencao', mode: 'insensitive' } },
                        { title: { contains: 'instabilidade', mode: 'insensitive' } },
                    ],
                },
            });
            if (maintDoc) {
                const allowed = isDocAllowedForContact(maintDoc, allowPrivateKnowledge, contactDepartment);
                if (maintDoc.accessLevel === 'INTERNAL' && !allowPrivateKnowledge) {
                    return [{
                            id: maintDoc.id,
                            title: maintDoc.title,
                            category: maintDoc.category,
                            accessLevel: maintDoc.accessLevel,
                            isRestricted: true,
                            content: '',
                            attachedButtons: maintDoc.attachedButtons,
                        }];
                }
                if (allowed) {
                    const mapped = this.mapKnowledgeDocs([maintDoc], targetDate);
                    if (mapped.length > 0) {
                        return mapped;
                    }
                }
            }
        }
        let docs = await prisma_1.default.knowledgeDocument.findMany({
            where: {
                active: true,
                ...accessFilter,
                AND: [
                    {
                        OR: [
                            { title: { contains: normalizedQuery, mode: 'insensitive' } },
                            { title: { contains: queryNoAccents, mode: 'insensitive' } },
                            { category: { contains: normalizedQuery, mode: 'insensitive' } },
                            { category: { contains: queryNoAccents, mode: 'insensitive' } },
                            { tags: { contains: normalizedQuery, mode: 'insensitive' } },
                            { tags: { contains: queryNoAccents, mode: 'insensitive' } },
                            { content: { contains: normalizedQuery, mode: 'insensitive' } },
                            { content: { contains: queryNoAccents, mode: 'insensitive' } },
                        ],
                    },
                ],
            },
            take: 5,
        });
        if (docs.length > 0) {
            docs = docs.filter((d) => isDocAllowedForContact(d, allowPrivateKnowledge, contactDepartment));
        }
        if (docs.length > 0) {
            docs.sort((a, b) => {
                const aTitle = stripAccents(a.title || '').toLowerCase();
                const bTitle = stripAccents(b.title || '').toLowerCase();
                const aMatch = aTitle.includes(queryNoAccents) || queryNoAccents.includes(aTitle);
                const bMatch = bTitle.includes(queryNoAccents) || queryNoAccents.includes(bTitle);
                if (aMatch && !bMatch)
                    return -1;
                if (!aMatch && bMatch)
                    return 1;
                return 0;
            });
            let bestDoc = docs[0];
            if (!allowPrivateKnowledge && bestDoc.accessLevel === 'INTERNAL') {
                const publicMatch = docs.find((d) => d.accessLevel === 'PUBLIC');
                if (publicMatch) {
                    bestDoc = publicMatch;
                }
            }
            if (bestDoc.accessLevel === 'INTERNAL' && !allowPrivateKnowledge) {
                return [{
                        id: bestDoc.id,
                        title: bestDoc.title,
                        category: bestDoc.category,
                        accessLevel: bestDoc.accessLevel,
                        isRestricted: true,
                        content: '',
                        attachedButtons: bestDoc.attachedButtons,
                    }];
            }
            return this.mapKnowledgeDocs([bestDoc], targetDate);
        }
        const filterStopWords = new Set([
            'como', 'para', 'abro', 'faz', 'faco', 'fazer', 'onde', 'qual', 'quais', 'quem',
            'quando', 'porque', 'por', 'que', 'com', 'sem', 'tem', 'ter', 'esta', 'estao',
            'esse', 'essa', 'isso', 'este', 'isto', 'meu', 'minha', 'meus', 'fica', 'ficam',
            'seu', 'sua', 'seus', 'dele', 'dela', 'deles', 'delas', 'nosso', 'nossa',
            'voce', 'voces', 'ele', 'ela', 'eles', 'elas', 'uma', 'umas', 'uns',
            'dos', 'das', 'aos', 'nas', 'num', 'numa', 'quero', 'queria', 'gostaria',
            'saber', 'poder', 'pode', 'consigo', 'consegue', 'favor', 'ajuda', 'porfavor', 'sobre',
            'tela', 'print', 'foto', 'imagem', 'pagina', 'paginas', 'erro', 'erros', 'arquivo', 'anexo',
            'sistema'
        ]);
        const rawKeywords = normalizedQuery
            .split(/\s+/)
            .map((w) => w.trim())
            .filter((w) => w.length >= 3 && !filterStopWords.has(stripAccents(w)));
        const keywordsSet = new Set();
        for (const kw of rawKeywords) {
            keywordsSet.add(kw);
            keywordsSet.add(stripAccents(kw));
        }
        const keywords = Array.from(keywordsSet);
        if (keywords.length > 0) {
            let candidates = await prisma_1.default.knowledgeDocument.findMany({
                where: {
                    active: true,
                    ...accessFilter,
                    AND: [
                        {
                            OR: keywords.flatMap((kw) => [
                                { title: { contains: kw, mode: 'insensitive' } },
                                { category: { contains: kw, mode: 'insensitive' } },
                                { tags: { contains: kw, mode: 'insensitive' } },
                                { content: { contains: kw, mode: 'insensitive' } },
                            ]),
                        },
                    ],
                },
                take: 10,
            });
            if (candidates.length > 0) {
                candidates = candidates.filter((c) => isDocAllowedForContact(c, allowPrivateKnowledge, contactDepartment));
            }
            if (candidates.length > 0) {
                const scored = candidates.map((doc) => {
                    const titleNorm = stripAccents(doc.title || '').toLowerCase();
                    const categoryNorm = stripAccents(doc.category || '').toLowerCase();
                    const tagsNorm = stripAccents(doc.tags || '').toLowerCase();
                    const contentNorm = stripAccents(doc.content || '').toLowerCase();
                    let score = 0;
                    let matchedKwCount = 0;
                    for (const kw of rawKeywords) {
                        const kwNorm = stripAccents(kw).toLowerCase();
                        let kwMatched = false;
                        if (titleNorm.includes(kwNorm)) {
                            score += 15;
                            kwMatched = true;
                        }
                        if (categoryNorm.includes(kwNorm)) {
                            score += 12;
                            kwMatched = true;
                        }
                        if (tagsNorm.includes(kwNorm)) {
                            score += 8;
                            kwMatched = true;
                        }
                        if (contentNorm.includes(kwNorm)) {
                            score += 2;
                            kwMatched = true;
                        }
                        if (kwMatched)
                            matchedKwCount++;
                    }
                    if (rawKeywords.length >= 2 && matchedKwCount < 2 && !titleNorm.includes(queryNoAccents)) {
                        score = 0;
                    }
                    const isTicketQuery = rawKeywords.some((k) => ['chamado', 'chamados', 'ticket', 'abrir'].includes(stripAccents(k)));
                    if (isTicketQuery) {
                        if (titleNorm.includes('chamad') || titleNorm.includes('abrir') || titleNorm.includes('ticket')) {
                            score += 25;
                        }
                        else {
                            score = 0;
                        }
                    }
                    const isMaintQuery = rawKeywords.some((k) => ['manutencao', 'instabilidade', 'fora', 'queda'].includes(stripAccents(k)));
                    if (!isMaintQuery && (titleNorm.includes('manutencao') || titleNorm.includes('instabilidade'))) {
                        score = 0;
                    }
                    return { doc, score };
                });
                scored.sort((a, b) => b.score - a.score);
                const best = scored.filter((s) => s.score > 0);
                if (best.length > 0) {
                    let bestDoc = best[0].doc;
                    if (!allowPrivateKnowledge && bestDoc.accessLevel === 'INTERNAL') {
                        const publicMatch = best.find((b) => b.doc.accessLevel === 'PUBLIC');
                        if (publicMatch) {
                            bestDoc = publicMatch.doc;
                        }
                    }
                    if (bestDoc.accessLevel === 'INTERNAL' && !allowPrivateKnowledge) {
                        return [{
                                id: bestDoc.id,
                                title: bestDoc.title,
                                category: bestDoc.category,
                                accessLevel: bestDoc.accessLevel,
                                isRestricted: true,
                                content: '',
                                attachedButtons: bestDoc.attachedButtons,
                            }];
                    }
                    return this.mapKnowledgeDocs([bestDoc], targetDate);
                }
            }
        }
        return [];
    }
    mapKnowledgeDocs(docs, targetDate) {
        const results = [];
        for (const d of docs) {
            const evaluation = evaluateDocSchedule(d, targetDate);
            if (!evaluation.allowed) {
                continue;
            }
            let content = evaluation.effectiveContent;
            if (evaluation.notice) {
                content += `\n\n${evaluation.notice}`;
            }
            let contactsList = [];
            if (d.attachedContacts) {
                try {
                    contactsList = typeof d.attachedContacts === 'string' ? JSON.parse(d.attachedContacts) : d.attachedContacts;
                    if (Array.isArray(contactsList) && contactsList.length > 0) {
                        content += '\n\nContatos/Responsáveis vinculados:\n' +
                            contactsList.map((c) => `- ${c.name}${c.role ? ` (${c.role})` : ''}: Telefone/WhatsApp ${c.phone}${c.department ? ` - Setor: ${c.department}` : ''}`).join('\n');
                    }
                }
                catch (_) { }
            }
            results.push({
                id: d.id,
                title: d.title,
                category: d.category,
                content,
                quickSummary: d.quickSummary || null,
                accessLevel: d.accessLevel || 'INTERNAL',
                isRestricted: false,
                attachedContacts: d.attachedContacts || null,
                attachedButtons: d.attachedButtons || null,
                attachmentUrl: d.attachmentUrl || null,
                attachmentName: d.attachmentName || null,
                attachmentType: d.attachmentType || null,
                aiBehaviorPrompt: d.aiBehaviorPrompt || null,
                hasSchedule: Boolean(d.hasSchedule),
                scheduleDays: d.scheduleDays || null,
                scheduleStartTime: d.scheduleStartTime || null,
                scheduleEndTime: d.scheduleEndTime || null,
                scheduleTimezone: d.scheduleTimezone || 'America/Sao_Paulo',
                outOfScheduleBehavior: d.outOfScheduleBehavior || 'DIAGNOSTIC_OUTSIDE',
                outOfScheduleContent: d.outOfScheduleContent || null,
                isInScheduleWindow: evaluation.isInScheduleWindow,
            });
        }
        return results;
    }
    async createNotification(data) {
        const notif = await prisma_1.default.notification.create({
            data: {
                recipientName: data.recipientName || 'Luis Fernando',
                title: data.title,
                content: data.content,
                conversationId: data.conversationId,
                type: 'SISTEMA',
                read: false,
            },
        });
        (0, socket_1.emitNotification)(notif);
        return notif;
    }
}
exports.ToolsService = ToolsService;
exports.toolsService = new ToolsService();
//# sourceMappingURL=tools.service.js.map