"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.historySyncService = exports.HistorySyncService = void 0;
const prisma_1 = __importDefault(require("../common/prisma"));
const socket_1 = require("../gateway/socket");
class HistorySyncService {
    async importHistory(_data) {
        console.log('ℹ️ [HistorySync] Importação de mensagens e histórico antigo desativada. Operação ignorada.');
        return {
            importedChatsCount: 0,
            importedCount: 0,
            disabled: true,
        };
    }
    async updateContacts(contactsList) {
        if (!contactsList || !Array.isArray(contactsList))
            return { updated: 0 };
        let updated = 0;
        for (const c of contactsList) {
            const cleanPhone = (c.id || '').replace(/\D/g, '');
            const newName = (c.name || '').trim();
            if (!cleanPhone || !newName)
                continue;
            if (newName === 'Atendente' || newName.startsWith('Contato ') || newName.includes('@lid'))
                continue;
            const cleanWId = (c.whatsappId || '').replace(/\D/g, '');
            try {
                const orClauses = [{ phone: cleanPhone }];
                if (cleanWId) {
                    orClauses.push({ whatsappId: c.whatsappId });
                    orClauses.push({ whatsappId: cleanWId });
                    orClauses.push({ phone: cleanWId });
                }
                if (c.id) {
                    orClauses.push({ whatsappId: c.id });
                }
                if (cleanPhone.length >= 10 && cleanPhone.length <= 13) {
                    orClauses.push({ phone: { endsWith: cleanPhone.slice(-10) } });
                }
                const contact = await prisma_1.default.contact.findFirst({
                    where: { OR: orClauses },
                });
                if (contact) {
                    const currentIsGeneric = !contact.name ||
                        contact.name.startsWith('Contato ') ||
                        contact.name.includes('@lid') ||
                        contact.name === contact.phone ||
                        contact.name === 'Atendente';
                    const dataToUpdate = {};
                    if (currentIsGeneric || contact.name !== newName) {
                        dataToUpdate.name = newName;
                    }
                    const isCurrentPhoneLid = contact.phone.length > 13;
                    const isNewPhoneReal = cleanPhone.length >= 10 && cleanPhone.length <= 13;
                    if (isCurrentPhoneLid && isNewPhoneReal) {
                        const conflict = await prisma_1.default.contact.findUnique({ where: { phone: cleanPhone } });
                        if (!conflict || conflict.id === contact.id) {
                            dataToUpdate.phone = cleanPhone;
                            if (contact.phone) {
                                dataToUpdate.whatsappId = contact.phone;
                            }
                        }
                    }
                    if (Object.keys(dataToUpdate).length > 0) {
                        const updatedContact = await prisma_1.default.contact.update({
                            where: { id: contact.id },
                            data: dataToUpdate,
                        });
                        const conversation = await prisma_1.default.conversation.findFirst({
                            where: { contactId: contact.id, isSimulated: false },
                        });
                        if (conversation) {
                            (0, socket_1.emitConversationUpdated)({ ...conversation, contact: updatedContact });
                        }
                        updated++;
                    }
                }
            }
            catch (err) {
                console.error(`Erro ao atualizar contato ${cleanPhone}:`, err.message);
            }
        }
        if (updated > 0) {
            console.log(`📇 Agenda de contatos sincronizada: ${updated} contato(s) atualizado(s) com nomes reais.`);
        }
        return { updated };
    }
}
exports.HistorySyncService = HistorySyncService;
exports.historySyncService = new HistorySyncService();
//# sourceMappingURL=history-sync.service.js.map