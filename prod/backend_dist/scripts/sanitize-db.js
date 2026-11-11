"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = __importDefault(require("../common/prisma"));
async function sanitizeDatabase() {
    console.log('--- INICIANDO SANITIZAÇÃO DE DADOS ---');
    const targetConv = await prisma_1.default.conversation.findUnique({
        where: { id: '3ed99fa2-c847-4577-b95f-476fb201a998' },
        include: { contact: true },
    });
    if (targetConv) {
        console.log(`Encontrada conversa alvo: ${targetConv.id}, contato: ${targetConv.contact?.name} (${targetConv.contact?.phone})`);
        await prisma_1.default.protocol.updateMany({
            where: { conversationId: targetConv.id },
            data: { conversationId: null },
        });
        await prisma_1.default.notification.deleteMany({ where: { conversationId: targetConv.id } });
        await prisma_1.default.message.deleteMany({ where: { conversationId: targetConv.id } });
        await prisma_1.default.conversation.delete({ where: { id: targetConv.id } });
        console.log(`Conversa ${targetConv.id} excluída com sucesso!`);
    }
    else {
        console.log('Conversa 3ed99fa2-c847-4577-b95f-476fb201a998 não encontrada.');
    }
    const testContacts = await prisma_1.default.contact.findMany({
        where: {
            OR: [
                { phone: '5500000000000' },
                { phone: { contains: '00000000000' } },
                { name: { contains: 'Colaborador de Teste', mode: 'insensitive' } },
                { isSimulated: true },
            ],
        },
        include: {
            conversations: true,
        },
    });
    console.log(`Encontrados ${testContacts.length} contatos de teste/simulação.`);
    for (const contact of testContacts) {
        console.log(`Contato: id=${contact.id}, nome="${contact.name}", phone="${contact.phone}", isSimulated=${contact.isSimulated}`);
        const convIds = contact.conversations.map((c) => c.id);
        if (convIds.length > 0) {
            console.log(`Excluindo dados das conversas do contato ${contact.id}: ${convIds.join(', ')}`);
            await prisma_1.default.protocol.deleteMany({
                where: { contactId: contact.id },
            });
            await prisma_1.default.notification.deleteMany({
                where: { conversationId: { in: convIds } },
            });
            await prisma_1.default.message.deleteMany({
                where: { conversationId: { in: convIds } },
            });
            await prisma_1.default.conversation.deleteMany({
                where: { id: { in: convIds } },
            });
        }
        if (contact.phone === '5500000000000' || contact.phone.includes('00000000000')) {
            await prisma_1.default.contact.update({
                where: { id: contact.id },
                data: { isSimulated: true },
            });
            console.log(`Contato ${contact.id} garantido com isSimulated: true`);
        }
    }
    const leakedConvs = await prisma_1.default.conversation.findMany({
        where: {
            OR: [
                { contact: { phone: '5500000000000' } },
                { contact: { phone: { contains: '00000000000' } } },
                { contact: { name: { contains: 'Colaborador de Teste', mode: 'insensitive' } } },
            ],
        },
        include: { contact: true },
    });
    if (leakedConvs.length > 0) {
        console.log(`Encontradas ${leakedConvs.length} conversas remanescentes de contatos de teste:`);
        for (const c of leakedConvs) {
            console.log(`Excluindo conversa vazada: id=${c.id}, contact=${c.contact?.name} (${c.contact?.phone})`);
            await prisma_1.default.protocol.deleteMany({ where: { conversationId: c.id } });
            await prisma_1.default.notification.deleteMany({ where: { conversationId: c.id } });
            await prisma_1.default.message.deleteMany({ where: { conversationId: c.id } });
            await prisma_1.default.conversation.delete({ where: { id: c.id } });
        }
    }
    const orphanProtocols = await prisma_1.default.protocol.deleteMany({
        where: {
            OR: [
                { contact: { phone: '5500000000000' } },
                { contact: { phone: { contains: '00000000000' } } },
                { contact: { name: { contains: 'Colaborador de Teste', mode: 'insensitive' } } },
            ],
        },
    });
    console.log(`Protocolos de teste limpos: ${orphanProtocols.count}`);
    console.log('--- SANITIZAÇÃO CONCLUÍDA COM SUCESSO ---');
}
sanitizeDatabase()
    .catch((e) => {
    console.error('Erro na sanitização:', e);
    process.exit(1);
})
    .finally(() => prisma_1.default.$disconnect());
//# sourceMappingURL=sanitize-db.js.map