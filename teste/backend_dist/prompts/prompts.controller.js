"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prompts_service_1 = require("./prompts.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const system_settings_service_1 = require("../settings/system-settings.service");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/directives', async (req, res) => {
    try {
        const s = system_settings_service_1.systemSettingsService.getSettings();
        return res.json({
            systemPromptRoot: s.systemPromptRoot || system_settings_service_1.DEFAULT_SETTINGS?.systemPromptRoot || '',
            aiSynthesisPrompt: s.aiSynthesisPrompt || system_settings_service_1.DEFAULT_SETTINGS?.aiSynthesisPrompt || '',
            aiSecurityGuidelines: s.aiSecurityGuidelines || system_settings_service_1.DEFAULT_SETTINGS?.aiSecurityGuidelines || '',
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.put('/directives', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { systemPromptRoot, aiSynthesisPrompt, aiSecurityGuidelines } = req.body;
        const updatePayload = {};
        if (systemPromptRoot !== undefined)
            updatePayload.systemPromptRoot = String(systemPromptRoot);
        if (aiSynthesisPrompt !== undefined)
            updatePayload.aiSynthesisPrompt = String(aiSynthesisPrompt);
        if (aiSecurityGuidelines !== undefined)
            updatePayload.aiSecurityGuidelines = String(aiSecurityGuidelines);
        const updated = system_settings_service_1.systemSettingsService.updateSettings(updatePayload);
        return res.json({
            success: true,
            directives: {
                systemPromptRoot: updated.systemPromptRoot,
                aiSynthesisPrompt: updated.aiSynthesisPrompt,
                aiSecurityGuidelines: updated.aiSecurityGuidelines,
            }
        });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.get('/', async (req, res) => {
    try {
        const instructions = await prompts_service_1.promptsService.listInstructions();
        return res.json(instructions);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const instruction = await prompts_service_1.promptsService.createInstruction(req.body);
        return res.status(201).json(instruction);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.put('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const updated = await prompts_service_1.promptsService.updateInstruction(req.params.id, req.body, req.user?.email);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        await prompts_service_1.promptsService.deleteInstruction(req.params.id);
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.get('/preview', async (req, res) => {
    try {
        const preview = await prompts_service_1.promptsService.buildLayeredPrompt({
            contact: { name: 'Cliente Demonstração', phone: '5511999990000', isEmployee: false, department: 'Atendimento Geral', unit: 'Matriz' },
            conversation: { status: 'AI_ACTIVE', priority: 'NORMAL' },
            variables: { nome: 'Cliente Demonstração', solicitacao: 'Dúvida sobre atendimento' },
        });
        return res.json({ prompt: preview });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=prompts.controller.js.map