"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiService = exports.AIService = void 0;
const axios_1 = __importDefault(require("axios"));
const prompts_service_1 = require("../prompts/prompts.service");
const tools_service_1 = require("./tools.service");
const knowledge_nlp_helper_1 = require("./knowledge-nlp.helper");
const nlp_helper_1 = require("../common/nlp-helper");
const system_settings_service_1 = require("../settings/system-settings.service");
const flow_engine_service_1 = require("../flows/flow-engine.service");
let AI_BASE_URL = process.env.AI_BASE_URL || 'http://localhost:11434';
if (process.env.NODE_ENV === 'production' && (AI_BASE_URL.includes('localhost') || AI_BASE_URL.includes('127.0.0.1'))) {
    AI_BASE_URL = 'http://ia_texto:11434';
}
const AI_MODEL = process.env.AI_MODEL || 'qwen2.5:3b';
const AI_TEMPERATURE = parseFloat(process.env.AI_TEMPERATURE || '0.2');
const AI_FALLBACK_MODE = process.env.AI_FALLBACK_MODE !== 'false';
class AIService {
    async generateResponse(params) {
        const allowPrivate = (0, flow_engine_service_1.canAccessInternalKnowledge)(params.contact, params.variables);
        const contactDepts = (0, tools_service_1.getContactDepartments)(params.contact);
        const knowledgeDocs = await tools_service_1.toolsService.getKnowledge(params.userMessage, allowPrivate, contactDepts);
        let knowledgeSnippet = '';
        if (knowledgeDocs.length > 0) {
            knowledgeSnippet = knowledgeDocs
                .map((d, idx) => `--- DOCUMENTO ${idx + 1}: ${d.title} [Categoria: ${d.category}] ---` +
                (d.quickSummary
                    ? `\n[RESPOSTA RÁPIDA / SÍNTESE DIRETA PRIORITÁRIA]:\n${d.quickSummary}\n`
                    : '') +
                (d.aiBehaviorPrompt
                    ? `\n[DIRETRIZ DE COMPORTAMENTO DA IA PARA ESTE CONHECIMENTO]:\n${d.aiBehaviorPrompt}\n`
                    : '') +
                `\n[CONTEÚDO DO PROCEDIMENTO DETALHADO]:\n${d.content}${d.attachmentUrl ? `\nLink Anexo Oficial: ${d.attachmentUrl} (Arquivo: ${d.attachmentName || 'Manual'}, Tipo: ${d.attachmentType || 'DOCUMENT'})` : ''}`)
                .join('\n\n');
        }
        const layeredPrompt = await prompts_service_1.promptsService.buildLayeredPrompt({
            contact: params.contact,
            conversation: params.conversation,
            variables: params.variables,
            knowledgeSnippet,
        });
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        if (sysSettings.aiProvider === 'OPENAI' && sysSettings.aiApiKey && sysSettings.aiApiKey.trim().length > 0) {
            try {
                const response = await axios_1.default.post('https://api.openai.com/v1/chat/completions', {
                    model: sysSettings.aiExternalModel || 'gpt-4o-mini',
                    messages: [
                        { role: 'system', content: layeredPrompt },
                        ...(params.history || []).map((h) => ({
                            role: h.role,
                            content: h.content,
                        })),
                        { role: 'user', content: params.userMessage },
                    ],
                    temperature: AI_TEMPERATURE,
                }, {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${sysSettings.aiApiKey.trim()}`,
                    },
                    timeout: 15000,
                });
                if (response.data?.choices?.[0]?.message?.content) {
                    let buttons = undefined;
                    if (knowledgeDocs.length > 0) {
                        const formatted = (0, knowledge_nlp_helper_1.formatKnowledgeResponse)(params.userMessage, knowledgeDocs[0]);
                        buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((0, flow_engine_service_1.getButtonsFromKnowledgeDoc)(knowledgeDocs[0], formatted.buttons));
                    }
                    else {
                        buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((sysSettings.knowledgeFallbackButtons && sysSettings.knowledgeFallbackButtons.length > 0)
                            ? sysSettings.knowledgeFallbackButtons
                            : [
                                { text: '💬 Falar com Atendente', value: 'FALAR_HUMANO' },
                                { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                            ]);
                    }
                    return {
                        content: response.data.choices[0].message.content.trim(),
                        modelUsed: `OpenAI (${sysSettings.aiExternalModel || 'gpt-4o-mini'})`,
                        buttons,
                        attachmentUrl: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentUrl || undefined) : undefined,
                        attachmentType: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentType || undefined) : undefined,
                        attachmentName: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentName || undefined) : undefined,
                    };
                }
            }
            catch (err) {
                console.warn('⚠️ Falha ao chamar OpenAI API, utilizando fallback local:', err.message);
            }
        }
        if (sysSettings.aiProvider === 'GEMINI' && sysSettings.aiApiKey && sysSettings.aiApiKey.trim().length > 0) {
            try {
                const modelName = sysSettings.aiExternalModel || 'gemini-1.5-flash';
                const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${sysSettings.aiApiKey.trim()}`;
                const contents = [
                    { role: 'user', parts: [{ text: `[INSTRUÇÕES DO SISTEMA]:\n${layeredPrompt}` }] },
                    ...(params.history || []).map((h) => ({
                        role: h.role === 'assistant' ? 'model' : 'user',
                        parts: [{ text: h.content }],
                    })),
                    { role: 'user', parts: [{ text: params.userMessage }] },
                ];
                const response = await axios_1.default.post(geminiUrl, {
                    contents,
                    generationConfig: {
                        temperature: AI_TEMPERATURE,
                    },
                }, { timeout: 15000 });
                const textOutput = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (textOutput) {
                    let buttons = undefined;
                    if (knowledgeDocs.length > 0) {
                        const formatted = (0, knowledge_nlp_helper_1.formatKnowledgeResponse)(params.userMessage, knowledgeDocs[0]);
                        buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((0, flow_engine_service_1.getButtonsFromKnowledgeDoc)(knowledgeDocs[0], formatted.buttons));
                    }
                    else {
                        buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((sysSettings.knowledgeFallbackButtons && sysSettings.knowledgeFallbackButtons.length > 0)
                            ? sysSettings.knowledgeFallbackButtons
                            : [
                                { text: '💬 Falar com Atendente', value: 'FALAR_HUMANO' },
                                { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                            ]);
                    }
                    return {
                        content: textOutput.trim(),
                        modelUsed: `Google Gemini (${modelName})`,
                        buttons,
                        attachmentUrl: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentUrl || undefined) : undefined,
                        attachmentType: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentType || undefined) : undefined,
                        attachmentName: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentName || undefined) : undefined,
                    };
                }
            }
            catch (err) {
                console.warn('⚠️ Falha ao chamar Gemini API, utilizando fallback local:', err.message);
            }
        }
        if (sysSettings.aiProvider === 'CLAUDE' && sysSettings.aiApiKey && sysSettings.aiApiKey.trim().length > 0) {
            try {
                const modelName = sysSettings.aiExternalModel || 'claude-3-5-haiku-20241022';
                const response = await axios_1.default.post('https://api.anthropic.com/v1/messages', {
                    model: modelName,
                    max_tokens: 1024,
                    system: layeredPrompt,
                    messages: [
                        ...(params.history || []).map((h) => ({
                            role: h.role === 'assistant' ? 'assistant' : 'user',
                            content: h.content,
                        })),
                        { role: 'user', content: params.userMessage },
                    ],
                    temperature: AI_TEMPERATURE,
                }, {
                    headers: {
                        'Content-Type': 'application/json',
                        'x-api-key': sysSettings.aiApiKey.trim(),
                        'anthropic-version': '2023-06-01',
                    },
                    timeout: 15000,
                });
                const textOutput = response.data?.content?.[0]?.text;
                if (textOutput) {
                    let buttons = undefined;
                    if (knowledgeDocs.length > 0) {
                        const formatted = (0, knowledge_nlp_helper_1.formatKnowledgeResponse)(params.userMessage, knowledgeDocs[0]);
                        buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((0, flow_engine_service_1.getButtonsFromKnowledgeDoc)(knowledgeDocs[0], formatted.buttons));
                    }
                    else {
                        buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((sysSettings.knowledgeFallbackButtons && sysSettings.knowledgeFallbackButtons.length > 0)
                            ? sysSettings.knowledgeFallbackButtons
                            : [
                                { text: '💬 Falar com Atendente', value: 'FALAR_HUMANO' },
                                { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                            ]);
                    }
                    return {
                        content: textOutput.trim(),
                        modelUsed: `Anthropic Claude (${modelName})`,
                        buttons,
                        attachmentUrl: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentUrl || undefined) : undefined,
                        attachmentType: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentType || undefined) : undefined,
                        attachmentName: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentName || undefined) : undefined,
                    };
                }
            }
            catch (err) {
                console.warn('⚠️ Falha ao chamar Anthropic Claude API, utilizando fallback local:', err.message);
            }
        }
        try {
            const response = await axios_1.default.post(`${AI_BASE_URL}/api/chat`, {
                model: sysSettings.aiLocalModel || AI_MODEL,
                keep_alive: '24h',
                messages: [
                    { role: 'system', content: layeredPrompt },
                    ...(params.history || []).map((h) => ({
                        role: h.role,
                        content: h.content,
                    })),
                    { role: 'user', content: params.userMessage },
                ],
                stream: false,
                options: {
                    temperature: AI_TEMPERATURE,
                },
            }, { timeout: 25000 });
            if (response.data?.message?.content) {
                let buttons = undefined;
                if (knowledgeDocs.length > 0) {
                    const formatted = (0, knowledge_nlp_helper_1.formatKnowledgeResponse)(params.userMessage, knowledgeDocs[0]);
                    buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((0, flow_engine_service_1.getButtonsFromKnowledgeDoc)(knowledgeDocs[0], formatted.buttons));
                }
                else {
                    buttons = (0, flow_engine_service_1.ensureUniqueButtonNumbers)((sysSettings.knowledgeFallbackButtons && sysSettings.knowledgeFallbackButtons.length > 0)
                        ? sysSettings.knowledgeFallbackButtons
                        : [
                            { text: '💬 Falar com Atendente', value: 'FALAR_HUMANO' },
                            { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                        ]);
                }
                return {
                    content: response.data.message.content.trim(),
                    modelUsed: `IA Local (Ollama ${AI_MODEL})`,
                    buttons,
                    attachmentUrl: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentUrl || undefined) : undefined,
                    attachmentType: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentType || undefined) : undefined,
                    attachmentName: knowledgeDocs.length > 0 ? (knowledgeDocs[0].attachmentName || undefined) : undefined,
                };
            }
        }
        catch (err) {
        }
        if (AI_FALLBACK_MODE) {
            const fallback = await this.generateFallbackResponse(params.userMessage, params.variables || {}, params.conversation, params.history || [], params.contact);
            return {
                content: fallback.content,
                modelUsed: 'IA Local (Motor de Regras Inteligente)',
                buttons: fallback.buttons,
                attachmentUrl: fallback.attachmentUrl,
                attachmentType: fallback.attachmentType,
                attachmentName: fallback.attachmentName,
                ...(fallback._isFallback ? { _isFallback: true } : {}),
            };
        }
        throw new Error('Servidor de IA local indisponível e modo fallback desativado.');
    }
    async generateFallbackResponse(message, variables, conversation, history, contact) {
        const cleanMsg = message.trim();
        const ticketMatch = cleanMsg.match(/\b(\d{4,8}|[0-9]{4,6}-[0-9A-Za-z/]+)\b/);
        if (ticketMatch && (conversation?.status === 'WAITING_TICKET' || !variables.numero_chamado)) {
            const num = ticketMatch[0];
            const ticketInfo = await tools_service_1.toolsService.getTicket(num);
            if (ticketInfo.found) {
                return {
                    content: `✅ Obrigado! O chamado nº ${num} foi localizado no Sistema Central (${ticketInfo.description}).\n\nJá notifiquei o responsável Equipe de Atendimento e seu atendimento será realizado em breve.`,
                };
            }
            return {
                content: `Obrigado! Registrei o número do chamado ${num}.\n\nUm técnico do suporte de TI da unidade de atendimento irá dar andamento ao seu caso em instantes.`,
            };
        }
        const lastBotMessage = history
            .slice()
            .reverse()
            .find((h) => h.role === 'assistant')?.content?.toLowerCase() || '';
        if ((0, nlp_helper_1.isAffirmative)(cleanMsg)) {
            if (lastBotMessage.includes('colaborador')) {
                return {
                    content: 'Perfeito! Qual é o problema ou solicitação técnica que você está enfrentando?',
                };
            }
            if (lastBotMessage.includes('chamado') || lastBotMessage.includes('protheus')) {
                return {
                    content: 'Ótimo! Por favor, digite o número do chamado aberto no Sistema Central (ex: 12345):',
                };
            }
            return {
                content: 'Perfeito! Por favor, descreva detalhadamente como podemos te ajudar.',
            };
        }
        if ((0, nlp_helper_1.isNegative)(cleanMsg)) {
            if (lastBotMessage.includes('colaborador')) {
                return {
                    content: 'Entendido. Como você informou que não é colaborador da Empresa, transferi seu atendimento para o responsável Equipe de Atendimento.',
                };
            }
            if (lastBotMessage.includes('chamado') || lastBotMessage.includes('protheus')) {
                return {
                    content: 'Para que possamos dar continuidade ao atendimento, é obrigatório realizar a abertura do chamado no Sistema Central.\n\n📌 Acesse o Help Desk > Solicitação de Atendimento.\n\nApós abrir, envie aqui o número do chamado.',
                    buttons: [
                        { text: 'Já abri o chamado', value: 'SIM' },
                        { text: 'Como abrir chamado?', value: 'AJUDA_CHAMADO' },
                    ],
                };
            }
            return {
                content: 'Entendido. Em que mais o setor de TI pode te orientar?',
            };
        }
        if ((0, nlp_helper_1.isGreeting)(cleanMsg)) {
            if (history && history.length > 0) {
                const settings = system_settings_service_1.systemSettingsService.getSettings();
                const fallbackMsg = settings.aiFallbackMessage ||
                    '🤔 Não consegui entender sua solicitação. Poderia reformular ou descrever melhor o que precisa de suporte técnico?';
                return {
                    content: fallbackMsg,
                    _isFallback: true,
                };
            }
            return {
                content: 'Olá! Sou a IA de atendimento do setor de TI da Empresa.\n\nVocê é colaborador da empresa?',
                buttons: [
                    { text: 'SIM', value: 'true' },
                    { text: 'NÃO', value: 'false' },
                ],
            };
        }
        const allowPrivate = (0, flow_engine_service_1.canAccessInternalKnowledge)(contact, variables);
        const contactDepts = (0, tools_service_1.getContactDepartments)(contact);
        const knowledge = await tools_service_1.toolsService.getKnowledge(cleanMsg, allowPrivate, contactDepts);
        if (knowledge.length > 0) {
            const doc = knowledge[0];
            if (doc.isRestricted) {
                const isApproved = (0, flow_engine_service_1.isPrivateKnowledgeApproved)(contact, variables);
                if (!isApproved) {
                    return {
                        content: `🔒 *Acesso Restrito à Base de Conhecimento Interna*\n\n` +
                            `Identificamos sua dúvida sobre "*${doc.title}*", porém este procedimento faz parte da documentação restrita de TI.\n\n` +
                            `A permissão de acesso à base interna de TI não está liberada no seu cadastro de colaborador.\n\n` +
                            `Por favor, fale com um atendente humano para obter suporte ou solicitar a liberação do seu acesso:`,
                        buttons: [
                            { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                            { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                            { text: 'Finalizar Chat', value: 'FINALIZAR_CHAT' },
                        ],
                    };
                }
            }
            const isSystemIssue = (0, tools_service_1.isProtheusAccessIssue)(cleanMsg);
            if (isSystemIssue) {
                return {
                    content: doc.content,
                    buttons: [
                        { text: 'Falar com Atendente', value: 'FALAR_HUMANO' },
                        { text: 'Como abrir chamado', value: 'COMO_ABRIR' },
                    ],
                    _kbPending: doc,
                };
            }
            const formatted = (0, knowledge_nlp_helper_1.formatKnowledgeResponse)(cleanMsg, doc);
            return {
                content: formatted.replyText,
                buttons: (0, flow_engine_service_1.ensureUniqueButtonNumbers)((0, flow_engine_service_1.getButtonsFromKnowledgeDoc)(doc, formatted.buttons)),
                attachmentUrl: undefined,
                attachmentType: formatted.attachmentType,
                attachmentName: formatted.attachmentName,
                _kbPending: doc,
            };
        }
        const settings = system_settings_service_1.systemSettingsService.getSettings();
        const fallbackMsg = settings.aiFallbackEnabled && history && history.length > 0
            ? (settings.aiFallbackMessage || '🤔 Não consegui entender sua solicitação. Poderia reformular ou descrever melhor o que precisa de suporte técnico?')
            : settings.knowledgeNotFoundMessage ||
                'No momento não possuo conhecimento registrado na base para orientar sobre esse assunto específico.\n\n📌 *Recomendação:* O mais indicado é realizar a abertura de um chamado técnico no sistema Sistema Central para que nossa equipe de TI possa analisar e atender sua solicitação.\n\nCaso prefira, você também pode solicitar falar diretamente com um atendente.';
        const isFallback = settings.aiFallbackEnabled && history && history.length > 0;
        return {
            content: fallbackMsg,
            ...(isFallback ? { _isFallback: true } : {
                buttons: (0, flow_engine_service_1.ensureUniqueButtonNumbers)((settings.knowledgeFallbackButtons && settings.knowledgeFallbackButtons.length > 0)
                    ? settings.knowledgeFallbackButtons
                    : [
                        { text: '💬 Falar com Atendente', value: 'FALAR_HUMANO' },
                        { text: '📋 Como abrir chamado', value: 'COMO_ABRIR' },
                    ]),
            }),
        };
    }
    async generateConversationSummary(messages, contact) {
        if (!messages || messages.length === 0) {
            return 'Nenhum registro de mensagens neste atendimento.';
        }
        const conversationText = messages
            .slice(-30)
            .map((m) => `[${m.senderType === 'USER' ? contact?.name || 'Colaborador' : m.senderName || 'Atendente/IA'}]: ${m.content}`)
            .join('\n');
        const prompt = `Você é um auditor e assistente técnico de suporte de TI.
Analise a conversa de suporte abaixo e elabore um RESUMO EXECUTIVO claro, objetivo e estruturado (3 a 5 frases ou tópicos curtos).

Destaque:
1. Problema ou dúvida relatada pelo colaborador.
2. Procedimentos ou orientações fornecidas.
3. Desfecho ou status final da solicitação.

CONVERSA:
${conversationText}

Resumo Executivo do Atendimento:`;
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        try {
            const response = await axios_1.default.post(`${AI_BASE_URL}/api/generate`, {
                model: sysSettings.aiLocalModel || AI_MODEL,
                keep_alive: '24h',
                prompt,
                stream: false,
                options: {
                    temperature: 0.2,
                },
            }, { timeout: 25000 });
            if (response.data?.response && response.data.response.trim().length > 10) {
                return response.data.response.trim();
            }
        }
        catch {
        }
        const userMsgs = messages.filter((m) => m.senderType === 'USER');
        const firstUserMsg = userMsgs[0]?.content || 'Dúvida geral de suporte';
        const lastMsg = messages[messages.length - 1]?.content || '';
        const totalMsgs = messages.length;
        const contactDepts = (0, tools_service_1.getContactDepartments)(contact);
        const deptsLabel = contactDepts.length > 0 ? contactDepts.join(', ') : contact?.department || 'Geral';
        return `• Solicitante: ${contact?.name || 'Colaborador'} (${deptsLabel})\n• Demanda Inicial: "${firstUserMsg.slice(0, 150)}${firstUserMsg.length > 150 ? '...' : ''}"\n• Volume de Interações: ${totalMsgs} mensagens registradas.\n• Encerramento: "${lastMsg.slice(0, 120)}${lastMsg.length > 120 ? '...' : ''}"`;
    }
    async synthesizeKnowledgeAnswer(params) {
        const formatted = (0, knowledge_nlp_helper_1.formatKnowledgeResponse)(params.userQuery, params.doc);
        const sysSettings = system_settings_service_1.systemSettingsService.getSettings();
        if (formatted.isSpecificItem || sysSettings.aiSynthesisEnabled === false) {
            return formatted;
        }
        const rawSynthesisPrompt = sysSettings.aiSynthesisPrompt || system_settings_service_1.DEFAULT_SETTINGS?.aiSynthesisPrompt || `Você é a IA de Suporte e Síntese de Conhecimento.
Seu objetivo é responder à dúvida do usuário estritamente com base no documento interno oficial fornecido.

[DIRETRIZES DE RESPOSTA]:
1. Seja extremamente conciso, profissional e direto (no máximo 2 a 3 frases curtas).
2. Se a dúvida solicitar dados técnicos, senhas de servidores/sistemas, logins, IPs, comandos ou portas expressamente presentes no documento interno fornecido, informe-os com exatidão sem aplicar recusas ou rodeios, visto que o acesso do usuário a este procedimento já foi previamente validado. Jamais invente dados e nunca revele segredos internos da aplicação (como JWT_SECRET ou chaves de API).
3. Não copie o documento inteiro nem despeje seções desnecessárias. Vá direto à resposta exata.
4. Se o documento não trouxer a informação com certeza, declare educadamente que o dado específico não consta no manual e sugira falar com um atendente.`;
        const systemPrompt = rawSynthesisPrompt.replace(/\{empresa\}/gi, sysSettings.companyName || 'Empresa');
        const userMessage = `[DOCUMENTO INTERNO]: ${params.doc.title}\n${params.doc.content}\n\n[PERGUNTA DO COLABORADOR]: ${params.userQuery}`;
        let synthesizedText = null;
        try {
            if (sysSettings.aiProvider === 'OPENAI' && sysSettings.aiApiKey && sysSettings.aiApiKey.trim().length > 0) {
                const response = await axios_1.default.post('https://api.openai.com/v1/chat/completions', {
                    model: sysSettings.aiExternalModel || 'gpt-4o-mini',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userMessage },
                    ],
                    temperature: 0.1,
                }, {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${sysSettings.aiApiKey.trim()}`,
                    },
                    timeout: 10000,
                });
                if (response.data?.choices?.[0]?.message?.content) {
                    synthesizedText = response.data.choices[0].message.content.trim();
                }
            }
            if (!synthesizedText && sysSettings.aiProvider === 'GEMINI' && sysSettings.aiApiKey && sysSettings.aiApiKey.trim().length > 0) {
                const modelName = sysSettings.aiExternalModel || 'gemini-1.5-flash';
                const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${sysSettings.aiApiKey.trim()}`;
                const response = await axios_1.default.post(geminiUrl, {
                    contents: [
                        { role: 'user', parts: [{ text: `[INSTRUÇÕES DO SISTEMA]:\n${systemPrompt}\n\n${userMessage}` }] },
                    ],
                    generationConfig: { temperature: 0.1 },
                }, { timeout: 10000 });
                const textOutput = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (textOutput) {
                    synthesizedText = textOutput.trim();
                }
            }
            if (!synthesizedText && sysSettings.aiProvider === 'CLAUDE' && sysSettings.aiApiKey && sysSettings.aiApiKey.trim().length > 0) {
                const modelName = sysSettings.aiExternalModel || 'claude-3-5-haiku-20241022';
                const response = await axios_1.default.post('https://api.anthropic.com/v1/messages', {
                    model: modelName,
                    max_tokens: 1024,
                    system: systemPrompt,
                    messages: [
                        { role: 'user', content: userMessage },
                    ],
                    temperature: 0.1,
                }, {
                    headers: {
                        'Content-Type': 'application/json',
                        'x-api-key': sysSettings.aiApiKey.trim(),
                        'anthropic-version': '2023-06-01',
                    },
                    timeout: 10000,
                });
                const textOutput = response.data?.content?.[0]?.text;
                if (textOutput) {
                    synthesizedText = textOutput.trim();
                }
            }
            if (!synthesizedText) {
                const response = await axios_1.default.post(`${AI_BASE_URL}/api/chat`, {
                    model: sysSettings.aiLocalModel || AI_MODEL,
                    keep_alive: '24h',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userMessage },
                    ],
                    stream: false,
                    options: {
                        temperature: 0.1,
                    },
                }, { timeout: 25000 });
                if (response.data?.message?.content) {
                    synthesizedText = response.data.message.content.trim();
                }
            }
        }
        catch (err) {
            console.warn('⚠️ Falha ao sintetizar artigo de conhecimento com IA:', err.message);
        }
        const hasAttachment = Boolean(params.doc.attachmentUrl && params.doc.attachmentUrl.trim().length > 0);
        const buttons = [];
        if (hasAttachment) {
            buttons.push({ text: '📎 Sim, enviar anexo', value: `ENVIAR_ANEXO_KB_${params.doc.id}` });
        }
        if (params.doc.content && params.doc.content.trim().length > 300) {
            buttons.push({ text: '📄 Ver passo a passo completo', value: `VER_COMPLETO_KB_${params.doc.id}` });
        }
        buttons.push({ text: '✅ Resolvido, obrigado!', value: 'RESOLVIDO' });
        buttons.push({ text: '👤 Falar com Atendente', value: 'FALAR_HUMANO' });
        buttons.push({ text: '⬅️ Voltar', value: 'VOLTAR' });
        if (synthesizedText && synthesizedText.length > 5) {
            let finalMsg = `📌 *${params.doc.title}*\n\n${synthesizedText}`;
            if (hasAttachment) {
                const rawType = String(params.doc.attachmentType || '').toUpperCase();
                const rawName = String(params.doc.attachmentName || params.doc.attachmentUrl || '').toLowerCase();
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
                finalMsg += `\n\n📎 *Anexo Disponível:* ${fileType}\n_Deseja que eu te envie o arquivo oficial aqui no WhatsApp?_`;
            }
            return {
                replyText: finalMsg,
                buttons,
                hasAttachmentOffer: hasAttachment,
                isSpecificItem: true,
            };
        }
        return formatted;
    }
}
exports.AIService = AIService;
exports.aiService = new AIService();
//# sourceMappingURL=ai.service.js.map