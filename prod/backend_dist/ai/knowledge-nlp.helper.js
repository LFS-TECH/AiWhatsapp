"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatKnowledgeResponse = formatKnowledgeResponse;
const tools_service_1 = require("./tools.service");
const system_settings_service_1 = require("../settings/system-settings.service");
function formatKnowledgeResponse(userQuery, doc) {
    const normQuery = (0, tools_service_1.stripAccents)(userQuery.toLowerCase());
    const queryTokens = normQuery.split(/[\s,.;:!?\-_/\\()]+/).filter((t) => t.length > 0);
    const sourceText = (doc.quickSummary && doc.quickSummary.trim().length > 0)
        ? doc.quickSummary.trim()
        : doc.content.trim();
    const METADATA_BLACKLIST = new Set([
        'data',
        'versao',
        'versao:',
        'autor',
        'responsavel',
        'classificacao',
        'status',
        'categoria',
        'tipo',
        'atualizacao',
        'tags',
        'revisao',
        'nota',
        'obs',
        'observacao',
        'atencao',
        'sistema',
        'unidade',
        'departamento',
    ]);
    const lines = sourceText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    let matchedTopicName = null;
    let matchedTopicText = null;
    for (const line of lines) {
        const cleanLine = line.replace(/^[•\-\*–—\d\.\)\s]+/, '').trim();
        const match = cleanLine.match(/^([A-Za-zÀ-ÿ0-9\s/_-]{3,40})\s*[:\-\u2013]\s*(.*)$/);
        if (match) {
            const candidateTopicName = match[1].trim();
            const normTopic = (0, tools_service_1.stripAccents)(candidateTopicName.toLowerCase());
            if (METADATA_BLACKLIST.has(normTopic) || normTopic.startsWith('data ') || normTopic.startsWith('versao ')) {
                continue;
            }
            const topicTokens = normTopic.split(/[\s\-_/]+/).filter((t) => t.length >= 3);
            const isWordMatch = topicTokens.length > 0 && (normQuery.includes(normTopic) ||
                (topicTokens.length >= 2 && topicTokens.every((tt) => queryTokens.includes(tt))) ||
                (topicTokens.length === 1 && topicTokens[0].length >= 4 && queryTokens.includes(topicTokens[0])));
            if (isWordMatch) {
                matchedTopicName = candidateTopicName;
                matchedTopicText = cleanLine;
                break;
            }
        }
    }
    let baseContent = '';
    let isSpecificItem = false;
    if (matchedTopicName && matchedTopicText) {
        isSpecificItem = true;
        baseContent = `📌 *${doc.title} - ${matchedTopicName}*\n\n` +
            `💡 *Resumo do item solicitado:*\n${matchedTopicText}\n\n` +
            `_Essa explicação atendeu a sua dúvida ou você gostaria de ver a documentação/passo a passo completo?_`;
    }
    else {
        baseContent = `📌 *${doc.title}*\n\n${sourceText}`;
    }
    const hasAttachment = Boolean(doc.attachmentUrl && doc.attachmentUrl.trim().length > 0);
    if (hasAttachment) {
        const rawType = String(doc.attachmentType || '').toUpperCase();
        const rawName = String(doc.attachmentName || doc.attachmentUrl || '').toLowerCase();
        let fileType = 'Documento';
        if (rawType === 'VIDEO' || rawName.match(/\.(mp4|mov|webm|avi|mkv|3gp)$/i)) {
            fileType = 'Vídeo';
        }
        else if (rawType === 'PDF' || rawName.endsWith('.pdf')) {
            fileType = 'PDF';
        }
        else if (rawType === 'IMAGE' || rawName.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i)) {
            fileType = 'Imagem';
        }
        else if (rawName.match(/\.(xlsx?|csv|ods|tsv)$/i)) {
            fileType = 'Planilha';
        }
        baseContent += `\n\n📎 *Anexo Disponível:* ${fileType}\n_Deseja que eu te envie o arquivo oficial aqui no WhatsApp?_`;
    }
    const settings = system_settings_service_1.systemSettingsService.getSettings();
    let buttons = [];
    if (settings.knowledgeUniversalButtonsEnabled && Array.isArray(settings.knowledgeUniversalButtons) && settings.knowledgeUniversalButtons.length > 0) {
        buttons = settings.knowledgeUniversalButtons.map((b) => ({ ...b }));
    }
    else {
        buttons = [
            { text: 'Falar com Atendente', value: 'FALAR_HUMANO', number: '1' },
            { text: '⬅️ Ver base de conhecimento', value: 'LISTAR_PROCEDIMENTOS', number: '2' },
            { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT', number: '9' },
            { text: '⬅️ Voltar', value: 'VOLTAR', number: '0', targetFlowId: 'flow_continuidade_atendimento', destType: 'FLOW' },
        ];
    }
    if (hasAttachment) {
        const attachBtnValue = doc.id ? `ENVIAR_ANEXO_KB_${doc.id}` : 'ENVIAR_ANEXO';
        if (!buttons.some((b) => b.value === attachBtnValue || b.value?.startsWith('ENVIAR_ANEXO'))) {
            const insertIdx = Math.min(2, buttons.length);
            buttons.splice(insertIdx, 0, {
                text: '📎 Sim, enviar anexo',
                value: attachBtnValue,
                number: '3',
            });
        }
    }
    return {
        replyText: baseContent,
        buttons,
        isSpecificItem,
        hasAttachmentOffer: hasAttachment,
        attachmentUrl: doc.attachmentUrl || undefined,
        attachmentName: doc.attachmentName || undefined,
        attachmentType: doc.attachmentType || undefined,
    };
}
//# sourceMappingURL=knowledge-nlp.helper.js.map