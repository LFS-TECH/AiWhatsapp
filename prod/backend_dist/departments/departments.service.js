"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.departmentsService = exports.DepartmentsService = exports.DEFAULT_DEPARTMENTS = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
exports.DEFAULT_DEPARTMENTS = [
    { name: 'TI / Suporte', description: 'Tecnologia da Informação e Suporte Técnico', colorBadge: '#3b82f6', order: 1 },
    { name: 'Financeiro', description: 'Contas a Pagar/Receber, Tesouraria e Caixa', colorBadge: '#10b981', order: 2 },
    { name: 'Recursos Humanos / DP', description: 'RH, Departamento Pessoal e Gestão de Pessoas', colorBadge: '#a855f7', order: 3 },
    { name: 'Produção / Fábrica', description: 'Operações industriais, fábrica e chão de fábrica', colorBadge: '#f59e0b', order: 4 },
    { name: 'Compras / Suprimentos', description: 'Aquisições, cotações e compras corporativas', colorBadge: '#06b6d4', order: 5 },
    { name: 'Comercial / Vendas', description: 'Vendas, prospecção e atendimento comercial', colorBadge: '#ec4899', order: 6 },
    { name: 'Logística / Expedição', description: 'Armazenamento, frete e expedição de mercadorias', colorBadge: '#6366f1', order: 7 },
    { name: 'Diretoria', description: 'Diretoria Executiva e Gestão Estratégica', colorBadge: '#ef4444', order: 8 },
];
class DepartmentsService {
    async ensureDefaultDepartments() {
        const count = await prisma_1.default.departmentCatalog.count();
        if (count === 0) {
            for (const dept of exports.DEFAULT_DEPARTMENTS) {
                await prisma_1.default.departmentCatalog.create({
                    data: {
                        name: dept.name,
                        description: dept.description,
                        colorBadge: dept.colorBadge,
                        order: dept.order,
                        active: true,
                    },
                });
            }
        }
    }
    async listDepartments(includeInactive = false) {
        await this.ensureDefaultDepartments();
        return prisma_1.default.departmentCatalog.findMany({
            where: includeInactive ? {} : { active: true },
            orderBy: [{ order: 'asc' }, { name: 'asc' }],
        });
    }
    async getDepartmentById(id) {
        return prisma_1.default.departmentCatalog.findUnique({
            where: { id },
        });
    }
    async createDepartment(data) {
        const trimmedName = data.name.trim();
        if (!trimmedName) {
            throw new Error('O nome do setor é obrigatório.');
        }
        const existing = await prisma_1.default.departmentCatalog.findUnique({
            where: { name: trimmedName },
        });
        if (existing) {
            throw new Error('Já existe um setor cadastrado com este nome.');
        }
        const maxOrder = await prisma_1.default.departmentCatalog.aggregate({
            _max: { order: true },
        });
        const nextOrder = data.order ?? ((maxOrder._max.order || 0) + 1);
        return prisma_1.default.departmentCatalog.create({
            data: {
                name: trimmedName,
                description: data.description?.trim() || null,
                colorBadge: data.colorBadge || '#3b82f6',
                order: nextOrder,
                active: true,
            },
        });
    }
    async updateDepartment(id, data) {
        const current = await prisma_1.default.departmentCatalog.findUnique({ where: { id } });
        if (!current) {
            throw new Error('Setor não encontrado.');
        }
        const updateData = {};
        if (data.name !== undefined) {
            const trimmed = data.name.trim();
            if (!trimmed)
                throw new Error('Nome do setor não pode ser vazio.');
            if (trimmed !== current.name) {
                const conflict = await prisma_1.default.departmentCatalog.findUnique({ where: { name: trimmed } });
                if (conflict && conflict.id !== id) {
                    throw new Error('Já existe outro setor com este nome.');
                }
                updateData.name = trimmed;
                await prisma_1.default.contact.updateMany({
                    where: { department: current.name },
                    data: { department: trimmed },
                });
            }
        }
        if (data.description !== undefined)
            updateData.description = data.description?.trim() || null;
        if (data.colorBadge !== undefined)
            updateData.colorBadge = data.colorBadge;
        if (data.active !== undefined)
            updateData.active = Boolean(data.active);
        if (data.order !== undefined)
            updateData.order = Number(data.order);
        return prisma_1.default.departmentCatalog.update({
            where: { id },
            data: updateData,
        });
    }
    async deleteDepartment(id) {
        const dept = await prisma_1.default.departmentCatalog.findUnique({ where: { id } });
        if (!dept)
            throw new Error('Setor não encontrado.');
        await prisma_1.default.contact.updateMany({
            where: { department: dept.name },
            data: { department: null },
        });
        return prisma_1.default.departmentCatalog.delete({
            where: { id },
        });
    }
}
exports.DepartmentsService = DepartmentsService;
exports.departmentsService = new DepartmentsService();
//# sourceMappingURL=departments.service.js.map