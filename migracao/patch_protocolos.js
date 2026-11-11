const fs = require('fs');
const path = require('path');

const clientChunkPath = path.join(__dirname, 'frontend_custom/chunks/protocolos-page.js');
const serverPagePath = path.join(__dirname, 'frontend_custom/server/protocolos-page.js');

console.log('Patching client chunk and server page for Protocolos...');

// Helper download function code to inject
const downloadHelperCode = `
function downloadProtocolPackage(p, format = 'txt') {
  if (!p) return;
  const num = p.number || p.id || 'protocolo';
  if (format === 'json') {
    const data = {
      pacoteGeradoEm: new Date().toISOString(),
      protocolo: {
        id: p.id,
        numero: p.number,
        status: p.status,
        abertoEm: p.createdAt,
        fechadoEm: p.closedAt,
        duracaoSegundos: p.durationSeconds,
        fechadoPor: p.closedBy,
        chamadoTotvs: p.ticketNumber,
        notaCsat: p.rating,
        justificativaCsat: p.feedbackReason,
        resumoIa: p.aiSummary,
        demandaDeclarada: p.problemSummary
      },
      solicitante: {
        id: p.contact?.id,
        nome: p.contact?.name,
        telefone: p.contact?.phone,
        whatsappId: p.contact?.whatsappId,
        matricula: p.contact?.matricula,
        setor: p.contact?.department,
        unidade: p.contact?.unit,
        colaboradorInterno: p.contact?.isEmployee
      },
      totalMensagens: p.conversation?.messages?.length || 0,
      mensagens: (p.conversation?.messages || []).map(m => ({
        id: m.id,
        dataHora: m.createdAt,
        direcao: m.direction,
        tipoRemetente: m.senderType,
        nomeRemetente: m.senderName || (m.senderType === 'USER' ? (p.contact?.name || 'Colaborador') : 'Atendente / IA'),
        tipoMensagem: m.type,
        conteudo: m.content,
        mediaUrl: m.mediaUrl,
        mediaName: m.mediaName
      })),
      transcricaoTexto: p.transcript || null
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'protocolo_' + num + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  const formatDate = dt => {
    if (!dt) return 'N/A';
    try {
      const d = new Date(dt);
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return String(dt);
    }
  };
  const formatDuration = s => {
    if (!s || s <= 0) return 'Menos de 1 min';
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m === 0 ? sec + 's' : m + 'm ' + sec + 's';
  };
  const contact = p.contact || {};
  const messages = p.conversation?.messages || [];

  let txt = '';
  txt += '================================================================================\\n';
  txt += '      PACOTE DE AUDITORIA E HISTÓRICO DE ATENDIMENTO - PROTOCOLO                \\n';
  txt += '                       CENTRAL WHATSAPP AI TI                                   \\n';
  txt += '================================================================================\\n';
  txt += 'Arquivo Gerado Em:      ' + formatDate(new Date()) + '\\n';
  txt += 'Identificador Único ID: ' + (p.id || 'N/A') + '\\n\\n';

  txt += '--------------------------------------------------------------------------------\\n';
  txt += '[1] DADOS GERAIS DO PROTOCOLO\\n';
  txt += '--------------------------------------------------------------------------------\\n';
  txt += 'Número do Protocolo:    #' + (p.number || 'N/A') + '\\n';
  txt += 'Status do Atendimento:  ' + (p.status || 'N/A') + '\\n';
  txt += 'Data de Abertura:       ' + formatDate(p.createdAt) + '\\n';
  txt += 'Data de Encerramento:   ' + formatDate(p.closedAt) + '\\n';
  txt += 'Duração do Atendimento: ' + formatDuration(p.durationSeconds) + '\\n';
  txt += 'Encerrado Por:          ' + (p.closedBy || 'IA Central') + '\\n';
  txt += 'Chamado TOTVS Protheus: ' + (p.ticketNumber ? '#' + p.ticketNumber : 'Nenhum chamado aberto') + '\\n';
  txt += 'Demanda Declarada:      ' + (p.problemSummary || 'Atendimento via WhatsApp') + '\\n\\n';

  txt += '--------------------------------------------------------------------------------\\n';
  txt += '[2] IDENTIFICAÇÃO DO COLABORADOR / SOLICITANTE\\n';
  txt += '--------------------------------------------------------------------------------\\n';
  txt += 'Nome Completo:          ' + (contact.name || 'Não identificado') + '\\n';
  txt += 'Telefone:               ' + (contact.phone || 'N/A') + '\\n';
  txt += 'WhatsApp ID:            ' + (contact.whatsappId || 'N/A') + '\\n';
  txt += 'Matrícula:              ' + (contact.matricula || 'Não informada') + '\\n';
  txt += 'Setor / Departamento:   ' + (contact.department || 'Geral') + '\\n';
  txt += 'Unidade Fabril:         ' + (contact.unit || 'Linhares-ES') + '\\n';
  txt += 'Tipo de Contato:        ' + (contact.isEmployee ? 'Colaborador Interno' : 'Externo') + '\\n\\n';

  txt += '--------------------------------------------------------------------------------\\n';
  txt += '[3] AVALIAÇÃO DE SATISFAÇÃO DO USUÁRIO (CSAT)\\n';
  txt += '--------------------------------------------------------------------------------\\n';
  if (p.rating) {
    txt += 'Nota de Satisfação:     ' + p.rating + ' de 5 estrelas (' + '★'.repeat(p.rating) + '☆'.repeat(5 - p.rating) + ')\\n';
    txt += 'Justificativa/Feedback: ' + (p.feedbackReason || 'Colaborador não forneceu justificativa escrita.') + '\\n\\n';
  } else {
    txt += 'Nota de Satisfação:     Não avaliado pelo colaborador / Sem resposta\\n\\n';
  }

  txt += '--------------------------------------------------------------------------------\\n';
  txt += '[4] SÍNTESE EXECUTIVA POR INTELIGÊNCIA ARTIFICIAL (IA)\\n';
  txt += '--------------------------------------------------------------------------------\\n';
  txt += ((p.aiSummary || 'Nenhum resumo executivo gerado até o momento.').trim()) + '\\n\\n';

  txt += '--------------------------------------------------------------------------------\\n';
  txt += '[5] TRANSCRIÇÃO INTEGRAL DAS MENSAGENS\\n';
  txt += '--------------------------------------------------------------------------------\\n';
  if (messages.length > 0) {
    txt += 'Total de Mensagens: ' + messages.length + '\\n\\n';
    messages.forEach((m, idx) => {
      const isUser = m.senderType === 'USER';
      const senderLabel = isUser ? (contact.name || 'Colaborador') : (m.senderName || 'Atendente / IA');
      txt += '[#' + (idx + 1) + '] [' + formatDate(m.createdAt) + '] [' + m.senderType + '] ' + senderLabel + ':\\n';
      if (m.type && m.type !== 'TEXT') {
        txt += '[Mídia/Anexo: ' + m.type + (m.mediaName ? ' - ' + m.mediaName : '') + (m.mediaUrl ? ' (' + m.mediaUrl + ')' : '') + ']\\n';
      }
      txt += (m.content || '(Sem conteúdo em texto)') + '\\n\\n';
    });
  } else if (p.transcript) {
    txt += 'Transcrição da Conversa:\\n\\n' + p.transcript + '\\n\\n';
  } else {
    txt += 'Nenhuma mensagem gravada para este protocolo.\\n\\n';
  }

  txt += '================================================================================\\n';
  txt += '                       FIM DO PACOTE DO PROTOCOLO                               \\n';
  txt += '================================================================================\\n';

  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'protocolo_' + num + '.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
`;

// 1. PATCH CLIENT CHUNK
if (fs.existsSync(clientChunkPath)) {
  let chunk = fs.readFileSync(clientChunkPath, 'utf8');

  // Change default period from "3months" to "all"
  // [Y,K]=(0,r.useState)("24h"===D?"24h":"today"===D?"today":"3months")
  chunk = chunk.replace(
    '("24h"===D?"24h":"today"===D?"today":"3months")',
    '("24h"===D?"24h":"today"===D?"today":"3months"===D?"3months":"all")'
  );

  // In ef (fetchProtocols):
  // else if("all"===Y);else{let e=new Date;e.setMonth(e.getMonth()-3),e.setHours(0,0,0,0),a.dateFrom=e.toISOString()}
  chunk = chunk.replace(
    'else if("all"===Y);else{let e=new Date;e.setMonth(e.getMonth()-3),e.setHours(0,0,0,0),a.dateFrom=e.toISOString()}',
    'else if("3months"===Y){let e=new Date;e.setMonth(e.getMonth()-3),e.setHours(0,0,0,0),a.dateFrom=e.toISOString()}else if("all"===Y);'
  );

  // In Select options:
  // children:[(0,s.jsx)("option",{value:"3months",children:"\xdaltimos 3 meses"}),(0,s.jsx)("option",{value:"24h",children:"⏱️ \xdaltimas 24 horas"}),(0,s.jsx)("option",{value:"today",children:"\uD83D\uDCC5 Somente Hoje"}),(0,s.jsx)("option",{value:"all",children:"Todo o Hist\xf3rico"})]
  chunk = chunk.replace(
    'children:[(0,s.jsx)("option",{value:"3months",children:"\\xdaltimos 3 meses"}),(0,s.jsx)("option",{value:"24h",children:"⏱️ \\xdaltimas 24 horas"}),(0,s.jsx)("option",{value:"today",children:"\\uD83D\\uDCC5 Somente Hoje"}),(0,s.jsx)("option",{value:"all",children:"Todo o Hist\\xf3rico"})]',
    'children:[(0,s.jsx)("option",{value:"all",children:"Todo o Hist\\xf3rico (Permanente / Sem expira\\xe7\\xe3o)"}),(0,s.jsx)("option",{value:"today",children:"\\uD83D\\uDCC5 Somente Hoje"}),(0,s.jsx)("option",{value:"24h",children:"⏱️ \\xdaltimas 24 horas"}),(0,s.jsx)("option",{value:"3months",children:"\\xdaltimos 3 meses"})]'
  );

  // In reset filters button:
  // J("all"),K("3months"),X("all"),$("all")
  chunk = chunk.replace('K("3months")', 'K("all")');

  // Replace misleading empty message text:
  chunk = chunk.replace(
    'Mensagens n\\xe3o encontradas. Elas podem ter sido apagadas do sistema.',
    'Nenhuma mensagem vinculada a este protocolo.'
  );

  // Inject downloadProtocolPackage function before module 4629 component return
  if (!chunk.includes('function downloadProtocolPackage')) {
    chunk = chunk.replace('let eb=e=>{', downloadHelperCode + '\nlet eb=e=>{');
  }

  // Modal header: Add package buttons next to close button
  // (0,s.jsx)("button",{onClick:()=>ei(null),className:"p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer transition-colors",children:(0,s.jsx)(p.Z,{className:"h-5 w-5"})})
  const oldModalClose = '(0,s.jsx)("button",{onClick:()=>ei(null),className:"p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer transition-colors",children:(0,s.jsx)(p.Z,{className:"h-5 w-5"})})';
  const newModalHeaderActions = `(0,s.jsxs)("div",{className:"flex items-center gap-2",children:[
    (0,s.jsxs)("button",{type:"button",onClick:()=>downloadProtocolPackage(en,"txt"),className:"flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer",title:"Empacotar e baixar arquivo completo deste protocolo (.txt)",children:[(0,s.jsx)("span",{children:"📦"}),(0,s.jsx)("span",{children:"Empacotar Protocolo (.txt)"})]}),
    (0,s.jsxs)("button",{type:"button",onClick:()=>downloadProtocolPackage(en,"json"),className:"flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer",title:"Exportar dados em JSON",children:[(0,s.jsx)("span",{children:"📄"}),(0,s.jsx)("span",{children:"JSON"})]}),
    ${oldModalClose}
  ]})`;
  chunk = chunk.replace(oldModalClose, newModalHeaderActions);

  // Modal footer: Add package download buttons in footer
  // (0,s.jsx)("div",{className:"pt-3 border-t border-slate-200 dark:border-[#152238] flex justify-end",children:(0,s.jsx)("button",{onClick:()=>ei(null),className:"px-4 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] text-xs font-semibold rounded-xl cursor-pointer transition-colors",children:"Fechar"})})
  const oldModalFooter = '(0,s.jsx)("div",{className:"pt-3 border-t border-slate-200 dark:border-[#152238] flex justify-end",children:(0,s.jsx)("button",{onClick:()=>ei(null),className:"px-4 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] text-xs font-semibold rounded-xl cursor-pointer transition-colors",children:"Fechar"})})';
  const newModalFooter = `(0,s.jsxs)("div",{className:"pt-3 border-t border-slate-200 dark:border-[#152238] flex items-center justify-between gap-3 flex-wrap",children:[
    (0,s.jsxs)("div",{className:"flex items-center gap-2",children:[
      (0,s.jsxs)("button",{type:"button",onClick:()=>downloadProtocolPackage(en,"txt"),className:"flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer",children:[(0,s.jsx)("span",{children:"📦"}),(0,s.jsx)("span",{children:"Baixar Arquivo Empacotado (.txt)"})]}),
      (0,s.jsxs)("button",{type:"button",onClick:()=>downloadProtocolPackage(en,"json"),className:"flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer",children:[(0,s.jsx)("span",{children:"📄"}),(0,s.jsx)("span",{children:"Exportar JSON"})]})
    ]}),
    (0,s.jsx)("button",{onClick:()=>ei(null),className:"px-4 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] text-xs font-semibold rounded-xl cursor-pointer transition-colors",children:"Fechar"})
  ]})`;
  chunk = chunk.replace(oldModalFooter, newModalFooter);

  // In Table Actions: Add "Empacotar" button alongside "Ver Detalhes"
  // (0,s.jsx)("td",{className:"p-4 text-right",children:(0,s.jsx)("button",{onClick:()=>ej(e.id),className:"px-3 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs",children:"Ver Detalhes"})})
  const oldTableRowAction = '(0,s.jsx)("td",{className:"p-4 text-right",children:(0,s.jsx)("button",{onClick:()=>ej(e.id),className:"px-3 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs",children:"Ver Detalhes"})})';
  const newTableRowAction = `(0,s.jsx)("td",{className:"p-4 text-right",children:(0,s.jsxs)("div",{className:"flex items-center justify-end gap-1.5",children:[
    (0,s.jsxs)("button",{type:"button",onClick:async()=>{try{let res=await d.hi.get("/api/protocols/"+e.id);downloadProtocolPackage(res.data,"txt");}catch(err){window.open("/api/protocols/"+e.id+"/export","_blank");}},className:"px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1",title:"Empacotar e baixar mensagens deste protocolo",children:[(0,s.jsx)("span",{children:"📦"}),(0,s.jsx)("span",{className:"hidden sm:inline",children:"Empacotar"})]}),
    (0,s.jsx)("button",{onClick:()=>ej(e.id),className:"px-3 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs",children:"Ver Detalhes"})
  ]})})`;
  chunk = chunk.replace(oldTableRowAction, newTableRowAction);

  fs.writeFileSync(clientChunkPath, chunk, 'utf8');
  console.log('Client chunk patched successfully!');
} else {
  console.warn('Client chunk not found at', clientChunkPath);
}

// 2. PATCH SERVER PAGE
if (fs.existsSync(serverPagePath)) {
  let server = fs.readFileSync(serverPagePath, 'utf8');

  // Change default period from "3months" to "all"
  server = server.replace(
    '("24h"===Z?"24h":"today"===Z?"today":"3months")',
    '("24h"===Z?"24h":"today"===Z?"today":"3months"===Z?"3months":"all")'
  );

  // In ei (fetchProtocols):
  server = server.replace(
    'else if("all"===_);else{let t=new Date;t.setMonth(t.getMonth()-3),t.setHours(0,0,0,0),e.dateFrom=t.toISOString()}',
    'else if("3months"===_){let t=new Date;t.setMonth(t.getMonth()-3),t.setHours(0,0,0,0),e.dateFrom=t.toISOString()}else if("all"===_);'
  );

  // In Select options:
  server = server.replace(
    'children:[s.jsx("option",{value:"3months",children:"\\xdaltimos 3 meses"}),s.jsx("option",{value:"24h",children:"⏱️ \\xdaltimas 24 horas"}),s.jsx("option",{value:"today",children:"\\uD83D\\uDCC5 Somente Hoje"}),s.jsx("option",{value:"all",children:"Todo o Hist\\xf3rico"})]',
    'children:[s.jsx("option",{value:"all",children:"Todo o Hist\\xf3rico (Permanente / Sem expira\\xe7\\xe3o)"}),s.jsx("option",{value:"today",children:"\\uD83D\\uDCC5 Somente Hoje"}),s.jsx("option",{value:"24h",children:"⏱️ \\xdaltimas 24 horas"}),s.jsx("option",{value:"3months",children:"\\xdaltimos 3 meses"})]'
  );

  // In reset filters button:
  server = server.replace('F("3months")', 'F("all")');

  // Replace misleading empty message text:
  server = server.replace(
    'Mensagens n\\xe3o encontradas. Elas podem ter sido apagadas do sistema.',
    'Nenhuma mensagem vinculada a este protocolo.'
  );

  // Inject downloadProtocolPackage function
  if (!server.includes('function downloadProtocolPackage')) {
    server = server.replace('let eo=e=>{', downloadHelperCode + '\nlet eo=e=>{');
  }

  // Modal header: Add package buttons next to close button
  const oldServerClose = 's.jsx("button",{onClick:()=>ee(null),className:"p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer transition-colors",children:s.jsx(u.Z,{className:"h-5 w-5"})})';
  const newServerHeaderActions = `(0,s.jsxs)("div",{className:"flex items-center gap-2",children:[
    s.jsxs("button",{type:"button",onClick:()=>downloadProtocolPackage(K,"txt"),className:"flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer",title:"Empacotar e baixar arquivo completo deste protocolo (.txt)",children:[s.jsx("span",{children:"📦"}),s.jsx("span",{children:"Empacotar Protocolo (.txt)"})]}),
    s.jsxs("button",{type:"button",onClick:()=>downloadProtocolPackage(K,"json"),className:"flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer",title:"Exportar dados em JSON",children:[s.jsx("span",{children:"📄"}),s.jsx("span",{children:"JSON"})]}),
    ${oldServerClose}
  ]})`;
  server = server.replace(oldServerClose, newServerHeaderActions);

  // Modal footer: Add package download buttons in footer
  const oldServerFooter = 's.jsx("div",{className:"pt-3 border-t border-slate-200 dark:border-[#152238] flex justify-end",children:s.jsx("button",{onClick:()=>ee(null),className:"px-4 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] text-xs font-semibold rounded-xl cursor-pointer transition-colors",children:"Fechar"})})';
  const newServerFooter = `(0,s.jsxs)("div",{className:"pt-3 border-t border-slate-200 dark:border-[#152238] flex items-center justify-between gap-3 flex-wrap",children:[
    s.jsxs("div",{className:"flex items-center gap-2",children:[
      s.jsxs("button",{type:"button",onClick:()=>downloadProtocolPackage(K,"txt"),className:"flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer",children:[s.jsx("span",{children:"📦"}),s.jsx("span",{children:"Baixar Arquivo Empacotado (.txt)"})]}),
      s.jsxs("button",{type:"button",onClick:()=>downloadProtocolPackage(K,"json"),className:"flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer",children:[s.jsx("span",{children:"📄"}),s.jsx("span",{children:"Exportar JSON"})]})
    ]}),
    s.jsx("button",{onClick:()=>ee(null),className:"px-4 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] text-xs font-semibold rounded-xl cursor-pointer transition-colors",children:"Fechar"})
  ]})`;
  server = server.replace(oldServerFooter, newServerFooter);

  // In Table Actions: Add "Empacotar" button alongside "Ver Detalhes"
  const oldServerRowAction = 's.jsx("td",{className:"p-4 text-right",children:s.jsx("button",{onClick:()=>en(e.id),className:"px-3 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs",children:"Ver Detalhes"})})';
  const newServerRowAction = `s.jsx("td",{className:"p-4 text-right",children:(0,s.jsxs)("div",{className:"flex items-center justify-end gap-1.5",children:[
    s.jsxs("button",{type:"button",onClick:async()=>{try{let res=await d.hi.get("/api/protocols/"+e.id);downloadProtocolPackage(res.data,"txt");}catch(err){window.open("/api/protocols/"+e.id+"/export","_blank");}},className:"px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1",title:"Empacotar e baixar mensagens deste protocolo",children:[s.jsx("span",{children:"📦"}),s.jsx("span",{className:"hidden sm:inline",children:"Empacotar"})]}),
    s.jsx("button",{onClick:()=>en(e.id),className:"px-3 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs",children:"Ver Detalhes"})
  ]})})`;
  server = server.replace(oldServerRowAction, newServerRowAction);

  fs.writeFileSync(serverPagePath, server, 'utf8');
  console.log('Server page patched successfully!');
} else {
  console.warn('Server page not found at', serverPagePath);
}

console.log('All files patched.');
