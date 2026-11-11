"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const departments_service_1 = require("./departments.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/', async (req, res) => {
    try {
        const includeInactive = req.query.includeInactive === 'true';
        const departments = await departments_service_1.departmentsService.listDepartments(includeInactive);
        res.json(departments);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Erro ao listar setores.' });
    }
});
router.post('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { name, description, colorBadge, order } = req.body;
        const department = await departments_service_1.departmentsService.createDepartment({
            name,
            description,
            colorBadge,
            order: order !== undefined ? Number(order) : undefined,
        });
        res.status(201).json(department);
    }
    catch (error) {
        res.status(400).json({ error: error.message || 'Erro ao criar setor.' });
    }
});
router.put('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, colorBadge, active, order } = req.body;
        const department = await departments_service_1.departmentsService.updateDepartment(id, {
            name,
            description,
            colorBadge,
            active,
            order,
        });
        res.json(department);
    }
    catch (error) {
        res.status(400).json({ error: error.message || 'Erro ao atualizar setor.' });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id } = req.params;
        await departments_service_1.departmentsService.deleteDepartment(id);
        res.json({ success: true, message: 'Setor removido com sucesso.' });
    }
    catch (error) {
        res.status(400).json({ error: error.message || 'Erro ao remover setor.' });
    }
});
exports.default = router;
//# sourceMappingURL=departments.controller.js.map