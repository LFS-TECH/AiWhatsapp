"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prompts_service_1 = require("./prompts.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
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
            contact: { name: 'João Silva', phone: '5527999990001', isEmployee: true, department: 'Produção', unit: 'Linhares' },
            conversation: { status: 'AI_ACTIVE', priority: 'NORMAL' },
            variables: { nome: 'João Silva', problema: 'Computador não liga' },
        });
        return res.json({ prompt: preview });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=prompts.controller.js.map