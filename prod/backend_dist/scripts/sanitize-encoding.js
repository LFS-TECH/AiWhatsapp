"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = __importDefault(require("../common/prisma"));
async function sanitizeEncoding() {
    console.log('--- Corrigindo Codificação UTF-8 de Documentos e Contatos ---');
    await prisma_1.default.knowledgeDocument.update({
        where: { id: 'kb-ti-infra-cluster' },
        data: {
            title: 'Infraestrutura e Acesso a Servidores Críticos',
            quickSummary: 'Acesso ao cluster de produção (exemplo): IP 10.0.1.50, usuário root, chave SSH configurada no cofre de senhas.',
            content: `Procedimento de Gestão e Acesso a Servidores Críticos
Responsável: Equipe de Infraestrutura TI
Setor Autorizado: Exclusivo TI / Suporte

| Servidor | IP Interno | Usuário | Senha / Chave | Função |
| SRV-PROD-CLUSTER | 10.0.1.50 | root | <COFRE_TI_CLUSTER> | Cluster Principal de Banco de Dados |
| SRV-APP-BALANCER | 10.0.1.51 | deploy | <COFRE_TI_BALANCER> | Balanceador de Carga Nginx |
| SW-CORE-MATRIZ | 10.0.1.1 | admin_net | <COFRE_TI_SWITCH> | Switch Core Central |

Em caso de failover do banco, consultar o runbook oficial de alta disponibilidade no cofre da TI.`,
        },
    });
    console.log('✅ Documento TI atualizado com UTF-8 perfeito.');
    await prisma_1.default.knowledgeDocument.update({
        where: { id: 'kb-fin-cnab-remessa' },
        data: {
            title: 'Procedimento de Remessa Bancária CNAB e Pagamentos',
            quickSummary: 'Remessa CNAB: gerar lote na rotina FINA430, validar com duplo fator e consultar credenciais de homologação no cofre do setor.',
            content: `Procedimento de Liberação e Remessa Bancária CNAB 240 / 400
Responsável: Tesouraria e Contas a Pagar
Setor Autorizado: Exclusivo Financeiro

1. Geração do Arquivo: Acessar ERP > Módulo Financeiro (SIGAFIN) > Rotina FINA430 (Geração de Arquivo CNAB).
2. Transmissão: Enviar via VAN Bancária homologada. Horário limite de remessa diária: 16:30.
3. Testes e Homologação Bancária:
   - URL de Testes: https://homolog-banco.empresa.local/cnab
   - Usuário Operador: operador_fin (solicitar senha temporária no cofre financeiro)
4. Assinatura e Liberação: Necessária assinatura de dois procuradores financeiros cadastrados no token físico.`,
        },
    });
    console.log('✅ Documento Financeiro atualizado com UTF-8 perfeito.');
    await prisma_1.default.knowledgeDocument.update({
        where: { id: 'kb-rh-esocial-ponto' },
        data: {
            title: 'Fechamento de Ponto Eletrônico e Transmissão eSocial',
            quickSummary: 'Fechamento mensal de ponto pelo SIGAPON e envio dos eventos S-1200 ao eSocial utilizando o certificado A1 armazenado no cofre de RH.',
            content: `Procedimento de Apuração de Ponto e Envio ao eSocial
Responsável: Departamento Pessoal
Setor Autorizado: Exclusivo Recursos Humanos / DP

1. Apuração de Batidas: Acessar ERP SIGAPON > Miscelânea > Fechamento de Ponto.
2. Tratamento de Inconsistências: Horas extras acima de 2h diárias necessitam de aprovação da gerência.
3. Transmissão ao eSocial (Governo Federal):
   - Módulo TAF rotina TAFXERP.
   - Certificado Digital ICP-Brasil A1: instalado no servidor de aplicação do TAF (senha no cofre do DP).
4. Prazo limite legal: dia 07 de cada mês subsequente às apurações.`,
        },
    });
    console.log('✅ Documento RH atualizado com UTF-8 perfeito.');
    await prisma_1.default.knowledgeDocument.update({
        where: { id: 'kb-prod-onduladeira-bhs' },
        data: {
            title: 'Protocolo de Operação e Segurança da Onduladeira BHS',
            quickSummary: 'Operação da Onduladeira BHS: checagem de pressão a vapor (14 bar), alinhamento de papel kraft e código de reset operacional do painel IHM *#9981#*.',
            content: `Protocolo Técnico de Operação e Parada de Emergência da Onduladeira BHS 2.50m
Responsável: Engenharia de Produção e Manutenção Industrial
Setor Autorizado: Exclusivo Produção / Fábrica

1. Inicialização: Verificar caldeira de vapor (pressão mínima de 14 bar) e aquecimento das mesas de secagem a 160°C.
2. Troca de Facas de Corte e Vinco: Bloquear o painel principal com cadeado LOTO de segurança industrial.
3. Reset do Painel IHM / Diagnóstico de Alarme:
   - Em caso de parada de emergência travada após normalização, digitar o código no terminal touchscreen: *#9981#*.
   - Pressione 'Enter' e confirme o reinício dos cilindros corrugadores.`,
        },
    });
    console.log('✅ Documento Produção atualizado com UTF-8 perfeito.');
    await prisma_1.default.contact.updateMany({
        where: { phone: '+5527999990002' },
        data: { name: 'Fernanda Santos (Finanças)' },
    });
    console.log('✅ Contato Fernanda Santos atualizado com UTF-8 perfeito.');
    console.log('--- Concluído com sucesso! ---');
    await prisma_1.default.$disconnect();
}
sanitizeEncoding().catch((e) => {
    console.error('Erro:', e);
    process.exit(1);
});
//# sourceMappingURL=sanitize-encoding.js.map