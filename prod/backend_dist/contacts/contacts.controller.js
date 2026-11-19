"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const contacts_service_1 = require("./contacts.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/', async (req, res) => {
    try {
        const search = req.query.search;
        const filter = req.query.filter;
        const department = req.query.department;
        const contacts = await contacts_service_1.contactsService.listContacts(search, filter, department);
        return res.json(contacts);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/bulk-department', async (req, res) => {
    try {
        const { contactIds, department } = req.body;
        if (!Array.isArray(contactIds) || contactIds.length === 0) {
            return res.status(400).json({ error: 'Nenhum contato selecionado.' });
        }
        const result = await contacts_service_1.contactsService.bulkUpdateDepartment(contactIds, department);
        return res.json({
            success: true,
            count: result.count,
            updatedCount: result.updatedCount,
            ignoredCount: result.ignoredCount,
            ignoredContacts: result.ignoredContacts,
        });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/bulk-knowledge-base', async (req, res) => {
    try {
        const { contactIds, allowKnowledgeBase } = req.body;
        if (!Array.isArray(contactIds) || contactIds.length === 0) {
            return res.status(400).json({ error: 'Nenhum contato selecionado.' });
        }
        const result = await contacts_service_1.contactsService.bulkUpdateKnowledgeBase(contactIds, allowKnowledgeBase);
        return res.json({ success: true, count: result.count });
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/', async (req, res) => {
    try {
        const { phone, name, isEmployee, matricula, department, departments, unit, whatsappId, allowKnowledgeBase, isIgnored, status } = req.body;
        if (!phone) {
            return res.status(400).json({ error: 'Telefone é obrigatório.' });
        }
        const isEmployeeBool = Boolean(isEmployee);
        const contact = await contacts_service_1.contactsService.upsertContact({
            phone,
            whatsappId,
            name,
            isEmployee: isEmployeeBool,
            matricula: isEmployeeBool ? matricula : null,
            department: isEmployeeBool ? department : null,
            departments: isEmployeeBool ? departments : '[]',
            unit,
            allowKnowledgeBase: isEmployeeBool ? Boolean(allowKnowledgeBase) : false,
            isIgnored,
            status,
        });
        return res.status(201).json(contact);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { phone, name, isEmployee, matricula, department, departments, unit, whatsappId, allowKnowledgeBase, isIgnored, status } = req.body;
        const isEmployeeBool = isEmployee !== undefined ? Boolean(isEmployee) : undefined;
        const contact = await contacts_service_1.contactsService.updateContact(id, {
            phone,
            name,
            isEmployee: isEmployeeBool,
            matricula: isEmployeeBool === false ? null : matricula,
            department: isEmployeeBool === false ? null : department,
            departments: isEmployeeBool === false ? '[]' : departments,
            unit,
            whatsappId,
            allowKnowledgeBase: isEmployeeBool === false ? false : allowKnowledgeBase,
            isIgnored,
            status,
        });
        return res.json(contact);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.patch('/:id/toggle-ignore', async (req, res) => {
    try {
        const { id } = req.params;
        const contact = await contacts_service_1.contactsService.toggleIgnore(id);
        return res.json(contact);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['PENDING', 'ACTIVE', 'IGNORED'].includes(status)) {
            return res.status(400).json({ error: 'Status inválido.' });
        }
        const contact = await contacts_service_1.contactsService.updateStatus(id, status);
        return res.json(contact);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.delete('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const result = await contacts_service_1.contactsService.deleteAllContacts();
        return res.json({
            success: true,
            message: 'Todos os contatos foram excluídos com sucesso.',
            count: result.count,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id } = req.params;
        await contacts_service_1.contactsService.deleteContact(id);
        return res.json({ success: true, message: 'Contato salvo excluído com sucesso.' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/sync-device', async (req, res) => {
    return res.status(400).json({
        error: 'A sincronização direta com o aparelho foi desativada. Para cadastrar contatos, utilize a importação via arquivo vCard (.vcf).',
    });
});
router.post('/import-file', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { fileContent, fileName } = req.body;
        if (!fileContent || typeof fileContent !== 'string') {
            return res.status(400).json({ error: 'Conteúdo do arquivo não fornecido.' });
        }
        const result = await contacts_service_1.contactsService.importContactsFromFile(fileContent, fileName || 'contatos.vcf');
        return res.json({
            success: true,
            message: `${result.created} novos contatos criados e ${result.updated} atualizados a partir do arquivo (${result.totalFound} encontrados).`,
            ...result,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=contacts.controller.js.map