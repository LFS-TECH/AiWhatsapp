"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WELCOME_FLOW_DATA = void 0;
exports.installWelcomeFlow = installWelcomeFlow;
exports.installTestFlows = installTestFlows;
const prisma_1 = __importDefault(require("../common/prisma"));
const prisma = prisma_1.default;

// 1. Fluxo de Apresentação e Boas-Vindas (5 nós solicitados)
const WELCOME_FLOW_DATA = {
    flow: {
        id: 'flow_apresentacao_boas_vindas',
        name: 'Fluxo de Apresentação & Boas-Vindas',
        description: 'Fluxo de demonstração inicial: boas-vindas com opções 1 para finalizar e 2 para continuar, envio de mensagem, base de conhecimento e atendente.',
        active: true,
        isPriority: false,
        priorityLevel: 1,
        initialNodeId: 'node_demo_1_inicio',
        smartParameters: JSON.stringify({
            enabled: true,
            autoDetectCollaborator: false,
            autoDetectExternal: false,
            directProblemCapture: false,
        }),
    },
    nodes: [
        {
            id: 'node_demo_1_inicio',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'BUTTON',
            name: '1. Boas-Vindas e Opções Iniciais',
            configuration: JSON.stringify({
                question: '👋 Olá! Esse aqui é o Fluxo de Teste e Apresentação.\n\nComo deseja prosseguir?\n1️⃣ Pressione 1 para Finalizar\n2️⃣ Pressione 2 para Continuar',
                buttonMode: 'interactive',
                buttons: [
                    { text: '1. Finalizar Atendimento', value: '1', next: 'node_demo_5_finalizar' },
                    { text: '2. Continuar no Teste', value: '2', next: 'node_demo_2_menu' },
                ],
            }),
            positionX: 100,
            positionY: 200,
        },
        {
            id: 'node_demo_2_menu',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'BUTTON',
            name: '2. Menu de Recursos de Demonstração',
            configuration: JSON.stringify({
                question: 'Ótimo! Você escolheu continuar no fluxo de teste. 🚀\n\nEscolha o recurso que deseja testar:\n1️⃣ Consultar Base de Conhecimento\n2️⃣ Falar com Atendente Humano\n3️⃣ Receber Mensagem Exemplo com Informações',
                buttonMode: 'interactive',
                buttons: [
                    { text: '1. Consultar Base de Conhecimento', value: '1', next: 'node_demo_3_conhecimento' },
                    { text: '2. Falar com Atendente', value: '2', next: 'node_demo_4_atendente' },
                    { text: '3. Mensagem Exemplo', value: '3', next: 'node_demo_exemplo_msg' },
                ],
            }),
            positionX: 450,
            positionY: 200,
        },
        {
            id: 'node_demo_3_conhecimento',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'QUESTION',
            name: '3. Consulta à Base de Conhecimento',
            configuration: JSON.stringify({
                question: '📚 *Consulta à Base de Conhecimento*\n\nDigite abaixo a palavra-chave ou dúvida que deseja pesquisar nos procedimentos catalogados:',
                variable: 'termo_pesquisa',
                next: 'node_demo_pos_busca',
            }),
            positionX: 800,
            positionY: 80,
        },
        {
            id: 'node_demo_exemplo_msg',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'MESSAGE',
            name: 'Exemplo: Envio de Mensagem Automática',
            configuration: JSON.stringify({
                message: 'ℹ️ *Demonstração de Envio de Mensagem Automática*\n\nEste é um exemplo de nó informativo. O sistema pode enviar tutoriais, orientações de serviços, tabelas de preços ou arquivos em PDF automaticamente!',
                next: 'node_demo_pos_busca',
            }),
            positionX: 800,
            positionY: 340,
        },
        {
            id: 'node_demo_pos_busca',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'BUTTON',
            name: 'Ações Pós-Consulta',
            configuration: JSON.stringify({
                question: 'Deseja realizar mais alguma operação no fluxo de demonstração?',
                buttonMode: 'interactive',
                buttons: [
                    { text: '1. Falar com Atendente', value: '1', next: 'node_demo_4_atendente' },
                    { text: '2. Voltar ao Início', value: '2', next: 'node_demo_1_inicio' },
                    { text: '9. Finalizar Teste', value: '9', next: 'node_demo_5_finalizar' },
                ],
            }),
            positionX: 1150,
            positionY: 180,
        },
        {
            id: 'node_demo_4_atendente',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'TRANSFER',
            name: '4. Transferência para Atendente Humano',
            configuration: JSON.stringify({
                message: '👤 *Transferência para Atendente Humano*\n\nTransferindo seu atendimento para a nossa equipe de operadores humanos. Por favor, aguarde alguns instantes enquanto um atendente assume a conversa...',
                targetStatus: 'WAITING_HUMAN',
            }),
            positionX: 1500,
            positionY: 80,
        },
        {
            id: 'node_demo_5_finalizar',
            flowId: 'flow_apresentacao_boas_vindas',
            type: 'END',
            name: '5. Finalização do Atendimento',
            configuration: JSON.stringify({
                message: '✅ *Atendimento Finalizado*\n\nO atendimento de teste foi encerrado com sucesso.\nMuito obrigado por testar a nossa plataforma de inteligência artificial! Tenha um excelente dia! 😊',
            }),
            positionX: 1500,
            positionY: 300,
        },
    ],
};

exports.WELCOME_FLOW_DATA = WELCOME_FLOW_DATA;

const TEST_FLOWS_DATA = [
    WELCOME_FLOW_DATA,
    {
        flow: {
            id: 'flow_teste_suporte_ia',
            name: 'Fluxo de Teste: Suporte Técnico & Triagem Inteligente',
            description: 'Fluxo pronto para teste de menus de atendimento, abertura de chamados, direcionamento e suporte humano.',
            active: true,
            isPriority: false,
            priorityLevel: 2,
            initialNodeId: 'node_t1_start',
            smartParameters: JSON.stringify({
                enabled: true,
                autoDetectCollaborator: false,
                autoDetectExternal: false,
                directProblemCapture: true,
            }),
        },
        nodes: [
            {
                id: 'node_t1_start',
                flowId: 'flow_teste_suporte_ia',
                type: 'START',
                name: 'Início do Atendimento',
                configuration: JSON.stringify({ next: 'node_t1_menu' }),
                positionX: 100,
                positionY: 200,
            },
            {
                id: 'node_t1_menu',
                flowId: 'flow_teste_suporte_ia',
                type: 'BUTTON',
                name: 'Menu Principal de Opções',
                configuration: JSON.stringify({
                    question: 'Olá! Seja bem-vindo ao Atendimento Inteligente.\n\nComo posso ajudar você hoje? Escolha uma das opções abaixo:\n\n1️⃣ 🛠️ Suporte Técnico / Dúvidas\n2️⃣ 📋 Como abrir chamado ou solicitação\n3️⃣ 👤 Falar com Atendente Humano\n4️⃣ ⭐ Avaliar Atendimento (CSAT)',
                    buttonMode: 'interactive',
                    buttons: [
                        { text: '1. 🛠️ Suporte / Dúvidas', value: '1', next: 'node_t1_pergunta_problema' },
                        { text: '2. 📋 Como abrir chamado', value: '2', next: 'node_t1_como_abrir' },
                        { text: '3. 👤 Falar com Atendente', value: '3', next: 'node_t1_transferir_humano' },
                        { text: '4. ⭐ Avaliar Atendimento', value: '4', destType: 'FLOW', targetFlowId: 'flow_teste_csat' },
                    ],
                }),
                positionX: 420,
                positionY: 200,
            },
            {
                id: 'node_t1_pergunta_problema',
                flowId: 'flow_teste_suporte_ia',
                type: 'QUESTION',
                name: 'Coletar Dúvida ou Problema',
                configuration: JSON.stringify({
                    question: 'Por favor, descreva em poucas palavras qual problema ou dúvida você precisa resolver:',
                    variable: 'problema_relatado',
                    next: 'node_t1_resposta_ia',
                }),
                positionX: 760,
                positionY: 80,
            },
            {
                id: 'node_t1_resposta_ia',
                flowId: 'flow_teste_suporte_ia',
                type: 'MESSAGE',
                name: 'Confirmação do Relato',
                configuration: JSON.stringify({
                    message: 'Entendido! Registrei seu relato:\n\n*"{problema_relatado}"*\n\nNossa equipe e o assistente virtual já receberam esses dados e vão te acompanhar.',
                    next: 'node_t1_transferir_humano',
                }),
                positionX: 1100,
                positionY: 80,
            },
            {
                id: 'node_t1_como_abrir',
                flowId: 'flow_teste_suporte_ia',
                type: 'MESSAGE',
                name: 'Tutorial: Como Abrir Chamado',
                configuration: JSON.stringify({
                    message: '📋 *Instruções para Abertura de Solicitação:*\n\n1. Acesse o portal interno de suporte pelo navegador.\n2. Faça login com suas credenciais cadastradas.\n3. Selecione a categoria da sua solicitação.\n4. Descreva a situação e, se possível, anexe uma captura de tela.\n5. Clique em *Salvar Solicitação* para gerar o número do protocolo.\n\nAssim que você abrir o chamado, envie o número aqui para acompanhamento!',
                    next: 'node_t1_menu_pos_chamado',
                }),
                positionX: 760,
                positionY: 340,
            },
            {
                id: 'node_t1_menu_pos_chamado',
                flowId: 'flow_teste_suporte_ia',
                type: 'BUTTON',
                name: 'Opções Pós-Tutorial',
                configuration: JSON.stringify({
                    question: 'Deseja realizar mais alguma operação?',
                    buttonMode: 'interactive',
                    buttons: [
                        { text: '1. 👤 Falar com Atendente', value: '1', next: 'node_t1_transferir_humano' },
                        { text: '2. ↩️ Voltar ao Início', value: '2', next: 'node_t1_menu' },
                        { text: '9. ✅ Encerrar Chat', value: '9', next: 'node_t1_encerrar' },
                    ],
                }),
                positionX: 1100,
                positionY: 340,
            },
            {
                id: 'node_t1_transferir_humano',
                flowId: 'flow_teste_suporte_ia',
                type: 'TRANSFER',
                name: 'Transferência para Atendente',
                configuration: JSON.stringify({
                    message: '⏳ Aguarde um instante! Estou transferindo seu atendimento para a nossa equipe de atendentes humanos. Você será atendido em instantes.',
                    targetStatus: 'WAITING_HUMAN',
                }),
                positionX: 1440,
                positionY: 180,
            },
            {
                id: 'node_t1_encerrar',
                flowId: 'flow_teste_suporte_ia',
                type: 'END',
                name: 'Finalizar Atendimento',
                configuration: JSON.stringify({
                    message: 'Atendimento finalizado com sucesso! Muito obrigado pelo contato e tenha um ótimo dia!',
                }),
                positionX: 1440,
                positionY: 420,
            },
        ],
    },
    {
        flow: {
            id: 'flow_teste_comercial',
            name: 'Fluxo de Teste: Autoatendimento Comercial & Financeiro',
            description: 'Fluxo de teste para autoatendimento financeiro e comercial, 2ª via de boleto/fatura e contato com vendedor.',
            active: true,
            isPriority: false,
            priorityLevel: 3,
            initialNodeId: 'node_t2_start',
            smartParameters: JSON.stringify({}),
        },
        nodes: [
            {
                id: 'node_t2_start',
                flowId: 'flow_teste_comercial',
                type: 'START',
                name: 'Início Comercial',
                configuration: JSON.stringify({ next: 'node_t2_menu' }),
                positionX: 100,
                positionY: 200,
            },
            {
                id: 'node_t2_menu',
                flowId: 'flow_teste_comercial',
                type: 'BUTTON',
                name: 'Menu Comercial & Financeiro',
                configuration: JSON.stringify({
                    question: 'Olá! Boas-vindas ao nosso canal Comercial & Financeiro.\n\nSelecione a opção desejada:\n\n1️⃣ 📄 2ª Via de Fatura / Boleto\n2️⃣ 💼 Falar com Consultor Comercial\n3️⃣ ❓ Dúvidas e Informações Gerais',
                    buttonMode: 'interactive',
                    buttons: [
                        { text: '1. 📄 2ª Via de Fatura', value: '1', next: 'node_t2_cnpj' },
                        { text: '2. 💼 Falar com Vendedor', value: '2', next: 'node_t2_vendas' },
                        { text: '3. ❓ Dúvidas Gerais', value: '3', next: 'node_t2_geral' },
                    ],
                }),
                positionX: 420,
                positionY: 200,
            },
            {
                id: 'node_t2_cnpj',
                flowId: 'flow_teste_comercial',
                type: 'QUESTION',
                name: 'Coletar CNPJ / CPF',
                configuration: JSON.stringify({
                    question: 'Por favor, digite o CPF ou CNPJ do titular (apenas números):',
                    variable: 'doc_cliente',
                    next: 'node_t2_fatura_resposta',
                }),
                positionX: 760,
                positionY: 100,
            },
            {
                id: 'node_t2_fatura_resposta',
                flowId: 'flow_teste_comercial',
                type: 'MESSAGE',
                name: 'Envio da 2ª Via',
                configuration: JSON.stringify({
                    message: '✅ Localizamos a fatura em aberto para o documento *{doc_cliente}*.\n\nCódigo de barras para pagamento:\n`34191.79001 01043.510047 91020.150008 8 98760000015000`\n\nA 2ª via completa também foi encaminhada para o e-mail do titular.',
                    next: 'node_t2_menu_pos_fatura',
                }),
                positionX: 1100,
                positionY: 100,
            },
            {
                id: 'node_t2_menu_pos_fatura',
                flowId: 'flow_teste_comercial',
                type: 'BUTTON',
                name: 'Ações Pós-Fatura',
                configuration: JSON.stringify({
                    question: 'Posso ajudar em algo mais?',
                    buttonMode: 'interactive',
                    buttons: [
                        { text: '1. 💼 Falar com Vendedor', value: '1', next: 'node_t2_vendas' },
                        { text: '9. ✅ Finalizar Atendimento', value: '9', next: 'node_t2_fim' },
                    ],
                }),
                positionX: 1440,
                positionY: 100,
            },
            {
                id: 'node_t2_vendas',
                flowId: 'flow_teste_comercial',
                type: 'TRANSFER',
                name: 'Transferência Comercial',
                configuration: JSON.stringify({
                    message: 'Conectando você a um de nossos consultores comerciais. Um momento, por favor...',
                    targetStatus: 'WAITING_HUMAN',
                }),
                positionX: 1100,
                positionY: 280,
            },
            {
                id: 'node_t2_geral',
                flowId: 'flow_teste_comercial',
                type: 'TRANSFER',
                name: 'Transferência Geral',
                configuration: JSON.stringify({
                    message: 'Encaminhando seu contato para nossa central de atendimento...',
                    targetStatus: 'WAITING_HUMAN',
                }),
                positionX: 1100,
                positionY: 420,
            },
            {
                id: 'node_t2_fim',
                flowId: 'flow_teste_comercial',
                type: 'END',
                name: 'Fim Comercial',
                configuration: JSON.stringify({
                    message: 'Agradecemos pelo contato comercial! Conte sempre conosco.',
                }),
                positionX: 1760,
                positionY: 100,
            },
        ],
    },
    {
        flow: {
            id: 'flow_teste_csat',
            name: 'Fluxo de Teste: Pesquisa de Satisfação (CSAT)',
            description: 'Fluxo de teste para avaliação do atendimento de 1 a 5 estrelas com captura de feedback e finalização.',
            active: true,
            isPriority: false,
            priorityLevel: 4,
            initialNodeId: 'node_t3_start',
            smartParameters: JSON.stringify({}),
        },
        nodes: [
            {
                id: 'node_t3_start',
                flowId: 'flow_teste_csat',
                type: 'START',
                name: 'Início CSAT',
                configuration: JSON.stringify({ next: 'node_t3_rating' }),
                positionX: 100,
                positionY: 200,
            },
            {
                id: 'node_t3_rating',
                flowId: 'flow_teste_csat',
                type: 'BUTTON',
                name: 'Pergunta 1 a 5 Estrelas',
                configuration: JSON.stringify({
                    question: '⭐ *Pesquisa de Satisfação de Atendimento*\n\nComo você avalia a qualidade do atendimento que acabou de receber de 1 a 5 estrelas?',
                    buttonMode: 'interactive',
                    buttons: [
                        { text: '1️⃣ 1 - Muito Ruim', value: '1', next: 'node_t3_feedback' },
                        { text: '2️⃣ 2 - Ruim', value: '2', next: 'node_t3_feedback' },
                        { text: '3️⃣ 3 - Regular', value: '3', next: 'node_t3_obrigado' },
                        { text: '4️⃣ 4 - Bom', value: '4', next: 'node_t3_obrigado' },
                        { text: '5️⃣ 5 - Excelente!', value: '5', next: 'node_t3_obrigado' },
                    ],
                }),
                positionX: 420,
                positionY: 200,
            },
            {
                id: 'node_t3_feedback',
                flowId: 'flow_teste_csat',
                type: 'QUESTION',
                name: 'Motivo da Nota',
                configuration: JSON.stringify({
                    question: 'Sentimos muito por não termos superado suas expectativas. O que podemos melhorar no nosso atendimento?',
                    variable: 'motivo_feedback',
                    next: 'node_t3_obrigado',
                }),
                positionX: 760,
                positionY: 100,
            },
            {
                id: 'node_t3_obrigado',
                flowId: 'flow_teste_csat',
                type: 'END',
                name: 'Agradecimento CSAT',
                configuration: JSON.stringify({
                    message: '🙏 Muito obrigado pela sua avaliação! O seu feedback é essencial para a melhoria contínua dos nossos serviços. Tenha um ótimo dia!',
                }),
                positionX: 1100,
                positionY: 200,
            },
        ],
    },
];

async function installSingleFlow(item, makePriority1 = false) {
    if (makePriority1) {
        await prisma.flow.updateMany({
            where: { priorityLevel: 1 },
            data: { priorityLevel: 2 },
        });
    }

    const existing = await prisma.flow.findUnique({ where: { id: item.flow.id } });
    let flow;
    const priorityLevel = makePriority1 ? 1 : item.flow.priorityLevel;

    if (existing) {
        flow = await prisma.flow.update({
            where: { id: item.flow.id },
            data: {
                name: item.flow.name,
                description: item.flow.description,
                active: true,
                priorityLevel: priorityLevel,
                initialNodeId: item.flow.initialNodeId,
                smartParameters: item.flow.smartParameters,
            },
        });
        await prisma.flowNode.deleteMany({ where: { flowId: flow.id } });
    } else {
        flow = await prisma.flow.create({
            data: {
                ...item.flow,
                active: true,
                priorityLevel: priorityLevel,
            },
        });
    }

    for (const node of item.nodes) {
        await prisma.flowNode.create({
            data: {
                id: node.id,
                flowId: flow.id,
                type: node.type,
                name: node.name,
                configuration: node.configuration,
                positionX: node.positionX,
                positionY: node.positionY,
            },
        });
    }
    return flow;
}

async function installWelcomeFlow() {
    const flow = await installSingleFlow(WELCOME_FLOW_DATA, true);
    return {
        success: true,
        message: 'Fluxo de Apresentação e Boas-Vindas instalado e ativado como fluxo principal!',
        flow,
    };
}

async function installTestFlows() {
    const results = [];
    for (const item of TEST_FLOWS_DATA) {
        const flow = await installSingleFlow(item, item.flow.id === 'flow_apresentacao_boas_vindas');
        results.push(flow);
    }
    return {
        success: true,
        message: `${results.length} fluxos de teste e demonstração foram instalados com sucesso!`,
        count: results.length,
        flows: results,
    };
}

if (require.main === module) {
    installTestFlows()
        .then((res) => {
            console.log('✅ ' + res.message);
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Erro ao instalar fluxos de teste:', err);
            process.exit(1);
        });
}
