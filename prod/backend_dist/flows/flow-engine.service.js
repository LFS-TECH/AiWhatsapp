"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.flowEngineService = exports.FlowEngineService = exports.OFFICIAL_UNITS = void 0;
exports.isValidOfficialUnit = isValidOfficialUnit;
exports.normalizeUnitInput = normalizeUnitInput;
exports.hasRealContactPhone = hasRealContactPhone;
exports.getPendingRegistrationFields = getPendingRegistrationFields;
exports.isContactProfileComplete = isContactProfileComplete;
exports.isPrivateKnowledgeApproved = isPrivateKnowledgeApproved;
exports.canAccessInternalKnowledge = canAccessInternalKnowledge;
exports.getNextPendingRegistrationField = getNextPendingRegistrationField;
exports.formatCollaboratorConfirmation = formatCollaboratorConfirmation;
exports.checkKnowledgeAccess = checkKnowledgeAccess;
exports.ensureUniqueButtonNumbers = ensureUniqueButtonNumbers;
exports.getButtonsFromKnowledgeDoc = getButtonsFromKnowledgeDoc;
const prisma_1 = __importDefault(require("../common/prisma"));
const tools_service_1 = require("../ai/tools.service");
const nlp_helper_1 = require("../common/nlp-helper");
const system_settings_service_1 = require("../settings/system-settings.service");
const socket_1 = require("../gateway/socket");
const whatsapp_service_1 = require("../whatsapp/whatsapp.service");
const conversations_service_1 = require("../conversations/conversations.service");
exports.OFFICIAL_UNITS = [
    'Matriz',
    'Filial 1',
    'Filial 2',
    'Filial 3',
];
function isValidOfficialUnit(unit) {
    if (!unit)
        return false;
    const trimmed = unit.trim();
    return exports.OFFICIAL_UNITS.includes(trimmed) || trimmed.length > 1;
}
function normalizeUnitInput(input) {
    if (!input)
        return null;
    const clean = input.trim();
    const norm = (0, nlp_helper_1.normalizeText)(clean);
    if (clean === '1' || norm.includes('matriz'))
        return 'Matriz';
    if (clean === '2' || norm.includes('filial 1') || norm.includes('filial1'))
        return 'Filial 1';
    if (clean === '3' || norm.includes('filial 2') || norm.includes('filial2'))
        return 'Filial 2';
    if (clean === '4' || norm.includes('filial 3') || norm.includes('filial3'))
        return 'Filial 3';
    for (const u of exports.OFFICIAL_UNITS) {
        if ((0, nlp_helper_1.normalizeText)(u) === norm || u.toUpperCase() === clean.toUpperCase()) {
            return u;
        }
    }
    return clean;
}
function hasRealContactPhone(contact, vars = {}) {
    if (vars.telefone_validado === true || vars.telefone_validado === 'true')
        return true;
    const tel = (vars.telefone || '').replace(/\D/g, '');
    if (tel.length >= 10 && tel.length <= 13)
        return true;
    const cPhone = (contact?.phone || '').replace(/\D/g, '');
    if (cPhone.length >= 10 && cPhone.length <= 13)
        return true;
    return false;
}
function getPendingRegistrationFields(contact, vars = {}) {
    const pending = [];
    const name = (vars.nomeCompleto || vars.nome || contact?.name || '').trim();
    const hasValidName = name.length >= 2 && !name.startsWith('Contato ') && !name.startsWith('Colaborador ') && !name.startsWith('Grupo ');
    if (!hasValidName) {
        pending.push({ key: 'nome', label: 'Nome Completo', reason: 'identificação pessoal no atendimento' });
    }
    if (!hasRealContactPhone(contact, vars)) {
        pending.push({ key: 'telefone', label: 'Telefone com DDD', reason: 'contato direto e retorno de chamados' });
    }
    const matricula = (vars.matricula || contact?.matricula || '').trim();
    if (!matricula) {
        pending.push({ key: 'matricula', label: 'Matrícula', reason: 'vínculo funcional e localização de chamados no Protheus' });
    }
    const department = (vars.setor || vars.department || contact?.department || '').trim();
    if (!department) {
        pending.push({ key: 'setor', label: 'Setor / Departamento', reason: 'direcionamento e classificação da sua solicitação' });
    }
    const unit = (vars.unidade || vars.unit || contact?.unit || '').trim();
    if (!isValidOfficialUnit(unit)) {
        pending.push({ key: 'unidade', label: 'Unidade Oficial', reason: 'atendimento local e equipe regional responsável' });
    }
    return pending;
}
function isContactProfileComplete(contact, vars = {}) {
    if (vars.cadastro_completo === true || vars.cadastro_completo === 'true')
        return true;
    const isEmployee = contact?.isEmployee === true || vars.colaborador === 'true';
    const name = (vars.nomeCompleto || vars.nome || contact?.name || '').trim();
    const hasValidName = name.length >= 2 && !name.startsWith('Contato ') && !name.startsWith('Colaborador ') && !name.startsWith('Grupo ');
    if (!isEmployee) {
        return hasValidName;
    }
    return getPendingRegistrationFields(contact, vars).length === 0;
}
function isPrivateKnowledgeApproved(contact, vars = {}) {
    if (contact?.allowKnowledgeBase === true)
        return true;
    if (vars?.acesso_privado_aprovado === true || vars?.acesso_privado_aprovado === 'true')
        return true;
    return false;
}
function canAccessInternalKnowledge(contact, vars = {}) {
    return isPrivateKnowledgeApproved(contact, vars);
}
function getNextPendingRegistrationField(contact, vars = {}) {
    const pending = getPendingRegistrationFields(contact, vars);
    for (const item of pending) {
        if (item.key === 'telefone' || item.key === 'matricula' || item.key === 'setor' || item.key === 'unidade') {
            return item.key;
        }
    }
    return null;
}
function formatCollaboratorConfirmation(contact, vars = {}, customTemplate) {
    const name = (vars.nomeCompleto || vars.nome || contact?.name || 'Colaborador').trim();
    const rawPhone = (vars.telefone ||
        (contact?.phone &&
            contact.phone.length >= 10 &&
            contact.phone.length <= 13 &&
            !contact.phone.includes('@lid')
            ? contact.phone
            : '')).replace(/\D/g, '');
    let formattedPhone = '';
    if (rawPhone.length >= 10 && rawPhone.length <= 13) {
        if (rawPhone.length === 12 || rawPhone.length === 13) {
            formattedPhone = `+${rawPhone.slice(0, 2)} (${rawPhone.slice(2, 4)}) ${rawPhone.slice(4, 9)}-${rawPhone.slice(9)}`;
        }
        else if (rawPhone.length === 10 || rawPhone.length === 11) {
            formattedPhone = `(${rawPhone.slice(0, 2)}) ${rawPhone.slice(2, 7)}-${rawPhone.slice(7)}`;
        }
    }
    const matricula = (vars.matricula || contact?.matricula || '').trim();
    const contactDepts = (0, tools_service_1.getContactDepartments)(contact);
    const department = (vars.setor || vars.department || (contactDepts.length > 0 ? contactDepts.join(', ') : contact?.department || '')).trim();
    const unit = (vars.unidade || vars.unit || contact?.unit || '').trim();
    const isComplete = isContactProfileComplete(contact, vars);
    if (isComplete) {
        let question = '';
        if (customTemplate && customTemplate.trim().length > 0) {
            question = customTemplate
                .replace(/\{nome\}/g, name.split(' ')[0])
                .replace(/\{nomeCompleto\}/g, name)
                .replace(/\{telefone\}/g, formattedPhone || 'Não informado')
                .replace(/\{matricula\}/g, matricula)
                .replace(/\{setor\}/g, department)
                .replace(/\{unidade\}/g, unit);
        }
        else {
            question =
                `Olá, *${name.split(' ')[0]}*! Identificamos seu cadastro no sistema:\n\n` +
                    `👤 *Nome:* ${name}\n` +
                    `📱 *Telefone:* ${formattedPhone || 'Não informado'}\n` +
                    `🆔 *Matrícula:* ${matricula}\n` +
                    `🏢 *Setor:* ${department}\n` +
                    `🏭 *Unidade:* ${unit}\n\n` +
                    `Seus dados estão corretos para este atendimento?`;
        }
        return {
            question,
            buttons: [
                { text: 'Sim, estão corretos', value: 'SIM' },
                { text: 'Atualizar dados', value: 'ATUALIZAR_DADOS' },
            ],
            isComplete: true,
        };
    }
    else {
        const pendingList = getPendingRegistrationFields(contact, vars)
            .map((p) => `• *${p.label}:* ${p.reason}`)
            .join('\n');
        const question = `Olá, *${name.split(' ')[0]}*! Localizamos seu cadastro no sistema:\n\n` +
            `👤 *Nome:* ${name}\n` +
            `📱 *Telefone:* ${formattedPhone || '⚠️ Pendente'}\n` +
            `🆔 *Matrícula:* ${matricula || '⚠️ Pendente'}\n` +
            `🏢 *Setor:* ${department || '⚠️ Pendente'}\n` +
            `🏭 *Unidade:* ${unit || '⚠️ Pendente'}\n\n` +
            `📌 *Dados pendentes no seu cadastro:*\n${pendingList}\n\n` +
            `_Essas informações auxiliam na agilidade do atendimento e relatórios de TI._\n\n` +
            `Deseja completar seu cadastro agora ou continuar para o atendimento?`;
        return {
            question,
            buttons: [
                { text: 'Continuar Atendimento', value: 'SIM' },
                { text: 'Completar Cadastro', value: 'ATUALIZAR_DADOS' },
            ],
            isComplete: false,
        };
    }
}
function checkKnowledgeAccess(contact, vars = {}) {
    return { allowed: true };
}
function ensureUniqueButtonNumbers(buttons) {
    if (!Array.isArray(buttons) || buttons.length === 0)
        return [];
    let nextSeq = 1;
    const result = [];
    for (const btn of buttons) {
        const valUpper = (btn.value || '').toUpperCase();
        const txtLower = (btn.text || '').toLowerCase();
        if (valUpper === 'VOLTAR' || txtLower.includes('voltar')) {
            if (!result.some((r) => r.number === '0')) {
                result.push({ ...btn, number: '0' });
            }
            continue;
        }
        if (btn.number !== undefined && btn.number !== null && String(btn.number).trim() !== '') {
            const explicitNum = String(btn.number).trim();
            if (!result.some((r) => r.number === explicitNum)) {
                result.push({ ...btn, number: explicitNum });
                const parsed = parseInt(explicitNum, 10);
                if (!isNaN(parsed) && parsed >= nextSeq && parsed !== 9 && parsed !== 0) {
                    nextSeq = parsed + 1;
                }
                continue;
            }
        }
        while (result.some((r) => r.number === String(nextSeq)) || nextSeq === 9 || nextSeq === 0) {
            nextSeq++;
        }
        result.push({ ...btn, number: String(nextSeq++) });
    }
    result.sort((a, b) => {
        const numA = parseInt(a.number || '999', 10);
        const numB = parseInt(b.number || '999', 10);
        const effA = numA === 0 ? 9999 : numA;
        const effB = numB === 0 ? 9999 : numB;
        return effA - effB;
    });
    return result;
}
function getButtonsFromKnowledgeDoc(doc, fallbackButtons) {
    const settings = system_settings_service_1.systemSettingsService.getSettings();
    let buttons = [];
    if (settings.knowledgeUniversalButtonsEnabled && Array.isArray(settings.knowledgeUniversalButtons) && settings.knowledgeUniversalButtons.length > 0) {
        buttons = settings.knowledgeUniversalButtons.map((b) => ({ ...b }));
    }
    else if (doc?.attachedButtons) {
        try {
            const parsed = typeof doc.attachedButtons === 'string' ? JSON.parse(doc.attachedButtons) : doc.attachedButtons;
            if (Array.isArray(parsed) && parsed.length > 0) {
                buttons = parsed.map((b) => ({
                    text: String(b.text || ''),
                    value: String(b.value === 'FALAREM_HUMANO' ? 'FALAR_HUMANO' : b.value || ''),
                    number: b.number ? String(b.number) : undefined,
                    targetFlowId: b.targetFlowId ? String(b.targetFlowId) : undefined,
                    targetNodeId: b.targetNodeId ? String(b.targetNodeId) : undefined,
                    destType: b.destType || (b.targetFlowId ? 'FLOW' : 'SYSTEM'),
                }));
            }
        }
        catch (_) { }
    }
    if (buttons.length === 0) {
        buttons = fallbackButtons.map((b) => ({ ...b }));
    }
    const hasAttachment = Boolean(doc?.attachmentUrl && doc.attachmentUrl.trim().length > 0);
    const attachBtnValue = doc?.id ? `ENVIAR_ANEXO_KB_${doc.id}` : 'ENVIAR_ANEXO';
    if (hasAttachment && !buttons.some((b) => b.value?.startsWith('ENVIAR_ANEXO'))) {
        const insertIdx = Math.min(2, buttons.length);
        buttons.splice(insertIdx, 0, {
            text: '📎 Sim, enviar anexo',
            value: attachBtnValue,
            number: '3',
        });
    }
    return ensureUniqueButtonNumbers(buttons);
}
class FlowEngineService {
    async processInput(params) {
        const { conversation, contact, userInput, forcedFlowId, isAudio } = params;
        const systemSettings = system_settings_service_1.systemSettingsService.getSettings();
        if (forcedFlowId) {
            if (conversation.currentFlowId !== forcedFlowId || !conversation.currentFlow || conversation.currentFlow.id !== forcedFlowId) {
                const forcedFlow = await prisma_1.default.flow.findUnique({
                    where: { id: forcedFlowId },
                    include: { nodes: true },
                });
                if (forcedFlow && forcedFlow.nodes.length > 0) {
                    const entryNode = (forcedFlow.initialNodeId &&
                        forcedFlow.nodes.find((n) => n.id === forcedFlow.initialNodeId)) ||
                        forcedFlow.nodes.find((n) => n.type === 'START') ||
                        forcedFlow.nodes[0];
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: {
                            currentFlowId: forcedFlow.id,
                            currentNodeId: entryNode?.id,
                        },
                    });
                    conversation.currentFlowId = forcedFlow.id;
                    conversation.currentNodeId = entryNode?.id;
                    conversation.currentFlow = forcedFlow;
                }
            }
        }
        let flow = conversation.currentFlow;
        if ((!flow || !flow.nodes) && conversation.currentFlowId) {
            flow = await prisma_1.default.flow.findUnique({
                where: { id: conversation.currentFlowId },
                include: { nodes: true },
            });
        }
        if (conversation.currentNodeId && (!flow || !flow.nodes || !flow.nodes.some((n) => n.id === conversation.currentNodeId))) {
            const nodeWithFlow = await prisma_1.default.flowNode.findUnique({
                where: { id: conversation.currentNodeId },
                include: { flow: { include: { nodes: true } } },
            });
            if (nodeWithFlow?.flow) {
                flow = nodeWithFlow.flow;
                conversation.currentFlowId = flow.id;
                conversation.currentFlow = flow;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { currentFlowId: flow.id },
                });
            }
        }
        if (!flow) {
            const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
            if (sysSettings.triagemFlowEnabled !== false && sysSettings.triagemFlowId) {
                flow = await prisma_1.default.flow.findFirst({
                    where: { id: sysSettings.triagemFlowId, active: true },
                    include: { nodes: true },
                });
            }
            if (!flow) {
                flow = await prisma_1.default.flow.findFirst({
                    where: { active: true },
                    orderBy: [{ priorityLevel: 'asc' }, { createdAt: 'desc' }],
                    include: { nodes: true },
                });
            }
            if (flow) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { currentFlowId: flow.id },
                });
            }
        }
        if (!flow || !flow.nodes || flow.nodes.length === 0) {
            return { handledByFlow: false };
        }
        let flowSmartParams = null;
        if (flow.smartParameters) {
            try {
                flowSmartParams = typeof flow.smartParameters === 'string'
                    ? JSON.parse(flow.smartParameters)
                    : flow.smartParameters;
            }
            catch { }
        }
        let variables = {};
        try {
            variables = JSON.parse(conversation.flowVariables || '{}');
        }
        catch {
            variables = {};
        }
        const hasKnownName = systemSettings.autoDetectCollaborator &&
            Boolean(contact.name) &&
            !contact.name.startsWith('Contato ') &&
            !contact.name.startsWith('Grupo ') &&
            contact.name.trim().length > 1;
        if (!variables.nome || variables.nome === 'Colaborador') {
            if (contact.name && !contact.name.startsWith('Contato ') && !contact.name.startsWith('Grupo ')) {
                variables.nome = contact.name.trim().split(' ')[0];
                variables.nomeCompleto = contact.name.trim();
            }
            else {
                variables.nome = 'Colaborador';
                variables.nomeCompleto = 'Colaborador';
            }
        }
        const isRealPhone = contact.phone && contact.phone.length >= 10 && contact.phone.length <= 13;
        if (isRealPhone && !variables.telefone)
            variables.telefone = contact.phone;
        if (contact.whatsappId && !variables.whatsappId)
            variables.whatsappId = contact.whatsappId;
        if (!isRealPhone && !variables.whatsappId)
            variables.whatsappId = contact.phone;
        if (contact.isEmployee) {
            variables.colaborador = 'true';
        }
        if (contact.department)
            variables.setor = contact.department.trim();
        if (contact.matricula)
            variables.matricula = contact.matricula.trim();
        if (contact.unit)
            variables.unidade = contact.unit.trim();
        if (!variables.matricula)
            variables.matricula = contact.matricula || 'Não informada';
        if (!variables.setor)
            variables.setor = contact.department || 'Não informado';
        if (!variables.unidade)
            variables.unidade = contact.unit || 'Não informada';
        const lastOutgoingMsg = await prisma_1.default.message.findFirst({
            where: { conversationId: conversation.id, direction: 'OUTGOING' },
            orderBy: { createdAt: 'desc' },
        });
        let previousButtons = [];
        if (lastOutgoingMsg?.buttons) {
            try {
                previousButtons = JSON.parse(lastOutgoingMsg.buttons);
            }
            catch { }
        }
        const cleanInput = userInput.trim();
        const rawClean = cleanInput;
        let effectiveInput = cleanInput;
        const isProcedureListMsg = Boolean(lastOutgoingMsg?.content?.includes('Lista de Procedimentos') ||
            lastOutgoingMsg?.content?.includes('Manuais de TI'));
        if (!isProcedureListMsg && variables._awaitingKnowledgeSelection) {
            delete variables._awaitingKnowledgeSelection;
            delete variables._knowledgeList;
        }
        if (isProcedureListMsg && variables._awaitingKnowledgeSelection && Array.isArray(variables._knowledgeList) && variables._knowledgeList.length > 0) {
            const pureDigits = cleanInput.replace(/\D/g, '');
            const chosenNum = pureDigits ? parseInt(pureDigits, 10) : NaN;
            const normInputLower = (0, nlp_helper_1.normalizeText)(cleanInput);
            let matchedItem = null;
            if (!isNaN(chosenNum) && chosenNum >= 1 && chosenNum <= variables._knowledgeList.length) {
                matchedItem = variables._knowledgeList[chosenNum - 1];
            }
            else {
                matchedItem = variables._knowledgeList.find((item) => (0, nlp_helper_1.normalizeText)(item.title) === normInputLower ||
                    normInputLower.includes((0, nlp_helper_1.normalizeText)(item.title)) ||
                    ((0, nlp_helper_1.normalizeText)(item.title).length > 5 && normInputLower.length > 5 && ((0, nlp_helper_1.normalizeText)(item.title).includes(normInputLower)))) || null;
            }
            if (matchedItem) {
                const selectedDoc = await prisma_1.default.knowledgeDocument.findUnique({
                    where: { id: matchedItem.id },
                });
                variables._awaitingKnowledgeSelection = true;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        flowVariables: JSON.stringify(variables),
                        lastMessageAt: new Date(),
                    },
                });
                if (selectedDoc) {
                    const customButtons = getButtonsFromKnowledgeDoc(selectedDoc, [
                        { text: '📚 Ver Lista de Procedimentos', value: 'LISTAR_PROCEDIMENTOS' },
                        { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                        { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT' },
                    ]);
                    const totalDocs = variables._knowledgeList.length;
                    return {
                        replyMessage: `📌 *Orientação de TI: ${selectedDoc.title}*\n\n${selectedDoc.content}\n\n` +
                            `_💡 Digite outro número de procedimento (ex: 1 a ${totalDocs}) para consultar ou utilize as opções abaixo:_`,
                        buttons: customButtons,
                        buttonMode: 'interactive',
                        mediaUrl: systemSettings.sendKnowledgeMedia ? (selectedDoc.attachmentUrl || undefined) : undefined,
                        mediaType: selectedDoc.attachmentType || 'DOCUMENT',
                        mediaName: selectedDoc.attachmentName || undefined,
                        source: 'AI_KNOWLEDGE',
                        handledByFlow: true,
                    };
                }
            }
            else {
                delete variables._awaitingKnowledgeSelection;
                delete variables._knowledgeList;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { flowVariables: JSON.stringify(variables) },
                });
            }
        }
        let matchedButtonFromPrevious = null;
        if (previousButtons.length > 0) {
            const idx = parseInt(cleanInput, 10);
            const hasActiveKnowledgeList = isProcedureListMsg &&
                variables._awaitingKnowledgeSelection &&
                Array.isArray(variables._knowledgeList) &&
                variables._knowledgeList.length > 0;
            const isNumberForKnowledge = hasActiveKnowledgeList && !isNaN(idx) && idx >= 1 && idx <= variables._knowledgeList.length;
            if (!isNumberForKnowledge) {
                const explicitMatch = previousButtons.find(b => {
                    if (b.number !== undefined && b.number !== null) {
                        const btnNum = String(b.number).trim();
                        if (btnNum && (btnNum === cleanInput || btnNum === rawClean))
                            return true;
                    }
                    const match = (b.text || '').match(/^(\d+)[\.\-\)\s]/);
                    if (match && (match[1] === cleanInput || match[1] === rawClean))
                        return true;
                    return false;
                });
                if (explicitMatch) {
                    matchedButtonFromPrevious = explicitMatch;
                    effectiveInput = matchedButtonFromPrevious.value || matchedButtonFromPrevious.text;
                }
                else if (cleanInput === '0' || cleanInput === '99' || rawClean === '0' || rawClean === '99') {
                    const specialNumMatch = previousButtons.find(b => {
                        const val = (b.value || '').toUpperCase();
                        const txt = (0, nlp_helper_1.normalizeText)(b.text || '');
                        const num = b.number !== undefined && b.number !== null ? String(b.number).trim() : '';
                        return num === cleanInput || num === rawClean || val === cleanInput || val === rawClean ||
                            val === 'VOLTAR' || txt.includes('voltar') || txt.includes('dados completos') || txt.includes('prosseguir');
                    });
                    if (specialNumMatch) {
                        matchedButtonFromPrevious = specialNumMatch;
                        effectiveInput = matchedButtonFromPrevious.value || matchedButtonFromPrevious.text;
                    }
                }
                else if (!isNaN(idx) && idx >= 1 && idx <= previousButtons.length) {
                    matchedButtonFromPrevious = previousButtons[idx - 1];
                    effectiveInput = matchedButtonFromPrevious.value || matchedButtonFromPrevious.text;
                }
            }
            if (!matchedButtonFromPrevious) {
                const matched = previousButtons.find((b) => (0, nlp_helper_1.normalizeText)(b.text || '') === (0, nlp_helper_1.normalizeText)(cleanInput) ||
                    ((b.value || '').toUpperCase() === cleanInput.toUpperCase()) ||
                    ((0, nlp_helper_1.normalizeText)(cleanInput).length >= 4 && ((0, nlp_helper_1.normalizeText)(b.text || '').includes((0, nlp_helper_1.normalizeText)(cleanInput)) ||
                        (0, nlp_helper_1.normalizeText)(cleanInput).includes((0, nlp_helper_1.normalizeText)(b.text || '')))));
                if (matched) {
                    matchedButtonFromPrevious = matched;
                    effectiveInput = matched.value || matched.text;
                }
            }
        }
        const normInput = (0, nlp_helper_1.normalizeText)(effectiveInput);
        const upperInput = effectiveInput.toUpperCase();
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        const fallbackButtons = sysSettings.knowledgeFallbackButtons || [
            { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
            { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
        ];
        let matchedFallbackAction = null;
        let matchedFallbackText = null;
        if (!matchedButtonFromPrevious) {
            for (let i = 0; i < fallbackButtons.length; i++) {
                const btn = fallbackButtons[i];
                const btnVal = (btn.value || '').toUpperCase();
                const btnTextNorm = (0, nlp_helper_1.normalizeText)(btn.text || '');
                if (upperInput === btnVal ||
                    normInput === btnTextNorm ||
                    effectiveInput === btnVal) {
                    matchedFallbackAction = btnVal;
                    matchedFallbackText = btnTextNorm;
                    break;
                }
            }
        }
        
        if (variables._pendingKbDocId) {
            const isConfirmYes = upperInput === 'KB_CONFIRM_YES' ||
                effectiveInput === 'KB_CONFIRM_YES' ||
                cleanInput === '1' ||
                rawClean === '1' ||
                normInput === 'sim' ||
                normInput === 'sim por favor' ||
                normInput === 'quero' ||
                normInput === 'pode mandar' ||
                normInput === 'pode enviar' ||
                normInput === 'ok' ||
                normInput === 'positivo' ||
                normInput.includes('ver resposta') ||
                normInput.startsWith('sim ') ||
                (matchedButtonFromPrevious && (matchedButtonFromPrevious.value === 'KB_CONFIRM_YES' || (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('sim')));

            const isConfirmNo = upperInput === 'KB_CONFIRM_NO' ||
                effectiveInput === 'KB_CONFIRM_NO' ||
                cleanInput === '2' ||
                rawClean === '2' ||
                normInput === 'nao' ||
                normInput === 'nÃ£o' ||
                normInput === 'nao quero' ||
                normInput === 'nÃ£o quero' ||
                normInput.includes('outra duvida') ||
                normInput.includes('outra dÃºvida') ||
                normInput === 'cancelar' ||
                normInput.startsWith('nao ') ||
                normInput.startsWith('nÃ£o ') ||
                (matchedButtonFromPrevious && (matchedButtonFromPrevious.value === 'KB_CONFIRM_NO' || (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('nao') || (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('nÃ£o')));

            if (isConfirmYes) {
                const pendingDocId = variables._pendingKbDocId;
                const pendingQuery = variables._pendingKbQuery || '';
                const pendingOpts = variables._pendingKbOptions || {};
                delete variables._pendingKbDocId;
                delete variables._pendingKbTitle;
                delete variables._pendingKbQuery;
                delete variables._pendingKbOptions;
                variables._fallbackAttempts = 0;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { flowVariables: JSON.stringify(variables) }
                }).catch(() => {});

                const doc = await prisma_1.default.knowledgeDocument.findUnique({ where: { id: pendingDocId } });
                if (doc) {
                    const result = await this.formatKnowledgeAnswerDirect(doc, pendingQuery, conversation, contact, variables, pendingOpts);
                    if (result) return result;
                }
            } else if (isConfirmNo) {
                delete variables._pendingKbDocId;
                delete variables._pendingKbTitle;
                delete variables._pendingKbQuery;
                delete variables._pendingKbOptions;
                variables._fallbackAttempts = 0;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { flowVariables: JSON.stringify(variables) }
                }).catch(() => {});

                const universalButtons = (sysSettings.knowledgeUniversalButtonsEnabled && Array.isArray(sysSettings.knowledgeUniversalButtons) && sysSettings.knowledgeUniversalButtons.length > 0)
                    ? sysSettings.knowledgeUniversalButtons.map(b => ({ ...b }))
                    : [
                        { text: 'Falar com Atendente', value: 'FALAR_HUMANO', number: '1' },
                        { text: 'Ver base de conhecimento', value: 'LISTAR_PROCEDIMENTOS', number: '2' },
                        { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT', number: '9' },
                        { text: 'Voltar', value: 'VOLTAR', number: '0' },
                    ];

                return {
                    replyMessage: 'Entendido! Como posso ajudar vocÃª? Por favor, descreva o que precisa ou selecione uma das opÃ§Ãµes abaixo:',
                    buttons: universalButtons,
                    buttonMode: 'interactive',
                    source: 'AI_KNOWLEDGE',
                    handledByFlow: true,
                };
            } else {
                delete variables._pendingKbDocId;
                delete variables._pendingKbTitle;
                delete variables._pendingKbQuery;
                delete variables._pendingKbOptions;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { flowVariables: JSON.stringify(variables) }
                }).catch(() => {});
            }
        }

        const isSendAttachmentAction = upperInput.startsWith('ENVIAR_ANEXO_KB_') ||
            upperInput === 'ENVIAR_ANEXO' ||
            matchedFallbackAction === 'ENVIAR_ANEXO' ||
            normInput === 'enviar anexo' ||
            normInput === 'sim enviar anexo' ||
            normInput === 'sim, enviar anexo' ||
            normInput.includes('enviar anexo') ||
            normInput.includes('manda o anexo') ||
            normInput.includes('manda o arquivo') ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase().startsWith('ENVIAR_ANEXO_KB_') ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'ENVIAR_ANEXO' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('enviar anexo')));
        if (isSendAttachmentAction) {
            let docId = '';
            if (cleanInput.toUpperCase().startsWith('ENVIAR_ANEXO_KB_')) {
                docId = cleanInput.slice('ENVIAR_ANEXO_KB_'.length).trim();
            }
            else if (matchedButtonFromPrevious && (matchedButtonFromPrevious.value || '').toUpperCase().startsWith('ENVIAR_ANEXO_KB_')) {
                docId = (matchedButtonFromPrevious.value || '').replace(/ENVIAR_ANEXO_KB_/i, '').trim();
            }
            else if (variables._lastKbDocId) {
                docId = variables._lastKbDocId;
            }
            let doc = docId ? await prisma_1.default.knowledgeDocument.findFirst({
                where: {
                    OR: [
                        { id: docId },
                        { id: docId.toLowerCase() },
                    ],
                },
            }) : null;
            if (!doc && variables._lastKbDocId) {
                doc = await prisma_1.default.knowledgeDocument.findUnique({ where: { id: variables._lastKbDocId } });
            }
            if (doc && doc.attachmentUrl) {
                const afterSentButtons = getButtonsFromKnowledgeDoc(doc, [
                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO', number: '1' },
                    { text: '⬅️ Ver base de conhecimento', value: 'LISTAR_PROCEDIMENTOS', number: '2' },
                    { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT', number: '9' },
                    { text: '⬅️ Voltar', value: 'VOLTAR', number: '0', targetFlowId: 'flow_continuidade_atendimento', destType: 'FLOW' },
                ]).filter((b) => !b.value?.startsWith('ENVIAR_ANEXO'));
                return {
                    handledByFlow: true,
                    source: 'AI_KNOWLEDGE',
                    replyMessage: `📎 *Anexo Oficial - ${doc.title}*\n\nSegue o arquivo oficial solicitado.\n`,
                    mediaUrl: doc.attachmentUrl,
                    mediaType: doc.attachmentType || 'DOCUMENT',
                    mediaName: doc.attachmentName || 'Manual',
                    buttons: ensureUniqueButtonNumbers(afterSentButtons),
                };
            }
        }
        const isViewCompleteKbAction = upperInput.startsWith('VER_COMPLETO_KB_') ||
            normInput === 'ver completo' ||
            normInput === 'ver passo a passo completo' ||
            normInput === 'passo a passo completo' ||
            normInput === 'documentacao completa' ||
            normInput.includes('ver completo') ||
            normInput.includes('passo a passo completo') ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase().startsWith('VER_COMPLETO_KB_') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('ver completo')));
        if (isViewCompleteKbAction) {
            let docId = '';
            if (cleanInput.toUpperCase().startsWith('VER_COMPLETO_KB_')) {
                docId = cleanInput.slice('VER_COMPLETO_KB_'.length).trim();
            }
            else if (matchedButtonFromPrevious && (matchedButtonFromPrevious.value || '').toUpperCase().startsWith('VER_COMPLETO_KB_')) {
                docId = (matchedButtonFromPrevious.value || '').replace(/VER_COMPLETO_KB_/i, '').trim();
            }
            else if (variables._lastKbDocId) {
                docId = variables._lastKbDocId;
            }
            let doc = docId ? await prisma_1.default.knowledgeDocument.findFirst({
                where: {
                    OR: [
                        { id: docId },
                        { id: docId.toLowerCase() },
                    ],
                },
            }) : null;
            if (!doc && variables._lastKbDocId) {
                doc = await prisma_1.default.knowledgeDocument.findUnique({ where: { id: variables._lastKbDocId } });
            }
            if (doc) {
                const rawButtons = [
                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO', number: '1' },
                    { text: '⬅️ Ver base de conhecimento', value: 'LISTAR_PROCEDIMENTOS', number: '2' },
                ];
                if (doc.attachmentUrl) {
                    rawButtons.push({ text: '📎 Sim, enviar anexo', value: `ENVIAR_ANEXO_KB_${doc.id}`, number: '3' });
                }
                rawButtons.push({ text: 'Finalizar Chat', value: 'FINALIZAR_CHAT', number: '9' });
                rawButtons.push({ text: '⬅️ Voltar', value: 'VOLTAR', number: '0', targetFlowId: 'flow_continuidade_atendimento', destType: 'FLOW' });
                return {
                    handledByFlow: true,
                    source: 'AI_KNOWLEDGE',
                    replyMessage: `📖 *${doc.title} - Passo a Passo Completo*\n\n${doc.content}\n\n_Caso tenha sanado sua dúvida ou precise de outro suporte, selecione uma das opções abaixo:_`,
                    buttons: ensureUniqueButtonNumbers(rawButtons),
                };
            }
        }
        const isHumanTransferAction = matchedFallbackAction === 'FALAR_HUMANO' ||
            matchedFallbackAction === 'FALAREM_HUMANO' ||
            (matchedFallbackText && (matchedFallbackText.includes('atendente') || matchedFallbackText.includes('humano'))) ||
            upperInput === 'FALAR_HUMANO' ||
            upperInput === 'FALAREM_HUMANO' ||
            cleanInput === '1' ||
            rawClean === '1' ||
            normInput === '1' ||
            normInput === '1. falar com atendente' ||
            normInput === '1 - falar com atendente' ||
            normInput === '3. preciso falar com um atendente urgentemente' ||
            normInput === '3 - preciso falar com um atendente urgentemente' ||
            normInput === 'preciso falar com um atendente urgentemente' ||
            normInput === 'falar com atendente' ||
            normInput === 'falar com o atendente' ||
            normInput === 'falar com um atendente' ||
            normInput.includes('falar com atendente') ||
            normInput.includes('falar com um atendente') ||
            (normInput.includes('atendente') && (normInput.includes('falar') || normInput.includes('quero') || normInput.includes('humano') || normInput.includes('transferir'))) ||
            (normInput.includes('humano') && (normInput.includes('falar') || normInput.includes('quero') || normInput.includes('atendente') || normInput.includes('pessoa'))) ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'FALAR_HUMANO' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'FALAREM_HUMANO' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('atendente') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('humano')));
        if (isHumanTransferAction) {
            if (!system_settings_service_1.systemSettingsService.isWithinBusinessHours()) {
                const offHoursNotice = system_settings_service_1.systemSettingsService.formatOffHoursNotice(sysSettings.businessHoursMessage);
                const offHoursButtons = [
                    { text: '🚨 Plantão TI (Emergência)', value: 'PLANTAO_TI' },
                    { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                ];
                return {
                    handledByFlow: true,
                    source: 'FLOW',
                    replyMessage: offHoursNotice,
                    buttons: offHoursButtons,
                    buttonMode: 'interactive',
                };
            }
            await prisma_1.default.conversation.update({ where: { id: conversation.id }, data: { status: 'WAITING_HUMAN', mode: 'MANUAL' } });
            return { handledByFlow: true, source: 'FLOW', replyMessage: 'Entendido. Estou transferindo seu atendimento para a nossa equipe. Aguarde um momento que logo um analista falará com você.' };
        }
        const isFinalizeChatAction = matchedFallbackAction === 'FINALIZAR_CHAT' ||
            matchedFallbackAction === 'ENCERRAR' ||
            matchedFallbackAction === 'LEVAR_PARA_FLUXO' ||
            matchedFallbackAction === 'FLOW_EVALUATION' ||
            matchedFallbackAction === 'RESOLVIDO' ||
            matchedFallbackAction === 'RESOLVIDO_OBRIGADO' ||
            upperInput === 'FINALIZAR_CHAT' ||
            upperInput === 'ENCERRAR' ||
            upperInput === 'LEVAR_PARA_FLUXO' ||
            upperInput === 'FLOW_EVALUATION' ||
            upperInput === 'RESOLVIDO' ||
            upperInput === 'RESOLVIDO_OBRIGADO' ||
            normInput === 'finalizar chat' ||
            normInput === 'encerrar atendimento' ||
            normInput === 'encerrar' ||
            normInput === 'finalizar atendimento' ||
            normInput === 'levar para fluxo' ||
            normInput === 'avaliacao' ||
            normInput === 'avaliar' ||
            normInput === 'nao quero continuar' ||
            normInput === 'resolvido' ||
            normInput === 'resolvido obrigado' ||
            normInput === 'resolvido, obrigado' ||
            normInput === 'resolvido, obrigado!' ||
            normInput === 'resolvido!' ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'FINALIZAR_CHAT' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'ENCERRAR' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'LEVAR_PARA_FLUXO' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'FLOW_EVALUATION' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'RESOLVIDO' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'RESOLVIDO_OBRIGADO' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('finalizar') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('encerrar') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('avaliar') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('resolvido')));
        if (isFinalizeChatAction) {
            const settings = system_settings_service_1.systemSettingsService.getSettings();
            if (settings.csatEnabled && settings.evaluationFlowId) {
                const evalFlow = await prisma_1.default.flow.findUnique({ where: { id: settings.evaluationFlowId } });
                if (evalFlow && evalFlow.active) {
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: {
                            status: 'AI_ACTIVE',
                            mode: 'AI_AUTOMATIC',
                            currentFlowId: settings.evaluationFlowId,
                            currentNodeId: null,
                            flowVariables: JSON.stringify({ ...variables, _pendingFinalize: true }),
                            satisfactionSurveyStatus: 'PENDING_RATING',
                            lastMessageAt: new Date(),
                        },
                    });
                    return this.processInput({
                        conversation: {
                            ...conversation,
                            status: 'AI_ACTIVE',
                            mode: 'AI_AUTOMATIC',
                            currentFlowId: settings.evaluationFlowId,
                            currentNodeId: null,
                            flowVariables: JSON.stringify({ ...variables, _pendingFinalize: true }),
                            satisfactionSurveyStatus: 'PENDING_RATING',
                        },
                        contact,
                        userInput: '__START_FLOW__',
                    });
                }
            }
            await conversations_service_1.conversationsService.finalizeConversation(conversation.id, 'Atendimento finalizado pelo colaborador via botão', 'Colaborador (Encerramento)');
            return {
                handledByFlow: true,
                source: 'FLOW',
                replyMessage: '',
            };
        }
        const isListKnowledgeAction = matchedFallbackAction === 'LISTAR_PROCEDIMENTOS' ||
            matchedFallbackAction === 'VER_BASE' ||
            matchedFallbackAction === 'BASE_CONHECIMENTO' ||
            upperInput === 'LISTAR_PROCEDIMENTOS' ||
            upperInput === 'VER_BASE' ||
            upperInput === 'BASE_CONHECIMENTO' ||
            normInput === '1. ver base de conhecimento disponivel' ||
            normInput === '1 - ver base de conhecimento disponivel' ||
            normInput === 'ver base de conhecimento disponivel' ||
            normInput === 'listar procedimentos' ||
            normInput === 'ver procedimentos' ||
            normInput === 'ver base' ||
            normInput === 'ver base de conhecimento' ||
            normInput === 'base de conhecimento' ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase().includes('VER_BASE') ||
                (matchedButtonFromPrevious.value || '').toUpperCase().includes('BASE_CONHECIMENTO') ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'LISTAR_PROCEDIMENTOS' ||
                (matchedButtonFromPrevious.action || '').toUpperCase() === 'LISTAR_PROCEDIMENTOS' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('base de conhecimento') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('procedimento') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('manuais')));
        if (isListKnowledgeAction) {
            return this.listKnowledgeProcedures(conversation, contact, variables);
        }
        const isDescreverProblemaAction = matchedFallbackAction === 'DESCREVER_PROBLEMA' ||
            upperInput === 'DESCREVER_PROBLEMA' ||
            normInput === '2. descrever problema' ||
            normInput === '2 - descrever problema' ||
            normInput === 'descrever problema' ||
            normInput === 'descrever demanda' ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'DESCREVER_PROBLEMA' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('descrever')));
        if (isDescreverProblemaAction) {
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    currentFlowId: null,
                    currentNodeId: null,
                    status: 'AI_ACTIVE',
                },
            });
            return {
                handledByFlow: true,
                source: 'FLOW',
                replyMessage: '📝 *Descrever Problema ou Demanda*\n\nPor favor, digite aqui a sua dúvida, problema ou solicitação técnica (Ex: Protheus, Impressora, Wi-Fi, Senha):',
                buttons: [
                    { text: 'Ver base de conhecimento disponível', value: 'VER_BASE' },
                    { text: 'Preciso falar com um atendente urgentemente', value: 'FALAR_HUMANO' },
                ],
                buttonMode: 'interactive',
            };
        }
        const isUpdateRegistrationAction = matchedFallbackAction === 'ATUALIZAR_CADASTRO' ||
            matchedFallbackAction === 'ATUALIZAR_DADOS' ||
            matchedFallbackAction === 'NEED_UPDATE' ||
            upperInput === 'ATUALIZAR_CADASTRO' ||
            upperInput === 'ATUALIZAR_DADOS' ||
            upperInput === 'NEED_UPDATE' ||
            normInput === 'atualizar cadastro' ||
            normInput === 'atualizar dados' ||
            normInput === 'atualizar meus dados' ||
            normInput === 'completar cadastro' ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'ATUALIZAR_CADASTRO' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'ATUALIZAR_DADOS' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'NEED_UPDATE' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('atualizar') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('completar cadastro')));
        if (matchedButtonFromPrevious?.targetFlowId) {
            const tgtFlowId = matchedButtonFromPrevious.targetFlowId;
            const tgtNodeId = matchedButtonFromPrevious.targetNodeId;
            const redirected = await this.resolveTargetFlow(tgtFlowId, tgtNodeId);
            if (redirected) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                        status: 'AI_ACTIVE',
                    },
                });
                const res = await this.processInput({
                    conversation: {
                        ...conversation,
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                        status: 'AI_ACTIVE',
                    },
                    contact,
                    userInput: '__START_FLOW__',
                });
                if (tgtFlowId === 'flow_continuidade_atendimento' && !res.prefixMessage) {
                    res.prefixMessage = '🔄 Voltando ao menu inicial de atendimento...';
                }
                return res;
            }
        }
        if (isUpdateRegistrationAction) {
            const redirected = await this.resolveTargetFlow('flow_atualizacao_cadastral');
            if (redirected) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                    },
                });
                return this.processInput({
                    conversation: {
                        ...conversation,
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                    },
                    contact,
                    userInput: '__START_FLOW__',
                });
            }
        }
        const isHowToOpenTicketAction = matchedFallbackAction === 'COMO_ABRIR' ||
            (matchedFallbackText && matchedFallbackText.includes('chamado') && !matchedFallbackText.includes('atendente')) ||
            upperInput === 'COMO_ABRIR' ||
            cleanInput === '2' ||
            rawClean === '2' ||
            normInput === '2' ||
            normInput === 'como abrir chamado' ||
            normInput === 'como abrir um chamado' ||
            normInput === 'como abrir chamado no protheus' ||
            normInput === 'como abrir' ||
            normInput === 'tutorial chamado' ||
            normInput === '2 como abrir chamado' ||
            normInput === '2. como abrir chamado' ||
            normInput === '2 - como abrir chamado' ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'COMO_ABRIR' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('como abrir') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('abrir chamado')));
        if (isHowToOpenTicketAction) {
            const result = await this.provideKnowledgeArticle('como abrir chamado no protheus', conversation, contact, variables, {
                ticketWaitOnSuccess: true,
                customPromptSuffix: 'Assim que você abrir o chamado, envie o *número do chamado* aqui (ex: 12345):',
            });
            if (result) {
                return result;
            }
        }
        const isEntendidoPlantao = matchedFallbackAction === 'ENTENDIDO_PLANTAO' ||
            upperInput === 'ENTENDIDO_PLANTAO' ||
            normInput === 'entendido' ||
            normInput.includes('vou aguardar') ||
            normInput.includes('entendido vou aguardar') ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'ENTENDIDO_PLANTAO' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('entendido')));
        if (isEntendidoPlantao) {
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { currentFlowId: null, currentNodeId: null, status: 'AI_ACTIVE' },
            });
            return {
                replyMessage: '🤝 *Agradecemos a compreensão!*\n\n' +
                    'Sua mensagem foi registrada em nosso sistema. Se ocorrer qualquer emergência crítica na fábrica ou na operação, você pode ligar diretamente para o plantonista no telefone informado.\n\n' +
                    'Tenha um excelente descanso!',
                handledByFlow: true,
                source: 'FLOW',
            };
        }
        const isPlantaoAction = matchedFallbackAction === 'PLANTAO' ||
            matchedFallbackAction === 'PLANTAO_TI' ||
            matchedFallbackAction === 'VER_PLANTAO' ||
            upperInput === 'PLANTAO' ||
            upperInput === 'PLANTAO_TI' ||
            upperInput === 'VER_PLANTAO' ||
            normInput === 'plantao' ||
            normInput === 'plantao ti' ||
            normInput === 'ver plantao' ||
            normInput === 'emergencia' ||
            normInput === 'tecnicos de plantao' ||
            normInput.includes('plantao') ||
            normInput.includes('emergencia') ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'PLANTAO' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'PLANTAO_TI' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'VER_PLANTAO' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '') === 'plantao ti' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('plantao') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('emergencia')));
        if (isPlantaoAction) {
            const redirected = await this.resolveTargetFlow('flow_plantao_emergencia');
            if (redirected) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                        status: 'AI_ACTIVE',
                    },
                });
                return this.processInput({
                    conversation: {
                        ...conversation,
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                        status: 'AI_ACTIVE',
                    },
                    contact,
                    userInput: '__START_FLOW__',
                });
            }
        }
        const isResetMenuAction = matchedFallbackAction === 'VOLTAR_MENU' ||
            matchedFallbackAction === 'MENU_PRINCIPAL' ||
            matchedFallbackAction === 'INICIO' ||
            matchedFallbackAction === 'VOLTAR' ||
            upperInput === 'VOLTAR_MENU' ||
            upperInput === 'MENU_PRINCIPAL' ||
            upperInput === 'INICIO' ||
            upperInput === 'VOLTAR' ||
            cleanInput === '0' ||
            rawClean === '0' ||
            normInput === 'voltar' ||
            normInput === 'voltar ao menu' ||
            normInput === 'menu principal' ||
            normInput === 'menu inicial' ||
            normInput === 'inicio' ||
            (matchedButtonFromPrevious && ((matchedButtonFromPrevious.value || '').toUpperCase() === 'MENU_PRINCIPAL' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'VOLTAR_MENU' ||
                (matchedButtonFromPrevious.value || '').toUpperCase() === 'VOLTAR' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '') === 'voltar' ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('menu principal') ||
                (0, nlp_helper_1.normalizeText)(matchedButtonFromPrevious.text || '').includes('voltar ao menu')));
        if (isResetMenuAction) {
            const redirected = await this.resolveTargetFlow('flow_continuidade_atendimento');
            if (redirected) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                        mode: 'AI_AUTOMATIC',
                        status: 'WAITING_USER',
                        lastMessageAt: new Date(),
                    },
                });
                const res = await this.processInput({
                    conversation: {
                        ...conversation,
                        currentFlowId: redirected.flow.id,
                        currentNodeId: redirected.entryNode.id,
                        flowVariables: JSON.stringify(variables),
                        mode: 'AI_AUTOMATIC',
                        status: 'WAITING_USER',
                    },
                    contact,
                    userInput: '__START_FLOW__',
                });
                if (!res.prefixMessage) {
                    res.prefixMessage = '🔄 Voltando ao menu inicial de atendimento...';
                }
                res.handledByFlow = true;
                res.flowName = redirected.flow.name;
                return res;
            }
            const initialFlow = await conversations_service_1.conversationsService.getInitialFlow();
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    currentFlowId: initialFlow?.id,
                    currentNodeId: initialFlow?.initialNodeId || 'node_start',
                    flowVariables: '{}',
                    mode: 'AI_AUTOMATIC',
                    status: 'NEW',
                },
            });
            return {
                handledByFlow: true,
                source: 'FLOW',
                replyMessage: '🔄 Voltando ao menu inicial de atendimento...',
            };
        }
        const activeNode = conversation.currentNodeId
            ? flow?.nodes?.find((n) => n.id === conversation.currentNodeId)
            : ((flow?.initialNodeId && flow?.nodes?.find((n) => n.id === flow.initialNodeId)) || flow?.nodes?.find((n) => n.type === 'START'));
        const isAtQuestionNode = activeNode && activeNode.type === 'QUESTION';
        const isAtStartNode = activeNode && (activeNode.type === 'START' || !lastOutgoingMsg);

        const isDirectKnowledgeQuery = cleanInput !== '__START_FLOW__' && !isAtQuestionNode && cleanInput.length >= 8 &&
            !['SIM', 'NAO', 'NÃO', '1', '2', '3', '0', '99', 'CONTINUAR', 'CONFIRMED_OK', 'PRECISO_ATUALIZAR', 'FALAR_HUMANO', 'PLANTAO_TI', 'COMO_ABRIR', '__START_FLOW__'].includes(upperInput) &&
            !['oi', 'ola', 'olá', 'bom dia', 'boa tarde', 'boa noite', 'sim', 'nao', 'não', 'ok'].includes(normInput) &&
            !matchedButtonFromPrevious;
        if (isDirectKnowledgeQuery) {
            const kbArticle = await this.provideKnowledgeArticle(cleanInput, conversation, contact, variables);
            if (kbArticle) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        status: 'AI_ACTIVE',
                        mode: 'AI_AUTOMATIC',
                        currentFlowId: null,
                        currentNodeId: null,
                        flowVariables: JSON.stringify(variables),
                        lastMessageAt: new Date(),
                    },
                });
                return kbArticle;
            } else if ((conversation.status === 'AI_ACTIVE' || !conversation.currentFlowId || sysSettings.strictKnowledgeOnly) && !isAtStartNode) {
                return this.handleUnifiedAiFallback(cleanInput, conversation, contact, variables, sysSettings);
            }
        }
        if (upperInput === 'CONTINUAR' ||
            normInput === 'continuar' ||
            normInput === 'sim continuar' ||
            normInput === 'sim, continuar') {
            let targetNode = conversation.currentNodeId
                ? flow.nodes.find((n) => n.id === conversation.currentNodeId)
                : null;
            if (!targetNode) {
                const startNode = (flow.initialNodeId && flow.nodes.find((n) => n.id === flow.initialNodeId)) ||
                    flow.nodes.find((n) => n.type === 'START') ||
                    flow.nodes[0];
                targetNode = startNode;
            }
            if (targetNode) {
                let nodeConfig = {};
                try {
                    nodeConfig = JSON.parse(targetNode.configuration || '{}');
                }
                catch { }
                let promptText = nodeConfig.question || nodeConfig.text || targetNode.content || '';
                if (promptText) {
                    promptText = promptText.replace(/\{(\w+)\}/g, (_, k) => variables[k] || '');
                }
                let resumeMessage = 'Perfeito! Continuamos com o seu atendimento de onde paramos:\n\n';
                if (promptText) {
                    resumeMessage += promptText;
                }
                else {
                    resumeMessage += 'Por favor, envie sua mensagem ou dúvida para continuarmos:';
                }
                let resumeButtons = [];
                if (Array.isArray(nodeConfig.buttons) && nodeConfig.buttons.length > 0) {
                    resumeButtons = nodeConfig.buttons.map((b) => ({
                        text: b.text || b.label,
                        value: b.value || b.id || b.text,
                    }));
                }
                const hasHumanBtn = resumeButtons.some((b) => b.value === 'FALAREM_HUMANO' || (0, nlp_helper_1.normalizeText)(b.text).includes('atendente'));
                if (!hasHumanBtn && resumeButtons.length < 4) {
                    resumeButtons.push({ text: 'Falar com Atendente', value: 'FALAR_HUMANO' });
                }
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        status: 'WAITING_USER',
                        currentNodeId: targetNode.id,
                        lastMessageAt: new Date(),
                    },
                });
                return {
                    replyMessage: resumeMessage,
                    buttons: resumeButtons.length > 0 ? resumeButtons : undefined,
                    buttonMode: 'interactive',
                    handledByFlow: true,
                    source: 'FLOW',
                };
            }
            return {
                replyMessage: 'Perfeito! Continuamos com o seu atendimento.\n\nSe você tiver alguma dúvida sobre o sistema ou se já concluiu a abertura do chamado no Protheus, pode enviar aqui:',
                buttons: [
                    { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                ],
                handledByFlow: true,
                source: 'FLOW',
            };
        }
        if (upperInput === 'AGUARDAR_MANUTENCAO' ||
            normInput.includes('vou aguardar') ||
            normInput.includes('aguardar manutencao')) {
            const maintStatus = system_settings_service_1.systemSettingsService.getProtheusMaintenanceContext();
            return {
                replyMessage: `📌 *Combinado!*\n\nAgradecemos pela compreensão e colaboração. A previsão é que a manutenção preventiva seja concluída por volta das *${maintStatus.maintenanceEndHour || '09:30'}*.\n\n` +
                    `Assim que passar desse horário, você poderá acessar o Protheus normalmente. Se ainda assim enfrentar qualquer dificuldade técnica após as ${maintStatus.maintenanceEndHour || '09:30'}, basta nos mandar uma mensagem aqui! Tenha um ótimo trabalho.`,
                handledByFlow: true,
                source: 'FLOW',
            };
        }
        if (upperInput === 'FALAREM_HUMANO' ||
            normInput === 'falar com atendente' ||
            normInput === 'atendente' ||
            normInput === 'falar com humano' ||
            normInput === 'humano' ||
            normInput === 'suporte humano' ||
            normInput === 'atendente humano' ||
            normInput.includes('falar com atendente') ||
            normInput.includes('falar com atendente (urgencia)') ||
            normInput.includes('urgencia') ||
            normInput.includes('urgente')) {
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { status: 'WAITING_HUMAN', mode: 'MANUAL', priority: 'URGENT' },
            });
            const contactDisplayName = variables.nomeCompleto || variables.nome || contact.name || contact.phone;
            const problemDesc = variables.problema || variables.motivo || 'Solicitação direta de atendimento urgente';
            await tools_service_1.toolsService.createNotification({
                recipientName: 'Luis Fernando',
                title: '📌 Solicitado Atendimento Humano Urgente',
                content: `Colaborador ${contactDisplayName} (+${contact.phone}) solicitou falar com atendente humano com urgência. Motivo: ${problemDesc}`,
                conversationId: conversation.id,
            });
            (0, socket_1.emitUrgentAlert)({
                conversationId: conversation.id,
                contactName: contactDisplayName,
                phone: contact.phone,
                title: '📌 Chamado Urgente - Atendimento Humano',
                message: `${contactDisplayName} solicitou falar com atendente humano com urgência.`,
                ticketNumber: conversation.ticketNumber || undefined,
            });
            return {
                replyMessage: 'Entendido! Já notifiquei o analista Luis Fernando em regime de urgência com alerta sonoro no painel.\n\nEle assumirá seu atendimento por aqui a qualquer momento. Por favor, aguarde um instante!',
                newStatus: 'WAITING_HUMAN',
                handledByFlow: true,
                source: 'FLOW',
            };
        }
        if (upperInput === 'COMO_ABRIR' ||
            normInput === 'como abrir chamado' ||
            normInput === 'como abrir chamado no protheus' ||
            normInput === 'como abrir' ||
            normInput.includes('como abrir chamado') ||
            normInput.includes('abrir chamado') ||
            normInput.includes('tem video') ||
            normInput.includes('manda o video') ||
            normInput.includes('manda o vídeo')) {
            const result = await this.provideKnowledgeArticle('como abrir chamado no protheus', conversation, contact, variables, {
                ticketWaitOnSuccess: true,
                customPromptSuffix: 'Assim que você abrir o chamado, envie o *número do chamado* aqui (ex: 12345):',
            });
            if (result)
                return result;
        }
        let currentNodeId = conversation.currentNodeId;
        if (!currentNodeId) {
            const startNode = (flow.initialNodeId && flow.nodes.find((n) => n.id === flow.initialNodeId)) ||
                flow.nodes.find((n) => n.type === 'START') ||
                flow.nodes[0];
            currentNodeId = startNode.id;
        }
        let currentNode = flow.nodes.find((n) => n.id === currentNodeId);
        if (!currentNode && currentNodeId) {
            const nodeWithFlow = await prisma_1.default.flowNode.findUnique({
                where: { id: currentNodeId },
                include: { flow: { include: { nodes: true } } },
            });
            if (nodeWithFlow?.flow) {
                flow = nodeWithFlow.flow;
                currentNode = nodeWithFlow;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { currentFlowId: flow.id },
                });
            }
        }
        if (!currentNode) {
            return { handledByFlow: false };
        }
        let config = {};
        try {
            config = JSON.parse(currentNode.configuration || '{}');
        }
        catch { }
        if ((conversation.status === 'WAITING_TICKET' || currentNode.id === 'node_no_ticket') &&
            flow.id === (sysSettings.triagemFlowId || 'flow_triagem')) {
            const cleanMsg = effectiveInput.trim();
            const normMsg = (0, nlp_helper_1.normalizeText)(cleanMsg);
            if (cleanMsg === 'AUDIO_INPUT' || cleanMsg === '📌 Ãudio') {
                return {
                    replyMessage: `Recebi seu áudio! 🎤\n\n` +
                        `O operador do suporte já pode ouvi-lo pelo painel. Para agilizar o atendimento:\n\n` +
                        `Se você precisa de ajuda para abrir o chamado no Protheus ou prefere falar com nossa equipe, escolha abaixo:`,
                    buttons: [
                        { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                        { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                    ],
                    handledByFlow: true,
                };
            }
            const isAskingHow = normMsg.includes('como abrir') ||
                normMsg.includes('como faz') ||
                normMsg.includes('como criar') ||
                normMsg.includes('onde abre') ||
                normMsg.includes('onde abrir') ||
                normMsg.includes('nao sei') ||
                normMsg.includes('nao sabia') ||
                normMsg.includes('nao abri') ||
                normMsg.includes('nao tenho') ||
                normMsg.includes('nao consigo') ||
                normMsg.includes('ainda nao') ||
                normMsg.includes('onde clico') ||
                normMsg.includes('ajuda') ||
                normMsg.includes('duvida') ||
                normMsg.includes('me ensina') ||
                normMsg.includes('tutorial') ||
                normMsg.includes('video') ||
                normMsg.includes('vídeo');
            if (isAskingHow) {
                const result = await this.provideKnowledgeArticle('como abrir chamado no protheus', conversation, contact, variables, {
                    ticketWaitOnSuccess: true,
                    customPromptSuffix: 'Assim que você abrir o chamado, envie o *número do chamado* gerado aqui (ex: 12345):',
                });
                if (result)
                    return result;
            }
            const ticketMatch = cleanMsg.match(/\b([0-9]{4,8}|[0-9]{4,6}[A-Za-z0-9/-]*)\b/);
            if (ticketMatch) {
                const ticketNum = ticketMatch[0].toUpperCase();
                variables.numero_chamado = ticketNum;
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: { ticketNumber: ticketNum },
                });
                const validateNode = flow.nodes.find((n) => n.id === 'node_validate_ticket');
                if (validateNode) {
                    currentNode = validateNode;
                    try {
                        config = JSON.parse(validateNode.configuration || '{}');
                    }
                    catch { }
                }
            }
            else {
                if ((0, tools_service_1.isProtheusAccessIssue)(cleanMsg)) {
                    const maintStatus = system_settings_service_1.systemSettingsService.getProtheusMaintenanceContext();
                    variables.problema = maintStatus.isMaintenanceWindow
                        ? `Manutenção Programada Protheus (${maintStatus.currentTimeStr})`
                        : `Instabilidade no Acesso ao Protheus Web (${maintStatus.currentTimeStr})`;
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: {
                            status: maintStatus.isMaintenanceWindow ? 'AI_ACTIVE' : 'WAITING_USER',
                            flowVariables: JSON.stringify(variables),
                        },
                    });
                    const buttons = maintStatus.isMaintenanceWindow
                        ? [
                            { text: 'Entendido, vou aguardar', value: 'AGUARDAR_MANUTENCAO' },
                            { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                        ]
                        : [
                            { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                            { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                        ];
                    return {
                        replyMessage: maintStatus.message,
                        buttons,
                        buttonMode: 'interactive',
                        source: 'AI_KNOWLEDGE',
                        handledByFlow: true,
                    };
                }
                if (systemSettings.enableKnowledgeFallback) {
                    return { handledByFlow: false };
                }
                return {
                    replyMessage: `â ï¸ Não consegui identificar um número de chamado válido na sua mensagem.\n\n` +
                        `Por favor, digite apenas o *número do chamado* gerado no Protheus (ex: 12345 ou 85771A).\n\n` +
                        `Se precisar de instruçÃµes ou preferir falar com um atendente, escolha abaixo:`,
                    buttons: [
                        { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                        { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                    ],
                    handledByFlow: true,
                };
            }
        }
        let isInitialStartTurn = false;
        if (currentNode.type === 'START' || cleanInput === '__START_FLOW__' || !lastOutgoingMsg) {
            isInitialStartTurn = true;
            if (currentNode.type === 'START') {
                if (config.targetFlowId) {
                    const redirected = await this.resolveTargetFlow(config.targetFlowId, config.targetNodeId);
                    if (redirected) {
                        flow = redirected.flow;
                        currentNode = redirected.entryNode;
                        try {
                            config = JSON.parse(currentNode.configuration || '{}');
                        }
                        catch { }
                        await prisma_1.default.conversation.update({
                            where: { id: conversation.id },
                            data: { currentFlowId: flow.id, currentNodeId: currentNode.id },
                        });
                    }
                }
                else if (config.next) {
                    const nextId = config.next;
                    const nextNode = flow.nodes.find((n) => n.id === nextId);
                    if (nextNode) {
                        currentNode = nextNode;
                        try {
                            config = JSON.parse(currentNode.configuration || '{}');
                        }
                        catch { }
                    }
                }
                else {
                    const candidateNodes = flow.nodes
                        .filter((n) => n.id !== currentNode.id && n.type !== 'START')
                        .sort((a, b) => (a.positionY ?? 0) - (b.positionY ?? 0));
                    if (candidateNodes.length > 0) {
                        currentNode = candidateNodes[0];
                        try {
                            config = JSON.parse(currentNode.configuration || '{}');
                        }
                        catch { }
                    }
                }
            }
            const isMotorIaActive = Boolean(flowSmartParams && flowSmartParams.enabled === true);
            if (isMotorIaActive &&
                (currentNode.id === (flowSmartParams.newContactTargetNodeId || 'node_flow_triagem_collab_question') ||
                    currentNode.id === 'node_flow_triagem_collab_question' ||
                    currentNode.id === 'node_flow_triagem_start' ||
                    currentNode.type === 'START')) {
                const isRegisteredEmployee = flowSmartParams.autoDetectCollaborator !== false &&
                    (contact.isEmployee === true ||
                        (Boolean(contact.matricula) && contact.matricula.trim().length > 0));
                if (isRegisteredEmployee) {
                    if (variables.dados_confirmados_sessao === true || variables.dados_confirmados_sessao === 'true') {
                        const demandNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_demand');
                        if (demandNode) {
                            currentNode = demandNode;
                            try {
                                config = JSON.parse(demandNode.configuration || '{}');
                            }
                            catch { }
                        }
                    }
                    else {
                        const targetNodeId = flowSmartParams.collabTargetNodeId || 'node_flow_triagem_confirm_data';
                        const confirmNode = flow.nodes.find((n) => n.id === targetNodeId) ||
                            flow.nodes.find((n) => n.id === 'node_flow_triagem_confirm_data') ||
                            flow.nodes.find((n) => n.id === 'node_f1_confirm_data');
                        if (confirmNode) {
                            currentNode = confirmNode;
                            try {
                                config = JSON.parse(confirmNode.configuration || '{}');
                            }
                            catch { }
                        }
                        else {
                            const fallbackDemand = flow.nodes.find((n) => n.id === 'node_flow_triagem_demand');
                            if (fallbackDemand) {
                                currentNode = fallbackDemand;
                                try {
                                    config = JSON.parse(fallbackDemand.configuration || '{}');
                                }
                                catch { }
                            }
                        }
                    }
                }
                else {
                    const hasExternalConversation = await prisma_1.default.conversation.findFirst({
                        where: {
                            contactId: contact.id,
                            OR: [{ status: 'EXTERNAL' }, { flowVariables: { contains: '"colaborador":"false"' } }],
                        },
                    });
                    const isRegisteredExternal = flowSmartParams.autoDetectExternal !== false &&
                        contact.isEmployee === false &&
                        (contact.department === 'Externo' ||
                            contact.department === 'Fornecedor' ||
                            variables.colaborador === 'false' ||
                            Boolean(hasExternalConversation));
                    if (isRegisteredExternal) {
                        const targetNodeId = flowSmartParams.externalTargetNodeId || 'node_flow_triagem_external';
                        const externalNeedNode = flow.nodes.find((n) => n.id === targetNodeId);
                        if (externalNeedNode) {
                            currentNode = externalNeedNode;
                            try {
                                config = JSON.parse(externalNeedNode.configuration || '{}');
                            }
                            catch { }
                        }
                    }
                    else {
                        const targetNodeId = flowSmartParams.newContactTargetNodeId || 'node_flow_triagem_collab_question';
                        const collabNode = flow.nodes.find((n) => n.id === targetNodeId);
                        if (collabNode) {
                            currentNode = collabNode;
                            try {
                                config = JSON.parse(collabNode.configuration || '{}');
                            }
                            catch { }
                        }
                    }
                }
            }
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    currentFlowId: flow.id,
                    currentNodeId: currentNode.id,
                    flowVariables: JSON.stringify(variables),
                },
            });
        }
        if (!isInitialStartTurn) {
            if (currentNode.type === 'QUESTION' && config.variable) {
                const _skipWord = config.skipKeyword ? (0, nlp_helper_1.normalizeText)(config.skipKeyword) : 'pular';
                const _inputNorm = (0, nlp_helper_1.normalizeText)(userInput.trim());
                const _isSkipping = config.allowSkip !== false && (_inputNorm === _skipWord ||
                    _inputNorm === 'pular' ||
                    _inputNorm === 'pula' ||
                    _inputNorm === 'ignorar' ||
                    _inputNorm === 'nao' ||
                    _inputNorm === 'proximo');
                let savedValue = _isSkipping
                    ? (config.skipValue !== undefined ? config.skipValue : null)
                    : userInput.trim();
                if (config.variable === 'nome') {
                    savedValue = (0, nlp_helper_1.extractPersonName)(userInput);
                    await prisma_1.default.contact.update({
                        where: { id: contact.id },
                        data: { name: savedValue },
                    });
                    contact.name = savedValue;
                    variables.nome = savedValue.split(' ')[0];
                    variables.nomeCompleto = savedValue;
                }
                if (config.variable === 'telefone' || currentNode.id === 'node_ask_phone' || config.validationType === 'PHONE') {
                    const normPhoneInput = (0, nlp_helper_1.normalizeText)(cleanInput);
                    const configuredSkipWord = config.skipKeyword ? (0, nlp_helper_1.normalizeText)(config.skipKeyword) : 'pular';
                    const isSkipping = (config.allowSkip !== false) &&
                        (normPhoneInput === configuredSkipWord ||
                            normPhoneInput === 'pular' ||
                            normPhoneInput === 'pula' ||
                            normPhoneInput === 'ignorar' ||
                            normPhoneInput === 'nao tenho' ||
                            normPhoneInput === 'proximo');
                    if (isSkipping) {
                        config.next = config.next || 'node_ask_matricula';
                    }
                    else {
                        let phoneDigits = cleanInput.replace(/\D/g, '');
                        if (phoneDigits.length === 10 || phoneDigits.length === 11) {
                            phoneDigits = `55${phoneDigits}`;
                        }
                        if (phoneDigits.length >= 10 && phoneDigits.length <= 13) {
                            const isContactPhoneLid = contact.phone && contact.phone.length > 13 && !contact.phone.startsWith("55");
                            if (isContactPhoneLid) {
                                const existingWithPhone = await prisma_1.default.contact.findUnique({ where: { phone: phoneDigits } });
                                if (!existingWithPhone || existingWithPhone.id === contact.id) {
                                    try {
                                        await prisma_1.default.contact.update({
                                            where: { id: contact.id },
                                            data: {
                                                phone: phoneDigits,
                                                isEmployee: true,
                                            },
                                        });
                                        contact.phone = phoneDigits;
                                    }
                                    catch { }
                                }
                            }
                            else {
                                try {
                                    await prisma_1.default.contact.update({
                                        where: { id: contact.id },
                                        data: { isEmployee: true },
                                    });
                                }
                                catch { }
                            }
                            contact.isEmployee = true;
                            variables.telefone = phoneDigits;
                            config.next = config.next || 'node_ask_matricula';
                        }
                        else {
                            await prisma_1.default.conversation.update({
                                where: { id: conversation.id },
                                data: {
                                    currentNodeId: currentNode.id,
                                    flowVariables: JSON.stringify(variables),
                                },
                            });
                            const customErrMsg = config.invalidMessage ||
                                'â ï¸ *Número de telefone inválido.*\n\n' +
                                    'Por favor, informe seu número de telefone de contato com DDD (ex: *27 99999-9999*) ou digite *PULAR* para prosseguir:';
                            return {
                                replyMessage: customErrMsg,
                                handledByFlow: true,
                                source: 'FLOW',
                            };
                        }
                    }
                }
                if (config.variable === 'matricula') {
                    savedValue = cleanInput;
                    await prisma_1.default.contact.update({
                        where: { id: contact.id },
                        data: { matricula: savedValue, isEmployee: true },
                    });
                    contact.matricula = savedValue;
                    contact.isEmployee = true;
                    variables.matricula = savedValue;
                    if (!config.next) {
                        const pending = getNextPendingRegistrationField(contact, variables);
                        if (pending === 'setor')
                            config.next = 'node_f2_department';
                        else if (pending === 'unidade')
                            config.next = 'node_f2_unit';
                        else
                            config.next = 'node_f3_problem';
                    }
                }
                if (config.variable === 'setor' || config.variable === 'department') {
                    savedValue = cleanInput;
                    await prisma_1.default.contact.update({
                        where: { id: contact.id },
                        data: { department: savedValue, isEmployee: true },
                    });
                    contact.department = savedValue;
                    contact.isEmployee = true;
                    variables.setor = savedValue;
                    if (!config.next) {
                        const pending = getNextPendingRegistrationField(contact, variables);
                        if (pending === 'unidade')
                            config.next = 'node_f2_unit';
                        else
                            config.next = 'node_f3_problem';
                    }
                }
                if (config.variable === 'necessidade_externo' || currentNode.id === 'node_f1_external_need') {
                    savedValue = cleanInput;
                    variables.necessidade_externo = savedValue;
                    config.next = config.next || 'node_f1_select_attendant';
                }
                if (config.variable === 'problema') {
                    const cleanMsg = effectiveInput.trim();
                    const normMsg = (0, nlp_helper_1.normalizeText)(cleanMsg);
                    if ((0, tools_service_1.isProtheusAccessIssue)(cleanMsg)) {
                        const maintStatus = system_settings_service_1.systemSettingsService.getProtheusMaintenanceContext();
                        variables.problema = maintStatus.isMaintenanceWindow
                            ? `Manutenção Programada Protheus (${maintStatus.currentTimeStr})`
                            : `Instabilidade no Acesso ao Protheus Web (${maintStatus.currentTimeStr})`;
                        variables.diagnostico_acesso = maintStatus.isMaintenanceWindow
                            ? 'MANUTENCAO_PROGRAMADA_TERCA'
                            : 'INSTABILIDADE_CONEXAO';
                        await prisma_1.default.conversation.update({
                            where: { id: conversation.id },
                            data: {
                                status: maintStatus.isMaintenanceWindow ? 'AI_ACTIVE' : 'WAITING_USER',
                                currentNodeId: 'node_ask_problem',
                                flowVariables: JSON.stringify(variables),
                            },
                        });
                        const buttons = maintStatus.isMaintenanceWindow
                            ? [
                                { text: 'Entendido, vou aguardar', value: 'AGUARDAR_MANUTENCAO' },
                                { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                            ]
                            : [
                                { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                                { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                            ];
                        return {
                            replyMessage: maintStatus.message,
                            buttons,
                            buttonMode: 'interactive',
                            source: 'AI_KNOWLEDGE',
                            handledByFlow: true,
                        };
                    }
                    const isAskingHowToOpenTicket = normMsg.includes('como abrir chamado') ||
                        normMsg.includes('abrir chamado') ||
                        normMsg.includes('como faz para abrir chamado') ||
                        normMsg.includes('como criar chamado') ||
                        normMsg.includes('como abro chamado') ||
                        normMsg.includes('onde abrir chamado') ||
                        normMsg.includes('onde abre chamado') ||
                        normMsg.includes('nao sei abrir chamado') ||
                        normMsg.includes('nao sei como abrir chamado') ||
                        normMsg.includes('como abrir');
                    if (systemSettings.enableKnowledgeFallback) {
                        return { handledByFlow: false };
                    }
                }
                if (config.variable === 'numero_chamado') {
                    const cleanMsg = effectiveInput.trim();
                    const normMsg = (0, nlp_helper_1.normalizeText)(cleanMsg);
                    const isAskingHow = normMsg.includes('como abrir') ||
                        normMsg.includes('como faz') ||
                        normMsg.includes('como criar') ||
                        normMsg.includes('onde abre') ||
                        normMsg.includes('onde abrir') ||
                        normMsg.includes('nao sei') ||
                        normMsg.includes('nao abri') ||
                        normMsg.includes('nao tenho') ||
                        normMsg.includes('ainda nao') ||
                        normMsg.includes('onde clico') ||
                        normMsg.includes('ajuda');
                    if (isAskingHow) {
                        const result = await this.provideKnowledgeArticle('como abrir chamado no protheus', conversation, contact, variables, {
                            ticketWaitOnSuccess: true,
                            customPromptSuffix: 'Assim que você abrir o chamado, envie apenas o *número do chamado* aqui (ex: 12345):',
                        });
                        if (result)
                            return result;
                    }
                    const ticketMatch = cleanMsg.match(/\b([0-9]{4,8}|[0-9]{4,6}[A-Za-z0-9/-]*)\b/);
                    if (!ticketMatch) {
                        if ((0, tools_service_1.isProtheusAccessIssue)(cleanMsg)) {
                            const maintStatus = system_settings_service_1.systemSettingsService.getProtheusMaintenanceContext();
                            variables.problema = maintStatus.isMaintenanceWindow
                                ? `Manutenção Programada Protheus (${maintStatus.currentTimeStr})`
                                : `Instabilidade no Acesso ao Protheus Web (${maintStatus.currentTimeStr})`;
                            variables.diagnostico_acesso = maintStatus.isMaintenanceWindow
                                ? 'MANUTENCAO_PROGRAMADA_TERCA'
                                : 'INSTABILIDADE_CONEXAO';
                            await prisma_1.default.conversation.update({
                                where: { id: conversation.id },
                                data: {
                                    status: maintStatus.isMaintenanceWindow ? 'AI_ACTIVE' : 'WAITING_USER',
                                    flowVariables: JSON.stringify(variables),
                                },
                            });
                            const buttons = maintStatus.isMaintenanceWindow
                                ? [
                                    { text: 'Entendido, vou aguardar', value: 'AGUARDAR_MANUTENCAO' },
                                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                                ]
                                : [
                                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                                    { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                                ];
                            return {
                                replyMessage: maintStatus.message,
                                buttons,
                                buttonMode: 'interactive',
                                source: 'AI_KNOWLEDGE',
                                handledByFlow: true,
                            };
                        }
                        if (systemSettings.enableKnowledgeFallback) {
                            const result = await this.provideKnowledgeArticle(cleanMsg, conversation, contact, variables, {
                                ticketWaitOnSuccess: true,
                                customPromptSuffix: 'Se precisar de mais orientações ou assim que tiver gerado o chamado no Protheus, envie o *número do chamado* aqui para continuarmos:',
                            });
                            if (result)
                                return result;
                        }
                        return {
                            replyMessage: `â ï¸ Não consegui identificar um número de chamado válido na sua mensagem.\n\n` +
                                `Por favor, informe apenas o *número do chamado* gerado no Protheus (ex: 12345 ou 85771A).\n\n` +
                                `Se precisar de ajuda para abrir ou preferir atendimento humano, escolha abaixo:`,
                            buttons: [
                                { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                                { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                            ],
                            handledByFlow: true,
                        };
                    }
                    savedValue = ticketMatch[0].toUpperCase();
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: { ticketNumber: savedValue },
                    });
                }
                variables[config.variable] = savedValue;
                if (config.targetFlowId) {
                    const redirected = await this.resolveTargetFlow(config.targetFlowId, config.targetNodeId);
                    if (redirected) {
                        flow = redirected.flow;
                        currentNode = redirected.entryNode;
                        try {
                            config = JSON.parse(currentNode.configuration || '{}');
                        }
                        catch { }
                    }
                }
                else if (config.next) {
                    let nextNode = flow.nodes.find((n) => n.id === config.next);
                    if (nextNode) {
                        let nextConfig = {};
                        try {
                            nextConfig = JSON.parse(nextNode.configuration || '{}');
                        }
                        catch { }
                        if (systemSettings.autoDetectCollaborator &&
                            contact.isEmployee &&
                            (nextNode.id === 'node_collab_question' || nextConfig.variable === 'colaborador')) {
                            variables.colaborador = 'true';
                            const isComplete = isContactProfileComplete(contact, variables);
                            if (isComplete) {
                                const problemNode = flow.nodes.find((n) => n.id === 'node_ask_problem');
                                if (problemNode) {
                                    nextNode = problemNode;
                                    try {
                                        nextConfig = JSON.parse(problemNode.configuration || '{}');
                                    }
                                    catch { }
                                }
                            }
                            else {
                                const pendingField = getNextPendingRegistrationField(contact, variables);
                                const targetNodeId = pendingField === 'telefone'
                                    ? 'node_ask_phone'
                                    : pendingField === 'matricula'
                                        ? 'node_ask_matricula'
                                        : pendingField === 'setor'
                                            ? 'node_ask_department'
                                            : 'node_ask_unit';
                                const targetNode = flow.nodes.find((n) => n.id === targetNodeId);
                                if (targetNode) {
                                    nextNode = targetNode;
                                    try {
                                        nextConfig = JSON.parse(targetNode.configuration || '{}');
                                    }
                                    catch { }
                                }
                            }
                        }
                        currentNode = nextNode;
                        config = nextConfig;
                    }
                }
            }
            else if (currentNode.type === 'BUTTON') {
                const buttons = config.buttons || [];
                const cleanInput = effectiveInput.trim();
                const rawClean = userInput.trim();
                const normInput = (0, nlp_helper_1.normalizeText)(cleanInput);
                const isAudioInput = cleanInput === 'AUDIO_INPUT' ||
                    rawClean === 'AUDIO_INPUT' ||
                    cleanInput === '📌 Ãudio' ||
                    rawClean === '📌 Ãudio' ||
                    Boolean(isAudio);
                const isTicketQuestionNode = currentNode.id === 'node_ticket_question' ||
                    config.variable === 'chamado_aberto' ||
                    Boolean(config.question &&
                        (config.question.toLowerCase().includes('chamado') ||
                            config.question.toLowerCase().includes('protheus')));
                const isAskingHowToOpenTicket = normInput.includes('como abrir') ||
                    normInput.includes('como faz') ||
                    normInput.includes('como criar') ||
                    normInput.includes('como abro') ||
                    normInput.includes('onde abre') ||
                    normInput.includes('onde abrir') ||
                    normInput.includes('nao sei') ||
                    normInput.includes('nao sabia') ||
                    normInput.includes('nao abri') ||
                    normInput.includes('nao tenho') ||
                    normInput.includes('ainda nao') ||
                    normInput.includes('onde clico') ||
                    normInput.includes('ajuda') ||
                    normInput.includes('duvida') ||
                    normInput.includes('tutorial') ||
                    normInput.includes('video') ||
                    normInput.includes('vídeo');
                if (isTicketQuestionNode && (isAudioInput || isAskingHowToOpenTicket)) {
                    const result = await this.provideKnowledgeArticle('como abrir chamado no protheus', conversation, contact, variables, {
                        isAudio: isAudioInput,
                        ticketWaitOnSuccess: true,
                        customPromptSuffix: 'Assim que você concluir e registrar o chamado, envie o *número do chamado* gerado aqui (ex: 12345):',
                    });
                    if (result)
                        return result;
                }
                let matchedButton = undefined;
                if (config.variable === 'unidade' || currentNode.id === 'node_ask_unit') {
                    const detectedUnit = normalizeUnitInput(cleanInput) || normalizeUnitInput(rawClean);
                    if (detectedUnit) {
                        matchedButton = buttons.find((b) => b.value === detectedUnit) || {
                            text: detectedUnit,
                            value: detectedUnit,
                            next: 'node_ask_problem',
                        };
                    }
                }
                if (!matchedButton) {
                    matchedButton = buttons.find((b) => {
                        if (b.number !== undefined && b.number !== null) {
                            const btnNum = String(b.number).trim();
                            if (btnNum && (btnNum === cleanInput || btnNum === rawClean || btnNum === normInput)) {
                                return true;
                            }
                        }
                        return false;
                    });
                }
                if (!matchedButton) {
                    matchedButton = buttons.find((b) => {
                        const match = (b.text || '').match(/^(\d+)[\.\-\)\s]/);
                        if (match) {
                            const extracted = match[1];
                            if (extracted === cleanInput || extracted === rawClean || extracted === normInput) {
                                return true;
                            }
                        }
                        return false;
                    });
                }
                if (!matchedButton) {
                    if (cleanInput === '0' ||
                        rawClean === '0' ||
                        cleanInput === '99' ||
                        rawClean === '99' ||
                        normInput === 'voltar' ||
                        normInput === 'sair' ||
                        normInput === 'cancelar' ||
                        normInput.includes('prosseguir') ||
                        normInput.includes('dados completos') ||
                        normInput.includes('continuar')) {
                        matchedButton = buttons.find((b) => {
                            const val = (b.value || '').toUpperCase();
                            const txt = (0, nlp_helper_1.normalizeText)(b.text || '');
                            const num = b.number !== undefined && b.number !== null ? String(b.number).trim() : '';
                            return (num === '0' ||
                                num === '99' ||
                                num === cleanInput ||
                                val === '0' ||
                                val === '99' ||
                                val === 'VOLTAR' ||
                                val === 'SAIR' ||
                                val === 'CANCELAR' ||
                                txt.includes('voltar') ||
                                txt.includes('dados completos') ||
                                txt.includes('prosseguir') ||
                                txt.includes('cancelar') ||
                                txt.includes('sair'));
                        });
                    }
                }
                if (!matchedButton) {
                    matchedButton = buttons.find((b, idx) => {
                        const txt = (0, nlp_helper_1.normalizeText)(b.text || '');
                        if (txt === normInput)
                            return true;
                        if (b.value && (b.value.toUpperCase() === cleanInput.toUpperCase() || b.value.toUpperCase() === rawClean.toUpperCase()))
                            return true;
                        const strPos = String(idx + 1);
                        if (cleanInput === strPos || rawClean === strPos)
                            return true;
                        if (normInput.length >= 4 && (txt.includes(normInput) || normInput.includes(txt)))
                            return true;
                        return false;
                    });
                }
                if (!matchedButton) {
                    if ((0, nlp_helper_1.isAffirmative)(cleanInput) || (0, nlp_helper_1.isAffirmative)(rawClean)) {
                        matchedButton = buttons.find((b) => b.value === 'true' || (0, nlp_helper_1.normalizeText)(b.text).includes('sim') || b.value === 'CONFIRMED_OK');
                    }
                    else if ((0, nlp_helper_1.isNegative)(cleanInput) || (0, nlp_helper_1.isNegative)(rawClean)) {
                        matchedButton = buttons.find((b) => b.value === 'false' || (0, nlp_helper_1.normalizeText)(b.text).includes('nao') || b.value === 'NEED_UPDATE');
                    }
                }
                if (currentNode.id === 'node_f1_select_attendant' || config.variable === 'atendente_escolhido') {
                    const activeAttendants = await prisma_1.default.user.findMany({
                        where: { active: true },
                        orderBy: { name: 'asc' },
                    });
                    let chosenAttendant = null;
                    if (cleanInput.startsWith('ATT_')) {
                        const attId = cleanInput.replace('ATT_', '');
                        chosenAttendant = activeAttendants.find((u) => u.id === attId || u.name.toUpperCase() === attId.toUpperCase());
                    }
                    else {
                        const numIdx = parseInt(cleanInput, 10);
                        if (!isNaN(numIdx) && numIdx >= 1 && numIdx <= activeAttendants.length) {
                            chosenAttendant = activeAttendants[numIdx - 1];
                        }
                        else {
                            chosenAttendant = activeAttendants.find((u) => (0, nlp_helper_1.normalizeText)(u.name) === normInput ||
                                normInput.includes((0, nlp_helper_1.normalizeText)(u.name)) ||
                                (0, nlp_helper_1.normalizeText)(u.name).includes(normInput));
                        }
                    }
                    if (!chosenAttendant && activeAttendants.length > 0) {
                        chosenAttendant = activeAttendants[0];
                    }
                    if (chosenAttendant) {
                        variables.atendente_escolhido = chosenAttendant.name;
                        variables.atendente_nome = chosenAttendant.name;
                        variables.atendente_departamento = chosenAttendant.department || 'TI / Suporte';
                        variables.atendente_telefone = chosenAttendant.phone && chosenAttendant.phone.length >= 8 ? chosenAttendant.phone : '27996985470';
                        await prisma_1.default.conversation.update({
                            where: { id: conversation.id },
                            data: {
                                assignedUserId: chosenAttendant.id,
                                status: 'EXTERNAL',
                                mode: 'MANUAL',
                            },
                        });
                        await tools_service_1.toolsService.createNotification({
                            recipientName: chosenAttendant.name,
                            title: '📌 Novo Atendimento Externo Transferido',
                            content: `Contato externo ${contact.name || contact.phone} foi transferido para você. Necessidade informada: ${variables.necessidade_externo || 'Atendimento Geral'}`,
                            conversationId: conversation.id,
                        });
                        const externalTransferNode = flow.nodes.find((n) => n.id === 'node_f1_external');
                        if (externalTransferNode) {
                            currentNode = externalTransferNode;
                            try {
                                config = JSON.parse(externalTransferNode.configuration || '{}');
                            }
                            catch { }
                            config.contactCard = {
                                name: chosenAttendant.name,
                                phone: variables.atendente_telefone,
                                organization: 'Central de Atendimento',
                                role: variables.atendente_departamento,
                            };
                        }
                        matchedButton = {
                            text: chosenAttendant.name,
                            value: chosenAttendant.name,
                            next: 'node_f1_external',
                        };
                    }
                }
                const isConfirmDataNode = currentNode.id === 'node_flow_triagem_confirm_data' ||
                    currentNode.id === 'node_f1_confirm_data' ||
                    currentNode.name?.toLowerCase().includes('confirmação de dados') ||
                    Boolean(config.question && config.question.toLowerCase().includes('seus dados estão corretos'));
                if (isConfirmDataNode && !matchedButton) {
                    const norm = (0, nlp_helper_1.normalizeText)(cleanInput);
                    const wantsToUpdate = norm.includes('atualizar') ||
                        norm.includes('mudar') ||
                        norm.includes('alterar') ||
                        norm.includes('corrigir') ||
                        norm.includes('trocar') ||
                        norm.includes('incorreto') ||
                        norm.includes('errado') ||
                        cleanInput === '2';
                    const isAffirmativeReply = (0, nlp_helper_1.isAffirmative)(cleanInput) ||
                        (0, nlp_helper_1.isAffirmative)(rawClean) ||
                        norm.includes('correto') ||
                        norm.includes('certo') ||
                        norm.includes('estao corretos') ||
                        norm.includes('esta correto') ||
                        norm.includes('tudo certo') ||
                        norm.includes('ok') ||
                        cleanInput === '1';
                    if (wantsToUpdate) {
                        matchedButton = buttons.find((b) => b.value === 'NEED_UPDATE' || b.value === 'ATUALIZAR_DADOS' || (0, nlp_helper_1.normalizeText)(b.text).includes('atualizar')) || {
                            text: 'Atualizar Dados',
                            value: 'ATUALIZAR_DADOS',
                            targetFlowId: 'flow_atualizacao_cadastral',
                        };
                    }
                    else if (isAffirmativeReply) {
                        variables.dados_confirmados_sessao = true;
                        variables.cadastro_completo = isContactProfileComplete(contact, variables);
                        variables.telefone_validado = true;
                        variables.acesso_privado_aprovado = isPrivateKnowledgeApproved(contact, variables);
                        const nextDemandId = config.buttons?.find((b) => b.value === 'SIM' || b.value === 'CONFIRMED_OK')?.next ||
                            'node_flow_triagem_demand';
                        matchedButton = buttons.find((b) => b.value === 'CONFIRMED_OK' || b.value === 'SIM' || (0, nlp_helper_1.normalizeText)(b.text).includes('sim') || (0, nlp_helper_1.normalizeText)(b.text).includes('correto')) || {
                            text: 'Sim, estão corretos',
                            value: 'SIM',
                            next: nextDemandId,
                        };
                    }
                    else if (flowSmartParams &&
                        flowSmartParams.enabled === true &&
                        flowSmartParams.directProblemCapture !== false &&
                        cleanInput.length >= 2) {
                        variables.dados_confirmados_sessao = true;
                        variables.cadastro_completo = isContactProfileComplete(contact, variables);
                        variables.telefone_validado = true;
                        variables.acesso_privado_aprovado = isPrivateKnowledgeApproved(contact, variables);
                        variables.problema = cleanInput;
                        const nextDemandNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_demand') ||
                            flow.nodes.find((n) => n.id === 'node_flow_triagem_has_ticket');
                        if (nextDemandNode) {
                            currentNode = nextDemandNode;
                            try {
                                config = JSON.parse(nextDemandNode.configuration || '{}');
                            }
                            catch { }
                            variables._transitionPrefix = `Entendido, ${variables.nome || ''}! Registrei seu relato: "${cleanInput}".\n\n`;
                            matchedButton = { text: 'Demanda Informada', value: cleanInput };
                        }
                    }
                }
                if (isConfirmDataNode && matchedButton) {
                    if (matchedButton.value === 'SIM' ||
                        matchedButton.value === 'CONFIRMED_OK' ||
                        (0, nlp_helper_1.normalizeText)(matchedButton.text).includes('sim') ||
                        (0, nlp_helper_1.normalizeText)(matchedButton.text).includes('correto') ||
                        (0, nlp_helper_1.normalizeText)(matchedButton.text).includes('continuar')) {
                        variables.dados_confirmados_sessao = true;
                        variables.cadastro_completo = isContactProfileComplete(contact, variables);
                        variables.telefone_validado = true;
                        variables.acesso_privado_aprovado = isPrivateKnowledgeApproved(contact, variables);
                        if (!matchedButton.next) {
                            matchedButton.next = 'node_flow_triagem_demand';
                        }
                    }
                    else if (matchedButton.value === 'ATUALIZAR_DADOS' ||
                        matchedButton.value === 'NEED_UPDATE' ||
                        (0, nlp_helper_1.normalizeText)(matchedButton.text).includes('atualizar') ||
                        (0, nlp_helper_1.normalizeText)(matchedButton.text).includes('completar')) {
                        matchedButton.targetFlowId = 'flow_atualizacao_cadastral';
                        delete matchedButton.next;
                    }
                }
                if (matchedButton) {
                    if (config.variable) {
                        variables[config.variable] = matchedButton.value;
                        if (config.variable === 'colaborador' || currentNode.id.includes('collab')) {
                            const isEmp = matchedButton.value === 'SIM' ||
                                matchedButton.value === 'true' ||
                                (0, nlp_helper_1.normalizeText)(matchedButton.text).includes('sim');
                            await prisma_1.default.contact.update({
                                where: { id: contact.id },
                                data: {
                                    isEmployee: isEmp,
                                    department: isEmp ? (contact.department || undefined) : 'Externo',
                                },
                            });
                            contact.isEmployee = isEmp;
                            if (!isEmp)
                                contact.department = 'Externo';
                            variables.colaborador = isEmp ? 'true' : 'false';
                            if (isEmp) {
                                const confirmNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_confirm_data' || n.id === 'node_f1_confirm_data');
                                const hasRegistration = Boolean(contact.matricula && contact.matricula.trim().length > 0) ||
                                    isContactProfileComplete(contact, variables);
                                if (confirmNode && hasRegistration) {
                                    matchedButton.next = confirmNode.id;
                                    delete matchedButton.targetFlowId;
                                }
                                else {
                                    matchedButton.targetFlowId = 'flow_criacao_usuario';
                                    delete matchedButton.next;
                                }
                            }
                            else {
                                const extNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_external' || n.id === 'node_f1_external_need');
                                matchedButton.next = extNode ? extNode.id : 'node_flow_triagem_external';
                                delete matchedButton.targetFlowId;
                            }
                        }
                        else if (config.variable === 'unidade' || currentNode.id.includes('unit')) {
                            const detectedUnit = normalizeUnitInput(matchedButton.value) || matchedButton.value;
                            await prisma_1.default.contact.update({
                                where: { id: contact.id },
                                data: { unit: detectedUnit, isEmployee: true },
                            });
                            contact.unit = detectedUnit;
                            contact.isEmployee = true;
                            variables.unidade = detectedUnit;
                            if (isContactProfileComplete(contact, variables)) {
                                variables.dados_confirmados_sessao = true;
                                variables.cadastro_completo = true;
                                variables.colaborador = 'true';
                            }
                            if (!matchedButton.next) {
                                matchedButton.next = 'node_flow_criacao_usuario_finish';
                            }
                        }
                    }
                    const effectiveTargetFlowId = matchedButton.targetFlowId || (!matchedButton.next ? config.targetFlowId : null);
                    const effectiveTargetNodeId = matchedButton.targetNodeId || (!matchedButton.next ? config.targetNodeId : null);
                    if (effectiveTargetFlowId) {
                        const redirected = await this.resolveTargetFlow(effectiveTargetFlowId, effectiveTargetNodeId);
                        if (redirected) {
                            const isRedirectingToEval = redirected.flow.id === (sysSettings.evaluationFlowId || 'flow_avaliacao_atendimento');
                            await prisma_1.default.conversation.update({
                                where: { id: conversation.id },
                                data: {
                                    currentFlowId: redirected.flow.id,
                                    currentNodeId: redirected.entryNode.id,
                                    flowVariables: JSON.stringify(variables),
                                    ...(isRedirectingToEval
                                        ? {
                                            status: 'AI_ACTIVE',
                                            mode: 'AI_AUTOMATIC',
                                            satisfactionSurveyStatus: 'PENDING_RATING',
                                        }
                                        : {}),
                                },
                            });
                            return this.processInput({
                                conversation: {
                                    ...conversation,
                                    currentFlowId: redirected.flow.id,
                                    currentNodeId: redirected.entryNode.id,
                                    flowVariables: JSON.stringify(variables),
                                    ...(isRedirectingToEval
                                        ? {
                                            status: 'AI_ACTIVE',
                                            mode: 'AI_AUTOMATIC',
                                            satisfactionSurveyStatus: 'PENDING_RATING',
                                        }
                                        : {}),
                                },
                                contact,
                                userInput: '__START_FLOW__',
                            });
                        }
                    }
                    else if (matchedButton.action === 'FINALIZAR_CHAT' ||
                        matchedButton.action === 'LEVAR_PARA_FLUXO' ||
                        matchedButton.action === 'FLOW_EVALUATION' ||
                        matchedButton.value === 'FINALIZAR_CHAT' ||
                        matchedButton.value === 'LEVAR_PARA_FLUXO' ||
                        matchedButton.value === 'FLOW_EVALUATION') {
                        const settings = system_settings_service_1.systemSettingsService.getSettings();
                        if (settings.csatEnabled && settings.evaluationFlowId) {
                            const evalFlow = await prisma_1.default.flow.findUnique({ where: { id: settings.evaluationFlowId } });
                            if (evalFlow && evalFlow.active) {
                                await prisma_1.default.conversation.update({
                                    where: { id: conversation.id },
                                    data: {
                                        status: 'AI_ACTIVE',
                                        mode: 'AI_AUTOMATIC',
                                        currentFlowId: settings.evaluationFlowId,
                                        currentNodeId: null,
                                        flowVariables: JSON.stringify({ ...variables, _pendingFinalize: true }),
                                        satisfactionSurveyStatus: 'PENDING_RATING',
                                        lastMessageAt: new Date(),
                                    },
                                });
                                return this.processInput({
                                    conversation: {
                                        ...conversation,
                                        status: 'AI_ACTIVE',
                                        mode: 'AI_AUTOMATIC',
                                        currentFlowId: settings.evaluationFlowId,
                                        currentNodeId: null,
                                        flowVariables: JSON.stringify({ ...variables, _pendingFinalize: true }),
                                        satisfactionSurveyStatus: 'PENDING_RATING',
                                    },
                                    contact,
                                    userInput: '__START_FLOW__',
                                });
                            }
                        }
                        await conversations_service_1.conversationsService.finalizeConversation(conversation.id, 'Atendimento finalizado pelo colaborador via botão do fluxo', 'Colaborador (Encerramento)');
                        return {
                            handledByFlow: true,
                            source: 'FLOW',
                            replyMessage: '',
                        };
                    }
                    else if (matchedButton.action === 'LISTAR_PROCEDIMENTOS' ||
                        matchedButton.value === 'LISTAR_PROCEDIMENTOS' ||
                        matchedButton.value === 'VER_BASE' ||
                        matchedButton.value === 'BASE_CONHECIMENTO') {
                        return this.listKnowledgeProcedures(conversation, contact, variables);
                    }
                    else if (matchedButton.value === 'DESCREVER_PROBLEMA') {
                        await prisma_1.default.conversation.update({
                            where: { id: conversation.id },
                            data: { currentFlowId: null, currentNodeId: null, status: 'AI_ACTIVE' },
                        });
                        return {
                            handledByFlow: true,
                            source: 'FLOW',
                            replyMessage: '📝 *Descrever Problema ou Demanda*\n\nPor favor, digite aqui a sua dúvida, problema ou solicitação técnica (Ex: Protheus, Impressora, Wi-Fi, Senha):',
                            buttons: [
                                { text: 'Ver base de conhecimento disponível', value: 'VER_BASE' },
                                { text: 'Preciso falar com um atendente urgentemente', value: 'FALAR_HUMANO' },
                            ],
                            buttonMode: 'interactive',
                        };
                    }
                    else if (matchedButton.value === 'FALAR_HUMANO' ||
                        matchedButton.value === 'FALAREM_HUMANO' ||
                        (matchedButton.value || '').toUpperCase().includes('HUMANO') ||
                        (matchedButton.value || '').toUpperCase().includes('ATENDENTE')) {
                        if (!system_settings_service_1.systemSettingsService.isWithinBusinessHours()) {
                            const offHoursNotice = system_settings_service_1.systemSettingsService.formatOffHoursNotice(sysSettings.businessHoursMessage);
                            const offHoursButtons = [
                                { text: '🚨 Plantão TI (Emergência)', value: 'PLANTAO_TI' },
                                { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                            ];
                            return {
                                handledByFlow: true,
                                source: 'FLOW',
                                replyMessage: offHoursNotice,
                                buttons: offHoursButtons,
                                buttonMode: 'interactive',
                            };
                        }
                        await prisma_1.default.conversation.update({
                            where: { id: conversation.id },
                            data: { status: 'WAITING_HUMAN', mode: 'MANUAL' },
                        });
                        return {
                            handledByFlow: true,
                            source: 'FLOW',
                            newStatus: 'WAITING_HUMAN',
                            replyMessage: 'Entendido. Estou transferindo seu atendimento para a nossa equipe. Aguarde um momento que logo um analista falará com você.',
                        };
                    }
                    else if (matchedButton.value === 'ENTENDIDO_PLANTAO' ||
                        (matchedButton.value || '').toUpperCase().includes('ENTENDIDO')) {
                        await prisma_1.default.conversation.update({
                            where: { id: conversation.id },
                            data: { currentFlowId: null, currentNodeId: null, status: 'AI_ACTIVE' },
                        });
                        return {
                            replyMessage: '🤝 *Agradecemos a compreensão!*\n\n' +
                                'Sua mensagem foi registrada em nosso sistema. Se ocorrer qualquer emergência crítica na fábrica ou na operação, você pode ligar diretamente para o plantonista no telefone informado.\n\n' +
                                'Tenha um excelente descanso!',
                            handledByFlow: true,
                            source: 'FLOW',
                        };
                    }
                    else if (matchedButton.targetFlowId) {
                        const redirected = await this.resolveTargetFlow(matchedButton.targetFlowId, matchedButton.targetNodeId);
                        if (redirected) {
                            flow = redirected.flow;
                            currentNode = redirected.entryNode;
                            try {
                                config = JSON.parse(currentNode.configuration || '{}');
                            }
                            catch { }
                        }
                    }
                    else if (matchedButton.next) {
                        const nextNode = flow.nodes.find((n) => n.id === matchedButton.next || (matchedButton.next === 'node_ask_phone' && n.id.startsWith('node_ask_phone')));
                        if (nextNode) {
                            currentNode = nextNode;
                            try {
                                config = JSON.parse(currentNode.configuration || '{}');
                            }
                            catch { }
                        }
                    }
                }
                else {
                    if (isAudioInput) {
                        const formattedQuestion = this.interpolate(config.question, variables);
                        return {
                            replyMessage: `📌 *Recebi seu áudio!*\n\n` +
                                `O atendente responsável já pode ouvi-lo pelo painel de controle.\n\n` +
                                `Enquanto ele analisa sua mensagem, por favor confirme uma das opções abaixo para darmos andamento imediato:\n\n${formattedQuestion}`,
                            buttons: buttons.map((b) => ({ text: b.text, value: b.value })),
                            buttonMode: config.buttonMode || 'interactive',
                            source: 'FLOW',
                            handledByFlow: true,
                        };
                    }
                    if (systemSettings.enableKnowledgeFallback) {
                        return { handledByFlow: false };
                    }
                    const formattedQuestion = this.interpolate(config.question, variables);
                    return {
                        replyMessage: `Por favor, selecione uma das opções:\n\n${formattedQuestion}`,
                        buttons: buttons.map((b) => ({ text: b.text, value: b.value })),
                        buttonMode: config.buttonMode || 'interactive',
                        source: 'FLOW',
                        handledByFlow: true,
                    };
                }
            }
        }
        let conditionHops = 0;
        while (currentNode && currentNode.type === 'CONDITION' && conditionHops < 5) {
            conditionHops++;
            let targetNodeId = null;
            const varName = config.variable;
            const operator = (config.operator || 'equals').toLowerCase();
            const expectedValue = config.value !== undefined ? String(config.value).trim().toLowerCase() : '';
            const actualRaw = varName ? variables[varName] : undefined;
            const actualValue = actualRaw !== undefined && actualRaw !== null ? String(actualRaw).trim().toLowerCase() : '';
            
            let isMatch = false;
            if (operator === 'equals' || operator === '==') {
                isMatch = actualValue === expectedValue;
            } else if (operator === 'not_equals' || operator === '!=') {
                isMatch = actualValue !== expectedValue;
            } else if (operator === 'contains') {
                isMatch = actualValue.includes(expectedValue);
            } else if (operator === 'exists' || operator === 'is_not_empty') {
                isMatch = Boolean(actualRaw && String(actualRaw).trim() !== '' && String(actualRaw).trim() !== 'Não informada');
            } else if (operator === 'greater_than' || operator === '>') {
                isMatch = Number(actualValue) > Number(expectedValue);
            } else if (operator === 'less_than' || operator === '<') {
                isMatch = Number(actualValue) < Number(expectedValue);
            }
            
            if (isMatch) {
                targetNodeId = config.next || config.trueNodeId || config.nextTrue;
            } else {
                targetNodeId = config.falseNext || config.nextFalse || config.defaultNext || config.fallbackNext;
            }

            if (Array.isArray(config.conditions) && config.conditions.length > 0) {
                for (const cond of config.conditions) {
                    const cVar = cond.variable;
                    const cOp = (cond.operator || 'equals').toLowerCase();
                    const cExp = cond.value !== undefined ? String(cond.value).trim().toLowerCase() : '';
                    const cAct = cVar && variables[cVar] !== undefined ? String(variables[cVar]).trim().toLowerCase() : '';
                    let condMatch = false;
                    if (cOp === 'equals' || cOp === '==') condMatch = cAct === cExp;
                    else if (cOp === 'not_equals' || cOp === '!=') condMatch = cAct !== cExp;
                    else if (cOp === 'contains') condMatch = cAct.includes(cExp);
                    else if (cOp === 'exists') condMatch = Boolean(variables[cVar] && String(variables[cVar]).trim() !== '');
                    if (condMatch) {
                        targetNodeId = cond.next;
                        break;
                    }
                }
                if (!targetNodeId && config.defaultNext) {
                    targetNodeId = config.defaultNext;
                }
            }

            if (targetNodeId) {
                const nextNode = flow.nodes.find((n) => n.id === targetNodeId) || await prisma_1.default.flowNode.findUnique({ where: { id: targetNodeId } });
                if (nextNode) {
                    currentNode = nextNode;
                    try {
                        config = JSON.parse(currentNode.configuration || '{}');
                    } catch {}
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: { currentNodeId: currentNode.id }
                    });
                } else {
                    break;
                }
            } else {
                break;
            }
        }
        if (currentNode.type === 'REDIRECT_FLOW') {
            const targetFlowId = config.targetFlowId;
            let transitionNotice = '';
            if (config.message) {
                transitionNotice = this.interpolate(config.message, variables) + '\n\n';
            }
            if (targetFlowId) {
                const redirected = await this.resolveTargetFlow(targetFlowId, config.targetNodeId);
                if (redirected) {
                    flow = redirected.flow;
                    currentNode = redirected.entryNode;
                    try {
                        config = JSON.parse(currentNode.configuration || '{}');
                    }
                    catch { }
                    await prisma_1.default.conversation.update({
                        where: { id: conversation.id },
                        data: { currentFlowId: flow.id, currentNodeId: currentNode.id },
                    });
                    if (transitionNotice) {
                        variables._transitionPrefix = transitionNotice;
                    }
                }
            }
        }
        let replyText = variables._transitionPrefix || '';
        delete variables._transitionPrefix;
        let prefixMessage = undefined;
        let replyButtons = undefined;
        let replyButtonMode = undefined;
        let newStatus = undefined;
        let initialContactCards = [];
        if (Array.isArray(config.contactCards) && config.contactCards.length > 0) {
            initialContactCards = config.contactCards.filter((c) => c && c.phone);
        }
        else if (config.contactCard && config.contactCard.phone) {
            initialContactCards = [config.contactCard];
        }
        let initialMediaUrl = config.mediaUrl;
        let initialMediaType = config.mediaType;
        let initialMediaName = config.mediaName;
        if (currentNode.type === 'MESSAGE' || currentNode.type === 'ATTACHMENT') {
            replyText += this.interpolate(config.message, variables);
            if (config.targetStatus)
                newStatus = config.targetStatus;
            if (config.targetFlowId) {
                const redirected = await this.resolveTargetFlow(config.targetFlowId, config.targetNodeId);
                if (redirected) {
                    flow = redirected.flow;
                    currentNode = redirected.entryNode;
                    try {
                        config = JSON.parse(currentNode.configuration || '{}');
                    }
                    catch { }
                    if (currentNode.type === 'QUESTION') {
                        replyText += `\n\n${this.interpolate(config.question, variables)}`;
                    }
                    else if (currentNode.type === 'BUTTON') {
                        replyText += `\n\n${this.interpolate(config.question, variables)}`;
                        replyButtons = config.buttons;
                        replyButtonMode = config.buttonMode || 'interactive';
                    }
                    else if (currentNode.type === 'MESSAGE' || currentNode.type === 'ATTACHMENT') {
                        replyText += `\n\n${this.interpolate(config.message, variables)}`;
                        if (config.targetStatus)
                            newStatus = config.targetStatus;
                    }
                }
            }
            else if (config.next) {
                let nextNode = flow.nodes.find((n) => n.id === config.next);
                if (nextNode && (nextNode.type === 'QUESTION' || nextNode.type === 'BUTTON')) {
                    let nextConfig = {};
                    try {
                        nextConfig = JSON.parse(nextNode.configuration || '{}');
                    }
                    catch { }
                    if (nextNode.type === 'BUTTON' &&
                        (nextConfig.variable === 'colaborador' || nextNode.id.includes('collab')) &&
                        contact.isEmployee) {
                        const confirmNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_confirm_data' || n.id === 'node_f1_confirm_data');
                        if (confirmNode) {
                            currentNode = confirmNode;
                            const formatted = formatCollaboratorConfirmation(contact, variables);
                            replyText = formatted.question;
                            replyButtons = formatted.buttons;
                            replyButtonMode = 'interactive';
                        }
                    }
                    else if (nextNode.type === 'QUESTION' && nextConfig.variable === 'nome' && hasKnownName) {
                        const baseGreeting = config.message || config.question;
                        if (baseGreeting) {
                            replyText = this.interpolate(baseGreeting, variables);
                        }
                        else {
                            replyText = `Olá, ${variables.nome}! Sou a assistente virtual de TI e estou aqui para ajudar.`;
                        }
                        const afterNameNodeId = nextConfig.next;
                        let afterNameNode = afterNameNodeId ? flow.nodes.find((n) => n.id === afterNameNodeId) : null;
                        if (afterNameNode) {
                            let afterConfig = {};
                            try {
                                afterConfig = JSON.parse(afterNameNode.configuration || '{}');
                            }
                            catch { }
                            if (afterNameNode.type === 'BUTTON' &&
                                (afterConfig.variable === 'colaborador' || afterNameNode.id.includes('collab'))) {
                                if (contact.isEmployee) {
                                    replyText = '';
                                    variables.colaborador = 'true';
                                    const isComplete = isContactProfileComplete(contact, variables);
                                    if (isComplete || variables.dados_confirmados_sessao === true || variables.dados_confirmados_sessao === 'true') {
                                        const problemNode = flow.nodes.find((n) => n.id === 'node_ask_problem' || n.id === 'node_flow_triagem_demand');
                                        if (problemNode) {
                                            currentNode = problemNode;
                                            let problemConfig = {};
                                            try {
                                                problemConfig = JSON.parse(problemNode.configuration || '{}');
                                            }
                                            catch { }
                                            replyText += `\n\n${this.interpolate(problemConfig.question, variables)}`;
                                        }
                                        else {
                                            currentNode = afterNameNode;
                                            replyText += `\n\n${this.interpolate(afterConfig.question, variables)}`;
                                            replyButtons = afterConfig.buttons;
                                            replyButtonMode = afterConfig.buttonMode || 'interactive';
                                        }
                                    }
                                    else {
                                        const confirmNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_confirm_data' || n.id === 'node_f1_confirm_data');
                                        if (confirmNode) {
                                            currentNode = confirmNode;
                                            const formatted = formatCollaboratorConfirmation(contact, variables);
                                            replyText += `\n\n${formatted.question}`;
                                            replyButtons = formatted.buttons;
                                            replyButtonMode = 'interactive';
                                        }
                                        else {
                                            const problemNode = flow.nodes.find((n) => n.id === 'node_ask_problem' || n.id === 'node_flow_triagem_demand');
                                            if (problemNode) {
                                                currentNode = problemNode;
                                                let problemConfig = {};
                                                try {
                                                    problemConfig = JSON.parse(problemNode.configuration || '{}');
                                                }
                                                catch { }
                                                replyText += `\n\n${this.interpolate(problemConfig.question, variables)}`;
                                            }
                                        }
                                    }
                                }
                                else {
                                    currentNode = afterNameNode;
                                    replyText += `\n\n${this.interpolate(afterConfig.question, variables)}`;
                                    replyButtons = afterConfig.buttons;
                                    replyButtonMode = afterConfig.buttonMode || 'interactive';
                                }
                            }
                            else {
                                currentNode = afterNameNode;
                                if (afterNameNode.type === 'QUESTION') {
                                    replyText += `\n\n${this.interpolate(afterConfig.question, variables)}`;
                                }
                                else if (afterNameNode.type === 'BUTTON') {
                                    replyText += `\n\n${this.interpolate(afterConfig.question, variables)}`;
                                    replyButtons = afterConfig.buttons;
                                    replyButtonMode = afterConfig.buttonMode || 'interactive';
                                }
                            }
                        }
                    }
                    else {
                        currentNode = nextNode;
                        try {
                            config = JSON.parse(currentNode.configuration || '{}');
                        }
                        catch { }
                        if (currentNode.type === 'QUESTION') {
                            replyText += `\n\n${this.interpolate(config.question, variables)}`;
                        }
                        else if (currentNode.type === 'BUTTON') {
                            if (currentNode.id === 'node_flow_triagem_confirm_data' ||
                                currentNode.id === 'node_f1_confirm_data' ||
                                currentNode.name?.toLowerCase().includes('confirmação de dados')) {
                                const formatted = formatCollaboratorConfirmation(contact, variables);
                                replyText = (replyText ? replyText + '\n\n' : '') + formatted.question;
                                replyButtons = formatted.buttons;
                                replyButtonMode = 'interactive';
                            }
                            else if ((currentNode.id === 'node_flow_triagem_collab_question' || config.variable === 'colaborador') &&
                                contact.isEmployee) {
                                const confirmNode = flow.nodes.find((n) => n.id === 'node_flow_triagem_confirm_data' || n.id === 'node_f1_confirm_data');
                                if (confirmNode) {
                                    currentNode = confirmNode;
                                    const formatted = formatCollaboratorConfirmation(contact, variables);
                                    replyText = (replyText ? replyText + '\n\n' : '') + formatted.question;
                                    replyButtons = formatted.buttons;
                                    replyButtonMode = 'interactive';
                                }
                                else {
                                    replyText += `\n\n${this.interpolate(config.question, variables)}`;
                                    replyButtons = config.buttons;
                                    replyButtonMode = config.buttonMode || 'interactive';
                                }
                            }
                            else {
                                replyText += `\n\n${this.interpolate(config.question, variables)}`;
                                replyButtons = config.buttons;
                                replyButtonMode = config.buttonMode || 'interactive';
                            }
                        }
                    }
                }
            }
        }
        else if (currentNode.type === 'QUESTION') {
            if (currentNode.id === 'node_flow_triagem_demand') {
                const colabName = (variables.nomeCompleto || variables.nome || 'Colaborador').trim();
                const firstName = colabName.split(' ')[0];
                replyText = `Olá, ${firstName}! Como posso te ajudar hoje? Escolha uma das opções abaixo:`;
                replyButtons = (Array.isArray(config.buttons) && config.buttons.length > 0)
                    ? config.buttons
                    : [
                        { text: 'Ver base de conhecimento disponível', value: 'VER_BASE' },
                        { text: 'Descrever problema', value: 'DESCREVER_PROBLEMA' },
                        { text: 'Preciso falar com um atendente urgentemente', value: 'FALAR_HUMANO' },
                    ];
                replyButtonMode = 'interactive';
            }
            else {
                replyText += this.interpolate(config.question, variables);
                if (Array.isArray(config.buttons) && config.buttons.length > 0) {
                    replyButtons = config.buttons;
                    replyButtonMode = config.buttonMode || 'interactive';
                }
            }
        }
        else if (currentNode.type === 'BUTTON') {
            if (currentNode.id === 'node_flow_triagem_confirm_data' ||
                currentNode.id === 'node_f1_confirm_data' ||
                currentNode.name?.toLowerCase().includes('confirmação de dados')) {
                const formatted = formatCollaboratorConfirmation(contact, variables, config.question);
                replyText += formatted.question;
                replyButtons = (Array.isArray(config.buttons) && config.buttons.length > 0) ? config.buttons : formatted.buttons;
                replyButtonMode = config.buttonMode || 'interactive';
            }
            else if (currentNode.id === 'node_flow_criacao_usuario_finish') {
                const colabName = (variables.nomeCompleto || variables.nome || 'Colaborador').trim();
                const firstName = colabName.split(' ')[0];
                prefixMessage = `✅ *Cadastro concluído com sucesso, ${firstName}!*

Seus dados foram registrados com sucesso no sistema da Central WhatsApp AI.`;
                replyText = `Como podemos te ajudar hoje? Escolha uma das opções abaixo:`;
                replyButtons = (Array.isArray(config.buttons) && config.buttons.length > 0)
                    ? config.buttons
                    : [
                        { text: 'Ver base de conhecimento disponível', value: 'VER_BASE' },
                        { text: 'Descrever problema', value: 'DESCREVER_PROBLEMA' },
                        { text: 'Preciso falar com um atendente urgentemente', value: 'FALAR_HUMANO' },
                    ];
                replyButtonMode = 'interactive';
            }
            else if (currentNode.id === 'node_flow_triagem_demand') {
                const colabName = (variables.nomeCompleto || variables.nome || 'Colaborador').trim();
                const firstName = colabName.split(' ')[0];
                replyText = `Olá, ${firstName}! Como posso te ajudar hoje? Escolha uma das opções abaixo:`;
                replyButtons = (Array.isArray(config.buttons) && config.buttons.length > 0)
                    ? config.buttons
                    : [
                        { text: 'Ver base de conhecimento disponível', value: 'VER_BASE' },
                        { text: 'Descrever problema', value: 'DESCREVER_PROBLEMA' },
                        { text: 'Preciso falar com um atendente urgentemente', value: 'FALAR_HUMANO' },
                    ];
                replyButtonMode = 'interactive';
            }
            else {
                replyText += this.interpolate(config.question, variables);
                if (currentNode.id === 'node_f1_select_attendant') {
                    const activeAttendants = await prisma_1.default.user.findMany({
                        where: { active: true },
                        orderBy: { name: 'asc' },
                    });
                    if (activeAttendants.length > 0) {
                        replyButtons = activeAttendants.map((att, idx) => ({
                            text: `${idx + 1}. ${att.name}${att.department ? ' - ' + att.department : ''}`,
                            value: `ATT_${att.id}`,
                        }));
                    }
                    else {
                        replyButtons = config.buttons;
                    }
                }
                else {
                    replyButtons = config.buttons;
                }
                replyButtonMode = config.buttonMode || 'interactive';
            }
        }
        else if (currentNode.type === 'TRANSFER') {
            replyText += this.interpolate(config.message, variables);
            newStatus = config.targetStatus || 'EXTERNAL';
            await tools_service_1.toolsService.createNotification({
                recipientName: config.targetUser || 'Luis Fernando',
                title: `Encaminhamento de Atendimento (${newStatus})`,
                content: `Atendimento de ${variables.nome || contact.phone} foi transferido para você.`,
                conversationId: conversation.id,
            });
        }
        else if (currentNode.type === 'NOTIFICATION') {
            replyText += this.interpolate(config.message, variables);
            newStatus = config.targetStatus || 'WAITING_HUMAN';
            if (!system_settings_service_1.systemSettingsService.isWithinBusinessHours()) {
                const todayAbsence = system_settings_service_1.systemSettingsService.getTodayAbsence();
                const noticeInfo = todayAbsence
                    ? `\n\n📌 *Aviso de Expediente:* Nossa equipe de TI está ausente hoje devido ao feriado/recesso de *${todayAbsence.reason}*. Sua notificação já foi registrada no painel e será atendida com prioridade no primeiro horário do próximo dia útil.`
                    : `\n\n📌 *Aviso de Expediente:* Nosso expediente com analistas humanos encerrou. Sua notificação já foi registrada no painel e será atendida com prioridade no início de amanhã.`;
                replyText += noticeInfo;
            }
            await tools_service_1.toolsService.createNotification({
                recipientName: config.targetUser || 'Luis Fernando',
                title: this.interpolate(config.notificationTitle || 'Novo Atendimento', variables),
                content: this.interpolate(config.notificationContent || 'Colaborador informou chamado.', variables),
                conversationId: conversation.id,
            });
        }
        else if (currentNode.type === 'END') {
            if (config.message && !replyText.trim()) {
                replyText = this.interpolate(config.message, variables);
            }
            await conversations_service_1.conversationsService.finalizeConversation(conversation.id, 'Atendimento finalizado pelo nó de encerramento do fluxo', 'Motor de Fluxos');
            newStatus = 'FINISHED';
        }
        const isSurveyFinalizedNode = currentNode.type === 'SAVE_RATING' ||
            config.action === 'SALVAR_AVALIACAO' ||
            currentNode.id === 'node_av_save';
        if (isSurveyFinalizedNode) {
            const rating = variables.rating ? parseInt(String(variables.rating), 10) : null;
            const feedbackReason = variables.feedbackReason || variables.feedback_reason || null;
            await prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    ...(rating !== null ? { rating } : {}),
                    feedbackReason: feedbackReason,
                    satisfactionSurveyStatus: 'COMPLETED',
                    lastMessageAt: new Date(),
                },
            });
            if (rating !== null || feedbackReason) {
                await prisma_1.default.protocol.updateMany({
                    where: { conversationId: conversation.id },
                    data: {
                        ...(rating !== null ? { rating } : {}),
                        ...(feedbackReason ? { feedbackReason } : {}),
                    },
                });
            }
            await conversations_service_1.conversationsService.finalizeConversation(conversation.id, feedbackReason || 'Avaliação registrada via fluxo', 'Fluxo de Avaliação');
            if (!replyText.trim()) {
                replyText = this.interpolate(config.message || '✅ Avaliação registrada com sucesso. Obrigado pelo feedback!', variables);
            }
        }
        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: {
                currentFlowId: isSurveyFinalizedNode ? null : flow.id,
                currentNodeId: isSurveyFinalizedNode ? null : currentNode.id,
                flowVariables: JSON.stringify(variables),
                ...(isSurveyFinalizedNode ? { status: 'FINISHED' } : (newStatus ? { status: newStatus } : {})),
            },
        });
        let currentCards = [];
        if (Array.isArray(config.contactCards) && config.contactCards.length > 0) {
            currentCards = config.contactCards.filter((c) => c && c.phone);
        }
        else if (config.contactCard && config.contactCard.phone) {
            currentCards = [config.contactCard];
        }
        const rawCards = currentCards.length > 0 ? currentCards : initialContactCards;
        const contactCards = rawCards.map((c) => ({
            name: this.interpolate(c.name || '', variables),
            phone: this.interpolate(c.phone || '', variables),
            organization: this.interpolate(c.organization || '', variables),
            role: this.interpolate(c.role || '', variables),
        }));
        const contactCard = contactCards.length > 0 ? contactCards[0] : undefined;
        const mediaUrl = config.mediaUrl || initialMediaUrl;
        const mediaType = config.mediaType || initialMediaType;
        const mediaName = config.mediaName || initialMediaName;
        return {
            replyMessage: replyText.trim(),
            prefixMessage,
            buttons: replyButtons,
            buttonMode: replyButtonMode,
            newStatus,
            handledByFlow: true,
            source: 'FLOW',
            flowId: flow?.id,
            flowName: flow?.name,
            contactCard,
            contactCards: contactCards.length > 0 ? contactCards : undefined,
            mediaUrl,
            mediaType,
            mediaName,
        };
    }
    async resolveTargetFlow(targetFlowId, targetNodeId) {
        let targetFlow = await prisma_1.default.flow.findUnique({
            where: { id: targetFlowId },
            include: { nodes: true },
        });
        if (!targetFlow) {
            targetFlow = await prisma_1.default.flow.findFirst({
                where: { name: { equals: targetFlowId, mode: 'insensitive' } },
                include: { nodes: true },
            });
        }
        if (!targetFlow || !targetFlow.nodes || targetFlow.nodes.length === 0) {
            return null;
        }
        let entryNode = null;
        if (targetNodeId) {
            entryNode = targetFlow.nodes.find((n) => n.id === targetNodeId);
        }
        if (!entryNode) {
            entryNode =
                (targetFlow.initialNodeId &&
                    targetFlow.nodes.find((n) => n.id === targetFlow.initialNodeId)) ||
                    targetFlow.nodes.find((n) => n.type === 'START') ||
                    targetFlow.nodes[0];
            if (entryNode && entryNode.type === 'START') {
                try {
                    const startCfg = JSON.parse(entryNode.configuration || '{}');
                    if (startCfg.targetFlowId && startCfg.targetFlowId !== targetFlowId) {
                        const nested = await this.resolveTargetFlow(startCfg.targetFlowId, startCfg.targetNodeId);
                        if (nested)
                            return nested;
                    }
                    else if (startCfg.next) {
                        const nextInTarget = targetFlow.nodes.find((n) => n.id === startCfg.next);
                        if (nextInTarget)
                            entryNode = nextInTarget;
                    }
                    else {
                        const nonStartNodes = targetFlow.nodes
                            .filter((n) => n.id !== entryNode.id && n.type !== 'START')
                            .sort((a, b) => (a.positionY ?? 0) - (b.positionY ?? 0));
                        if (nonStartNodes.length > 0) {
                            entryNode = nonStartNodes[0];
                        }
                    }
                }
                catch { }
            }
        }
        if (entryNode && entryNode.type === 'REDIRECT_FLOW') {
            try {
                const redirCfg = JSON.parse(entryNode.configuration || '{}');
                if (redirCfg.targetFlowId && redirCfg.targetFlowId !== targetFlowId) {
                    const nested = await this.resolveTargetFlow(redirCfg.targetFlowId, redirCfg.targetNodeId);
                    if (nested)
                        return nested;
                }
            }
            catch { }
        }
        return { flow: targetFlow, entryNode };
    }
    interpolate(text, vars) {
        if (!text)
            return '';
        return text.replace(/\{{1,2}\s*([a-zA-Z0-9_]+)\s*\}{1,2}/g, (match, key) => {
            if (vars[key] !== undefined && vars[key] !== null) {
                return String(vars[key]);
            }
            return match;
        });
    }
    async provideKnowledgeArticle(query, conversation, contact, variables, options) {
        const systemSettings = system_settings_service_1.systemSettingsService.getSettings();
        const isProfileComplete = isContactProfileComplete(contact, variables);
        const isApproved = isPrivateKnowledgeApproved(contact, variables);
        const canAccessInternal = isApproved;
        variables.cadastro_completo = isProfileComplete;
        variables.acesso_privado_aprovado = isApproved;
        if (hasRealContactPhone(contact, variables)) {
            variables.telefone_validado = true;
        }
        const contactDepts = (0, tools_service_1.getContactDepartments)(contact);
        let docs = await tools_service_1.toolsService.getKnowledge(query, canAccessInternal, contactDepts);
        let doc = docs.length > 0 ? docs[0] : null;
        if (!doc && !canAccessInternal) {
            const internalDocs = await tools_service_1.toolsService.getKnowledge(query, true, contactDepts);
            if (internalDocs.length > 0) {
                doc = internalDocs[0];
                doc.isRestricted = true;
            }
        }
        if (!doc) {
            return null;
        }
        variables._lastKbDocId = doc.id;
        if (conversation?.id) {
            prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: { flowVariables: JSON.stringify(variables) }
            }).catch(() => { });
        }
        if (doc.isRestricted && !isApproved) {
            return {
                replyMessage: `ðŸ”’ *Acesso Restrito Ã  Base de Conhecimento Interna*\n\n` +
                    `Identificamos sua dÃºvida sobre "*${doc.title}*", porÃ©m este procedimento faz parte da documentaÃ§Ã£o restrita de TI.\n\n` +
                    `A permissÃ£o de acesso Ã  base interna de TI nÃ£o estÃ¡ liberada no seu cadastro de colaborador.\n\n` +
                    `Por favor, fale com um atendente humano para obter suporte ou solicitar a liberaÃ§Ã£o do seu acesso:`,
                buttons: [
                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                    { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                    { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT' },
                ],
                buttonMode: 'interactive',
                source: 'AI_KNOWLEDGE',
                handledByFlow: true,
            };
        }

        // CONFIRMAÃ‡ÃƒO DA BASE DE CONHECIMENTO
        if (systemSettings.kbConfirmBeforeReply && !options?.skipConfirmation) {
            variables._pendingKbDocId = doc.id;
            variables._pendingKbTitle = doc.title;
            variables._pendingKbQuery = query;
            variables._pendingKbOptions = options || {};
            variables._fallbackAttempts = 0;
            if (conversation?.id) {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        status: 'AI_ACTIVE',
                        mode: 'AI_AUTOMATIC',
                        flowVariables: JSON.stringify(variables),
                        lastMessageAt: new Date(),
                    },
                }).catch(() => { });
            }
            const confirmTpl = systemSettings.kbConfirmMessage || 'ðŸ’¡ Encontrei informaÃ§Ãµes sobre *{title}* em nossa base de conhecimento. Posso te ajudar com isso?';
            const confirmMsg = confirmTpl.replace(/\{title\}/gi, doc.title);
            return {
                replyMessage: confirmMsg,
                buttons: [
                    { text: '1ï¸âƒ£ Sim, ver resposta', value: 'KB_CONFIRM_YES', number: '1' },
                    { text: '2ï¸âƒ£ NÃ£o, outra dÃºvida', value: 'KB_CONFIRM_NO', number: '2' },
                ],
                buttonMode: 'interactive',
                source: 'AI_KNOWLEDGE',
                handledByFlow: true,
            };
        }

        return this.formatKnowledgeAnswerDirect(doc, query, conversation, contact, variables, options);
    }
    async formatKnowledgeAnswerDirect(doc, query, conversation, contact, variables, options) {
        const systemSettings = system_settings_service_1.systemSettingsService.getSettings();
        variables._lastKbDocId = doc.id;
        variables._fallbackAttempts = 0;
        if (conversation?.id) {
            prisma_1.default.conversation.update({
                where: { id: conversation.id },
                data: {
                    status: 'AI_ACTIVE',
                    mode: 'AI_AUTOMATIC',
                    currentFlowId: null,
                    currentNodeId: null,
                    flowVariables: JSON.stringify(variables),
                    lastMessageAt: new Date(),
                }
            }).catch(() => { });
        }
        const { aiService } = await Promise.resolve().then(() => __importStar(require('../ai/ai.service')));
        const formatted = await aiService.synthesizeKnowledgeAnswer({
            userQuery: query || doc.title,
            doc,
            contact,
            conversation,
        });
        const defaultButtons = options?.defaultFallbackButtons || formatted.buttons;
        const buttons = getButtonsFromKnowledgeDoc(doc, defaultButtons);
        const audioNotice = options?.isAudio ? 'ðŸ“Œ *Recebi seu Ã¡udio!*\n\n' : '';
        const replyMessage = options?.ticketWaitOnSuccess
            ? `${audioNotice}${formatted.replyText}\n\n${options.customPromptSuffix || 'Assim que vocÃª abrir o chamado, envie o *nÃºmero do chamado* gerado aqui (ex: 12345):'}`
            : `${audioNotice}${formatted.replyText}`;
        if (options?.ticketWaitOnSuccess && conversation?.id) {
            variables.problema = variables.problema || `DÃºvida sobre: ${doc.title}`;
            try {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        status: 'WAITING_TICKET',
                        currentNodeId: 'node_no_ticket',
                        flowVariables: JSON.stringify(variables),
                    },
                });
            }
            catch (_) { }
        }
        const shouldSendMediaNow = systemSettings.sendKnowledgeMedia && !formatted.hasAttachmentOffer;
        return {
            replyMessage,
            buttons,
            buttonMode: 'interactive',
            mediaUrl: shouldSendMediaNow ? (doc.attachmentUrl || undefined) : undefined,
            mediaType: shouldSendMediaNow ? (doc.attachmentType || 'DOCUMENT') : undefined,
            mediaName: shouldSendMediaNow ? (doc.attachmentName || undefined) : undefined,
            source: 'AI_KNOWLEDGE',
            handledByFlow: true,
        };
    }
    async handleUnifiedAiFallback(userInput, conversation, contact, variables, sysSettings) {
        const universalButtons = (sysSettings.knowledgeUniversalButtonsEnabled && Array.isArray(sysSettings.knowledgeUniversalButtons) && sysSettings.knowledgeUniversalButtons.length > 0)
            ? sysSettings.knowledgeUniversalButtons.map(b => ({ ...b }))
            : [
                { text: 'Falar com Atendente', value: 'FALAR_HUMANO', number: '1' },
                { text: 'Ver base de conhecimento', value: 'LISTAR_PROCEDIMENTOS', number: '2' },
                { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT', number: '9' },
                { text: 'Voltar', value: 'VOLTAR', number: '0' },
            ];

        const currentAttempts = (Number(variables._fallbackAttempts) || 0) + 1;
        variables._fallbackAttempts = currentAttempts;
        const maxAttempts = Number(sysSettings.aiFallbackMaxAttempts) || 2;

        if (currentAttempts > maxAttempts) {
            variables._fallbackAttempts = 0;
            if (sysSettings.aiFallbackAction === 'TRANSFER_HUMAN') {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        status: 'WAITING_HUMAN',
                        mode: 'MANUAL',
                        priority: 'NORMAL',
                        flowVariables: JSON.stringify(variables),
                        lastMessageAt: new Date(),
                    },
                });
                const contactDisplayName = variables.nomeCompleto || variables.nome || contact.name || contact.phone;
                await tools_service_1.toolsService.createNotification({
                    recipientName: 'Atendimento',
                    title: 'ðŸ“Œ TransferÃªncia AutomÃ¡tica (Limite de Fallback)',
                    content: `Colaborador ${contactDisplayName} (+${contact.phone}) transferido apÃ³s atingir limite de ${maxAttempts} tentativas sem compreensÃ£o da IA.`,
                    conversationId: conversation.id,
                });
                (0, socket_1.emitUrgentAlert)({
                    conversationId: conversation.id,
                    contactName: contactDisplayName,
                    phone: contact.phone,
                    title: 'ðŸ“Œ Atendimento Humano - Fallback IA',
                    message: `${contactDisplayName} atingiu o limite de tentativas e foi transferido para atendimento humano.`,
                });
                return {
                    replyMessage: sysSettings.aiFallbackTransferMessage || 'Infelizmente nÃ£o consegui entender a sua solicitaÃ§Ã£o. Estarei transferindo seu atendimento para nossa equipe.',
                    newStatus: 'WAITING_HUMAN',
                    handledByFlow: true,
                    source: 'AI_FALLBACK',
                };
            } else {
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        flowVariables: JSON.stringify(variables),
                        lastMessageAt: new Date(),
                    },
                });
                return {
                    replyMessage: sysSettings.aiFallbackMenuMessage || 'NÃ£o estou conseguindo entender o que precisa. Como posso te ajudar?',
                    buttons: universalButtons,
                    buttonMode: 'interactive',
                    handledByFlow: true,
                    source: 'AI_FALLBACK',
                };
            }
        }

        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: {
                flowVariables: JSON.stringify(variables),
                lastMessageAt: new Date(),
            },
        });
        const fallbackMsg = sysSettings.knowledgeNotFoundMessage || sysSettings.aiFallbackMessage ||
            'No momento nÃ£o possuo conhecimento registrado na base para orientar sobre essa situaÃ§Ã£o especÃ­fica.\n\nðŸ“Œ *RecomendaÃ§Ã£o:* Caso necessite de apoio, vocÃª pode solicitar falar diretamente com um atendente humano.';
        return {
            replyMessage: fallbackMsg,
            buttons: universalButtons,
            buttonMode: 'interactive',
            handledByFlow: true,
            source: 'AI_FALLBACK',
        };
    }
    async listKnowledgeProcedures(conversation, contact, variables) {
        const allowPrivate = canAccessInternalKnowledge(contact, variables);
        const contactDepts = (0, tools_service_1.getContactDepartments)(contact);
        const baseWhere = { active: true };
        if (!allowPrivate) {
            baseWhere.accessLevel = 'PUBLIC';
        }
        else {
            if (contactDepts.length === 0) {
                baseWhere.OR = [
                    { accessLevel: 'PUBLIC' },
                    { accessLevel: 'INTERNAL', isGlobalDepartment: true },
                ];
            }
            else {
                baseWhere.OR = [
                    { accessLevel: 'PUBLIC' },
                    { accessLevel: 'INTERNAL', isGlobalDepartment: true },
                    ...contactDepts.map((d) => ({
                        accessLevel: 'INTERNAL',
                        targetDepartments: { contains: d, mode: 'insensitive' },
                    })),
                ];
            }
        }
        let docs = await prisma_1.default.knowledgeDocument.findMany({
            where: baseWhere,
            orderBy: { title: 'asc' },
        });
        docs = docs.filter((d) => (0, tools_service_1.isDocAllowedForContact)(d, allowPrivate, contactDepts));
        if (!docs || docs.length === 0) {
            return {
                handledByFlow: true,
                source: 'AI_KNOWLEDGE',
                replyMessage: '📚 No momento, não há manuais ou procedimentos cadastrados disponíveis para consulta.',
                buttons: [
                    { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                    { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT' },
                ],
            };
        }
        const numEmojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        const formattedList = docs
            .map((d, idx) => {
            const emoji = numEmojis[idx] || '📄';
            return `${emoji} *${idx + 1}* - ${d.title}`;
        })
            .join('\n');
        variables._knowledgeList = docs.map((d, idx) => ({
            num: idx + 1,
            id: d.id,
            title: d.title,
        }));
        variables._awaitingKnowledgeSelection = true;
        await prisma_1.default.conversation.update({
            where: { id: conversation.id },
            data: {
                flowVariables: JSON.stringify(variables),
                lastMessageAt: new Date(),
            },
        });
        const replyText = `📚 *Lista de Procedimentos e Manuais de TI:*\n\n` +
            `${formattedList}\n\n` +
            `👉 _Digite o número do procedimento desejado (ex: 1 a ${docs.length}) ou descreva sua dúvida:_`;
        const startIndex = docs.length + 1;
        const actionButtons = [
            { text: 'Falar com Atendente', value: 'FALAR_HUMANO', number: String(startIndex) },
            { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT', number: String(startIndex + 1) },
        ];
        return {
            handledByFlow: true,
            source: 'AI_KNOWLEDGE',
            replyMessage: replyText,
            buttons: actionButtons,
            buttonStartIndex: startIndex,
            buttonMode: 'interactive',
        };
    }
    async triggerEvaluationFlow(conversationId) {
        const conversation = await prisma_1.default.conversation.findUnique({
            where: { id: conversationId },
            include: { contact: true }
        });
        if (!conversation)
            return false;
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        if (settings.csatEnabled && settings.evaluationFlowId) {
            const evalFlow = await prisma_1.default.flow.findUnique({ where: { id: settings.evaluationFlowId } });
            if (evalFlow && evalFlow.active) {
                const variables = JSON.parse(conversation.flowVariables || '{}');
                await prisma_1.default.conversation.update({
                    where: { id: conversation.id },
                    data: {
                        status: 'AI_ACTIVE',
                        mode: 'AI_AUTOMATIC',
                        currentFlowId: settings.evaluationFlowId,
                        currentNodeId: null,
                        flowVariables: JSON.stringify({ ...variables, _pendingFinalize: true }),
                        satisfactionSurveyStatus: 'PENDING_RATING',
                        lastMessageAt: new Date(),
                    },
                });
                const flowResult = await this.processInput({
                    conversation: {
                        ...conversation,
                        status: 'AI_ACTIVE',
                        mode: 'AI_AUTOMATIC',
                        currentFlowId: settings.evaluationFlowId,
                        currentNodeId: null,
                        flowVariables: JSON.stringify({ ...variables, _pendingFinalize: true }),
                        satisfactionSurveyStatus: 'PENDING_RATING',
                    },
                    contact: conversation.contact,
                    userInput: '__START_FLOW__',
                });
                if (flowResult && flowResult.replyMessage) {
                    const surveyMsg = await prisma_1.default.message.create({
                        data: {
                            conversationId: conversation.id,
                            content: flowResult.replyMessage,
                            direction: 'OUTGOING',
                            senderType: 'AI',
                            senderName: 'Pesquisa de Satisfação',
                            type: flowResult.buttons && flowResult.buttons.length > 0 ? 'BUTTON' : 'TEXT',
                            aiGenerated: true,
                            aiModel: 'Fluxo de Avaliação',
                            buttons: flowResult.buttons ? JSON.stringify(flowResult.buttons) : null,
                        },
                    });
                    (0, socket_1.emitNewMessage)(conversation.id, surveyMsg, conversation.isSimulated);
                    const updatedConv = await prisma_1.default.conversation.findUnique({
                        where: { id: conversation.id },
                        include: { contact: true, assignedUser: true },
                    });
                    if (updatedConv)
                        (0, socket_1.emitConversationUpdated)(updatedConv);
                    if (!conversation.isSimulated && conversation.contact?.phone) {
                        const targetJid = conversation.contact.whatsappId
                            ? (conversation.contact.whatsappId.includes('@')
                                ? conversation.contact.whatsappId
                                : `${conversation.contact.whatsappId.replace(/\D/g, '')}@s.whatsapp.net`)
                            : undefined;
                        await whatsapp_service_1.whatsappService.sendMessage(conversation.contact.phone, flowResult.replyMessage, flowResult.buttons, targetJid, undefined, undefined, undefined, flowResult.buttonMode || 'interactive', flowResult.buttonStartIndex);
                    }
                }
                return true;
            }
        }
        return false;
    }
}
exports.FlowEngineService = FlowEngineService;
exports.flowEngineService = new FlowEngineService();
//# sourceMappingURL=flow-engine.service.js.map