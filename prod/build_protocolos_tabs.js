const fs = require('fs');
const path = require('path');

const clientChunkPath = path.join(__dirname, 'frontend_custom/chunks/protocolos-page.js');
const serverPagePath = path.join(__dirname, 'frontend_custom/server/protocolos-page.js');

console.log('Generating Protocols Page with Tabs Navigation...');

// Helper download function code
const downloadHelperCode = `
function downloadProtocolPackage(p, format) {
  if (!p) return;
  format = format || 'txt';
  var num = p.number || p.id || 'protocolo';
  if (format === 'json') {
    var data = {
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
        id: p.contact && p.contact.id,
        nome: p.contact && p.contact.name,
        telefone: p.contact && p.contact.phone,
        whatsappId: p.contact && p.contact.whatsappId,
        matricula: p.contact && p.contact.matricula,
        setor: p.contact && p.contact.department,
        unidade: p.contact && p.contact.unit,
        colaboradorInterno: p.contact && p.contact.isEmployee
      },
      totalMensagens: (p.conversation && p.conversation.messages && p.conversation.messages.length) || 0,
      mensagens: ((p.conversation && p.conversation.messages) || []).map(function(m) {
        return {
          id: m.id,
          dataHora: m.createdAt,
          direcao: m.direction,
          tipoRemetente: m.senderType,
          nomeRemetente: m.senderName || (m.senderType === 'USER' ? ((p.contact && p.contact.name) || 'Colaborador') : 'Atendente / IA'),
          tipoMensagem: m.type,
          conteudo: m.content,
          mediaUrl: m.mediaUrl,
          mediaName: m.mediaName
        };
      }),
      transcricaoTexto: p.transcript || null
    };
    if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'protocolo_' + num + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    return;
  }

  function formatDate(dt) {
    if (!dt) return 'N/A';
    try {
      var d = new Date(dt);
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) {
      return String(dt);
    }
  }
  function formatDuration(s) {
    if (!s || s <= 0) return 'Menos de 1 min';
    var m = Math.floor(s / 60);
    var sec = s % 60;
    return m === 0 ? (sec + 's') : (m + 'm ' + sec + 's');
  }
  var contact = p.contact || {};
  var messages = (p.conversation && p.conversation.messages) || [];

  var txt = '';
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
  txt += 'Chamado TOTVS Protheus: ' + (p.ticketNumber ? ('#' + p.ticketNumber) : 'Nenhum chamado aberto') + '\\n';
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
    messages.forEach(function(m, idx) {
      var isUser = m.senderType === 'USER';
      var senderLabel = isUser ? (contact.name || 'Colaborador') : (m.senderName || 'Atendente / IA');
      txt += '[#' + (idx + 1) + '] [' + formatDate(m.createdAt) + '] [' + m.senderType + '] ' + senderLabel + ':\\n';
      if (m.type && m.type !== 'TEXT') {
        txt += '[Mídia/Anexo: ' + m.type + (m.mediaName ? (' - ' + m.mediaName) : '') + (m.mediaUrl ? (' (' + m.mediaUrl + ')') : '') + ']\\n';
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

  if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
    var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'protocolo_' + num + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
`;

// Shared component body generator
const componentBody = `
function w() {
  var router = (0, l.useRouter)();
  var searchParams = (0, l.useSearchParams)();
  var paramStatus = searchParams.get('status');
  var paramDate = searchParams.get('date');
  var paramCategory = searchParams.get('category');
  var paramSearch = (searchParams.get('search') || paramCategory || '').trim();
  var initialStatus = paramStatus ? paramStatus.toUpperCase() : 'all';
  var initialPeriod = '24h' === paramDate ? '24h' : 'today' === paramDate ? 'today' : '3months' === paramDate ? '3months' : 'all';

  // Navigation tab: 'protocols' | 'stats'
  var [activeTab, setActiveTab] = (0, r.useState)('protocols');

  // Auth / loaded state
  var [isReady, setIsReady] = (0, r.useState)(null);

  // Protocols List & Filters (Tab 1)
  var [protocols, setProtocols] = (0, r.useState)([]);
  var [loadingProtocols, setLoadingProtocols] = (0, r.useState)(true);
  var [searchInput, setSearchInput] = (0, r.useState)(paramSearch);
  var [activeSearch, setActiveSearch] = (0, r.useState)(paramSearch);
  var [ratingFilter, setRatingFilter] = (0, r.useState)('all');
  var [statusFilter, setStatusFilter] = (0, r.useState)(initialStatus);
  var [periodFilter, setPeriodFilter] = (0, r.useState)(initialPeriod);
  var [contactFilter, setContactFilter] = (0, r.useState)('all');
  var [responsibleFilter, setResponsibleFilter] = (0, r.useState)('ALL'); // 'ALL' | 'AI' | 'HUMAN'
  var [contactsList, setContactsList] = (0, r.useState)([]);
  var [currentPage, setCurrentPage] = (0, r.useState)(1);
  var [totalPages, setTotalPages] = (0, r.useState)(1);
  var [totalCount, setTotalCount] = (0, r.useState)(0);

  // Modal details
  var [selectedProtocol, setSelectedProtocol] = (0, r.useState)(null);
  var [loadingDetails, setLoadingDetails] = (0, r.useState)(false);
  var [isGeneratingSummary, setIsGeneratingSummary] = (0, r.useState)(false);

  // Reset modal
  var [isResetOpen, setIsResetOpen] = (0, r.useState)(false);

  // Stats Data (Tab 2)
  var [statsData, setStatsData] = (0, r.useState)(null);
  var [loadingStats, setLoadingStats] = (0, r.useState)(false);
  var [statsPeriod, setStatsPeriod] = (0, r.useState)('month'); // 'month' | 'threeMonths' | 'all'

  // Access check
  (0, r.useEffect)(function() {
    var user = (0, d.vF)();
    if (user && user.role === 'ATTENDANT') {
      router.replace('/');
      return;
    }
    setIsReady(true);
  }, [router]);

  // Initial contacts & stats fetch
  (0, r.useEffect)(function() {
    if (!isReady) return;
    d.hi.get('/api/contacts').then(function(res) {
      setContactsList(res.data || []);
    }).catch(function() {});
    fetchStats();
  }, [isReady]);

  // Sync URL search params
  (0, r.useEffect)(function() {
    var st = searchParams.get('status');
    var dt = searchParams.get('date');
    var cat = searchParams.get('category');
    var sr = searchParams.get('search');
    if (st) setStatusFilter(st.toUpperCase());
    if (dt === '24h') setPeriodFilter('24h');
    else if (dt === 'today') setPeriodFilter('today');
    var sTerm = (sr || cat || '').trim();
    if (sTerm) {
      setSearchInput(sTerm);
      setActiveSearch(sTerm);
    }
    if (st || dt || sTerm) setCurrentPage(1);
  }, [searchParams]);

  // Fetch protocols
  var fetchProtocols = async function() {
    setLoadingProtocols(true);
    try {
      var params = { page: currentPage, limit: 20 };
      if (activeSearch.trim()) params.search = activeSearch.trim();
      if (ratingFilter !== 'all') params.rating = ratingFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (contactFilter !== 'all') params.contactId = contactFilter;
      if (responsibleFilter !== 'ALL') params.responsible = responsibleFilter;

      if (periodFilter === 'today') {
        var dt = new Date();
        dt.setHours(0, 0, 0, 0);
        params.dateFrom = dt.toISOString();
      } else if (periodFilter === '24h') {
        var dt = new Date(Date.now() - 864e5);
        params.dateFrom = dt.toISOString();
      } else if (periodFilter === '3months') {
        var dt = new Date();
        dt.setMonth(dt.getMonth() - 3);
        dt.setHours(0, 0, 0, 0);
        params.dateFrom = dt.toISOString();
      }

      var res = await d.hi.get('/api/protocols', { params: params });
      setProtocols(res.data.data || []);
      setTotalPages((res.data.pagination && res.data.pagination.pages) || 1);
      setTotalCount((res.data.pagination && res.data.pagination.total) || 0);
    } catch (err) {
      console.error('Erro ao carregar protocolos:', err);
    } finally {
      setLoadingProtocols(false);
    }
  };

  (0, r.useEffect)(function() {
    if (isReady) fetchProtocols();
  }, [currentPage, ratingFilter, statusFilter, contactFilter, periodFilter, responsibleFilter, activeSearch, isReady]);

  // Fetch stats for Tab 2
  var fetchStats = async function() {
    setLoadingStats(true);
    try {
      var res = await d.hi.get('/api/protocols/stats');
      setStatsData(res.data);
    } catch (err) {
      console.error('Erro ao buscar estatísticas de protocolos:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  // Open protocol modal
  var openProtocolDetails = async function(id) {
    setLoadingDetails(true);
    try {
      var res = await d.hi.get('/api/protocols/' + id);
      setSelectedProtocol(res.data);
    } catch (err) {
      console.error('Erro ao buscar detalhes do protocolo:', err);
      alert('Erro ao carregar detalhes do protocolo.');
    } finally {
      setLoadingDetails(false);
    }
  };

  // Regenerate AI summary
  var regenerateAiSummary = async function() {
    if (!selectedProtocol) return;
    setIsGeneratingSummary(true);
    try {
      var res = await d.hi.post('/api/protocols/' + selectedProtocol.id + '/generate-summary');
      var updated = Object.assign({}, selectedProtocol, { aiSummary: res.data.aiSummary });
      setSelectedProtocol(updated);
      setProtocols(function(list) {
        return list.map(function(item) {
          return item.id === selectedProtocol.id ? Object.assign({}, item, { aiSummary: res.data.aiSummary }) : item;
        });
      });
    } catch (err) {
      var msg = (err.response && err.response.data && err.response.data.error) || err.message;
      alert('Erro ao regenerar resumo via IA: ' + msg);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Formatting helpers
  var formatProblemSummary = function(p) {
    if (p.problemSummary && p.problemSummary.trim()) return p.problemSummary.trim();
    if (!p.aiSummary) return 'Resumo não gerado';
    var text = p.aiSummary;
    var match = text.match(/Demanda Inicial:\\s*"([^"]+)"/i) || text.match(/Demanda Inicial:\\s*([^\\n•]+)/i);
    if (match && match[1]) {
      var initial = match[1].trim();
      var low = initial.toLowerCase();
      if (low === 'oi' || low === 'olá' || low === 'ola') return 'Apenas saudação (Oi/Olá)';
      return initial.length > 50 ? initial.slice(0, 50) + '...' : initial;
    }
    if (text.includes('Inatividade') || text.includes('inatividade')) return 'Encerrado por inatividade';
    var firstLine = text.split('\\n')[0].replace(/^[•\\-\\*]\\s*/, '').trim();
    if (firstLine) return firstLine.length > 55 ? firstLine.slice(0, 55) + '...' : firstLine;
    return text.length > 55 ? text.slice(0, 55) + '...' : text;
  };

  var formatDurationText = function(s) {
    if (!s || s <= 0) return 'Menos de 1 min';
    var m = Math.floor(s / 60);
    var sec = s % 60;
    return m === 0 ? (sec + 's') : (m + 'm ' + sec + 's');
  };

  var formatDateText = function(dt) {
    try {
      var d = new Date(dt);
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return dt;
    }
  };

  // Quick stats calculations for Tab 1
  var ratedProtocols = protocols.filter(function(p) { return p.rating && p.rating > 0; });
  var avgRatingTab1 = ratedProtocols.length > 0
    ? (ratedProtocols.reduce(function(acc, p) { return acc + (p.rating || 0); }, 0) / ratedProtocols.length).toFixed(1)
    : '0.0';

  // Stats data extraction for Tab 2
  var currentCsat = (statsData && statsData.csat && statsData.csat[statsPeriod]) ||
                    (statsData && statsData[statsPeriod]) || {
                      averageRating: 0.0,
                      totalRatings: 0,
                      starDistribution: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
                    };

  var aiEfficacy = (statsData && statsData.aiEfficacy) || {
    totalProtocols: (statsData && statsData.totalProtocols) || 0,
    aiHandledCount: (statsData && statsData.aiHandledCount) || 0,
    humanHandledCount: (statsData && statsData.humanHandledCount) || 0,
    aiAutonomyRate: (statsData && statsData.aiAutonomyRate) || 0.0,
    aiAverageRating: (statsData && statsData.aiAverageRating) || 0.0,
    aiImprovementOpportunities: (statsData && statsData.aiImprovementOpportunities) || []
  };

  if (isReady !== true) {
    return (0, s.jsx)('div', {
      className: 'flex h-96 items-center justify-center',
      children: (0, s.jsx)(IconLoader, { className: 'h-8 w-8 animate-spin text-emerald-500' })
    });
  }

  return (0, s.jsxs)('div', {
    className: 'w-full max-w-full p-4 sm:p-6 space-y-5 select-none text-slate-900 dark:text-slate-100 transition-colors',
    children: [
      // Top Header Card
      (0, s.jsxs)('div', {
        className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4',
        children: [
          (0, s.jsx)('div', {
            children: (0, s.jsxs)('div', {
              className: 'flex items-center gap-3',
              children: [
                (0, s.jsx)('div', {
                  className: 'p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                  children: (0, s.jsx)(IconClipboard, { className: 'h-5 w-5' })
                }),
                (0, s.jsxs)('div', {
                  children: [
                    (0, s.jsxs)('h1', {
                      className: 'text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2',
                      children: [
                        'Base de Protocolos & Histórico de Atendimentos',
                        (0, s.jsx)('span', {
                          className: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                          children: 'Interno'
                        })
                      ]
                    }),
                    (0, s.jsx)('p', {
                      className: 'text-xs text-slate-500 dark:text-slate-400 mt-0.5',
                      children: 'Histórico completo com síntese executiva por IA, notas de satisfação CSAT (1 a 5) e transcrição de cada suporte.'
                    })
                  ]
                })
              ]
            })
          }),
          (0, s.jsxs)('div', {
            className: 'flex items-center gap-2',
            children: [
              (0, s.jsxs)('button', {
                type: 'button',
                onClick: function() { setIsResetOpen(true); },
                className: 'flex items-center gap-2 px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs',
                title: 'Zerar avaliações de satisfação, histórico de chat e protocolos',
                children: [
                  (0, s.jsx)(IconTrash, { className: 'h-4 w-4' }),
                  (0, s.jsx)('span', { children: 'Zerar Avaliações' })
                ]
              }),
              (0, s.jsxs)('button', {
                type: 'button',
                onClick: function() {
                  fetchProtocols();
                  fetchStats();
                },
                disabled: loadingProtocols || loadingStats,
                className: 'flex items-center gap-2 px-3.5 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs disabled:opacity-50',
                children: [
                  (0, s.jsx)(IconRefresh, { className: 'h-4 w-4 ' + (loadingProtocols || loadingStats ? 'animate-spin text-emerald-500' : '') }),
                  (0, s.jsx)('span', { children: 'Atualizar' })
                ]
              })
            ]
          })
        ]
      }),

      // Modern Tabs Navigation Bar
      (0, s.jsxs)('div', {
        className: 'flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl w-fit shadow-xs',
        children: [
          (0, s.jsxs)('button', {
            type: 'button',
            onClick: function() { setActiveTab('protocols'); },
            className: 'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ' +
              (activeTab === 'protocols'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-[#152238]'),
            children: [
              (0, s.jsx)(IconClipboard, { className: 'h-4 w-4' }),
              (0, s.jsx)('span', { children: '📋 Protocolos & Atendimentos' })
            ]
          }),
          (0, s.jsxs)('button', {
            type: 'button',
            onClick: function() { setActiveTab('stats'); },
            className: 'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ' +
              (activeTab === 'stats'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-[#152238]'),
            children: [
              (0, s.jsx)(IconSparkles, { className: 'h-4 w-4' }),
              (0, s.jsx)('span', { children: '📊 Indicadores de IA & Satisfação' })
            ]
          })
        ]
      }),

      // TAB 1: PROTOCOLOS & ATENDIMENTOS
      activeTab === 'protocols' && (0, s.jsxs)('div', {
        className: 'space-y-5',
        children: [
          // 4 Metric Summary Cards
          (0, s.jsxs)('div', {
            className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',
            children: [
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-4 shadow-sm dark:shadow-md flex items-center justify-between',
                children: [
                  (0, s.jsxs)('div', {
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'Total de Protocolos' }),
                      (0, s.jsx)('div', { className: 'text-2xl font-black text-slate-900 dark:text-white mt-1', children: totalCount })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                    children: (0, s.jsx)(IconClipboard, { className: 'h-6 w-6' })
                  })
                ]
              }),
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-4 shadow-sm dark:shadow-md flex items-center justify-between',
                children: [
                  (0, s.jsxs)('div', {
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'Satisfação Média (CSAT)' }),
                      (0, s.jsxs)('div', {
                        className: 'text-2xl font-black text-amber-500 dark:text-amber-400 flex items-center gap-1.5 mt-1',
                        children: [
                          (0, s.jsx)('span', { children: avgRatingTab1 }),
                          (0, s.jsx)(IconStar, { className: 'h-5 w-5 fill-amber-400 text-amber-400' })
                        ]
                      })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'p-3 rounded-2xl bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20',
                    children: (0, s.jsx)(IconStar, { className: 'h-6 w-6' })
                  })
                ]
              }),
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-4 shadow-sm dark:shadow-md flex items-center justify-between',
                children: [
                  (0, s.jsxs)('div', {
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'Avaliações Recebidas' }),
                      (0, s.jsx)('div', { className: 'text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1', children: ratedProtocols.length })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                    children: (0, s.jsx)(IconCircleCheck, { className: 'h-6 w-6' })
                  })
                ]
              }),
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-4 shadow-sm dark:shadow-md flex items-center justify-between',
                children: [
                  (0, s.jsxs)('div', {
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'Resumos IA Gerados' }),
                      (0, s.jsx)('div', {
                        className: 'text-2xl font-black text-purple-600 dark:text-purple-400 mt-1',
                        children: protocols.filter(function(p) { return p.aiSummary; }).length
                      })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'p-3 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20',
                    children: (0, s.jsx)(IconSparkles, { className: 'h-6 w-6' })
                  })
                ]
              })
            ]
          }),

          // Filters Card
          (0, s.jsxs)('div', {
            className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-4 shadow-sm dark:shadow-md space-y-3',
            children: [
              (0, s.jsxs)('form', {
                onSubmit: function(e) {
                  e.preventDefault();
                  setCurrentPage(1);
                  setActiveSearch(searchInput);
                },
                className: 'flex items-center gap-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'relative flex-1',
                    children: [
                      (0, s.jsx)(IconSearch, { className: 'h-4 w-4 absolute left-3.5 top-3 text-slate-400 dark:text-slate-500' }),
                      (0, s.jsx)('input', {
                        type: 'text',
                        value: searchInput,
                        onChange: function(e) { setSearchInput(e.target.value); },
                        placeholder: 'Pesquisar por número do protocolo, colaborador, telefone real, setor ou chamado...',
                        className: 'w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-white rounded-xl text-xs placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50'
                      }),
                      searchInput && (0, s.jsx)('button', {
                        type: 'button',
                        onClick: function() {
                          setSearchInput('');
                          setActiveSearch('');
                          setCurrentPage(1);
                        },
                        className: 'absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer',
                        title: 'Limpar campo de busca',
                        children: (0, s.jsx)(IconX, { className: 'h-4 w-4' })
                      })
                    ]
                  }),
                  (0, s.jsx)('button', {
                    type: 'submit',
                    className: 'px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all cursor-pointer',
                    children: 'Buscar'
                  })
                ]
              }),

              // Filter Dropdowns
              (0, s.jsxs)('div', {
                className: 'flex items-center gap-4 flex-wrap pt-1 text-xs',
                children: [
                  // Filter by Rating
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)(IconFilter, { className: 'h-3.5 w-3.5 text-slate-400 dark:text-slate-500' }),
                      (0, s.jsx)('span', { className: 'font-semibold text-slate-600 dark:text-slate-400', children: 'Filtrar por Nota:' }),
                      (0, s.jsxs)('select', {
                        value: ratingFilter,
                        onChange: function(e) {
                          setRatingFilter(e.target.value);
                          setCurrentPage(1);
                        },
                        className: 'px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-white rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500/50',
                        children: [
                          (0, s.jsx)('option', { value: 'all', children: 'Todas as Avaliações' }),
                          (0, s.jsx)('option', { value: '5', children: '⭐⭐⭐⭐⭐ 5 Estrelas' }),
                          (0, s.jsx)('option', { value: '4', children: '⭐⭐⭐⭐ 4 Estrelas' }),
                          (0, s.jsx)('option', { value: '3', children: '⭐⭐⭐ 3 Estrelas' }),
                          (0, s.jsx)('option', { value: '2', children: '⭐⭐ 2 Estrelas' }),
                          (0, s.jsx)('option', { value: '1', children: '⭐ 1 Estrela' })
                        ]
                      })
                    ]
                  }),

                  // Filter by Status
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)('span', { className: 'font-semibold text-slate-600 dark:text-slate-400', children: 'Status:' }),
                      (0, s.jsxs)('select', {
                        value: statusFilter,
                        onChange: function(e) {
                          setStatusFilter(e.target.value);
                          setCurrentPage(1);
                        },
                        className: 'px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-white rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500/50',
                        children: [
                          (0, s.jsx)('option', { value: 'all', children: 'Todos os Status' }),
                          (0, s.jsx)('option', { value: 'FINISHED', children: 'Finalizados' }),
                          (0, s.jsx)('option', { value: 'OPEN', children: 'Em Aberto' }),
                          (0, s.jsx)('option', { value: 'TRANSFERRED_HUMAN', children: 'Transferido p/ Humano' }),
                          (0, s.jsx)('option', { value: 'EXPIRED_INACTIVITY', children: 'Expirado p/ Inatividade' })
                        ]
                      })
                    ]
                  }),

                  // Filter by Contact
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)(IconUser, { className: 'h-3.5 w-3.5 text-slate-400 dark:text-slate-500' }),
                      (0, s.jsx)('span', { className: 'font-semibold text-slate-600 dark:text-slate-400', children: 'Contato:' }),
                      (0, s.jsxs)('select', {
                        value: contactFilter,
                        onChange: function(e) {
                          setContactFilter(e.target.value);
                          setCurrentPage(1);
                        },
                        className: 'px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-white rounded-xl text-xs font-medium max-w-[180px] focus:outline-none focus:ring-1 focus:ring-emerald-500/50',
                        children: [
                          (0, s.jsx)('option', { value: 'all', children: 'Todos os Contatos' }),
                          contactsList.map(function(c) {
                            return (0, s.jsx)('option', { value: c.id, children: c.name || c.phone }, c.id);
                          })
                        ]
                      })
                    ]
                  }),

                  // Filter by Period
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)(IconCalendar, { className: 'h-3.5 w-3.5 text-slate-400 dark:text-slate-500' }),
                      (0, s.jsx)('span', { className: 'font-semibold text-slate-600 dark:text-slate-400', children: 'Período:' }),
                      (0, s.jsxs)('select', {
                        value: periodFilter,
                        onChange: function(e) {
                          setPeriodFilter(e.target.value);
                          setCurrentPage(1);
                        },
                        className: 'px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-white rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500/50',
                        children: [
                          (0, s.jsx)('option', { value: 'all', children: 'Todo o Histórico (Permanente)' }),
                          (0, s.jsx)('option', { value: 'today', children: '📅 Somente Hoje' }),
                          (0, s.jsx)('option', { value: '24h', children: '⏱️ Últimas 24 horas' }),
                          (0, s.jsx)('option', { value: '3months', children: 'Últimos 3 meses' })
                        ]
                      })
                    ]
                  }),

                  // NOVO: Filter by Responsible
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)(IconUser, { className: 'h-3.5 w-3.5 text-slate-400 dark:text-slate-500' }),
                      (0, s.jsx)('span', { className: 'font-semibold text-slate-600 dark:text-slate-400', children: 'Responsável:' }),
                      (0, s.jsxs)('select', {
                        value: responsibleFilter,
                        onChange: function(e) {
                          setResponsibleFilter(e.target.value);
                          setCurrentPage(1);
                        },
                        className: 'px-2.5 py-1.5 bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-white rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500/50',
                        children: [
                          (0, s.jsx)('option', { value: 'ALL', children: 'Todos os Responsáveis' }),
                          (0, s.jsx)('option', { value: 'AI', children: '🤖 Somente IA' }),
                          (0, s.jsx)('option', { value: 'HUMAN', children: '👤 Somente Atendentes Humanos' })
                        ]
                      })
                    ]
                  }),

                  // Clear filters button
                  (statusFilter !== 'all' || (periodFilter !== 'all' && periodFilter !== '3months') || activeSearch || ratingFilter !== 'all' || contactFilter !== 'all' || responsibleFilter !== 'ALL') && (0, s.jsxs)('button', {
                    type: 'button',
                    onClick: function() {
                      setStatusFilter('all');
                      setPeriodFilter('all');
                      setRatingFilter('all');
                      setContactFilter('all');
                      setResponsibleFilter('ALL');
                      setSearchInput('');
                      setActiveSearch('');
                      setCurrentPage(1);
                    },
                    className: 'ml-auto flex items-center gap-1 px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                    title: 'Restaurar filtros padrões',
                    children: [
                      (0, s.jsx)(IconX, { className: 'h-3.5 w-3.5' }),
                      (0, s.jsx)('span', { children: 'Limpar Filtros' })
                    ]
                  })
                ]
              })
            ]
          }),

          // Table Card
          (0, s.jsxs)('div', {
            className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl overflow-hidden shadow-sm dark:shadow-md',
            children: [
              loadingProtocols ? (
                (0, s.jsxs)('div', {
                  className: 'p-12 text-center text-slate-400 dark:text-slate-500',
                  children: [
                    (0, s.jsx)(IconLoader, { className: 'h-8 w-8 animate-spin mx-auto mb-3 text-emerald-500' }),
                    (0, s.jsx)('p', { className: 'text-xs', children: 'Carregando protocolos da base de dados...' })
                  ]
                })
              ) : protocols.length === 0 ? (
                (0, s.jsxs)('div', {
                  className: 'p-12 text-center text-slate-400 dark:text-slate-500',
                  children: [
                    (0, s.jsx)(IconClipboard, { className: 'h-10 w-10 mx-auto mb-3 text-slate-300 dark:text-slate-600' }),
                    (0, s.jsx)('p', { className: 'text-sm font-semibold text-slate-700 dark:text-slate-300', children: 'Nenhum protocolo encontrado' }),
                    (0, s.jsx)('p', { className: 'text-xs text-slate-400 dark:text-slate-500 mt-1', children: 'Os atendimentos concluídos serão registrados automaticamente nesta base.' })
                  ]
                })
              ) : (
                (0, s.jsx)('div', {
                  className: 'overflow-x-auto',
                  children: (0, s.jsxs)('table', {
                    className: 'w-full text-left text-xs border-collapse min-w-[1050px]',
                    children: [
                      (0, s.jsx)('thead', {
                        children: (0, s.jsxs)('tr', {
                          className: 'bg-slate-50 dark:bg-[#0e192c] border-b border-slate-200 dark:border-[#19273c] text-slate-500 dark:text-slate-400 font-bold uppercase text-[11px] tracking-wider',
                          children: [
                            (0, s.jsx)('th', { className: 'p-4', children: 'Protocolo & Data' }),
                            (0, s.jsx)('th', { className: 'p-4', children: 'Colaborador / Contato' }),
                            (0, s.jsx)('th', { className: 'p-4', children: 'Setor / Unidade' }),
                            (0, s.jsx)('th', { className: 'p-4', children: 'Responsável' }),
                            (0, s.jsx)('th', { className: 'p-4', children: 'Problema Principal (IA)' }),
                            (0, s.jsx)('th', { className: 'p-4', children: 'Avaliação CSAT' }),
                            (0, s.jsx)('th', { className: 'p-4', children: 'Duração' }),
                            (0, s.jsx)('th', { className: 'p-4 text-right', children: 'Ação' })
                          ]
                        })
                      }),
                      (0, s.jsx)('tbody', {
                        className: 'divide-y divide-slate-100 dark:divide-[#152238]',
                        children: protocols.map(function(p) {
                          var contact = p.contact || {};
                          var isHuman = Boolean((p.conversation && p.conversation.assignedUser) || (p.closedBy && p.closedBy !== 'IA') || p.status === 'TRANSFERRED_HUMAN');
                          var humanName = (p.conversation && p.conversation.assignedUser && p.conversation.assignedUser.name) || (p.closedBy && p.closedBy !== 'IA' ? p.closedBy : 'Atendente Humano');

                          return (0, s.jsxs)('tr', {
                            className: 'border-b border-slate-100 dark:border-[#152238] hover:bg-slate-50/80 dark:hover:bg-[#0e192c] transition-colors text-xs',
                            children: [
                              // Protocolo & Data
                              (0, s.jsxs)('td', {
                                className: 'p-4',
                                children: [
                                  (0, s.jsxs)('div', {
                                    className: 'font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs',
                                    children: ['#', p.number]
                                  }),
                                  (0, s.jsxs)('div', {
                                    className: 'text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1',
                                    children: [
                                      (0, s.jsx)(IconCalendar, { className: 'h-3 w-3' }),
                                      (0, s.jsx)('span', { children: formatDateText(p.createdAt) })
                                    ]
                                  }),
                                  p.ticketNumber && (0, s.jsxs)('div', {
                                    className: 'inline-flex items-center mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20',
                                    children: ['Chamado #', p.ticketNumber]
                                  })
                                ]
                              }),

                              // Colaborador / Contato
                              (0, s.jsx)('td', {
                                className: 'p-4',
                                children: (0, s.jsxs)('div', {
                                  className: 'flex items-center gap-2.5',
                                  children: [
                                    (0, s.jsx)(AvatarComponent, { phone: contact.phone, name: contact.name, className: 'w-9 h-9 rounded-full' }),
                                    (0, s.jsxs)('div', {
                                      children: [
                                        (0, s.jsxs)('div', {
                                          className: 'font-bold text-slate-900 dark:text-white flex items-center gap-1.5',
                                          children: [
                                            (0, s.jsx)('span', { children: contact.name || 'Não identificado' }),
                                            contact.isEmployee && (0, s.jsx)('span', {
                                              className: 'text-[9px] px-1.5 py-0.5 rounded font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
                                              children: 'Colaborador'
                                            })
                                          ]
                                        }),
                                        (0, s.jsx)('div', {
                                          className: 'text-[11px] text-slate-500 dark:text-slate-400 font-mono',
                                          children: contact.phone
                                        })
                                      ]
                                    })
                                  ]
                                })
                              }),

                              // Setor / Unidade
                              (0, s.jsxs)('td', {
                                className: 'p-4',
                                children: [
                                  (0, s.jsx)('div', {
                                    className: 'text-slate-900 dark:text-slate-100 font-medium',
                                    children: contact.department || 'Não informado'
                                  }),
                                  (0, s.jsx)('div', {
                                    className: 'text-[11px] text-slate-500 dark:text-slate-400',
                                    children: contact.unit || 'Não informada'
                                  })
                                ]
                              }),

                              // NOVO: Responsável
                              (0, s.jsx)('td', {
                                className: 'p-4',
                                children: isHuman ? (
                                  (0, s.jsxs)('span', {
                                    className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 shadow-xs',
                                    children: [
                                      (0, s.jsx)('span', { children: '👤' }),
                                      (0, s.jsx)('span', { className: 'truncate max-w-[120px]', children: humanName })
                                    ]
                                  })
                                ) : (
                                  (0, s.jsxs)('span', {
                                    className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 shadow-xs',
                                    children: [
                                      (0, s.jsx)('span', { children: '🤖' }),
                                      (0, s.jsx)('span', { children: 'IA Central' })
                                    ]
                                  })
                                )
                              }),

                              // Problema Principal (IA)
                              (0, s.jsx)('td', {
                                className: 'p-4 max-w-xs',
                                children: (0, s.jsxs)('div', {
                                  className: 'text-[11px] font-medium text-purple-900 dark:text-purple-200 bg-purple-500/10 p-2.5 rounded-xl border border-purple-500/20',
                                  children: [
                                    (0, s.jsx)('span', { className: 'text-purple-600 dark:text-purple-400 font-bold mr-1', children: '✨' }),
                                    formatProblemSummary(p)
                                  ]
                                })
                              }),

                              // Avaliação CSAT
                              (0, s.jsx)('td', {
                                className: 'p-4',
                                children: p.rating ? (
                                  (0, s.jsxs)('div', {
                                    children: [
                                      (0, s.jsxs)('div', {
                                        className: 'flex items-center gap-0.5 text-amber-400',
                                        children: [
                                          [1, 2, 3, 4, 5].map(function(star) {
                                            return (0, s.jsx)(IconStar, {
                                              className: 'h-3.5 w-3.5 ' + (star <= p.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700')
                                            }, star);
                                          }),
                                          (0, s.jsxs)('span', {
                                            className: 'text-xs font-bold text-slate-900 dark:text-white ml-1',
                                            children: [p.rating, '/5']
                                          })
                                        ]
                                      }),
                                      p.feedbackReason && (0, s.jsxs)('div', {
                                        className: 'text-[10px] text-slate-500 dark:text-slate-400 italic mt-0.5 line-clamp-1',
                                        children: ['“', p.feedbackReason, '”']
                                      })
                                    ]
                                  })
                                ) : (
                                  (0, s.jsx)('span', { className: 'text-slate-400 dark:text-slate-500 text-[11px]', children: 'Sem nota' })
                                )
                              }),

                              // Duração & Fechado por
                              (0, s.jsxs)('td', {
                                className: 'p-4',
                                children: [
                                  (0, s.jsxs)('div', {
                                    className: 'flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium',
                                    children: [
                                      (0, s.jsx)(IconClock, { className: 'h-3.5 w-3.5 text-slate-400 dark:text-slate-500' }),
                                      (0, s.jsx)('span', { children: formatDurationText(p.durationSeconds) })
                                    ]
                                  }),
                                  (0, s.jsxs)('div', {
                                    className: 'text-[10px] text-slate-500 dark:text-slate-400 mt-0.5',
                                    children: [
                                      'Fechado por: ',
                                      (0, s.jsx)('span', {
                                        className: 'font-semibold text-slate-700 dark:text-slate-300',
                                        children: p.closedBy || (isHuman ? humanName : 'IA')
                                      })
                                    ]
                                  })
                                ]
                              }),

                              // Ação (Empacotar + Ver Detalhes)
                              (0, s.jsx)('td', {
                                className: 'p-4 text-right',
                                children: (0, s.jsxs)('div', {
                                  className: 'flex items-center justify-end gap-1.5',
                                  children: [
                                    (0, s.jsxs)('button', {
                                      type: 'button',
                                      onClick: async function() {
                                        try {
                                          var res = await d.hi.get('/api/protocols/' + p.id);
                                          downloadProtocolPackage(res.data, 'txt');
                                        } catch (err) {
                                          window.open('/api/protocols/' + p.id + '/export', '_blank');
                                        }
                                      },
                                      className: 'px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1',
                                      title: 'Empacotar e baixar mensagens deste protocolo (.txt)',
                                      children: [
                                        (0, s.jsx)('span', { children: '📦' }),
                                        (0, s.jsx)('span', { className: 'hidden sm:inline', children: 'Empacotar' })
                                      ]
                                    }),
                                    (0, s.jsx)('button', {
                                      type: 'button',
                                      onClick: function() { openProtocolDetails(p.id); },
                                      className: 'px-3 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs',
                                      children: 'Ver Detalhes'
                                    })
                                  ]
                                })
                              })
                            ]
                          }, p.id);
                        })
                      })
                    ]
                  })
                })
              ),

              // Pagination
              totalPages > 1 && (0, s.jsxs)('div', {
                className: 'p-4 border-t border-slate-200 dark:border-[#19273c] flex items-center justify-between text-xs bg-slate-50/50 dark:bg-[#0b1322]',
                children: [
                  (0, s.jsxs)('span', {
                    className: 'text-slate-500 dark:text-slate-400',
                    children: ['Página ', currentPage, ' de ', totalPages, ' (', totalCount, ' protocolos)']
                  }),
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-2',
                    children: [
                      (0, s.jsx)('button', {
                        type: 'button',
                        onClick: function() { setCurrentPage(function(p) { return Math.max(1, p - 1); }); },
                        disabled: currentPage === 1,
                        className: 'px-3 py-1.5 border border-slate-200 dark:border-[#152238] bg-slate-50 dark:bg-[#0e192c] hover:bg-slate-100 dark:hover:bg-[#152238] rounded-xl text-slate-700 dark:text-slate-200 font-medium disabled:opacity-40 cursor-pointer transition-colors',
                        children: 'Anterior'
                      }),
                      (0, s.jsx)('button', {
                        type: 'button',
                        onClick: function() { setCurrentPage(function(p) { return Math.min(totalPages, p + 1); }); },
                        disabled: currentPage === totalPages,
                        className: 'px-3 py-1.5 border border-slate-200 dark:border-[#152238] bg-slate-50 dark:bg-[#0e192c] hover:bg-slate-100 dark:hover:bg-[#152238] rounded-xl text-slate-700 dark:text-slate-200 font-medium disabled:opacity-40 cursor-pointer transition-colors',
                        children: 'Próxima'
                      })
                    ]
                  })
                ]
              })
            ]
          })
        ]
      }),

      // TAB 2: INDICADORES DE IA & SATISFAÇÃO (CSAT)
      activeTab === 'stats' && (0, s.jsxs)('div', {
        className: 'space-y-5',
        children: [
          // Period Selector Header
          (0, s.jsxs)('div', {
            className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-4 shadow-sm dark:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4',
            children: [
              (0, s.jsxs)('div', {
                children: [
                  (0, s.jsxs)('h2', {
                    className: 'text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2',
                    children: [
                      (0, s.jsx)('span', { children: '📊' }),
                      'Painel Analítico de Qualidade & Eficácia'
                    ]
                  }),
                  (0, s.jsx)('p', {
                    className: 'text-xs text-slate-500 dark:text-slate-400 mt-0.5',
                    children: 'Métricas de satisfação do usuário (CSAT), autonomia dos modelos locais e taxa de transbordo.'
                  })
                ]
              }),
              (0, s.jsxs)('div', {
                className: 'flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold',
                children: [
                  (0, s.jsx)('button', {
                    type: 'button',
                    onClick: function() { setStatsPeriod('month'); },
                    className: 'px-3 py-1.5 rounded-lg transition-all cursor-pointer ' +
                      (statsPeriod === 'month' ? 'bg-emerald-600 text-white shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'),
                    children: '📅 Mês Atual'
                  }),
                  (0, s.jsx)('button', {
                    type: 'button',
                    onClick: function() { setStatsPeriod('threeMonths'); },
                    className: 'px-3 py-1.5 rounded-lg transition-all cursor-pointer ' +
                      (statsPeriod === 'threeMonths' ? 'bg-emerald-600 text-white shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'),
                    children: '🗓️ Últimos 3 Meses'
                  }),
                  (0, s.jsx)('button', {
                    type: 'button',
                    onClick: function() { setStatsPeriod('all'); },
                    className: 'px-3 py-1.5 rounded-lg transition-all cursor-pointer ' +
                      (statsPeriod === 'all' ? 'bg-emerald-600 text-white shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'),
                    children: '🌐 Todo o Histórico'
                  })
                ]
              })
            ]
          }),

          // Módulo CSAT (Grid 2 cols)
          (0, s.jsxs)('div', {
            className: 'grid grid-cols-1 lg:grid-cols-2 gap-5',
            children: [
              // Card CSAT Score
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md flex flex-col justify-between space-y-4',
                children: [
                  (0, s.jsxs)('div', {
                    children: [
                      (0, s.jsxs)('div', {
                        className: 'flex items-center justify-between',
                        children: [
                          (0, s.jsx)('span', {
                            className: 'text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider',
                            children: 'Satisfação Geral dos Usuários (CSAT)'
                          }),
                          (0, s.jsx)('span', {
                            className: 'text-[11px] font-semibold text-emerald-600 dark:text-emerald-400',
                            children: statsPeriod === 'month' ? 'Mês Atual' : statsPeriod === 'threeMonths' ? 'Últimos 3 Meses' : 'Histórico Geral'
                          })
                        ]
                      }),
                      (0, s.jsxs)('div', {
                        className: 'flex items-baseline gap-2 mt-3',
                        children: [
                          (0, s.jsx)('span', {
                            className: 'text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight',
                            children: currentCsat.averageRating.toFixed(1)
                          }),
                          (0, s.jsx)('span', {
                            className: 'text-base font-bold text-slate-400 dark:text-slate-500',
                            children: '/ 5.0'
                          })
                        ]
                      }),
                      (0, s.jsx)('div', {
                        className: 'flex items-center gap-1 text-amber-400 mt-2',
                        children: [1, 2, 3, 4, 5].map(function(star) {
                          var fill = star <= Math.round(currentCsat.averageRating);
                          return (0, s.jsx)(IconStar, {
                            className: 'h-5 w-5 ' + (fill ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700')
                          }, star);
                        })
                      })
                    ]
                  }),
                  (0, s.jsxs)('div', {
                    className: 'pt-3 border-t border-slate-100 dark:border-[#152238] flex items-center justify-between flex-wrap gap-2',
                    children: [
                      (0, s.jsxs)('div', {
                        className: 'text-xs text-slate-600 dark:text-slate-400',
                        children: [
                          (0, s.jsx)('strong', { className: 'text-slate-900 dark:text-white', children: currentCsat.totalRatings }),
                          ' avaliações recebidas no período'
                        ]
                      }),
                      currentCsat.totalRatings === 0 ? (
                        (0, s.jsx)('span', {
                          className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-[#152238] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700',
                          children: 'Sem avaliações no período'
                        })
                      ) : currentCsat.averageRating >= 4.5 ? (
                        (0, s.jsx)('span', {
                          className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
                          children: '🟢 Excelente (CSAT > 90%)'
                        })
                      ) : currentCsat.averageRating >= 3.5 ? (
                        (0, s.jsx)('span', {
                          className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20',
                          children: '🟡 Bom (CSAT > 70%)'
                        })
                      ) : (
                        (0, s.jsx)('span', {
                          className: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20',
                          children: '🔴 Requer Atenção'
                        })
                      )
                    ]
                  })
                ]
              }),

              // Card Star Distribution
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md space-y-3.5',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center justify-between',
                    children: [
                      (0, s.jsx)('span', {
                        className: 'text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider',
                        children: 'Distribuição de Notas (1 a 5 Estrelas)'
                      }),
                      (0, s.jsxs)('span', {
                        className: 'text-[11px] font-mono text-slate-400',
                        children: [currentCsat.totalRatings, ' notas']
                      })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'space-y-2.5 pt-1',
                    children: [5, 4, 3, 2, 1].map(function(num) {
                      var count = (currentCsat.starDistribution && currentCsat.starDistribution[String(num)]) || 0;
                      var pct = currentCsat.totalRatings > 0 ? Math.round((count / currentCsat.totalRatings) * 100) : 0;
                      var barColor = num === 5 ? 'bg-emerald-500' :
                                     num === 4 ? 'bg-emerald-400' :
                                     num === 3 ? 'bg-amber-400' :
                                     num === 2 ? 'bg-orange-500' : 'bg-rose-500';

                      return (0, s.jsxs)('div', {
                        className: 'flex items-center gap-3 text-xs',
                        children: [
                          (0, s.jsxs)('div', {
                            className: 'flex items-center gap-1 w-12 font-bold text-slate-700 dark:text-slate-300 shrink-0',
                            children: [
                              (0, s.jsx)('span', { children: num }),
                              (0, s.jsx)(IconStar, { className: 'h-3.5 w-3.5 fill-amber-400 text-amber-400' })
                            ]
                          }),
                          (0, s.jsx)('div', {
                            className: 'flex-1 bg-slate-100 dark:bg-[#152238] rounded-full h-3 overflow-hidden',
                            children: (0, s.jsx)('div', {
                              className: 'h-full rounded-full transition-all duration-500 ' + barColor,
                              style: { width: pct + '%' }
                            })
                          }),
                          (0, s.jsxs)('div', {
                            className: 'w-20 text-right font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-400 shrink-0',
                            children: [count + ' (' + pct + '%)']
                          })
                        ]
                      }, num);
                    })
                  })
                ]
              })
            ]
          }),

          // Módulo Eficácia da IA (Grid 3 cols ocupando 100% da largura)
          (0, s.jsxs)('div', {
            className: 'grid grid-cols-1 md:grid-cols-3 gap-4 w-full',
            children: [
              // Card Autonomia da IA
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md flex flex-col justify-between space-y-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center justify-between',
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'Taxa de Autonomia da IA' }),
                      (0, s.jsx)('span', { className: 'p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold', children: '🤖 100% IA' })
                    ]
                  }),
                  (0, s.jsxs)('div', {
                    className: 'text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight',
                    children: [aiEfficacy.aiAutonomyRate, '%']
                  }),
                  (0, s.jsx)('div', {
                    className: 'bg-slate-100 dark:bg-[#152238] rounded-full h-2.5 overflow-hidden',
                    children: (0, s.jsx)('div', {
                      className: 'h-full rounded-full bg-gradient-to-r from-purple-500 to-emerald-500 transition-all duration-500',
                      style: { width: Math.min(100, Math.max(0, aiEfficacy.aiAutonomyRate)) + '%' }
                    })
                  }),
                  (0, s.jsxs)('p', {
                    className: 'text-[11px] text-slate-500 dark:text-slate-400 leading-snug',
                    children: [
                      (0, s.jsx)('strong', { className: 'text-slate-700 dark:text-slate-200', children: aiEfficacy.aiHandledCount }),
                      ' de ',
                      (0, s.jsx)('strong', { className: 'text-slate-700 dark:text-slate-200', children: aiEfficacy.totalProtocols }),
                      ' protocolos resolvidos integralmente pela IA sem transbordo humano.'
                    ]
                  })
                ]
              }),

              // Card CSAT Exclusivo da IA
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md flex flex-col justify-between space-y-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center justify-between',
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'CSAT Exclusivo da IA' }),
                      (0, s.jsx)('span', { className: 'p-1.5 rounded-lg bg-amber-500/10 text-amber-500 text-xs font-bold', children: '⭐ Qualidade' })
                    ]
                  }),
                  (0, s.jsxs)('div', {
                    className: 'text-3xl font-black text-amber-500 dark:text-amber-400 flex items-center gap-1.5 tracking-tight',
                    children: [
                      (0, s.jsx)('span', { children: aiEfficacy.aiAverageRating.toFixed(1) }),
                      (0, s.jsx)('span', { className: 'text-base font-bold text-slate-400 dark:text-slate-500', children: '/ 5.0' }),
                      (0, s.jsx)(IconStar, { className: 'h-6 w-6 fill-amber-400 text-amber-400 ml-1' })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'flex items-center gap-1 text-amber-400',
                    children: [1, 2, 3, 4, 5].map(function(star) {
                      var fill = star <= Math.round(aiEfficacy.aiAverageRating);
                      return (0, s.jsx)(IconStar, {
                        className: 'h-4 w-4 ' + (fill ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700')
                      }, star);
                    })
                  }),
                  (0, s.jsx)('p', {
                    className: 'text-[11px] text-slate-500 dark:text-slate-400 leading-snug',
                    children: 'Nota média ponderada das avaliações recebidas exclusivamente nos atendimentos 100% IA.'
                  })
                ]
              }),

              // Card Comparativo de Volume (IA vs Humano)
              (0, s.jsxs)('div', {
                className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md flex flex-col justify-between space-y-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center justify-between',
                    children: [
                      (0, s.jsx)('span', { className: 'text-xs text-slate-500 dark:text-slate-400 font-medium', children: 'Divisão de Volume' }),
                      (0, s.jsxs)('span', {
                        className: 'text-[11px] font-mono text-slate-500 dark:text-slate-400',
                        children: [aiEfficacy.totalProtocols, ' total']
                      })
                    ]
                  }),
                  // Dual Bar
                  (0, s.jsxs)('div', {
                    className: 'bg-slate-100 dark:bg-[#152238] rounded-full h-3.5 overflow-hidden flex',
                    children: [
                      (0, s.jsx)('div', {
                        className: 'h-full bg-purple-500 transition-all duration-500',
                        title: 'IA: ' + aiEfficacy.aiHandledCount,
                        style: {
                          width: (aiEfficacy.totalProtocols > 0 ? ((aiEfficacy.aiHandledCount / aiEfficacy.totalProtocols) * 100) : 0) + '%'
                        }
                      }),
                      (0, s.jsx)('div', {
                        className: 'h-full bg-blue-500 transition-all duration-500',
                        title: 'Humano: ' + aiEfficacy.humanHandledCount,
                        style: {
                          width: (aiEfficacy.totalProtocols > 0 ? ((aiEfficacy.humanHandledCount / aiEfficacy.totalProtocols) * 100) : 0) + '%'
                        }
                      })
                    ]
                  }),
                  // Badges Legend
                  (0, s.jsxs)('div', {
                    className: 'space-y-1.5 pt-1 text-xs',
                    children: [
                      (0, s.jsxs)('div', {
                        className: 'flex items-center justify-between',
                        children: [
                          (0, s.jsxs)('span', {
                            className: 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20',
                            children: [
                              (0, s.jsx)('span', { children: '🤖' }),
                              'Resolvidos 100% por IA'
                            ]
                          }),
                          (0, s.jsxs)('span', {
                            className: 'font-mono text-xs font-bold text-purple-600 dark:text-purple-400',
                            children: [
                              aiEfficacy.aiHandledCount,
                              ' (',
                              aiEfficacy.totalProtocols > 0 ? Math.round((aiEfficacy.aiHandledCount / aiEfficacy.totalProtocols) * 100) : 0,
                              '%)'
                            ]
                          })
                        ]
                      }),
                      (0, s.jsxs)('div', {
                        className: 'flex items-center justify-between',
                        children: [
                          (0, s.jsxs)('span', {
                            className: 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20',
                            children: [
                              (0, s.jsx)('span', { children: '👤' }),
                              'Transbordo / Humano'
                            ]
                          }),
                          (0, s.jsxs)('span', {
                            className: 'font-mono text-xs font-bold text-blue-600 dark:text-blue-400',
                            children: [
                              aiEfficacy.humanHandledCount,
                              ' (',
                              aiEfficacy.totalProtocols > 0 ? Math.round((aiEfficacy.humanHandledCount / aiEfficacy.totalProtocols) * 100) : 0,
                              '%)'
                            ]
                          })
                        ]
                      })
                    ]
                  })
                ]
              })
            ]
          }),

          // Painel Oportunidades de Melhoria da IA
          (0, s.jsxs)('div', {
            className: 'bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 shadow-sm dark:shadow-md space-y-4',
            children: [
              (0, s.jsxs)('div', {
                className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-[#152238] pb-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-2.5',
                    children: [
                      (0, s.jsx)('span', { className: 'text-base', children: '🔍' }),
                      (0, s.jsx)('h3', {
                        className: 'text-sm sm:text-base font-bold text-slate-900 dark:text-white',
                        children: 'Oportunidades de Melhoria da IA'
                      }),
                      (0, s.jsxs)('span', {
                        className: 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex items-center gap-1',
                        children: [
                          (0, s.jsx)('span', { children: '⚠️' }),
                          'Notas 1 a 3 Estrelas'
                        ]
                      })
                    ]
                  }),
                  (0, s.jsxs)('span', {
                    className: 'text-xs text-slate-500 dark:text-slate-400',
                    children: [
                      aiEfficacy.aiImprovementOpportunities.length,
                      ' atendimento(s) identificado(s)'
                    ]
                  })
                ]
              }),

              // Content: Empty State OR List
              aiEfficacy.aiImprovementOpportunities.length === 0 ? (
                (0, s.jsxs)('div', {
                  className: 'bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-8 text-center space-y-2',
                  children: [
                    (0, s.jsx)('div', { className: 'text-3xl', children: '✨' }),
                    (0, s.jsx)('div', {
                      className: 'text-sm font-bold text-emerald-700 dark:text-emerald-300',
                      children: '✨ Nenhum feedback negativo registrado para a IA. Excelente desempenho!'
                    }),
                    (0, s.jsx)('p', {
                      className: 'text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto',
                      children: 'Todos os atendimentos avaliados conduzidos pela IA receberam 4 ou 5 estrelas. Não há registros de notas baixas ou insatisfação.'
                    })
                  ]
                })
              ) : (
                (0, s.jsx)('div', {
                  className: 'grid grid-cols-1 gap-3',
                  children: aiEfficacy.aiImprovementOpportunities.map(function(item) {
                    return (0, s.jsxs)('div', {
                      className: 'bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] rounded-2xl p-4 space-y-3 hover:border-amber-500/30 transition-all',
                      children: [
                        // Item Header
                        (0, s.jsxs)('div', {
                          className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 dark:border-[#152238] pb-2.5',
                          children: [
                            (0, s.jsxs)('div', {
                              className: 'flex items-center gap-2.5',
                              children: [
                                (0, s.jsxs)('span', {
                                  className: 'font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400',
                                  children: ['#', item.number]
                                }),
                                (0, s.jsxs)('span', {
                                  className: 'text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1',
                                  children: [
                                    (0, s.jsx)(IconCalendar, { className: 'h-3 w-3' }),
                                    (0, s.jsx)('span', { children: formatDateText(item.createdAt) })
                                  ]
                                })
                              ]
                            }),
                            (0, s.jsxs)('div', {
                              className: 'flex items-center gap-2',
                              children: [
                                (0, s.jsxs)('div', {
                                  className: 'flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-bold',
                                  children: [
                                    (0, s.jsx)('div', {
                                      className: 'flex items-center',
                                      children: [1, 2, 3, 4, 5].map(function(star) {
                                        return (0, s.jsx)(IconStar, {
                                          className: 'h-3 w-3 ' + (star <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700')
                                        }, star);
                                      })
                                    }),
                                    (0, s.jsxs)('span', {
                                      className: 'ml-1',
                                      children: [item.rating, '/5']
                                    })
                                  ]
                                }),
                                (0, s.jsx)('button', {
                                  type: 'button',
                                  onClick: function() { openProtocolDetails(item.id); },
                                  className: 'px-2.5 py-1 bg-white dark:bg-[#0b1322] hover:bg-slate-100 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-lg text-[11px] font-semibold transition-colors cursor-pointer shadow-xs',
                                  children: 'Ver Detalhes'
                                })
                              ]
                            })
                          ]
                        }),

                        // Solicitante & Demanda
                        (0, s.jsxs)('div', {
                          className: 'grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs',
                          children: [
                            (0, s.jsxs)('div', {
                              children: [
                                (0, s.jsx)('span', { className: 'text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block', children: 'Colaborador / Solicitante:' }),
                                (0, s.jsx)('span', { className: 'font-bold text-slate-900 dark:text-white', children: (item.contact && item.contact.name) || 'Não identificado' }),
                                (0, s.jsxs)('span', {
                                  className: 'text-slate-500 dark:text-slate-400 block text-[11px]',
                                  children: [
                                    (item.contact && item.contact.department) || 'Geral',
                                    ' • ',
                                    (item.contact && item.contact.unit) || 'Linhares-ES',
                                    (item.contact && item.contact.matricula) ? (' (Mat: ' + item.contact.matricula + ')') : ''
                                  ]
                                })
                              ]
                            }),
                            (0, s.jsxs)('div', {
                              children: [
                                (0, s.jsx)('span', { className: 'text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block', children: 'Demanda Declarada:' }),
                                (0, s.jsx)('span', {
                                  className: 'text-slate-800 dark:text-slate-200 font-medium line-clamp-2',
                                  children: item.problemSummary || 'Atendimento via WhatsApp'
                                })
                              ]
                            })
                          ]
                        }),

                        // Feedback do Colaborador
                        (0, s.jsxs)('div', {
                          className: 'bg-amber-500/10 dark:bg-amber-950/20 border border-amber-500/30 rounded-xl p-3 text-xs',
                          children: [
                            (0, s.jsx)('span', {
                              className: 'text-[10px] uppercase font-bold text-amber-800 dark:text-amber-400 block mb-1',
                              children: 'Feedback / Motivo Declarado na Avaliação:'
                            }),
                            (0, s.jsx)('p', {
                              className: 'text-slate-800 dark:text-slate-200 italic leading-relaxed',
                              children: item.feedbackReason ? ('“' + item.feedbackReason + '”') : 'Colaborador não descreveu o motivo por extenso na pesquisa.'
                            })
                          ]
                        })
                      ]
                    }, item.id);
                  })
                })
              )
            ]
          })
        ]
      }),

      // DETAILS MODAL
      selectedProtocol && (0, s.jsx)(PortalComponent, {
        children: (0, s.jsx)('div', {
          className: 'fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-150',
          children: (0, s.jsxs)('div', {
            className: 'bg-white dark:bg-[#0c1626] border border-slate-200 dark:border-slate-700 rounded-2xl max-w-3xl w-full p-6 shadow-2xl text-slate-900 dark:text-white space-y-4 max-h-[90vh] overflow-y-auto',
            children: [
              // Modal Header
              (0, s.jsxs)('div', {
                className: 'flex items-center justify-between border-b border-slate-200 dark:border-[#152238] pb-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-2.5',
                    children: [
                      (0, s.jsx)('div', {
                        className: 'p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                        children: (0, s.jsx)(IconClipboard, { className: 'h-5 w-5' })
                      }),
                      (0, s.jsxs)('div', {
                        children: [
                          (0, s.jsxs)('h3', {
                            className: 'text-base font-bold text-slate-900 dark:text-white flex items-center gap-2',
                            children: [
                              'Protocolo #',
                              selectedProtocol.number,
                              (0, s.jsx)('span', {
                                className: 'text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                                children: selectedProtocol.status
                              })
                            ]
                          }),
                          (0, s.jsxs)('p', {
                            className: 'text-xs text-slate-500 dark:text-slate-400',
                            children: ['Aberto em ', formatDateText(selectedProtocol.createdAt), ' • Duração: ', formatDurationText(selectedProtocol.durationSeconds)]
                          })
                        ]
                      })
                    ]
                  }),
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-2',
                    children: [
                      (0, s.jsxs)('button', {
                        type: 'button',
                        onClick: function() { downloadProtocolPackage(selectedProtocol, 'txt'); },
                        className: 'flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer',
                        title: 'Empacotar e baixar arquivo completo deste protocolo (.txt)',
                        children: [
                          (0, s.jsx)('span', { children: '📦' }),
                          (0, s.jsx)('span', { children: 'Empacotar Protocolo (.txt)' })
                        ]
                      }),
                      (0, s.jsxs)('button', {
                        type: 'button',
                        onClick: function() { downloadProtocolPackage(selectedProtocol, 'json'); },
                        className: 'flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer',
                        title: 'Exportar dados em JSON',
                        children: [
                          (0, s.jsx)('span', { children: '📄' }),
                          (0, s.jsx)('span', { children: 'JSON' })
                        ]
                      }),
                      (0, s.jsx)('button', {
                        type: 'button',
                        onClick: function() { setSelectedProtocol(null); },
                        className: 'p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer transition-colors',
                        children: (0, s.jsx)(IconX, { className: 'h-5 w-5' })
                      })
                    ]
                  })
                ]
              }),

              // Solicitante / Contato Card
              (0, s.jsxs)('div', {
                className: 'bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-3',
                    children: [
                      (0, s.jsx)(AvatarComponent, {
                        phone: selectedProtocol.contact && selectedProtocol.contact.phone,
                        name: selectedProtocol.contact && selectedProtocol.contact.name,
                        className: 'w-12 h-12 rounded-full'
                      }),
                      (0, s.jsxs)('div', {
                        children: [
                          (0, s.jsx)('div', {
                            className: 'font-bold text-sm text-slate-900 dark:text-white',
                            children: (selectedProtocol.contact && selectedProtocol.contact.name) || 'Não informado'
                          }),
                          (0, s.jsx)('div', {
                            className: 'text-xs text-slate-500 dark:text-slate-400 font-mono',
                            children: selectedProtocol.contact && selectedProtocol.contact.phone
                          })
                        ]
                      })
                    ]
                  }),
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-4 text-xs',
                    children: [
                      (0, s.jsxs)('div', {
                        children: [
                          (0, s.jsx)('span', { className: 'text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold', children: 'Setor' }),
                          (0, s.jsx)('span', { className: 'font-semibold text-slate-700 dark:text-slate-300', children: (selectedProtocol.contact && selectedProtocol.contact.department) || 'Geral' })
                        ]
                      }),
                      (0, s.jsxs)('div', {
                        children: [
                          (0, s.jsx)('span', { className: 'text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold', children: 'Unidade' }),
                          (0, s.jsx)('span', { className: 'font-semibold text-slate-700 dark:text-slate-300', children: (selectedProtocol.contact && selectedProtocol.contact.unit) || 'Linhares-ES' })
                        ]
                      }),
                      (selectedProtocol.contact && selectedProtocol.contact.matricula) && (0, s.jsxs)('div', {
                        children: [
                          (0, s.jsx)('span', { className: 'text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold', children: 'Matrícula' }),
                          (0, s.jsx)('span', { className: 'font-semibold font-mono text-slate-700 dark:text-slate-300', children: selectedProtocol.contact.matricula })
                        ]
                      }),
                      (0, s.jsxs)('div', {
                        children: [
                          (0, s.jsx)('span', { className: 'text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold', children: 'Responsável' }),
                          (selectedProtocol.conversation && selectedProtocol.conversation.assignedUser) || (selectedProtocol.closedBy && selectedProtocol.closedBy !== 'IA') || selectedProtocol.status === 'TRANSFERRED_HUMAN' ? (
                            (0, s.jsxs)('span', {
                              className: 'inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300',
                              children: [
                                (0, s.jsx)('span', { children: '👤' }),
                                (selectedProtocol.conversation && selectedProtocol.conversation.assignedUser && selectedProtocol.conversation.assignedUser.name) || selectedProtocol.closedBy || 'Atendente'
                              ]
                            })
                          ) : (
                            (0, s.jsxs)('span', {
                              className: 'inline-flex items-center gap-1 font-semibold text-purple-700 dark:text-purple-300',
                              children: [
                                (0, s.jsx)('span', { children: '🤖' }),
                                'IA Central'
                              ]
                            })
                          )
                        ]
                      })
                    ]
                  })
                ]
              }),

              // Resumo Analítico por IA
              (0, s.jsxs)('div', {
                className: 'bg-purple-500/10 border border-purple-500/30 text-purple-900 dark:text-purple-200 rounded-2xl p-4 space-y-2',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center justify-between',
                    children: [
                      (0, s.jsxs)('span', {
                        className: 'text-xs font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5',
                        children: [
                          (0, s.jsx)(IconSparkles, { className: 'h-4 w-4 text-purple-600 dark:text-purple-400' }),
                          'Resumo Analítico do Atendimento (IA Local)'
                        ]
                      }),
                      (0, s.jsxs)('button', {
                        type: 'button',
                        onClick: regenerateAiSummary,
                        disabled: isGeneratingSummary,
                        className: 'flex items-center gap-1 px-2.5 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-900 dark:text-purple-200 border border-purple-500/30 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50',
                        children: [
                          (0, s.jsx)(IconRefresh, { className: 'h-3 w-3 ' + (isGeneratingSummary ? 'animate-spin' : '') }),
                          (0, s.jsx)('span', { children: isGeneratingSummary ? 'Sintetizando...' : 'Regenerar com IA' })
                        ]
                      })
                    ]
                  }),
                  (0, s.jsx)('div', {
                    className: 'text-xs text-purple-950 dark:text-purple-100 leading-relaxed whitespace-pre-line font-sans',
                    children: selectedProtocol.aiSummary || 'Nenhum resumo executivo gerado até o momento.'
                  })
                ]
              }),

              // Avaliação CSAT
              (0, s.jsxs)('div', {
                className: 'bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 rounded-2xl p-4 space-y-1.5',
                children: [
                  (0, s.jsxs)('span', {
                    className: 'text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)(IconStar, { className: 'h-4 w-4 text-amber-500 fill-amber-500' }),
                      'Avaliação de Satisfação do Usuário (CSAT)'
                    ]
                  }),
                  selectedProtocol.rating ? (
                    (0, s.jsxs)('div', {
                      children: [
                        (0, s.jsxs)('div', {
                          className: 'flex items-center gap-1 text-amber-500',
                          children: [
                            [1, 2, 3, 4, 5].map(function(num) {
                              return (0, s.jsx)(IconStar, {
                                className: 'h-4 w-4 ' + (num <= selectedProtocol.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700')
                              }, num);
                            }),
                            (0, s.jsxs)('span', {
                              className: 'text-sm font-bold text-slate-800 dark:text-slate-100 ml-2',
                              children: ['Nota ', selectedProtocol.rating, ' de 5']
                            })
                          ]
                        }),
                        selectedProtocol.feedbackReason ? (
                          (0, s.jsxs)('div', {
                            className: 'mt-2 text-xs bg-white/80 dark:bg-[#080d19] p-2.5 rounded-xl border border-amber-500/30 text-slate-800 dark:text-slate-200',
                            children: [
                              (0, s.jsx)('span', {
                                className: 'font-bold text-amber-700 dark:text-amber-400 block text-[10px] uppercase',
                                children: 'Motivo / Justificativa informada pelo colaborador:'
                              }),
                              '“',
                              selectedProtocol.feedbackReason,
                              '”'
                            ]
                          })
                        ) : (
                          (0, s.jsx)('p', {
                            className: 'text-[11px] text-slate-400 dark:text-slate-500 mt-1 italic',
                            children: 'O colaborador avaliou com nota mas optou por não fornecer justificativa escrita.'
                          })
                        )
                      ]
                    })
                  ) : (
                    (0, s.jsx)('p', {
                      className: 'text-xs text-slate-500 dark:text-slate-400',
                      children: 'O colaborador não respondeu à pesquisa de satisfação ou o atendimento foi finalizado por inatividade.'
                    })
                  )
                ]
              }),

              // Transcrição Completa das Mensagens
              (0, s.jsxs)('div', {
                className: 'bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-[#152238] rounded-2xl p-4 space-y-2',
                children: [
                  (0, s.jsxs)('span', {
                    className: 'text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5',
                    children: [
                      (0, s.jsx)(IconMessage, { className: 'h-4 w-4 text-emerald-600 dark:text-emerald-400' }),
                      'Transcrição Completa das Mensagens'
                    ]
                  }),
                  selectedProtocol.conversation && selectedProtocol.conversation.messages && selectedProtocol.conversation.messages.length > 0 ? (
                    (0, s.jsx)('div', {
                      className: 'space-y-2 max-h-72 overflow-y-auto p-3 bg-white dark:bg-[#0c1626] rounded-xl border border-slate-200 dark:border-[#152238]',
                      children: selectedProtocol.conversation.messages.map(function(m) {
                        var isUser = m.senderType === 'USER';
                        return (0, s.jsx)('div', {
                          className: 'flex ' + (isUser ? 'justify-start' : 'justify-end'),
                          children: (0, s.jsxs)('div', {
                            className: 'max-w-md p-3 rounded-2xl text-xs space-y-1 ' + (isUser ? 'bg-slate-50 dark:bg-[#0e192c] border border-slate-200 dark:border-[#152238] text-slate-900 dark:text-slate-100' : 'bg-emerald-600 text-white shadow-xs'),
                            children: [
                              (0, s.jsxs)('div', {
                                className: 'flex items-center justify-between gap-3 text-[10px] opacity-75 font-semibold',
                                children: [
                                  (0, s.jsx)('span', { children: isUser ? ((selectedProtocol.contact && selectedProtocol.contact.name) || 'Colaborador') : (m.senderName || 'Atendente / IA') }),
                                  (0, s.jsx)('span', { children: new Date(m.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) })
                                ]
                              }),
                              (0, s.jsx)('div', { className: 'whitespace-pre-line leading-relaxed', children: m.content })
                            ]
                          })
                        }, m.id);
                      })
                    })
                  ) : selectedProtocol.transcript ? (
                    (0, s.jsx)('div', {
                      className: 'space-y-2 max-h-72 overflow-y-auto p-3 bg-white dark:bg-[#0c1626] rounded-xl border border-slate-200 dark:border-[#152238]',
                      children: (0, s.jsx)('div', {
                        className: 'whitespace-pre-wrap font-mono text-[10px] text-slate-700 dark:text-slate-300',
                        children: selectedProtocol.transcript
                      })
                    })
                  ) : (
                    (0, s.jsx)('div', {
                      className: 'p-6 bg-white dark:bg-[#0c1626] rounded-xl border border-slate-200 dark:border-[#152238] text-center italic text-slate-400 text-xs',
                      children: 'Nenhuma mensagem vinculada a este protocolo.'
                    })
                  )
                ]
              }),

              // Modal Footer
              (0, s.jsxs)('div', {
                className: 'pt-3 border-t border-slate-200 dark:border-[#152238] flex items-center justify-between gap-3 flex-wrap',
                children: [
                  (0, s.jsxs)('div', {
                    className: 'flex items-center gap-2',
                    children: [
                      (0, s.jsxs)('button', {
                        type: 'button',
                        onClick: function() { downloadProtocolPackage(selectedProtocol, 'txt'); },
                        className: 'flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer',
                        children: [
                          (0, s.jsx)('span', { children: '📦' }),
                          (0, s.jsx)('span', { children: 'Baixar Arquivo Empacotado (.txt)' })
                        ]
                      }),
                      (0, s.jsxs)('button', {
                        type: 'button',
                        onClick: function() { downloadProtocolPackage(selectedProtocol, 'json'); },
                        className: 'flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] rounded-xl text-xs font-semibold transition-all cursor-pointer',
                        children: [
                          (0, s.jsx)('span', { children: '📄' }),
                          (0, s.jsx)('span', { children: 'Exportar JSON' })
                        ]
                      })
                    ]
                  }),
                  (0, s.jsx)('button', {
                    type: 'button',
                    onClick: function() { setSelectedProtocol(null); },
                    className: 'px-4 py-2 bg-slate-100 dark:bg-[#0e192c] hover:bg-slate-200 dark:hover:bg-[#152238] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#152238] text-xs font-semibold rounded-xl cursor-pointer transition-colors',
                    children: 'Fechar'
                  })
                ]
              })
            ]
          })
        })
      }),

      // Reset Modal Dialog
      (0, s.jsx)(ResetModalComponent, {
        isOpen: isResetOpen,
        onClose: function() { setIsResetOpen(false); },
        onSuccess: function() {
          fetchProtocols();
          fetchStats();
        }
      })
    ]
  });
}
`;

// Build Client Module 4629
const clientModuleCode = `4629:function(e,t,a){"use strict";a.r(t);a.d(t,{default:function(){return S;}});var s=a(7437),r=a(2265),l=a(9376),d=a(1837);var IconLoader=a(1817).Z,IconClipboard=a(3044).Z,IconTrash=a(8930).Z,IconRefresh=a(2431).Z,IconStar=a(6595).Z,IconCircleCheck=a(2934).Z,IconSparkles=a(2023).Z,IconSearch=a(3247).Z,IconX=a(2489).Z,IconFilter=a(740).Z,IconUser=a(2369).Z,IconCalendar=a(1047).Z,IconClock=a(1723).Z,IconMessage=a(3417).Z,AvatarComponent=a(5402).Z,ResetModalComponent=a(2776).Z,PortalComponent=a(4679).Z;
${downloadHelperCode}
${componentBody}
function S(){return (0,s.jsx)(r.Suspense,{fallback:(0,s.jsx)("div",{className:"flex h-96 items-center justify-center",children:(0,s.jsx)(IconLoader,{className:"h-8 w-8 animate-spin text-emerald-500"})}),children:(0,s.jsx)(w,{})});}
}`;

// Build Server Module 12
const serverModuleCode = `12:(e,t,a)=>{"use strict";a.r(t);a.d(t,{default:()=>Z});var s=a(326),r=a(7577),l=a(5047),d=a(8069);var IconLoader=a(7506).Z,IconClipboard=a(210).Z,IconTrash=a(8091).Z,IconRefresh=a(1405).Z,IconStar=a(3734).Z,IconCircleCheck=a(6307).Z,IconSparkles=a(1572).Z,IconSearch=a(8307).Z,IconX=a(4019).Z,IconFilter=a(1137).Z,IconUser=a(9635).Z,IconCalendar=a(7358).Z,IconClock=a(8998).Z,IconMessage=a(617).Z,AvatarComponent=a(9913).Z,ResetModalComponent=a(6788).Z,PortalComponent=a(3206).Z;
${downloadHelperCode}
${componentBody}
function Z(){return (0,s.jsx)(r.Suspense,{fallback:(0,s.jsx)("div",{className:"flex h-96 items-center justify-center",children:(0,s.jsx)(IconLoader,{className:"h-8 w-8 animate-spin text-emerald-500"})}),children:(0,s.jsx)(w,{})});}
}`;

// 1. UPDATE CLIENT CHUNK
if (fs.existsSync(clientChunkPath)) {
  let content = fs.readFileSync(clientChunkPath, 'utf8');
  // Match module 4629: starts with "4629:function(e,t,a){" and ends before ",4679:function"
  const startIdx = content.indexOf('4629:function(e,t,a){');
  const endIdx = content.indexOf(',4679:function(e,t,a){', startIdx);
  if (startIdx !== -1 && endIdx !== -1) {
    content = content.slice(0, startIdx) + clientModuleCode + content.slice(endIdx);
    fs.writeFileSync(clientChunkPath, content, 'utf8');
    console.log('✓ Successfully patched migracao/frontend_custom/chunks/protocolos-page.js');
  } else {
    console.error('✗ Failed to find 4629 boundaries in client chunk:', { startIdx, endIdx });
  }
} else {
  console.error('Client chunk file not found:', clientChunkPath);
}

// 2. UPDATE SERVER PAGE
if (fs.existsSync(serverPagePath)) {
  let content = fs.readFileSync(serverPagePath, 'utf8');
  // Match module 12: starts with "12:(e,t,a)=>{" and ends before ",6788:(e,t,a)=>{"
  const startIdx = content.indexOf('12:(e,t,a)=>{');
  const endIdx = content.indexOf(',6788:(e,t,a)=>{', startIdx);
  if (startIdx !== -1 && endIdx !== -1) {
    content = content.slice(0, startIdx) + serverModuleCode + content.slice(endIdx);
    fs.writeFileSync(serverPagePath, content, 'utf8');
    console.log('✓ Successfully patched migracao/frontend_custom/server/protocolos-page.js');
  } else {
    console.error('✗ Failed to find module 12 boundaries in server page:', { startIdx, endIdx });
  }
} else {
  console.error('Server page file not found:', serverPagePath);
}

console.log('Done building Protocols Tabs implementation.');
