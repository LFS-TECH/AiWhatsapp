const fs = require('fs');

console.log('=== STARTING IMPLEMENTATION ===');

// ==========================================
// 1. BACKEND: Allow transferring to BUSY / AWAY / OFFLINE attendants
// ==========================================
const backendFile = 'backend_dist/conversations/conversations.service.js';
let backendCode = fs.readFileSync(backendFile, 'utf8');

const backendBlockOld = `            if (['AWAY', 'AUSENTE', 'BUSY', 'BREAK', 'OFFLINE'].includes(targetUser.presenceStatus)) {
                const statusLabel = targetUser.presenceStatus === 'BUSY' ? 'ocupado' :
                    targetUser.presenceStatus === 'BREAK' ? 'em pausa' :
                        targetUser.presenceStatus === 'OFFLINE' ? 'offline' : 'ausente';
                throw new Error(\`O atendente \${targetUser.name} está \${statusLabel} no momento.\`);
            }`;

if (backendCode.includes(backendBlockOld)) {
  // Replace with non-blocking logic (allow transfer to proceed)
  backendCode = backendCode.replace(backendBlockOld, '            // Transferência permitida mesmo que o atendente esteja ocupado/offline');
  fs.writeFileSync(backendFile, backendCode, 'utf8');
  console.log('Backend conversations.service.js updated: Blocking error removed!');
} else {
  console.log('Backend target block not found or already removed.');
}

// ==========================================
// 2. FRONTEND: Remove AWAY ("Ausente") and BREAK ("Em Pausa / Almoço")
// from Presence Menu in chunks/layout-f3ffad2e943c6aff.js and server/565.js
// ==========================================

// Client Layout
const clientLayoutFile = 'frontend_custom/chunks/layout-f3ffad2e943c6aff.js';
let clientLayoutCode = fs.readFileSync(clientLayoutFile, 'utf8');

const clientYOld = 'let Y=[{id:"ONLINE",label:"Dispon\\xedvel",sublabel:"Receber novos chamados normalmente",dotColor:"bg-emerald-500",badgeText:"text-emerald-600 dark:text-emerald-400"},{id:"AWAY",label:"Ausente",sublabel:"Pausa r\\xe1pida ou fora da mesa",dotColor:"bg-amber-500",badgeText:"text-amber-600 dark:text-amber-400"},{id:"BUSY",label:"Ocupado",sublabel:"Focado em demanda cr\\xedtica (N\\xe3o incomodar)",dotColor:"bg-rose-500",badgeText:"text-rose-600 dark:text-rose-400"},{id:"BREAK",label:"Em Pausa / Almo\\xe7o",sublabel:"Hor\\xe1rio de refei\\xe7\\xe3o ou descanso",dotColor:"bg-orange-500",badgeText:"text-orange-600 dark:text-orange-400"},{id:"OFFLINE",label:"Aparecer Offline",sublabel:"Desconectado do plant\\xe3o",dotColor:"bg-slate-400",badgeText:"text-slate-400 dark:text-slate-500"}];';
const clientYNew = 'let Y=[{id:"ONLINE",label:"Dispon\\xedvel",sublabel:"Receber novos chamados normalmente",dotColor:"bg-emerald-500",badgeText:"text-emerald-600 dark:text-emerald-400"},{id:"BUSY",label:"Ocupado",sublabel:"Focado em demanda cr\\xedtica (N\\xe3o incomodar)",dotColor:"bg-rose-500",badgeText:"text-rose-600 dark:text-rose-400"},{id:"OFFLINE",label:"Aparecer Offline",sublabel:"Desconectado do plant\\xe3o",dotColor:"bg-slate-400",badgeText:"text-slate-400 dark:text-slate-500"}];';

if (clientLayoutCode.includes(clientYOld)) {
  clientLayoutCode = clientLayoutCode.replace(clientYOld, clientYNew);
  fs.writeFileSync(clientLayoutFile, clientLayoutCode, 'utf8');
  console.log('Client layout chunk updated: Removed Ausente and Em Pausa from presence menu!');
} else {
  console.log('Client layout Y array not found or already modified.');
}

// Server 565.js
const server565File = 'frontend_custom/server/565.js';
let server565Code = fs.readFileSync(server565File, 'utf8');

const serverOOld = 'let O=[{id:"ONLINE",label:"Dispon\\xedvel",sublabel:"Receber novos chamados normalmente",dotColor:"bg-emerald-500",badgeText:"text-emerald-600 dark:text-emerald-400"},{id:"AWAY",label:"Ausente",sublabel:"Pausa r\\xe1pida ou fora da mesa",dotColor:"bg-amber-500",badgeText:"text-amber-600 dark:text-amber-400"},{id:"BUSY",label:"Ocupado",sublabel:"Focado em demanda cr\\xedtica (N\\xe3o incomodar)",dotColor:"bg-rose-500",badgeText:"text-rose-600 dark:text-rose-400"},{id:"BREAK",label:"Em Pausa / Almo\\xe7o",sublabel:"Hor\\xe1rio de refei\\xe7\\xe3o ou descanso",dotColor:"bg-orange-500",badgeText:"text-orange-600 dark:text-orange-400"},{id:"OFFLINE",label:"Aparecer Offline",sublabel:"Desconectado do plant\\xe3o",dotColor:"bg-slate-400",badgeText:"text-slate-400 dark:text-slate-500"}];';
const serverONew = 'let O=[{id:"ONLINE",label:"Dispon\\xedvel",sublabel:"Receber novos chamados normalmente",dotColor:"bg-emerald-500",badgeText:"text-emerald-600 dark:text-emerald-400"},{id:"BUSY",label:"Ocupado",sublabel:"Focado em demanda cr\\xedtica (N\\xe3o incomodar)",dotColor:"bg-rose-500",badgeText:"text-rose-600 dark:text-rose-400"},{id:"OFFLINE",label:"Aparecer Offline",sublabel:"Desconectado do plant\\xe3o",dotColor:"bg-slate-400",badgeText:"text-slate-400 dark:text-slate-500"}];';

if (server565Code.includes(serverOOld)) {
  server565Code = server565Code.replace(serverOOld, serverONew);
  fs.writeFileSync(server565File, server565Code, 'utf8');
  console.log('Server 565.js updated: Removed Ausente and Em Pausa from presence menu!');
} else {
  console.log('Server 565.js O array not found or already modified.');
}

// ==========================================
// 3. FRONTEND: Conversas Page (Client and Server)
// Show reason when attendant is BUSY and ask confirmation before transfer
// ==========================================

// Client Conversas Chunk
const clientConvFile = 'frontend_custom/chunks/conversas-page-faa28e8765af303f.js';
let clientConvCode = fs.readFileSync(clientConvFile, 'utf8');

// Target 1: In attendant item, display reason if present:
// Old: (0,s.jsxs)("p",{className:"text-[10px] text-slate-500 dark:text-slate-400 truncate",children:[e.department||"Geral"," • ",e.email]})
// New: (0,s.jsxs)("p",{className:"text-[10px] text-slate-500 dark:text-slate-400 truncate",children:[e.department||"Geral"," • ",e.email,e.presenceMessage?" • Motivo: "+e.presenceMessage:""]})
const clientAttendantLineOld = '(0,s.jsxs)("p",{className:"text-[10px] text-slate-500 dark:text-slate-400 truncate",children:[e.department||"Geral"," • ",e.email]})';
const clientAttendantLineNew = '(0,s.jsxs)("p",{className:"text-[10px] text-slate-500 dark:text-slate-400 truncate",children:[e.department||"Geral"," • ",e.email,e.presenceMessage?" • 📌 Motivo: "+e.presenceMessage:""]})';

if (clientConvCode.includes(clientAttendantLineOld)) {
  clientConvCode = clientConvCode.replace(clientAttendantLineOld, clientAttendantLineNew);
  console.log('Client conversas chunk: Added presenceMessage in attendant item line!');
} else {
  console.log('Client attendant line not found in conversas chunk.');
}

// Target 2: In warning box, show the exact reason when attendant is BUSY:
const clientWarningOld = '(0,s.jsxs)("span",{className:"font-bold",children:["⚠️ ",e.name," est\\xe1 ",t," no momento."]})';
const clientWarningNew = '(0,s.jsxs)("span",{className:"font-bold",children:["⚠️ ",e.name," est\\xe1 ",t," no momento.",e.presenceMessage?" (Motivo: "+e.presenceMessage+")":""]})';

if (clientConvCode.includes(clientWarningOld)) {
  clientConvCode = clientConvCode.replace(clientWarningOld, clientWarningNew);
  console.log('Client conversas chunk: Added presenceMessage in warning box!');
} else {
  console.log('Client warning old string not found in conversas chunk.');
}

// Target 3: In submit button / confirm prompt:
// Ensure user is asked confirmation if target is BUSY/OFFLINE:
const clientSubmitOld = 'aP=async e=>{if(e.preventDefault(),eU)try{aj(!0);';
const clientSubmitNew = 'aP=async e=>{if(e.preventDefault(),eU){let _target=ax.find(u=>u.id===ah);if(_target&&_target.presenceStatus==="BUSY"){let _msg=_target.presenceMessage?"\\nMotivo: "+_target.presenceMessage:"";if(!window.confirm("O atendente "+_target.name+" está Ocupado no momento."+_msg+"\\n\\nTem certeza que deseja transferir este chamado para ele(a)?"))return;}try{aj(!0);';
const clientFinallyOld = 'finally{aj(!1)}},aR=async';
const clientFinallyNew = 'finally{aj(!1)}}},aR=async';

if (clientConvCode.includes(clientSubmitOld)) {
  clientConvCode = clientConvCode.replace(clientSubmitOld, clientSubmitNew);
  if (clientConvCode.includes(clientFinallyOld)) {
    clientConvCode = clientConvCode.replace(clientFinallyOld, clientFinallyNew);
  }
  console.log('Client conversas chunk: Added confirmation prompt for busy attendant transfer!');
} else {
  console.log('Client submit function not found or already modified.');
}

// Ensure the closing brace is present if clientSubmitNew is there
if (clientConvCode.includes(clientSubmitNew) && clientConvCode.includes(clientFinallyOld)) {
  clientConvCode = clientConvCode.replace(clientFinallyOld, clientFinallyNew);
  console.log('Client conversas chunk: Fixed balanced braces on submit handler.');
}

try {
  new Function(clientConvCode);
  console.log('Client conversas chunk syntax verified successfully!');
} catch (syntaxErr) {
  console.error('FATAL SYNTAX ERROR IN CLIENT CONVERSAS CHUNK:', syntaxErr.message);
  process.exit(1);
}

fs.writeFileSync(clientConvFile, clientConvCode, 'utf8');

// Server Conversas Page
const serverConvFile = 'frontend_custom/server/conversas-page.js';
let serverConvCode = fs.readFileSync(serverConvFile, 'utf8');

if (serverConvCode.includes(clientAttendantLineOld)) {
  serverConvCode = serverConvCode.replace(clientAttendantLineOld, clientAttendantLineNew);
  console.log('Server conversas page: Added presenceMessage in attendant item line!');
}
if (serverConvCode.includes(clientWarningOld)) {
  serverConvCode = serverConvCode.replace(clientWarningOld, clientWarningNew);
  console.log('Server conversas page: Added presenceMessage in warning box!');
}
if (serverConvCode.includes(clientSubmitOld)) {
  serverConvCode = serverConvCode.replace(clientSubmitOld, clientSubmitNew);
  console.log('Server conversas page: Added confirmation prompt for busy attendant transfer!');
}
fs.writeFileSync(serverConvFile, serverConvCode, 'utf8');

console.log('=== IMPLEMENTATION COMPLETE ===');
