"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactsService = exports.ContactsService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
const socket_1 = require("../gateway/socket");
class ContactsService {
    async listContacts(search, filter, department) {
        const isGroupsTab = filter === 'groups';
        const where = {
            isDeleted: false,
            isSimulated: false,
            AND: [
                {
                    OR: [
                        { whatsappId: null },
                        { whatsappId: { not: { contains: '@g.us' } } },
                    ],
                },
            ],
        };
        if (department && department !== 'ALL') {
            if (department === 'NONE') {
                where.AND.push({
                    AND: [
                        { OR: [{ department: null }, { department: '' }] },
                        { OR: [{ departments: null }, { departments: '[]' }, { departments: '' }] },
                    ],
                });
            }
            else {
                where.AND.push({
                    OR: [
                        { department: department },
                        { departments: { contains: `"${department}"` } },
                        { departments: { contains: department, mode: 'insensitive' } },
                    ],
                });
            }
        }
        if (isGroupsTab) {
            where.AND.push({
                department: { startsWith: 'Membro: ' },
            });
        }
        else {
            where.AND.push({
                OR: [
                    { department: null },
                    { department: { not: 'Grupo WhatsApp' } },
                ],
            }, {
                OR: [
                    { department: null },
                    { department: { not: { startsWith: 'Membro: ' } } },
                ],
            });
            if (filter === 'ignored') {
                where.status = 'IGNORED';
            }
            else if (filter === 'active') {
                where.status = 'ACTIVE';
            }
            else if (filter === 'pending') {
                where.status = 'PENDING';
            }
        }
        if (search) {
            where.AND.push({
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search } },
                    { whatsappId: { contains: search } },
                    { matricula: { contains: search } },
                    { department: { contains: search, mode: 'insensitive' } },
                    { departments: { contains: search, mode: 'insensitive' } },
                ],
            });
        }
        return prisma_1.default.contact.findMany({
            where,
            orderBy: { updatedAt: 'desc' },
            take: 200,
        });
    }
    async findByPhone(phone) {
        const cleanPhone = phone.replace(/\D/g, '');
        return prisma_1.default.contact.findFirst({
            where: {
                OR: [
                    { phone: cleanPhone },
                    { phone: { endsWith: cleanPhone.slice(-8) } },
                ],
            },
        });
    }
    async upsertContact(data) {
        let cleanPhone = data.phone.replace(/\D/g, '');
        if ((cleanPhone.length === 10 || cleanPhone.length === 11) && !data.phone.includes('@lid')) {
            cleanPhone = `55${cleanPhone}`;
        }
        const rawWhatsappId = data.whatsappId ? data.whatsappId.replace(/@.*$/, '').trim() : undefined;
        const isLidOrLongId = cleanPhone.length > 13 && !cleanPhone.startsWith('55');
        const effectiveWhatsappId = rawWhatsappId || (isLidOrLongId ? cleanPhone : undefined);
        const phoneWith55 = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
        const phoneWithout55 = cleanPhone.startsWith('55') ? cleanPhone.slice(2) : cleanPhone;
        let finalDepts = undefined;
        if (data.departments !== undefined) {
            if (Array.isArray(data.departments)) {
                finalDepts = data.departments.map((d) => String(d).trim()).filter(Boolean);
            }
            else if (typeof data.departments === 'string') {
                try {
                    const parsed = JSON.parse(data.departments);
                    if (Array.isArray(parsed)) {
                        finalDepts = parsed.map((d) => String(d).trim()).filter(Boolean);
                    }
                    else if (data.departments.trim()) {
                        finalDepts = [data.departments.trim()];
                    }
                }
                catch {
                    if (data.departments.trim()) {
                        finalDepts = data.departments.split(',').map((d) => d.trim()).filter(Boolean);
                    }
                }
            }
        }
        else if (data.department) {
            finalDepts = [data.department.trim()];
        }
        const effectiveDepartment = finalDepts && finalDepts.length > 0
            ? finalDepts[0]
            : data.department !== undefined
                ? data.department && data.department.trim() !== ''
                    ? data.department.trim()
                    : null
                : undefined;
        const effectiveDepartmentsJson = finalDepts !== undefined ? JSON.stringify(finalDepts) : undefined;
        const searchConditions = [
            { phone: cleanPhone },
            { phone: phoneWith55 },
            { phone: phoneWithout55 },
        ];
        if (effectiveWhatsappId) {
            searchConditions.push({ whatsappId: effectiveWhatsappId });
            searchConditions.push({ phone: effectiveWhatsappId });
        }
        if (cleanPhone.length >= 10 && !isLidOrLongId) {
            searchConditions.push({ phone: { endsWith: cleanPhone.slice(-10) } });
        }
        const existingCandidates = await prisma_1.default.contact.findMany({
            where: {
                OR: searchConditions,
            },
            include: {
                conversations: {
                    select: { id: true, status: true, satisfactionSurveyStatus: true, updatedAt: true },
                },
            },
        });
        let existing = null;
        if (existingCandidates.length > 1) {
            existingCandidates.sort((a, b) => {
                const aHasPendingCsat = a.conversations.some((c) => ['PENDING_RATING', 'ASKED_REASON', 'PENDING_REASON'].includes(c.satisfactionSurveyStatus || ''));
                const bHasPendingCsat = b.conversations.some((c) => ['PENDING_RATING', 'ASKED_REASON', 'PENDING_REASON'].includes(c.satisfactionSurveyStatus || ''));
                if (aHasPendingCsat && !bHasPendingCsat)
                    return -1;
                if (!aHasPendingCsat && bHasPendingCsat)
                    return 1;
                const aIsReal = a.phone.length <= 13 && a.phone.startsWith('55');
                const bIsReal = b.phone.length <= 13 && b.phone.startsWith('55');
                if (aIsReal && !bIsReal)
                    return -1;
                if (!aIsReal && bIsReal)
                    return 1;
                return b.conversations.length - a.conversations.length;
            });
            const primary = existingCandidates[0];
            const duplicates = existingCandidates.slice(1);
            for (const dup of duplicates) {
                await prisma_1.default.conversation.updateMany({
                    where: { contactId: dup.id },
                    data: { contactId: primary.id },
                });
                await prisma_1.default.protocol.updateMany({
                    where: { contactId: dup.id },
                    data: { contactId: primary.id },
                });
                try {
                    await prisma_1.default.contact.delete({ where: { id: dup.id } });
                }
                catch { }
            }
            existing = primary;
        }
        else if (existingCandidates.length === 1) {
            existing = existingCandidates[0];
        }
        if (existing) {
            const hasOfficialName = existing.name && !existing.name.startsWith('Contato ') && existing.name.length > 1;
            const isManualUpdate = data.isEmployee !== undefined || data.matricula !== undefined;
            const finalName = isManualUpdate ? (data.name || existing.name) : (hasOfficialName ? existing.name : (data.name || existing.name));
            let safePhone = existing.phone;
            if (!isLidOrLongId && cleanPhone && cleanPhone !== existing.phone && cleanPhone.length <= 13) {
                const conflict = await prisma_1.default.contact.findUnique({ where: { phone: cleanPhone } });
                if (!conflict || conflict.id === existing.id) {
                    safePhone = cleanPhone;
                }
            }
            const isEmployee = data.isEmployee !== undefined ? Boolean(data.isEmployee) : existing.isEmployee;
            const isGroup = existing.department === 'Grupo WhatsApp' || (existing.department && existing.department.startsWith('Membro: ')) || data.department === 'Grupo WhatsApp';

            let finalDeptToSave;
            let finalDeptsJsonToSave;
            if (isGroup) {
                finalDeptToSave = effectiveDepartment !== undefined ? effectiveDepartment : existing.department;
                finalDeptsJsonToSave = effectiveDepartmentsJson !== undefined ? effectiveDepartmentsJson : existing.departments;
            } else if (!isEmployee) {
                // Regra de Negócio: Colaboradores externos NUNCA podem ter setores vinculados
                finalDeptToSave = null;
                finalDeptsJsonToSave = '[]';
            } else {
                finalDeptToSave = effectiveDepartment !== undefined ? effectiveDepartment : existing.department;
                finalDeptsJsonToSave = effectiveDepartmentsJson !== undefined ? effectiveDepartmentsJson : existing.departments;
            }

            try {
                return await prisma_1.default.contact.update({
                    where: { id: existing.id },
                    data: {
                        name: finalName,
                        phone: safePhone,
                        whatsappId: effectiveWhatsappId || existing.whatsappId,
                        isEmployee,
                        matricula: isEmployee ? (data.matricula !== undefined ? data.matricula : existing.matricula) : null,
                        department: finalDeptToSave,
                        departments: finalDeptsJsonToSave,
                        unit: data.unit !== undefined ? data.unit : existing.unit,
                        allowKnowledgeBase: !isEmployee ? false : (data.allowKnowledgeBase !== undefined ? Boolean(data.allowKnowledgeBase) : existing.allowKnowledgeBase),
                        isIgnored: data.isIgnored !== undefined ? Boolean(data.isIgnored) : existing.isIgnored,
                        isSimulated: data.isSimulated !== undefined ? Boolean(data.isSimulated) : existing.isSimulated,
                        status: data.status !== undefined ? data.status : existing.status,
                        active: data.status === 'ACTIVE' ? true : data.status === 'IGNORED' ? false : existing.active,
                        isDeleted: data.isDeleted !== undefined ? Boolean(data.isDeleted) : existing.isDeleted,
                    },
                });
            }
            catch (err) {
                if (err.code === 'P2002') {
                    return await prisma_1.default.contact.update({
                        where: { id: existing.id },
                        data: {
                            name: finalName,
                            whatsappId: effectiveWhatsappId || existing.whatsappId,
                            isEmployee,
                            matricula: isEmployee ? (data.matricula !== undefined ? data.matricula : existing.matricula) : null,
                            department: finalDeptToSave,
                            departments: finalDeptsJsonToSave,
                            unit: data.unit !== undefined ? data.unit : existing.unit,
                            allowKnowledgeBase: data.allowKnowledgeBase !== undefined ? Boolean(data.allowKnowledgeBase) : existing.allowKnowledgeBase,
                            isIgnored: data.isIgnored !== undefined ? Boolean(data.isIgnored) : existing.isIgnored,
                            isSimulated: data.isSimulated !== undefined ? Boolean(data.isSimulated) : existing.isSimulated,
                            status: data.status !== undefined ? data.status : existing.status,
                            active: data.status === 'ACTIVE' ? true : data.status === 'IGNORED' ? false : existing.active,
                            isDeleted: data.isDeleted !== undefined ? Boolean(data.isDeleted) : existing.isDeleted,
                        },
                    });
                }
                throw err;
            }
        }
        const isEmployee = Boolean(data.isEmployee);
        const isGroup = data.department === 'Grupo WhatsApp' || (data.department && data.department.startsWith('Membro: '));
        const finalDepartment = isGroup ? data.department : (isEmployee ? (effectiveDepartment || null) : null);
        const finalDepartments = isGroup ? (effectiveDepartmentsJson || '["Grupo WhatsApp"]') : (isEmployee ? (effectiveDepartmentsJson || '[]') : '[]');
        return prisma_1.default.contact.create({
            data: {
                phone: cleanPhone,
                whatsappId: effectiveWhatsappId || null,
                name: data.name || `Contato ${cleanPhone.slice(-4)}`,
                isEmployee,
                matricula: isEmployee ? data.matricula : null,
                department: finalDepartment,
                departments: finalDepartments,
                unit: data.unit || null,
                allowKnowledgeBase: isEmployee ? (data.allowKnowledgeBase ?? false) : false,
                isIgnored: data.isIgnored ?? false,
                isSimulated: Boolean(data.isSimulated),
                isDeleted: Boolean(data.isDeleted),
                status: data.status || 'ACTIVE',
                active: true,
            },
        });
    }
    async updateContact(id, data) {
        const existing = await prisma_1.default.contact.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Contato não encontrado.');
        }
        const updateData = {};
        if (data.phone !== undefined) {
            let p = data.phone.replace(/\D/g, '');
            if ((p.length === 10 || p.length === 11) && !data.phone.includes('@lid')) {
                p = `55${p}`;
            }
            updateData.phone = p;
        }
        if (data.whatsappId !== undefined)
            updateData.whatsappId = data.whatsappId ? data.whatsappId.trim() : null;
        if (data.name !== undefined)
            updateData.name = data.name.trim();
        if (data.isEmployee !== undefined)
            updateData.isEmployee = Boolean(data.isEmployee);
        if (data.matricula !== undefined)
            updateData.matricula = data.matricula ? data.matricula.trim() : null;

        const isEmployee = data.isEmployee !== undefined ? Boolean(data.isEmployee) : existing.isEmployee;
        const isGroup = existing.department === 'Grupo WhatsApp' || (existing.department && existing.department.startsWith('Membro: ')) || data.department === 'Grupo WhatsApp';

        if (!isGroup && !isEmployee) {
            // Regra de Negócio: Colaboradores externos NUNCA podem ter setores vinculados
            updateData.department = null;
            updateData.departments = '[]';
            updateData.matricula = null;
            updateData.allowKnowledgeBase = false;
        }
        else if (data.departments !== undefined) {
            let finalDepts = [];
            if (Array.isArray(data.departments)) {
                finalDepts = data.departments.map((d) => String(d).trim()).filter(Boolean);
            }
            else if (typeof data.departments === 'string') {
                try {
                    const parsed = JSON.parse(data.departments);
                    if (Array.isArray(parsed)) {
                        finalDepts = parsed.map((d) => String(d).trim()).filter(Boolean);
                    }
                    else if (data.departments.trim()) {
                        finalDepts = [data.departments.trim()];
                    }
                }
                catch {
                    if (data.departments.trim()) {
                        finalDepts = data.departments.split(',').map((d) => d.trim()).filter(Boolean);
                    }
                }
            }
            updateData.departments = JSON.stringify(finalDepts);
            updateData.department = finalDepts[0] || null;
        }
        else if (data.department !== undefined) {
            const cleanDept = data.department && data.department.trim() !== '' ? data.department.trim() : null;
            updateData.department = cleanDept;
            updateData.departments = cleanDept ? JSON.stringify([cleanDept]) : '[]';
        }
        if (data.unit !== undefined)
            updateData.unit = data.unit ? data.unit.trim() : null;
        if (data.allowKnowledgeBase !== undefined)
            updateData.allowKnowledgeBase = isEmployee ? Boolean(data.allowKnowledgeBase) : false;
        if (data.isIgnored !== undefined)
            updateData.isIgnored = Boolean(data.isIgnored);
        if (data.status !== undefined) {
            updateData.status = data.status;
            if (data.status === 'ACTIVE') {
                updateData.isIgnored = false;
                updateData.active = true;
            }
        }
        return prisma_1.default.contact.update({
            where: { id },
            data: updateData,
        });
    }
    async toggleIgnore(id) {
        const contact = await prisma_1.default.contact.findUnique({ where: { id } });
        if (!contact)
            throw new Error('Contato não encontrado.');
        const newIgnored = !contact.isIgnored;
        const updatedContact = await prisma_1.default.contact.update({
            where: { id },
            data: { isIgnored: newIgnored },
        });
        try {
            const activeConvs = await prisma_1.default.conversation.findMany({
                where: {
                    contactId: id,
                    status: { in: ['NEW', 'AI_ACTIVE', 'PAUSED'] },
                },
                include: { contact: true, assignedUser: true },
            });
            for (const conv of activeConvs) {
                const nextStatus = newIgnored ? 'PAUSED' : 'AI_ACTIVE';
                const nextMode = newIgnored ? 'MANUAL' : 'AI_AUTOMATIC';
                const updatedConv = await prisma_1.default.conversation.update({
                    where: { id: conv.id },
                    data: {
                        status: nextStatus,
                        mode: nextMode,
                    },
                    include: { contact: true, assignedUser: true },
                });
                (0, socket_1.emitConversationUpdated)(updatedConv);
            }
        }
        catch (err) {
            console.error('Erro ao sincronizar conversas no toggleIgnore:', err.message);
        }
        return updatedContact;
    }
    async updateStatus(id, status) {
        return prisma_1.default.contact.update({
            where: { id },
            data: {
                status,
                isIgnored: status === 'IGNORED',
                active: status === 'ACTIVE'
            },
        });
    }
    async deleteContact(id) {
        const contact = await prisma_1.default.contact.findUnique({ where: { id } });
        if (!contact)
            return null;
        const convCount = await prisma_1.default.conversation.count({
            where: { contactId: id },
        });
        const protCount = await prisma_1.default.protocol.count({
            where: { contactId: id },
        });
        if (convCount === 0 && protCount === 0) {
            return prisma_1.default.contact.delete({
                where: { id },
            });
        }
        return prisma_1.default.contact.update({
            where: { id },
            data: {
                isDeleted: true,
                active: false,
                isEmployee: false,
                matricula: null,
                department: null,
                departments: '[]',
                allowKnowledgeBase: false,
            },
        });
    }
    async deleteAllContacts() {
        const contactsToDelete = await prisma_1.default.contact.findMany({
            where: {
                isDeleted: false,
                OR: [
                    { department: null },
                    { department: { not: 'Grupo WhatsApp' } },
                ],
            },
            select: { id: true },
        });
        const contactIds = contactsToDelete.map((c) => c.id);
        if (contactIds.length === 0)
            return { count: 0 };
        const convs = await prisma_1.default.conversation.findMany({
            where: { contactId: { in: contactIds } },
            select: { contactId: true },
        });
        const prots = await prisma_1.default.protocol.findMany({
            where: { contactId: { in: contactIds } },
            select: { contactId: true },
        });
        const idsWithHistorySet = new Set([
            ...convs.map((c) => c.contactId),
            ...prots.map((p) => p.contactId),
        ]);
        const idsWithHistory = contactIds.filter((id) => idsWithHistorySet.has(id));
        const idsWithoutHistory = contactIds.filter((id) => !idsWithHistorySet.has(id));
        let updatedCount = 0;
        let deletedCount = 0;
        if (idsWithHistory.length > 0) {
            const resUpdate = await prisma_1.default.contact.updateMany({
                where: { id: { in: idsWithHistory } },
                data: {
                    isDeleted: true,
                    active: false,
                    isEmployee: false,
                    matricula: null,
                    department: null,
                    departments: '[]',
                    allowKnowledgeBase: false,
                },
            });
            updatedCount = resUpdate.count;
        }
        if (idsWithoutHistory.length > 0) {
            const resDelete = await prisma_1.default.contact.deleteMany({
                where: { id: { in: idsWithoutHistory } },
            });
            deletedCount = resDelete.count;
        }
        try {
            const { whatsappService } = require('../whatsapp/whatsapp.service');
            await whatsappService.clearDeviceContacts();
        }
        catch { }
        return { count: updatedCount + deletedCount };
    }
    async syncContactsFromDevice(_deviceContacts) {
        return { total: 0, created: 0, updated: 0 };
    }
    async importContactsFromFile(fileContent, fileName) {
        const isVcf = fileName.toLowerCase().endsWith('.vcf') || fileContent.includes('BEGIN:VCARD');
        const parsedContacts = [];
        if (isVcf) {
            const vcardBlocks = fileContent.split(/BEGIN:VCARD/i);
            for (const block of vcardBlocks) {
                if (!block.trim())
                    continue;
                const lines = block.split(/\r?\n/);
                let name = '';
                let phones = [];
                let org = '';
                let title = '';
                let note = '';
                for (let i = 0; i < lines.length; i++) {
                    let line = lines[i].trim();
                    while (i + 1 < lines.length && (lines[i + 1].startsWith(' ') || lines[i + 1].startsWith('\t'))) {
                        i++;
                        line += lines[i].trim();
                    }
                    if (line.match(/^FN([;:].*)$/i)) {
                        const val = line.replace(/^FN[;:][^:]*:/i, '').replace(/^FN:/i, '').trim();
                        if (val)
                            name = val;
                    }
                    else if (!name && line.match(/^N([;:].*)$/i)) {
                        const parts = line.replace(/^N[;:][^:]*:/i, '').replace(/^N:/i, '').split(';').filter(Boolean);
                        name = parts.reverse().join(' ').trim();
                    }
                    else if (line.match(/^TEL([;:].*)$/i)) {
                        const rawPhone = line.replace(/^TEL[;:][^:]*:/i, '').replace(/^TEL:/i, '').trim();
                        const clean = rawPhone.replace(/\D/g, '');
                        if (clean.length >= 8) {
                            phones.push(clean);
                        }
                    }
                    else if (line.match(/^ORG([;:].*)$/i)) {
                        org = line.replace(/^ORG[;:][^:]*:/i, '').replace(/^ORG:/i, '').replace(/;/g, ' - ').trim();
                    }
                    else if (line.match(/^TITLE([;:].*)$/i)) {
                        title = line.replace(/^TITLE[;:][^:]*:/i, '').replace(/^TITLE:/i, '').trim();
                    }
                    else if (line.match(/^NOTE([;:].*)$/i)) {
                        note = line.replace(/^NOTE[;:][^:]*:/i, '').replace(/^NOTE:/i, '').trim();
                    }
                }
                if (name && phones.length > 0) {
                    for (const p of phones) {
                        let cleanPhone = p;
                        if (cleanPhone.length === 10 || cleanPhone.length === 11) {
                            cleanPhone = `55${cleanPhone}`;
                        }
                        parsedContacts.push({
                            name,
                            phone: cleanPhone,
                            department: org || title || undefined,
                            matricula: note || undefined,
                            unit: undefined,
                        });
                    }
                }
            }
        }
        else {
            const lines = fileContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
            if (lines.length >= 2) {
                const firstLine = lines[0];
                const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
                const parseRow = (row) => {
                    const cells = [];
                    let current = '';
                    let inQuotes = false;
                    for (let i = 0; i < row.length; i++) {
                        const char = row[i];
                        if (char === '"') {
                            inQuotes = !inQuotes;
                        }
                        else if (char === delimiter && !inQuotes) {
                            cells.push(current.trim());
                            current = '';
                        }
                        else {
                            current += char;
                        }
                    }
                    cells.push(current.trim());
                    return cells.map((c) => c.replace(/^"|"$/g, '').trim());
                };
                const headers = parseRow(lines[0]).map((h) => h.toLowerCase().trim());
                const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('nome') || h === 'given name');
                const phoneIdx = headers.findIndex((h) => h.includes('phone') ||
                    h.includes('telefone') ||
                    h.includes('celular') ||
                    h.includes('mobile') ||
                    h.includes('tel'));
                const deptIdx = headers.findIndex((h) => h.includes('department') ||
                    h.includes('setor') ||
                    h.includes('organization') ||
                    h.includes('empresa'));
                const matIdx = headers.findIndex((h) => h.includes('matricula') || h.includes('código') || h === 'id');
                const unitIdx = headers.findIndex((h) => h.includes('unidade') || h.includes('unit') || h.includes('filial'));
                for (let i = 1; i < lines.length; i++) {
                    const row = parseRow(lines[i]);
                    const rawName = nameIdx >= 0 ? row[nameIdx] : '';
                    const rawPhone = phoneIdx >= 0 ? row[phoneIdx] : '';
                    if (!rawName || !rawPhone)
                        continue;
                    let cleanPhone = rawPhone.replace(/\D/g, '');
                    if (cleanPhone.length >= 8) {
                        if (cleanPhone.length === 10 || cleanPhone.length === 11) {
                            cleanPhone = `55${cleanPhone}`;
                        }
                        parsedContacts.push({
                            name: rawName,
                            phone: cleanPhone,
                            department: deptIdx >= 0 ? row[deptIdx] : undefined,
                            matricula: matIdx >= 0 ? row[matIdx] : undefined,
                            unit: unitIdx >= 0 && row[unitIdx] ? row[unitIdx] : undefined,
                        });
                    }
                }
            }
        }
        let created = 0;
        let updated = 0;
        let skipped = 0;
        for (const c of parsedContacts) {
            try {
                const existing = await prisma_1.default.contact.findUnique({
                    where: { phone: c.phone },
                });
                if (existing) {
                    await prisma_1.default.contact.update({
                        where: { id: existing.id },
                        data: {
                            name: !existing.name || existing.name.startsWith('Contato ')
                                ? c.name
                                : existing.name,
                            department: existing.department || c.department || null,
                            matricula: existing.matricula || c.matricula || null,
                            unit: existing.unit || c.unit || null,
                        },
                    });
                    updated++;
                }
                else {
                    await prisma_1.default.contact.create({
                        data: {
                            phone: c.phone,
                            name: c.name,
                            department: c.department || null,
                            matricula: c.matricula || null,
                            unit: c.unit || null,
                            isEmployee: true,
                            status: 'ACTIVE',
                        },
                    });
                    created++;
                }
            }
            catch (err) {
                skipped++;
            }
        }
        return {
            totalFound: parsedContacts.length,
            created,
            updated,
            skipped,
        };
    }
    async bulkUpdateDepartment(contactIds, department) {
        if (!contactIds || contactIds.length === 0)
            return { count: 0, updatedCount: 0, ignoredCount: 0, ignoredContacts: [] };

        const selectedContacts = await prisma_1.default.contact.findMany({
            where: { id: { in: contactIds } },
            select: { id: true, name: true, phone: true, isEmployee: true },
        });

        // Regra de Negócio: Atualizar SOMENTE contatos onde isEmployee === true.
        // Contatos externos não podem ter setores vinculados.
        const eligibleContacts = selectedContacts.filter((c) => c.isEmployee === true);
        const ignoredContacts = selectedContacts.filter((c) => c.isEmployee !== true);

        const deptValue = department && department.trim() !== '' ? department.trim() : null;

        let updatedCount = 0;
        if (eligibleContacts.length > 0) {
            const eligibleIds = eligibleContacts.map((c) => c.id);
            const res = await prisma_1.default.contact.updateMany({
                where: { id: { in: eligibleIds } },
                data: {
                    department: deptValue,
                    departments: deptValue ? JSON.stringify([deptValue]) : '[]',
                },
            });
            updatedCount = res.count;
        }

        return {
            count: updatedCount,
            updatedCount,
            ignoredCount: ignoredContacts.length,
            ignoredContacts: ignoredContacts.map((c) => ({
                id: c.id,
                name: c.name,
                phone: c.phone,
            })),
        };
    }
    async bulkUpdateKnowledgeBase(contactIds, allowKnowledgeBase) {
        if (!contactIds || contactIds.length === 0)
            return { count: 0 };
        const allow = Boolean(allowKnowledgeBase);
        return prisma_1.default.contact.updateMany({
            where: {
                id: { in: contactIds },
                ...(allow ? { isEmployee: true } : {})
            },
            data: { allowKnowledgeBase: allow },
        });
    }
}
exports.ContactsService = ContactsService;
exports.contactsService = new ContactsService();
//# sourceMappingURL=contacts.service.js.map