"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const prisma_1 = __importDefault(require("../common/prisma"));
const auth_middleware_1 = require("../auth/auth.middleware");
const test_flows_seeder_1 = require("./test-flows.seeder");
const router = (0, express_1.Router)();
const uploadDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'documents');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path_1.default.extname(file.originalname);
        cb(null, `anexo-fluxo-${uniqueSuffix}${ext}`);
    },
});
const ALLOWED_FLOW_EXTS = new Set([
    '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif',
    '.mp3', '.ogg', '.wav', '.m4a', '.mp4', '.mov',
    '.docx', '.xlsx', '.csv', '.txt', '.zip'
]);
const upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname || '').toLowerCase();
        if (!ALLOWED_FLOW_EXTS.has(ext)) {
            return cb(new Error(`Tipo de anexo proibido ("${ext}"). Apenas mídias e documentos são permitidos.`));
        }
        cb(null, true);
    },
});
router.use(auth_middleware_1.authMiddleware);
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
        }
        const mime = req.file.mimetype;
        let type = 'DOCUMENT';
        if (mime === 'application/pdf' || req.file.originalname.toLowerCase().endsWith('.pdf')) {
            type = 'PDF';
        }
        else if (mime.startsWith('video/') || req.file.originalname.match(/\.(mp4|mov|avi)$/i)) {
            type = 'VIDEO';
        }
        else if (mime.startsWith('image/') || req.file.originalname.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
            type = 'IMAGE';
        }
        else if (mime.startsWith('audio/') || req.file.originalname.match(/\.(mp3|ogg|wav|m4a|aac)$/i)) {
            type = 'AUDIO';
        }
        const fileUrl = `/storage/documents/${req.file.filename}`;
        return res.status(201).json({
            success: true,
            url: fileUrl,
            name: req.file.originalname,
            type,
            size: req.file.size,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/', async (req, res) => {
    try {
        const { status } = req.query;
        const where = {};
        if (status === 'active')
            where.active = true;
        else if (status === 'inactive')
            where.active = false;
        const flows = await prisma_1.default.flow.findMany({
            where,
            include: { nodes: { orderBy: { positionY: 'asc' } } },
            orderBy: [{ priorityLevel: 'asc' }, { createdAt: 'desc' }],
        });
        return res.json(flows);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id', async (req, res) => {
    try {
        const flow = await prisma_1.default.flow.findUnique({
            where: { id: req.params.id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        if (!flow)
            return res.status(404).json({ error: 'Fluxo não encontrado.' });
        return res.json(flow);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/install-welcome-flow', async (req, res) => {
    try {
        const result = await (0, test_flows_seeder_1.installWelcomeFlow)();
        return res.json(result);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/install-test-flows', async (req, res) => {
    try {
        const result = await (0, test_flows_seeder_1.installTestFlows)();
        return res.json(result);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { name, description, active, priorityLevel } = req.body;
        if (!name) {
            return res.status(400).json({ error: 'Nome do fluxo é obrigatório.' });
        }
        const numPriority = priorityLevel !== undefined ? Math.max(1, Number(priorityLevel)) : 2;
        if (numPriority === 1) {
            await prisma_1.default.flow.updateMany({
                where: { priorityLevel: 1 },
                data: { priorityLevel: 2 },
            });
        }
        const flow = await prisma_1.default.flow.create({
            data: {
                name,
                description: description || null,
                active: active !== undefined ? Boolean(active) : false,
                priorityLevel: numPriority,
            },
        });
        const startNode = await prisma_1.default.flowNode.create({
            data: {
                flowId: flow.id,
                type: 'START',
                name: 'Início do Fluxo',
                configuration: JSON.stringify({ next: null }),
                positionY: 0,
            },
        });
        await prisma_1.default.flow.update({
            where: { id: flow.id },
            data: { initialNodeId: startNode.id },
        });
        const fullFlow = await prisma_1.default.flow.findUnique({
            where: { id: flow.id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        return res.status(201).json(fullFlow);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.put('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { name, description, active, initialNodeId, priorityLevel, isPriority, smartParameters } = req.body;
        const data = {};
        if (name !== undefined)
            data.name = name;
        if (description !== undefined)
            data.description = description;
        if (active !== undefined)
            data.active = Boolean(active);
        if (initialNodeId !== undefined)
            data.initialNodeId = initialNodeId;
        if (smartParameters !== undefined) {
            data.smartParameters = typeof smartParameters === 'string' ? smartParameters : JSON.stringify(smartParameters);
        }
        if (priorityLevel !== undefined) {
            const numPriority = Math.max(1, Number(priorityLevel));
            data.priorityLevel = numPriority;
            if (numPriority === 1) {
                await prisma_1.default.flow.updateMany({
                    where: {
                        id: { not: req.params.id },
                        priorityLevel: 1,
                    },
                    data: { priorityLevel: 2 },
                });
            }
        }
        if (isPriority !== undefined)
            data.isPriority = Boolean(isPriority);
        const updated = await prisma_1.default.flow.update({
            where: { id: req.params.id },
            data,
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        return res.json(updated);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id/smart-parameters', async (req, res) => {
    try {
        const flow = await prisma_1.default.flow.findUnique({
            where: { id: req.params.id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        if (!flow) {
            return res.status(404).json({ error: 'Fluxo não encontrado' });
        }
        let params = {};
        try {
            params = flow.smartParameters ? JSON.parse(flow.smartParameters) : {};
        }
        catch {
            params = {};
        }
        return res.json({
            flowId: flow.id,
            flowName: flow.name,
            smartParameters: {
                enabled: params.enabled ?? (flow.id === 'flow_triagem'),
                autoDetectCollaborator: params.autoDetectCollaborator ?? true,
                autoDetectExternal: params.autoDetectExternal ?? true,
                directProblemCapture: params.directProblemCapture ?? true,
                collabTargetNodeId: params.collabTargetNodeId || 'node_flow_triagem_confirm_data',
                externalTargetNodeId: params.externalTargetNodeId || 'node_flow_triagem_external',
                newContactTargetNodeId: params.newContactTargetNodeId || 'node_flow_triagem_collab_question',
            },
            nodes: flow.nodes,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.put('/:id/smart-parameters', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { enabled, autoDetectCollaborator, autoDetectExternal, directProblemCapture, collabTargetNodeId, externalTargetNodeId, newContactTargetNodeId, } = req.body;
        const flow = await prisma_1.default.flow.findUnique({
            where: { id: req.params.id },
        });
        if (!flow) {
            return res.status(404).json({ error: 'Fluxo não encontrado' });
        }
        let current = {};
        try {
            current = flow.smartParameters ? JSON.parse(flow.smartParameters) : {};
        }
        catch { }
        const updatedParams = {
            ...current,
            ...(enabled !== undefined ? { enabled: Boolean(enabled) } : {}),
            ...(autoDetectCollaborator !== undefined ? { autoDetectCollaborator: Boolean(autoDetectCollaborator) } : {}),
            ...(autoDetectExternal !== undefined ? { autoDetectExternal: Boolean(autoDetectExternal) } : {}),
            ...(directProblemCapture !== undefined ? { directProblemCapture: Boolean(directProblemCapture) } : {}),
            ...(collabTargetNodeId !== undefined ? { collabTargetNodeId } : {}),
            ...(externalTargetNodeId !== undefined ? { externalTargetNodeId } : {}),
            ...(newContactTargetNodeId !== undefined ? { newContactTargetNodeId } : {}),
        };
        const updated = await prisma_1.default.flow.update({
            where: { id: req.params.id },
            data: {
                smartParameters: JSON.stringify(updatedParams),
            },
        });
        return res.json({
            flowId: updated.id,
            flowName: updated.name,
            smartParameters: updatedParams,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.delete('/:id', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const flowCount = await prisma_1.default.flow.count();
        if (flowCount <= 1) {
            return res.status(400).json({
                error: 'Não é possível excluir o único fluxo do sistema. Crie outro fluxo antes de excluir este.',
            });
        }
        await prisma_1.default.flow.delete({
            where: { id: req.params.id },
        });
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/duplicate', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const original = await prisma_1.default.flow.findUnique({
            where: { id: req.params.id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        if (!original) {
            return res.status(404).json({ error: 'Fluxo original não encontrado.' });
        }
        const newFlow = await prisma_1.default.flow.create({
            data: {
                name: `${original.name} (Cópia)`,
                description: original.description ? `${original.description} (Cópia)` : null,
                active: false,
                priorityLevel: original.priorityLevel || 1,
            },
        });
        const idMap = {};
        for (const node of original.nodes) {
            const createdNode = await prisma_1.default.flowNode.create({
                data: {
                    flowId: newFlow.id,
                    type: node.type,
                    name: node.name,
                    configuration: node.configuration,
                    positionX: node.positionX,
                    positionY: node.positionY,
                },
            });
            idMap[node.id] = createdNode.id;
        }
        const createdNodes = await prisma_1.default.flowNode.findMany({
            where: { flowId: newFlow.id },
        });
        for (const node of createdNodes) {
            try {
                const config = JSON.parse(node.configuration || '{}');
                let changed = false;
                if (config.next && idMap[config.next]) {
                    config.next = idMap[config.next];
                    changed = true;
                }
                if (Array.isArray(config.buttons)) {
                    config.buttons = config.buttons.map((b) => {
                        if (b.next && idMap[b.next]) {
                            return { ...b, next: idMap[b.next] };
                        }
                        return b;
                    });
                    changed = true;
                }
                if (changed) {
                    await prisma_1.default.flowNode.update({
                        where: { id: node.id },
                        data: { configuration: JSON.stringify(config) },
                    });
                }
            }
            catch { }
        }
        if (original.initialNodeId && idMap[original.initialNodeId]) {
            await prisma_1.default.flow.update({
                where: { id: newFlow.id },
                data: { initialNodeId: idMap[original.initialNodeId] },
            });
        }
        const finalFlow = await prisma_1.default.flow.findUnique({
            where: { id: newFlow.id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        return res.status(201).json(finalFlow);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/nodes', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { type, name, configuration, positionY, positionX } = req.body;
        if (!name || !type) {
            return res.status(400).json({ error: 'Nome e tipo do nó são obrigatórios.' });
        }
        const flow = await prisma_1.default.flow.findUnique({
            where: { id: req.params.id },
            include: { nodes: true },
        });
        if (!flow) {
            return res.status(404).json({ error: 'Fluxo não encontrado.' });
        }
        const configStr = typeof configuration === 'object'
            ? JSON.stringify(configuration)
            : configuration || '{}';
        const count = flow.nodes.length;
        const posY = positionY !== undefined ? positionY : count * 100;
        const node = await prisma_1.default.flowNode.create({
            data: {
                flowId: req.params.id,
                type,
                name,
                configuration: configStr,
                positionY: posY,
                positionX: positionX || 0,
            },
        });
        if (type !== 'START') {
            const startNode = flow.nodes.find((n) => n.type === 'START');
            if (startNode) {
                try {
                    const startCfg = JSON.parse(startNode.configuration || '{}');
                    if (!startCfg.next) {
                        startCfg.next = node.id;
                        await prisma_1.default.flowNode.update({
                            where: { id: startNode.id },
                            data: { configuration: JSON.stringify(startCfg) },
                        });
                    }
                }
                catch { }
            }
        }
        return res.status(201).json(node);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.put('/:id/nodes/:nodeId', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { type, name, configuration, positionY, positionX } = req.body;
        const data = {};
        if (type !== undefined)
            data.type = type;
        if (name !== undefined)
            data.name = name;
        if (configuration !== undefined) {
            data.configuration =
                typeof configuration === 'object'
                    ? JSON.stringify(configuration)
                    : configuration;
        }
        if (positionY !== undefined)
            data.positionY = positionY;
        if (positionX !== undefined)
            data.positionX = positionX;
        const node = await prisma_1.default.flowNode.update({
            where: { id: req.params.nodeId },
            data,
        });
        return res.json(node);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.delete('/:id/nodes/:nodeId', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id: flowId, nodeId } = req.params;
        const siblingNodes = await prisma_1.default.flowNode.findMany({
            where: { flowId, NOT: { id: nodeId } },
        });
        for (const node of siblingNodes) {
            let cfg = {};
            let changed = false;
            try {
                cfg = JSON.parse(node.configuration || '{}');
            }
            catch { }
            if (cfg.next === nodeId) {
                cfg.next = null;
                changed = true;
            }
            if (cfg.timeoutNext === nodeId) {
                cfg.timeoutNext = null;
                changed = true;
            }
            if (Array.isArray(cfg.buttons)) {
                cfg.buttons.forEach((b) => {
                    if (b.next === nodeId) {
                        b.next = null;
                        changed = true;
                    }
                });
            }
            if (changed) {
                await prisma_1.default.flowNode.update({
                    where: { id: node.id },
                    data: { configuration: JSON.stringify(cfg) },
                });
            }
        }
        const flow = await prisma_1.default.flow.findUnique({ where: { id: flowId } });
        if (flow && flow.initialNodeId === nodeId) {
            await prisma_1.default.flow.update({
                where: { id: flowId },
                data: { initialNodeId: null },
            });
        }
        await prisma_1.default.flowNode.delete({
            where: { id: nodeId },
        });
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/save-canvas', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id } = req.params;
        const { nodes = [], edges = [], motivo = '' } = req.body;

        const flow = await prisma_1.default.flow.findUnique({
            where: { id },
            include: { nodes: true },
        });
        if (!flow) {
            return res.status(404).json({ error: 'Fluxo não encontrado.' });
        }

        // 1. Criar ponto de restauração com motivo
        const formattedDate = new Date().toLocaleString('pt-BR');
        const reasonText = (motivo && motivo.trim()) ? motivo.trim() : 'Edição visual no editor';
        const backupName = `Backup (${formattedDate}): ${reasonText}`;
        const flowBackupsDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id);
        if (!fs_1.default.existsSync(flowBackupsDir)) {
            fs_1.default.mkdirSync(flowBackupsDir, { recursive: true });
        }
        const backupId = `backup_${Date.now()}`;
        const backupData = {
            id: backupId,
            flowId: id,
            name: backupName,
            type: 'AUTO',
            motivo: reasonText,
            createdAt: new Date().toISOString(),
            nodeCount: flow.nodes.length,
            flow: {
                id: flow.id,
                name: flow.name,
                description: flow.description,
                active: flow.active,
                initialNodeId: flow.initialNodeId,
                smartParameters: flow.smartParameters,
                priorityLevel: flow.priorityLevel,
            },
            nodes: flow.nodes.map((n) => ({
                id: n.id,
                flowId: n.flowId,
                type: n.type,
                name: n.name,
                configuration: n.configuration,
                positionX: n.positionX,
                positionY: n.positionY,
            }))
        };
        fs_1.default.writeFileSync(path_1.default.join(flowBackupsDir, `${backupId}.json`), JSON.stringify(backupData, null, 2), 'utf-8');

        // 2. Registrar no log de auditoria
        try {
            const { auditService } = require('../audit/audit.service');
            await auditService.logAction({
                userId: req.user?.id,
                action: 'EDITAR_FLUXO',
                entity: 'Flow',
                entityId: flow.id,
                previousValue: { nodesCount: flow.nodes.length },
                newValue: { nodesCount: nodes.length, motivo: reasonText },
                details: { motivo: reasonText, backupId, flowName: flow.name },
                ipAddress: req.ip || req.headers['x-forwarded-for'] || null,
            });
        } catch (auditErr) {
            console.error('[FlowsController] Erro ao registrar auditoria:', auditErr);
        }

        // 3. Processar conexões de edges para montar configuration.next e buttons.next
        const canvasNodes = nodes.filter((n) => n.type !== 'EXTERNAL_FLOW' && !n.id.startsWith('ext_flow_'));
        const outgoingEdges = new Map();
        for (const edge of edges) {
            if (!outgoingEdges.has(edge.source)) outgoingEdges.set(edge.source, []);
            outgoingEdges.get(edge.source).push(edge);
        }

        const preparedNodes = canvasNodes.map((cn) => {
            let cfg = {};
            try {
                cfg = typeof cn.data?.config === 'object' ? { ...cn.data.config } : JSON.parse(cn.configuration || '{}');
            } catch {
                cfg = {};
            }

            const edgesFromNode = outgoingEdges.get(cn.id) || [];
            const defaultEdge = edgesFromNode.find((e) => !e.sourceHandle || e.sourceHandle === 'output');

            if (defaultEdge) {
                if (defaultEdge.target.startsWith('ext_flow_')) {
                    cfg.targetFlowId = defaultEdge.target.replace('ext_flow_', '');
                    cfg.next = null;
                } else {
                    cfg.next = defaultEdge.target;
                }
            } else if (edgesFromNode.length === 1 && (!cfg.buttons || cfg.buttons.length === 0)) {
                if (edgesFromNode[0].target.startsWith('ext_flow_')) {
                    cfg.targetFlowId = edgesFromNode[0].target.replace('ext_flow_', '');
                    cfg.next = null;
                } else {
                    cfg.next = edgesFromNode[0].target;
                }
            }

            if (Array.isArray(cfg.buttons)) {
                for (let i = 0; i < cfg.buttons.length; i++) {
                    const btnEdge = edgesFromNode.find((e) => e.sourceHandle === `btn-${i}`);
                    if (btnEdge) {
                        if (btnEdge.target.startsWith('ext_flow_')) {
                            cfg.buttons[i].targetFlowId = btnEdge.target.replace('ext_flow_', '');
                            cfg.buttons[i].next = null;
                        } else {
                            cfg.buttons[i].next = btnEdge.target;
                        }
                    }
                }
            }

            return {
                id: cn.id,
                type: cn.type,
                name: cn.data?.label || cn.name || cn.id,
                configuration: JSON.stringify(cfg),
                positionX: cn.position?.x ?? cn.positionX ?? 0,
                positionY: cn.position?.y ?? cn.positionY ?? 0,
            };
        });

        // 4. Sincronização atômica dos nós no banco de dados
        const canvasNodeIds = new Set(preparedNodes.map((n) => n.id));
        const dbNodesToDelete = flow.nodes.filter((dn) => !canvasNodeIds.has(dn.id)).map((dn) => dn.id);

        await prisma_1.default.$transaction(async (tx) => {
            if (dbNodesToDelete.length > 0) {
                await tx.flowNode.deleteMany({
                    where: { id: { in: dbNodesToDelete }, flowId: id }
                });
            }

            for (const pn of preparedNodes) {
                await tx.flowNode.upsert({
                    where: { id: pn.id },
                    create: {
                        id: pn.id,
                        flowId: id,
                        type: pn.type,
                        name: pn.name,
                        configuration: pn.configuration,
                        positionX: pn.positionX,
                        positionY: pn.positionY,
                    },
                    update: {
                        type: pn.type,
                        name: pn.name,
                        configuration: pn.configuration,
                        positionX: pn.positionX,
                        positionY: pn.positionY,
                    }
                });
            }

            const startNode = preparedNodes.find((n) => n.type === 'START') || preparedNodes[0];
            const shouldUpdateInitial = !flow.initialNodeId || dbNodesToDelete.includes(flow.initialNodeId);
            if (shouldUpdateInitial && startNode) {
                await tx.flow.update({
                    where: { id },
                    data: { initialNodeId: startNode.id }
                });
            }
        });

        // 5. Retornar fluxo completo e atualizado
        const updatedFlow = await prisma_1.default.flow.findUnique({
            where: { id },
            include: { nodes: { orderBy: { positionY: 'asc' } } }
        });

        return res.json({
            success: true,
            flow: updatedFlow,
            backupId,
            message: 'Fluxo salvo com sucesso!'
        });
    } catch (err) {
        console.error('[FlowsController] Erro ao salvar canvas:', err);
        return res.status(500).json({ error: err.message });
    }
});
router.put('/:id/nodes-positions', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { positions } = req.body;
        if (Array.isArray(positions)) {
            await Promise.all(positions.map((p) => prisma_1.default.flowNode.update({
                where: { id: p.id },
                data: {
                    positionX: Math.round(Number(p.positionX) || 0),
                    positionY: Math.round(Number(p.positionY) || 0),
                },
            })));
        }
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/:id/backups', async (req, res) => {
    try {
        const { id } = req.params;
        if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
            return res.status(400).json({ error: 'Identificador de fluxo inválido.' });
        }
        const flowBackupsDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id);
        if (!fs_1.default.existsSync(flowBackupsDir)) {
            return res.json([]);
        }
        const files = fs_1.default.readdirSync(flowBackupsDir).filter((f) => f.endsWith('.json'));
        const backups = [];
        for (const f of files) {
            try {
                const content = JSON.parse(fs_1.default.readFileSync(path_1.default.join(flowBackupsDir, f), 'utf-8'));
                backups.push({
                    id: content.id || f.replace('.json', ''),
                    flowId: id,
                    name: content.name || 'Backup',
                    type: content.type || 'AUTO',
                    createdAt: content.createdAt || new Date().toISOString(),
                    nodeCount: content.nodeCount || (content.nodes ? content.nodes.length : 0),
                });
            }
            catch { }
        }
        backups.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return res.json(backups);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/backups', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, type = 'MANUAL' } = req.body;
        const flow = await prisma_1.default.flow.findUnique({
            where: { id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        if (!flow) {
            return res.status(404).json({ error: 'Fluxo não encontrado.' });
        }
        const flowBackupsDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id);
        if (!fs_1.default.existsSync(flowBackupsDir)) {
            fs_1.default.mkdirSync(flowBackupsDir, { recursive: true });
        }
        const backupId = `backup_${Date.now()}`;
        const nowIso = new Date().toISOString();
        const formattedDate = new Date().toLocaleString('pt-BR');
        const backupName = name || (type === 'AUTO' ? `Backup automático (${formattedDate})` : `Ponto de Restauração (${formattedDate})`);
        const backupData = {
            id: backupId,
            flowId: id,
            name: backupName,
            type,
            createdAt: nowIso,
            nodeCount: flow.nodes.length,
            flow: {
                id: flow.id,
                name: flow.name,
                description: flow.description,
                active: flow.active,
                initialNodeId: flow.initialNodeId,
                smartParameters: flow.smartParameters,
                priorityLevel: flow.priorityLevel,
            },
            nodes: flow.nodes.map((n) => ({
                id: n.id,
                flowId: n.flowId,
                type: n.type,
                name: n.name,
                configuration: n.configuration,
                positionX: n.positionX,
                positionY: n.positionY,
            })),
        };
        fs_1.default.writeFileSync(path_1.default.join(flowBackupsDir, `${backupId}.json`), JSON.stringify(backupData, null, 2), 'utf-8');
        return res.status(201).json({
            id: backupId,
            flowId: id,
            name: backupData.name,
            type: backupData.type,
            createdAt: backupData.createdAt,
            nodeCount: backupData.nodeCount,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.post('/:id/backups/:backupId/restore', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id, backupId } = req.params;
        if (!/^[a-zA-Z0-9_-]+$/.test(id) || !/^[a-zA-Z0-9_-]+$/.test(backupId)) {
            return res.status(400).json({ error: 'Parâmetro de identificação inválido.' });
        }
        const filePath = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id, `${backupId}.json`);
        if (!fs_1.default.existsSync(filePath)) {
            return res.status(404).json({ error: 'Arquivo de backup não encontrado.' });
        }
        const backupData = JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
        if (!backupData.nodes || !Array.isArray(backupData.nodes)) {
            return res.status(400).json({ error: 'Dados do backup inválidos ou corrompidos.' });
        }
        try {
            const currentFlow = await prisma_1.default.flow.findUnique({
                where: { id },
                include: { nodes: true },
            });
            if (currentFlow) {
                const safetyId = `backup_${Date.now()}_pre_restore`;
                const flowBackupsDir = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id);
                fs_1.default.writeFileSync(path_1.default.join(flowBackupsDir, `${safetyId}.json`), JSON.stringify({
                    id: safetyId,
                    flowId: id,
                    name: `Backup de Segurança (Antes de restaurar "${backupData.name}")`,
                    type: 'AUTO',
                    createdAt: new Date().toISOString(),
                    nodeCount: currentFlow.nodes.length,
                    flow: currentFlow,
                    nodes: currentFlow.nodes,
                }, null, 2), 'utf-8');
            }
        }
        catch (secErr) {
            console.warn('Erro ao salvar backup de segurança pré-restauração:', secErr);
        }
        await prisma_1.default.flowNode.deleteMany({
            where: { flowId: id },
        });
        for (const n of backupData.nodes) {
            await prisma_1.default.flowNode.create({
                data: {
                    id: n.id,
                    flowId: id,
                    type: n.type,
                    name: n.name,
                    configuration: typeof n.configuration === 'object'
                        ? JSON.stringify(n.configuration)
                        : n.configuration || '{}',
                    positionX: Number(n.positionX) || 0,
                    positionY: Number(n.positionY) || 0,
                },
            });
        }
        const flowUpdates = {};
        if (backupData.flow?.initialNodeId)
            flowUpdates.initialNodeId = backupData.flow.initialNodeId;
        if (backupData.flow?.name)
            flowUpdates.name = backupData.flow.name;
        if (backupData.flow?.description !== undefined)
            flowUpdates.description = backupData.flow.description;
        if (backupData.flow?.smartParameters !== undefined)
            flowUpdates.smartParameters = backupData.flow.smartParameters;
        if (Object.keys(flowUpdates).length > 0) {
            await prisma_1.default.flow.update({
                where: { id },
                data: flowUpdates,
            });
        }
        const restoredFlow = await prisma_1.default.flow.findUnique({
            where: { id },
            include: { nodes: { orderBy: { positionY: 'asc' } } },
        });
        return res.json({
            success: true,
            message: 'Fluxo restaurado com sucesso.',
            flow: restoredFlow,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.put('/:id/backups/:backupId', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id, backupId } = req.params;
        if (!/^[a-zA-Z0-9_-]+$/.test(id) || !/^[a-zA-Z0-9_-]+$/.test(backupId)) {
            return res.status(400).json({ error: 'Parâmetro de identificação inválido.' });
        }
        const { name } = req.body;
        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'O nome da versão não pode ficar vazio.' });
        }
        const filePath = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id, `${backupId}.json`);
        if (!fs_1.default.existsSync(filePath)) {
            return res.status(404).json({ error: 'Arquivo de backup não encontrado.' });
        }
        const backupData = JSON.parse(fs_1.default.readFileSync(filePath, 'utf-8'));
        backupData.name = name.trim();
        fs_1.default.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf-8');
        return res.json({
            success: true,
            backup: {
                id: backupData.id,
                flowId: backupData.flowId,
                name: backupData.name,
                type: backupData.type,
                createdAt: backupData.createdAt,
                nodeCount: backupData.nodeCount,
            },
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.delete('/:id/backups/:backupId', (0, auth_middleware_1.roleMiddleware)(['ADMIN']), async (req, res) => {
    try {
        const { id, backupId } = req.params;
        if (!/^[a-zA-Z0-9_-]+$/.test(id) || !/^[a-zA-Z0-9_-]+$/.test(backupId)) {
            return res.status(400).json({ error: 'Parâmetro de identificação inválido.' });
        }
        const filePath = path_1.default.resolve(process.env.STORAGE_PATH || './storage', 'flow_backups', id, `${backupId}.json`);
        if (fs_1.default.existsSync(filePath)) {
            fs_1.default.unlinkSync(filePath);
        }
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=flows.controller.js.map