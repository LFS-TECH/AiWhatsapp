const fs = require('fs');

const clientPath = '/workspace/chunks/configuracoes-page.js';
const serverPath = '/workspace/server/configuracoes-page.js';

let clientCode = fs.readFileSync(clientPath, 'utf8');
let serverCode = fs.readFileSync(serverPath, 'utf8');

// The EmptyState component definition
const emptyStateComponentCode = `
function eEmptyState(props) {
    var onSelect = props.onSelectTab;
    return (0, s.jsxs)("div", {
        className: "bg-white dark:bg-[#0b1322] border-2 border-dashed border-slate-200/90 dark:border-[#19273c] rounded-3xl p-6 sm:p-10 text-center flex flex-col items-center justify-center min-h-[540px] relative overflow-hidden transition-all shadow-xs",
        children: [
            (0, s.jsx)("style", {
                children: "@keyframes configFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }" +
                          "@keyframes pointLeft { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-8px); } }" +
                          "@keyframes cursorMove { 0%, 18% { transform: translate(32px, 20px) scale(1); } 22% { transform: translate(32px, 20px) scale(0.85); } 26%, 48% { transform: translate(32px, 58px) scale(1); } 52% { transform: translate(32px, 58px) scale(0.85); } 56%, 78% { transform: translate(32px, 96px) scale(1); } 82% { transform: translate(32px, 96px) scale(0.85); } 86%, 100% { transform: translate(32px, 20px) scale(1); } }" +
                          "@keyframes tabGlow1 { 0%, 24% { background: rgba(16, 185, 129, 0.22); border-color: #10b981; } 25%, 100% { background: rgba(148, 163, 184, 0.08); border-color: transparent; } }" +
                          "@keyframes tabGlow2 { 0%, 25% { background: rgba(148, 163, 184, 0.08); border-color: transparent; } 26%, 54% { background: rgba(59, 130, 246, 0.22); border-color: #3b82f6; } 55%, 100% { background: rgba(148, 163, 184, 0.08); border-color: transparent; } }" +
                          "@keyframes tabGlow3 { 0%, 55% { background: rgba(148, 163, 184, 0.08); border-color: transparent; } 56%, 84% { background: rgba(245, 158, 11, 0.22); border-color: #f59e0b; } 85%, 100% { background: rgba(148, 163, 184, 0.08); border-color: transparent; } }" +
                          "@keyframes previewPulse { 0%, 100% { opacity: 0.95; transform: scale(1); } 50% { opacity: 0.8; transform: scale(0.995); } }"
            }),
            (0, s.jsx)("div", {
                className: "absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none"
            }),
            (0, s.jsx)("div", {
                className: "absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/5 blur-3xl pointer-events-none"
            }),
            (0, s.jsxs)("div", {
                className: "relative mb-6 select-none",
                style: { animation: "configFloat 4s ease-in-out infinite" },
                children: [
                    (0, s.jsxs)("div", {
                        className: "w-72 sm:w-80 h-44 bg-slate-100/90 dark:bg-[#070e1b] rounded-2xl p-3 border border-slate-200/80 dark:border-slate-800 shadow-xl flex gap-2.5 text-left relative overflow-hidden",
                        children: [
                            (0, s.jsxs)("div", {
                                className: "w-28 space-y-1.5 shrink-0 border-r border-slate-200/60 dark:border-slate-800/80 pr-2",
                                children: [
                                    (0, s.jsxs)("div", {
                                        className: "p-1.5 rounded-lg border transition-all flex items-center gap-1.5",
                                        style: { animation: "tabGlow1 6s infinite" },
                                        children: [
                                            (0, s.jsx)("span", { className: "text-xs", children: "🤖" }),
                                            (0, s.jsx)("div", { className: "h-2 w-14 bg-emerald-500/50 rounded-full" })
                                        ]
                                    }),
                                    (0, s.jsxs)("div", {
                                        className: "p-1.5 rounded-lg border transition-all flex items-center gap-1.5",
                                        style: { animation: "tabGlow2 6s infinite" },
                                        children: [
                                            (0, s.jsx)("span", { className: "text-xs", children: "📱" }),
                                            (0, s.jsx)("div", { className: "h-2 w-12 bg-blue-500/50 rounded-full" })
                                        ]
                                    }),
                                    (0, s.jsxs)("div", {
                                        className: "p-1.5 rounded-lg border transition-all flex items-center gap-1.5",
                                        style: { animation: "tabGlow3 6s infinite" },
                                        children: [
                                            (0, s.jsx)("span", { className: "text-xs", children: "⏰" }),
                                            (0, s.jsx)("div", { className: "h-2 w-10 bg-amber-500/50 rounded-full" })
                                        ]
                                    }),
                                    (0, s.jsxs)("div", {
                                        className: "p-1.5 rounded-lg border border-transparent bg-slate-200/50 dark:bg-slate-800/40 flex items-center gap-1.5 opacity-60",
                                        children: [
                                            (0, s.jsx)("span", { className: "text-xs", children: "🎨" }),
                                            (0, s.jsx)("div", { className: "h-2 w-8 bg-slate-400/40 rounded-full" })
                                        ]
                                    })
                                ]
                            }),
                            (0, s.jsxs)("div", {
                                className: "flex-1 space-y-2 pt-1 px-1",
                                style: { animation: "previewPulse 3s ease-in-out infinite" },
                                children: [
                                    (0, s.jsxs)("div", {
                                        className: "flex items-center justify-between",
                                        children: [
                                            (0, s.jsx)("div", { className: "h-2.5 w-20 bg-slate-300 dark:bg-slate-700 rounded-full" }),
                                            (0, s.jsx)("div", { className: "h-3.5 w-6 bg-emerald-500/80 rounded-full" })
                                        ]
                                    }),
                                    (0, s.jsx)("div", { className: "h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full" }),
                                    (0, s.jsx)("div", { className: "h-2 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-full" }),
                                    (0, s.jsxs)("div", {
                                        className: "p-2 rounded-lg bg-white dark:bg-[#0c1626] border border-slate-200 dark:border-slate-800 space-y-1.5 mt-2 shadow-xs",
                                        children: [
                                            (0, s.jsx)("div", { className: "h-2 w-16 bg-slate-400/50 rounded-full" }),
                                            (0, s.jsx)("div", { className: "h-5 w-full bg-slate-100 dark:bg-slate-800/80 rounded border border-slate-200/60 dark:border-slate-700/60" })
                                        ]
                                    })
                                ]
                            }),
                            (0, s.jsx)("div", {
                                className: "absolute text-base pointer-events-none drop-shadow-md z-10",
                                style: { animation: "cursorMove 6s cubic-bezier(0.4, 0, 0.2, 1) infinite" },
                                children: "👆"
                            })
                        ]
                    })
                ]
            }),
            (0, s.jsxs)("div", {
                className: "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold mb-3 border border-emerald-500/20",
                children: [
                    (0, s.jsx)("span", { children: "✨" }),
                    (0, s.jsx)("span", { children: "Painel de Configurações do Sistema" })
                ]
            }),
            (0, s.jsx)("h2", {
                className: "text-lg sm:text-xl font-bold text-slate-800 dark:text-white tracking-tight mb-2",
                children: "Opa! Do que você precisa hoje? 👋"
            }),
            (0, s.jsx)("p", {
                className: "text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed mb-6",
                children: "Nenhuma configuração está selecionada no momento. Selecione uma opção no menu lateral à esquerda para visualizar, personalizar e salvar os parâmetros do sistema."
            }),
            (0, s.jsxs)("div", {
                className: "w-full max-w-lg mb-6",
                children: [
                    (0, s.jsx)("div", {
                        className: "text-[11px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-3",
                        children: "Ou acesse diretamente uma categoria:"
                    }),
                    (0, s.jsxs)("div", {
                        className: "grid grid-cols-1 sm:grid-cols-2 gap-2 text-left",
                        children: [
                            (0, s.jsxs)("button", {
                                type: "button",
                                onClick: function() { onSelect && onSelect("ia"); },
                                className: "p-3 rounded-xl border border-slate-200 dark:border-[#19273c] bg-slate-50/70 dark:bg-[#0c1626]/70 hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all flex items-center gap-2.5 group cursor-pointer text-left",
                                children: [
                                    (0, s.jsx)("span", { className: "text-lg p-1.5 rounded-lg bg-emerald-500/10 shrink-0", children: "🤖" }),
                                    (0, s.jsxs)("div", {
                                        className: "min-w-0 flex-1",
                                        children: [
                                            (0, s.jsx)("div", { className: "text-xs font-bold text-slate-800 dark:text-white group-hover:text-emerald-500 transition-colors truncate", children: "IA & Diagnósticos" }),
                                            (0, s.jsx)("div", { className: "text-[10px] text-slate-400 truncate", children: "Motor RAG, Ollama e delays" })
                                        ]
                                    })
                                ]
                            }),
                            (0, s.jsxs)("button", {
                                type: "button",
                                onClick: function() { onSelect && onSelect("whatsapp"); },
                                className: "p-3 rounded-xl border border-slate-200 dark:border-[#19273c] bg-slate-50/70 dark:bg-[#0c1626]/70 hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all flex items-center gap-2.5 group cursor-pointer text-left",
                                children: [
                                    (0, s.jsx)("span", { className: "text-lg p-1.5 rounded-lg bg-blue-500/10 shrink-0", children: "📱" }),
                                    (0, s.jsxs)("div", {
                                        className: "min-w-0 flex-1",
                                        children: [
                                            (0, s.jsx)("div", { className: "text-xs font-bold text-slate-800 dark:text-white group-hover:text-emerald-500 transition-colors truncate", children: "WhatsApp & Canais" }),
                                            (0, s.jsx)("div", { className: "text-[10px] text-slate-400 truncate", children: "Conexão, QR Code e provedores" })
                                        ]
                                    })
                                ]
                            }),
                            (0, s.jsxs)("button", {
                                type: "button",
                                onClick: function() { onSelect && onSelect("horario"); },
                                className: "p-3 rounded-xl border border-slate-200 dark:border-[#19273c] bg-slate-50/70 dark:bg-[#0c1626]/70 hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all flex items-center gap-2.5 group cursor-pointer text-left",
                                children: [
                                    (0, s.jsx)("span", { className: "text-lg p-1.5 rounded-lg bg-amber-500/10 shrink-0", children: "⏰" }),
                                    (0, s.jsxs)("div", {
                                        className: "min-w-0 flex-1",
                                        children: [
                                            (0, s.jsx)("div", { className: "text-xs font-bold text-slate-800 dark:text-white group-hover:text-emerald-500 transition-colors truncate", children: "Horário de Suporte" }),
                                            (0, s.jsx)("div", { className: "text-[10px] text-slate-400 truncate", children: "Expediente, intervalo e plantão" })
                                        ]
                                    })
                                ]
                            }),
                            (0, s.jsxs)("button", {
                                type: "button",
                                onClick: function() { onSelect && onSelect("inatividade"); },
                                className: "p-3 rounded-xl border border-slate-200 dark:border-[#19273c] bg-slate-50/70 dark:bg-[#0c1626]/70 hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all flex items-center gap-2.5 group cursor-pointer text-left",
                                children: [
                                    (0, s.jsx)("span", { className: "text-lg p-1.5 rounded-lg bg-purple-500/10 shrink-0", children: "⏱️" }),
                                    (0, s.jsxs)("div", {
                                        className: "min-w-0 flex-1",
                                        children: [
                                            (0, s.jsx)("div", { className: "text-xs font-bold text-slate-800 dark:text-white group-hover:text-emerald-500 transition-colors truncate", children: "Regras de Inatividade" }),
                                            (0, s.jsx)("div", { className: "text-[10px] text-slate-400 truncate", children: "Alertas e encerramento de chat" })
                                        ]
                                    })
                                ]
                            })
                        ]
                    })
                ]
            }),
            (0, s.jsxs)("div", {
                className: "flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 select-none",
                children: [
                    (0, s.jsx)("span", {
                        style: { display: "inline-block", animation: "pointLeft 1.5s ease-in-out infinite" },
                        children: "👈"
                    }),
                    (0, s.jsx)("span", { children: "Selecione qualquer opção no menu ao lado para começar" })
                ]
            })
        ]
    });
}
`;

// 1. CLIENT PATCHING
console.log('--- Patching client file ---');

// Insert eEmptyState right before function eq()
const clientPreEq = 'var e_=t(2776);function eq(){';
if (!clientCode.includes(clientPreEq)) {
    console.error('ERROR: clientPreEq not found!');
    process.exit(1);
}
clientCode = clientCode.replace(clientPreEq, emptyStateComponentCode + '\nvar e_=t(2776);function eq(){');

// Replace useState("ia") with useState(null) in eq()
const clientStateTarget = 'let e=(0,l.useSearchParams)(),[a,t]=(0,r.useState)("ia")';
if (!clientCode.includes(clientStateTarget)) {
    console.error('ERROR: clientStateTarget not found!');
    process.exit(1);
}
clientCode = clientCode.replace(clientStateTarget, 'let e=(0,l.useSearchParams)(),[a,t]=(0,r.useState)(null)');

// Update searchParams useEffect so if no tab is in query, it sets t(null)
const clientEffectTarget = '(0,r.useEffect)(()=>{let a=e.get("tab");a&&["whatsapp","conexao","ia","inatividade","horario","avaliacao","audio","chamadas","aparencia","visual"].includes(a)&&t("aparencia"===a?"visual":"conexao"===a?"whatsapp":a)},[e])';
if (!clientCode.includes(clientEffectTarget)) {
    console.error('ERROR: clientEffectTarget not found!');
    process.exit(1);
}
clientCode = clientCode.replace(clientEffectTarget, '(0,r.useEffect)(()=>{let a=e.get("tab");a&&["whatsapp","conexao","ia","inatividade","horario","avaliacao","audio","chamadas","aparencia","visual"].includes(a)?t("aparencia"===a?"visual":"conexao"===a?"whatsapp":a):t(null)},[e])');

// In main render, if !a render EmptyState, else render settings panel
const clientMainTarget = '(0,s.jsx)("main",{className:"lg:col-span-8 xl:col-span-9",children:(0,s.jsxs)("div",{className:"bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 sm:p-6 shadow-xs dark:shadow-md space-y-5 text-slate-900 dark:text-white",children:[("whatsapp"===a||"conexao"===a)';
if (!clientCode.includes(clientMainTarget)) {
    console.error('ERROR: clientMainTarget not found!');
    process.exit(1);
}
clientCode = clientCode.replace(clientMainTarget, '(0,s.jsx)("main",{className:"lg:col-span-8 xl:col-span-9",children:!a?(0,s.jsx)(eEmptyState,{onSelectTab:I}):(0,s.jsxs)("div",{className:"bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 sm:p-6 shadow-xs dark:shadow-md space-y-5 text-slate-900 dark:text-white",children:[("whatsapp"===a||"conexao"===a)');

fs.writeFileSync(clientPath, clientCode, 'utf8');
console.log('Client file successfully patched and saved!');


// 2. SERVER PATCHING
console.log('--- Patching server file ---');

// Insert eEmptyState right before function ez()
const serverPreEz = 'var eB=t(6788);function ez(){';
if (!serverCode.includes(serverPreEz)) {
    console.error('ERROR: serverPreEz not found!');
    process.exit(1);
}
serverCode = serverCode.replace(serverPreEz, emptyStateComponentCode + '\nvar eB=t(6788);function ez(){');

// Replace useState("ia") with useState(null) in ez()
const serverStateTarget = '(0,l.useSearchParams)();let[e,a]=(0,r.useState)("ia")';
if (!serverCode.includes(serverStateTarget)) {
    console.error('ERROR: serverStateTarget not found!');
    process.exit(1);
}
serverCode = serverCode.replace(serverStateTarget, '(0,l.useSearchParams)();let[e,a]=(0,r.useState)(null)');

// In main render in server, if !e render EmptyState, else render settings panel
const serverMainTarget = 's.jsx("main",{className:"lg:col-span-8 xl:col-span-9",children:(0,s.jsxs)("div",{className:"bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 sm:p-6 shadow-xs dark:shadow-md space-y-5 text-slate-900 dark:text-white",children:[("whatsapp"===e||"conexao"===e)';
if (!serverCode.includes(serverMainTarget)) {
    console.error('ERROR: serverMainTarget not found!');
    process.exit(1);
}
serverCode = serverCode.replace(serverMainTarget, 's.jsx("main",{className:"lg:col-span-8 xl:col-span-9",children:!e?s.jsx(eEmptyState,{onSelectTab:M}):(0,s.jsxs)("div",{className:"bg-white dark:bg-[#0b1322] border border-slate-200 dark:border-[#19273c] rounded-2xl p-5 sm:p-6 shadow-xs dark:shadow-md space-y-5 text-slate-900 dark:text-white",children:[("whatsapp"===e||"conexao"===e)');

fs.writeFileSync(serverPath, serverCode, 'utf8');
console.log('Server file successfully patched and saved!');
