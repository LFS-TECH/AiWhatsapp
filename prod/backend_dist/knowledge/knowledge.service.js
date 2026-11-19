"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.knowledgeService = exports.KnowledgeService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
const audit_service_1 = require("../audit/audit.service");
class KnowledgeService {
    async listDocuments(params) {
        const where = {};
        if (params?.category && params.category !== 'Todos') {
            where.category = params.category;
        }
        if (params?.accessLevel && params.accessLevel !== 'ALL') {
            where.accessLevel = params.accessLevel;
        }
        if (params?.department && params.department !== 'ALL') {
            if (params.department === 'GLOBAL') {
                where.isGlobalDepartment = true;
            }
            else {
                where.OR = [
                    { isGlobalDepartment: true },
                    { targetDepartments: { contains: params.department, mode: 'insensitive' } },
                ];
            }
        }
        if (params?.search) {
            const searchCond = [
                { title: { contains: params.search, mode: 'insensitive' } },
                { content: { contains: params.search, mode: 'insensitive' } },
                { tags: { contains: params.search, mode: 'insensitive' } },
            ];
            if (where.OR) {
                where.AND = [{ OR: where.OR }, { OR: searchCond }];
                delete where.OR;
            }
            else {
                where.OR = searchCond;
            }
        }
        return prisma_1.default.knowledgeDocument.findMany({
            where,
            orderBy: { updatedAt: 'desc' },
        });
    }
    async getDocumentById(id) {
        return prisma_1.default.knowledgeDocument.findUnique({
            where: { id },
        });
    }
    async createDocument(data, user) {
        const isPublic = data.accessLevel === 'PUBLIC';
        let targetDeptsStr = '[]';
        let isGlobal = true;

        if (isPublic) {
            // Regra de Negócio: Artigos Públicos NUNCA podem ter restrição de setor. Acesso universal.
            isGlobal = true;
            targetDeptsStr = '[]';
        } else {
            if (Array.isArray(data.targetDepartments)) {
                targetDeptsStr = JSON.stringify(data.targetDepartments);
            }
            else if (typeof data.targetDepartments === 'string') {
                targetDeptsStr = data.targetDepartments;
            }
            if (data.isGlobalDepartment !== undefined) {
                isGlobal = Boolean(data.isGlobalDepartment);
            } else if (targetDeptsStr && targetDeptsStr !== '[]' && targetDeptsStr !== '["Geral"]') {
                isGlobal = false;
            }
        }
        const doc = await prisma_1.default.knowledgeDocument.create({
            data: {
                title: data.title,
                category: data.category || 'Geral',
                content: data.content,
                quickSummary: data.quickSummary || null,
                tags: data.tags,
                accessLevel: isPublic ? 'PUBLIC' : 'INTERNAL',
                author: data.author || user?.name || 'Administrador',
                createdById: user?.id || null,
                createdByName: user?.name || 'Administrador TI',
                updatedById: user?.id || null,
                updatedByName: user?.name || 'Administrador TI',
                version: 1,
                attachmentUrl: data.attachmentUrl || null,
                attachmentName: data.attachmentName || null,
                attachmentType: data.attachmentType || null,
                attachedContacts: data.attachedContacts || null,
                attachedButtons: data.attachedButtons || null,
                aiBehaviorPrompt: data.aiBehaviorPrompt || null,
                hasSchedule: Boolean(data.hasSchedule),
                scheduleDays: data.scheduleDays || null,
                scheduleStartTime: data.scheduleStartTime || null,
                scheduleEndTime: data.scheduleEndTime || null,
                scheduleTimezone: data.scheduleTimezone || 'America/Sao_Paulo',
                outOfScheduleBehavior: data.outOfScheduleBehavior || 'DIAGNOSTIC_OUTSIDE',
                outOfScheduleContent: data.outOfScheduleContent || null,
                isGlobalDepartment: isGlobal,
                targetDepartments: targetDeptsStr,
            },
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'CRIAR_DOCUMENTO',
            entity: 'KnowledgeDocument',
            entityId: doc.id,
            newValue: doc,
        });
        return doc;
    }
    async updateDocument(id, data, user) {
        const current = await prisma_1.default.knowledgeDocument.findUnique({ where: { id } });
        if (!current) {
            throw new Error('Documento não encontrado.');
        }
        const currentVersion = current.version || 1;
        await prisma_1.default.knowledgeDocumentVersion.create({
            data: {
                documentId: current.id,
                version: currentVersion,
                title: current.title,
                category: current.category,
                content: current.content,
                quickSummary: current.quickSummary,
                tags: current.tags,
                accessLevel: current.accessLevel,
                attachmentUrl: current.attachmentUrl,
                attachmentName: current.attachmentName,
                attachmentType: current.attachmentType,
                attachedContacts: current.attachedContacts,
                aiBehaviorPrompt: current.aiBehaviorPrompt,
                hasSchedule: current.hasSchedule,
                scheduleDays: current.scheduleDays,
                scheduleStartTime: current.scheduleStartTime,
                scheduleEndTime: current.scheduleEndTime,
                scheduleTimezone: current.scheduleTimezone,
                outOfScheduleBehavior: current.outOfScheduleBehavior,
                outOfScheduleContent: current.outOfScheduleContent,
                attachedButtons: current.attachedButtons,
                isGlobalDepartment: current.isGlobalDepartment,
                targetDepartments: current.targetDepartments,
                savedById: user?.id || null,
                savedByName: user?.name || 'Administrador TI',
                changeLog: data.changeLog || (`Edição para versão ${currentVersion + 1}`),
            },
        });
        const updateData = { ...data };
        delete updateData.removeAttachment;
        delete updateData.changeLog;

        const effectiveAccessLevel = data.accessLevel !== undefined ? data.accessLevel : current.accessLevel;
        if (effectiveAccessLevel === 'PUBLIC') {
            // Regra de Negócio: Artigos Públicos NUNCA podem ter restrição de setor. Acesso universal.
            updateData.accessLevel = 'PUBLIC';
            updateData.isGlobalDepartment = true;
            updateData.targetDepartments = '[]';
        } else {
            if (data.targetDepartments !== undefined) {
                if (Array.isArray(data.targetDepartments)) {
                    updateData.targetDepartments = JSON.stringify(data.targetDepartments);
                }
                else if (typeof data.targetDepartments === 'string') {
                    updateData.targetDepartments = data.targetDepartments;
                }
            }
            if (data.isGlobalDepartment !== undefined) {
                updateData.isGlobalDepartment = Boolean(data.isGlobalDepartment);
            } else if (updateData.targetDepartments && updateData.targetDepartments !== '[]' && updateData.targetDepartments !== '["Geral"]') {
                updateData.isGlobalDepartment = false;
            }
        }
        if (data.removeAttachment) {
            updateData.attachmentUrl = null;
            updateData.attachmentName = null;
            updateData.attachmentType = null;
        }
        updateData.version = currentVersion + 1;
        updateData.updatedById = user?.id || null;
        updateData.updatedByName = user?.name || 'Administrador TI';
        const updatedDoc = await prisma_1.default.knowledgeDocument.update({
            where: { id },
            data: updateData,
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'EDITAR_DOCUMENTO',
            entity: 'KnowledgeDocument',
            entityId: id,
            previousValue: current,
            newValue: updatedDoc,
        });
        return updatedDoc;
    }
    async getDocumentVersions(documentId) {
        return prisma_1.default.knowledgeDocumentVersion.findMany({
            where: { documentId },
            orderBy: { version: 'desc' },
        });
    }
    async restoreVersion(documentId, versionId, user) {
        const targetVersion = await prisma_1.default.knowledgeDocumentVersion.findUnique({
            where: { id: versionId },
        });
        if (!targetVersion || targetVersion.documentId !== documentId) {
            throw new Error('Versão do documento não encontrada.');
        }
        const current = await prisma_1.default.knowledgeDocument.findUnique({
            where: { id: documentId },
        });
        if (!current) {
            throw new Error('Documento não encontrado.');
        }
        const currentVersion = current.version || 1;
        const newVersion = currentVersion + 1;
        await prisma_1.default.knowledgeDocumentVersion.create({
            data: {
                documentId: current.id,
                version: currentVersion,
                title: current.title,
                category: current.category,
                content: current.content,
                quickSummary: current.quickSummary,
                tags: current.tags,
                accessLevel: current.accessLevel,
                attachmentUrl: current.attachmentUrl,
                attachmentName: current.attachmentName,
                attachmentType: current.attachmentType,
                attachedContacts: current.attachedContacts,
                aiBehaviorPrompt: current.aiBehaviorPrompt,
                hasSchedule: current.hasSchedule,
                scheduleDays: current.scheduleDays,
                scheduleStartTime: current.scheduleStartTime,
                scheduleEndTime: current.scheduleEndTime,
                scheduleTimezone: current.scheduleTimezone,
                outOfScheduleBehavior: current.outOfScheduleBehavior,
                outOfScheduleContent: current.outOfScheduleContent,
                attachedButtons: current.attachedButtons,
                isGlobalDepartment: current.isGlobalDepartment,
                targetDepartments: current.targetDepartments,
                savedById: user?.id || null,
                savedByName: user?.name || 'Administrador TI',
                changeLog: `Backup pré-restauração da versão ${targetVersion.version}`,
            },
        });
        const isRestoredPublic = targetVersion.accessLevel === 'PUBLIC';
        const restoredDoc = await prisma_1.default.knowledgeDocument.update({
            where: { id: documentId },
            data: {
                title: targetVersion.title,
                category: targetVersion.category,
                content: targetVersion.content,
                quickSummary: targetVersion.quickSummary,
                tags: targetVersion.tags,
                accessLevel: targetVersion.accessLevel,
                attachmentUrl: targetVersion.attachmentUrl,
                attachmentName: targetVersion.attachmentName,
                attachmentType: targetVersion.attachmentType,
                attachedContacts: targetVersion.attachedContacts,
                aiBehaviorPrompt: targetVersion.aiBehaviorPrompt,
                hasSchedule: targetVersion.hasSchedule,
                scheduleDays: targetVersion.scheduleDays,
                scheduleStartTime: targetVersion.scheduleStartTime,
                scheduleEndTime: targetVersion.scheduleEndTime,
                scheduleTimezone: targetVersion.scheduleTimezone,
                outOfScheduleBehavior: targetVersion.outOfScheduleBehavior,
                outOfScheduleContent: targetVersion.outOfScheduleContent,
                attachedButtons: targetVersion.attachedButtons,
                isGlobalDepartment: isRestoredPublic ? true : targetVersion.isGlobalDepartment,
                targetDepartments: isRestoredPublic ? '[]' : targetVersion.targetDepartments,
                version: newVersion,
                updatedById: user?.id || null,
                updatedByName: user?.name || 'Administrador TI',
            },
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'RESTAURAR_VERSAO',
            entity: 'KnowledgeDocument',
            entityId: documentId,
            details: {
                restoredFromVersion: targetVersion.version,
                newVersion,
            },
        });
        return restoredDoc;
    }
    async toggleDocumentActive(id, active, user) {
        const current = await prisma_1.default.knowledgeDocument.findUnique({ where: { id } });
        if (!current) {
            throw new Error('Documento não encontrado.');
        }
        const newActive = active !== undefined ? active : !current.active;
        const updatedDoc = await prisma_1.default.knowledgeDocument.update({
            where: { id },
            data: {
                active: newActive,
                updatedById: user?.id || null,
                updatedByName: user?.name || 'Administrador TI',
            },
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: newActive ? 'HABILITAR_DOCUMENTO' : 'DESABILITAR_DOCUMENTO',
            entity: 'KnowledgeDocument',
            entityId: id,
            details: { active: newActive },
        });
        return updatedDoc;
    }
    async deleteDocument(id, user) {
        const doc = await prisma_1.default.knowledgeDocument.findUnique({ where: { id } });
        if (!doc)
            throw new Error('Documento não encontrado.');
        await prisma_1.default.knowledgeDocument.delete({
            where: { id },
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'EXCLUIR_DOCUMENTO',
            entity: 'KnowledgeDocument',
            entityId: id,
            previousValue: doc,
        });
        return { success: true };
    }
    async listCategories() {
        let categories = await prisma_1.default.knowledgeCategory.findMany({
            orderBy: [{ order: 'asc' }, { name: 'asc' }],
        });
        if (categories.length === 0) {
            const defaultPresets = [
                { name: 'Protheus', description: 'ERP TOTVS Protheus, módulos e rotinas', colorBadge: '#6366f1', order: 1 },
                { name: 'Rede & VPN', description: 'Rede corporativa, conexões VPN e acessos remotos', colorBadge: '#3b82f6', order: 2 },
                { name: 'Impressoras', description: 'Impressoras térmicas, Zebra e laser de rede', colorBadge: '#06b6d4', order: 3 },
                { name: 'Hardware', description: 'Equipamentos, notebooks, periféricos e estações', colorBadge: '#f59e0b', order: 4 },
                { name: 'Sistemas Internos', description: 'Portais internos, intranet e ferramentas corporativas', colorBadge: '#10b981', order: 5 },
                { name: 'Geral', description: 'Procedimentos gerais e guias técnicos diversos', colorBadge: '#64748b', order: 6 },
            ];
            for (const preset of defaultPresets) {
                await prisma_1.default.knowledgeCategory.upsert({
                    where: { name: preset.name },
                    update: {},
                    create: preset,
                }).catch(() => { });
            }
            categories = await prisma_1.default.knowledgeCategory.findMany({
                orderBy: [{ order: 'asc' }, { name: 'asc' }],
            });
        }
        return categories;
    }
    async createCategory(data, user) {
        const cleanName = data.name.trim();
        if (!cleanName)
            throw new Error('Nome da categoria é obrigatório.');
        const existing = await prisma_1.default.knowledgeCategory.findUnique({
            where: { name: cleanName },
        });
        if (existing) {
            throw new Error(`A categoria "${cleanName}" já existe.`);
        }
        const count = await prisma_1.default.knowledgeCategory.count();
        const created = await prisma_1.default.knowledgeCategory.create({
            data: {
                name: cleanName,
                description: data.description?.trim() || null,
                colorBadge: data.colorBadge || '#6366f1',
                order: count + 1,
                active: true,
            },
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'CRIAR_CATEGORIA_CONHECIMENTO',
            entity: 'KnowledgeCategory',
            entityId: created.id,
            newValue: created,
        }).catch(() => {});
        return created;
    }
    async updateCategory(id, data, user) {
        const current = await prisma_1.default.knowledgeCategory.findUnique({ where: { id } });
        if (!current)
            throw new Error('Categoria não encontrada.');
        const updateData = {};
        if (data.name !== undefined) {
            const cleanName = data.name.trim();
            if (!cleanName)
                throw new Error('Nome da categoria não pode ser vazio.');
            updateData.name = cleanName;
            if (cleanName !== current.name) {
                await prisma_1.default.knowledgeDocument.updateMany({
                    where: { category: current.name },
                    data: { category: cleanName },
                });
            }
        }
        if (data.description !== undefined)
            updateData.description = data.description?.trim() || null;
        if (data.colorBadge !== undefined)
            updateData.colorBadge = data.colorBadge;
        if (data.active !== undefined)
            updateData.active = Boolean(data.active);
        const updated = await prisma_1.default.knowledgeCategory.update({
            where: { id },
            data: updateData,
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'EDITAR_CATEGORIA_CONHECIMENTO',
            entity: 'KnowledgeCategory',
            entityId: id,
            previousValue: current,
            newValue: updated,
        }).catch(() => {});
        return updated;
    }
    async deleteCategory(id, user) {
        const current = await prisma_1.default.knowledgeCategory.findUnique({ where: { id } });
        if (!current)
            throw new Error('Categoria não encontrada.');
        const docCount = await prisma_1.default.knowledgeDocument.count({
            where: { category: current.name },
        });
        if (docCount > 0) {
            await prisma_1.default.knowledgeDocument.updateMany({
                where: { category: current.name },
                data: { category: 'Geral' },
            });
        }
        const deleted = await prisma_1.default.knowledgeCategory.delete({
            where: { id },
        });
        await audit_service_1.auditService.logAction({
            userId: user?.id || null,
            action: 'EXCLUIR_CATEGORIA_CONHECIMENTO',
            entity: 'KnowledgeCategory',
            entityId: id,
            previousValue: current,
        }).catch(() => {});
        return deleted;
    }
}
exports.KnowledgeService = KnowledgeService;
exports.knowledgeService = new KnowledgeService();
//# sourceMappingURL=knowledge.service.js.map