"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../auth/auth.middleware");
const audit_service_1 = require("./audit.service");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.use((req, res, next) => {
    if (req.user?.role !== 'ADMIN') {
        return res.status(403).json({
            error: 'Acesso negado. Apenas administradores podem consultar a auditoria do sistema.',
        });
    }
    next();
});
router.get('/stats', async (req, res) => {
    try {
        const stats = await audit_service_1.auditService.getAuditStats();
        return res.json(stats);
    }
    catch (error) {
        console.error('[AuditController] Erro ao buscar estatísticas de auditoria:', error);
        return res.status(500).json({ error: 'Erro ao buscar estatísticas de auditoria.' });
    }
});
router.get('/', async (req, res) => {
    try {
        const { page, limit, userId, action, entity, search, startDate, endDate } = req.query;
        const result = await audit_service_1.auditService.listLogs({
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
            userId: typeof userId === 'string' ? userId : undefined,
            action: typeof action === 'string' ? action : undefined,
            entity: typeof entity === 'string' ? entity : undefined,
            search: typeof search === 'string' ? search : undefined,
            startDate: typeof startDate === 'string' ? startDate : undefined,
            endDate: typeof endDate === 'string' ? endDate : undefined,
        });
        return res.json(result);
    }
    catch (error) {
        console.error('[AuditController] Erro ao listar logs de auditoria:', error);
        return res.status(500).json({ error: 'Erro ao listar logs de auditoria.' });
    }
});
exports.default = router;
//# sourceMappingURL=audit.controller.js.map