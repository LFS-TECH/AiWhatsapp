const fs = require('fs');

console.log('=== STARTING LAYOUT AND BOT CUSTOMIZATION ===');

// 1. Update public/c916fe751f9a21e6.css with animated robot classes
const cssFile = 'public/c916fe751f9a21e6.css';
let css = fs.readFileSync(cssFile, 'utf8');

const botAnimationCss = `
/* === ROBOT & CONNECTION BUTTON ANIMATIONS === */
@keyframes robot-wiggle {
  0% { transform: translateY(0) rotate(0deg) scale(1); }
  15% { transform: translateY(-2px) rotate(-8deg) scale(1.05); }
  30% { transform: translateY(0) rotate(6deg) scale(1); }
  45% { transform: translateY(-1.5px) rotate(-6deg) scale(1.03); }
  60% { transform: translateY(0) rotate(4deg) scale(1); }
  75% { transform: translateY(-1px) rotate(-3deg) scale(1.02); }
  100% { transform: translateY(0) rotate(0deg) scale(1); }
}

@keyframes robot-pulse-glow {
  0%, 100% { filter: drop-shadow(0 0 1px rgba(0, 185, 130, 0.4)); }
  50% { filter: drop-shadow(0 0 5px rgba(0, 185, 130, 0.85)); }
}

.bot-robot-active {
  animation: robot-wiggle 2.2s infinite ease-in-out, robot-pulse-glow 2.2s infinite ease-in-out !important;
  transform-origin: center bottom !important;
  display: inline-block !important;
}

.bot-robot-paused {
  opacity: 0.6 !important;
  filter: grayscale(1) !important;
}
`;

if (!css.includes('ROBOT & CONNECTION BUTTON ANIMATIONS')) {
  css += botAnimationCss;
  fs.writeFileSync(cssFile, css, 'utf8');
  console.log('Appended robot animation CSS to public/c916fe751f9a21e6.css');
} else {
  console.log('Robot CSS already present.');
}

// 2. Patch chunks/layout-f3ffad2e943c6aff.js (Client Chunk)
const layoutChunkFile = 'chunks/layout-f3ffad2e943c6aff.js';
let layoutCode = fs.readFileSync(layoutChunkFile, 'utf8');

// Replace WhatsApp text in attendant view:
const clientAttendantOld = 'd.connected?(0,r.jsxs)("span",{children:["WhatsApp Conectado ",d.phone?"(+".concat(d.phone,")"):""]}):"QR_READY"===d.status?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(D.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"Aguardando Conex\\xe3o WhatsApp"})]}):(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(B.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"WhatsApp Desconectado"})]})';
const clientAttendantNew = 'd.connected?(0,r.jsx)("span",{children:"Conectado"}):"QR_READY"===d.status?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(D.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"Aguardando Conex\\xe3o"})]}):(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(B.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"Sem Conex\\xe3o"})]})';

// Replace WhatsApp text in admin view:
const clientAdminOld = 'd.connected?(0,r.jsxs)("span",{children:["WhatsApp Conectado ",d.phone?"(+".concat(d.phone,")"):""]}):"QR_READY"===d.status?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(D.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"QR Code Pronto para Leitura"})]}):(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(B.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"WhatsApp Desconectado (Clique para Conectar)"})]})';
const clientAdminNew = 'd.connected?(0,r.jsx)("span",{children:"Conectado"}):"QR_READY"===d.status?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(D.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"QR Code Pronto"})]}):(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(B.Z,{className:"h-3.5 w-3.5"}),(0,r.jsx)("span",{children:"Sem Conex\\xe3o"})]})';

// Replace Bot icon with animation class:
const clientBotOld = '(0,r.jsx)(f.Z,{className:"h-3.5 w-3.5 ".concat(g?"text-[#00B982]":"text-slate-400")})';
const clientBotNew = '(0,r.jsx)(f.Z,{className:"h-4 w-4 ".concat(g?"text-[#00B982] bot-robot-active":"text-slate-400 bot-robot-paused")})';

if (layoutCode.includes(clientAttendantOld)) {
  layoutCode = layoutCode.replace(clientAttendantOld, clientAttendantNew);
  console.log('Patched layout attendant WhatsApp button text!');
} else {
  console.log('Client attendant target not found or already patched.');
}

if (layoutCode.includes(clientAdminOld)) {
  layoutCode = layoutCode.replace(clientAdminOld, clientAdminNew);
  console.log('Patched layout admin WhatsApp button text!');
} else {
  console.log('Client admin target not found or already patched.');
}

if (layoutCode.includes(clientBotOld)) {
  layoutCode = layoutCode.replace(clientBotOld, clientBotNew);
  console.log('Patched layout bot icon with robot animation class!');
} else {
  console.log('Client bot target not found or already patched.');
}

fs.writeFileSync(layoutChunkFile, layoutCode, 'utf8');

// 3. Patch server/565.js (Server Chunk)
const serverChunkFile = 'server/565.js';
if (fs.existsSync(serverChunkFile)) {
  let serverCode = fs.readFileSync(serverChunkFile, 'utf8');
  
  const sAttendantOld = 'i.connected?(0,r.jsxs)("span",{children:["WhatsApp Conectado ",i.phone?`(+${i.phone})`:""]}):"QR_READY"===i.status?(0,r.jsxs)(r.Fragment,{children:[r.jsx(T.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"Aguardando Conex\\xe3o WhatsApp"})]}):(0,r.jsxs)(r.Fragment,{children:[r.jsx(B.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"WhatsApp Desconectado"})]})';
  const sAttendantNew = 'i.connected?r.jsx("span",{children:"Conectado"}):"QR_READY"===i.status?(0,r.jsxs)(r.Fragment,{children:[r.jsx(T.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"Aguardando Conex\\xe3o"})]}):(0,r.jsxs)(r.Fragment,{children:[r.jsx(B.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"Sem Conex\\xe3o"})]})';
  
  const sAdminOld = 'i.connected?(0,r.jsxs)("span",{children:["WhatsApp Conectado ",i.phone?`(+${i.phone})`:""]}):"QR_READY"===i.status?(0,r.jsxs)(r.Fragment,{children:[r.jsx(T.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"QR Code Pronto para Leitura"})]}):(0,r.jsxs)(r.Fragment,{children:[r.jsx(B.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"WhatsApp Desconectado (Clique para Conectar)"})]})';
  const sAdminNew = 'i.connected?r.jsx("span",{children:"Conectado"}):"QR_READY"===i.status?(0,r.jsxs)(r.Fragment,{children:[r.jsx(T.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"QR Code Pronto"})]}):(0,r.jsxs)(r.Fragment,{children:[r.jsx(B.Z,{className:"h-3.5 w-3.5"}),r.jsx("span",{children:"Sem Conex\\xe3o"})]})';

  const sBotOld = 'r.jsx(g.Z,{className:`h-3.5 w-3.5 ${f?"text-[#00B982]":"text-slate-400"}`})';
  const sBotNew = 'r.jsx(g.Z,{className:`h-4 w-4 ${f?"text-[#00B982] bot-robot-active":"text-slate-400 bot-robot-paused"}`})';

  if (serverCode.includes(sAttendantOld)) {
    serverCode = serverCode.replace(sAttendantOld, sAttendantNew);
    console.log('Patched server 565.js attendant text!');
  }
  if (serverCode.includes(sAdminOld)) {
    serverCode = serverCode.replace(sAdminOld, sAdminNew);
    console.log('Patched server 565.js admin text!');
  }
  if (serverCode.includes(sBotOld)) {
    serverCode = serverCode.replace(sBotOld, sBotNew);
    console.log('Patched server 565.js bot icon animation!');
  }
  fs.writeFileSync(serverChunkFile, serverCode, 'utf8');
}

console.log('=== CUSTOMIZATION COMPLETE ===');
