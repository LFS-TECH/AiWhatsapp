const fs = require('fs');

console.log('=== FIXING AUDITORIA DARK THEME SELECTED / HOVER ROW ===');

// 1. Update public/c916fe751f9a21e6.css
const cssFile = 'public/c916fe751f9a21e6.css';
let css = fs.readFileSync(cssFile, 'utf8');

const auditoriaFixCss = `
/* === AUDITORIA LOGS TABLE HOVER & SELECTED ROW DARK FIX === */
.dark tr.audit-row:hover,
.dark tr[class*="dark:hover:bg-slate-850"]:hover {
  background-color: rgba(30, 45, 74, 0.6) !important;
}

.dark tr.audit-row-selected {
  background-color: rgba(30, 45, 74, 0.85) !important;
  box-shadow: inset 3px 0 0 #00B982 !important;
}

html:not(.dark) tr.audit-row-selected {
  background-color: #f1f5f9 !important;
  box-shadow: inset 3px 0 0 #00B982 !important;
}
`;

if (!css.includes('AUDITORIA LOGS TABLE HOVER & SELECTED ROW DARK FIX')) {
  css += auditoriaFixCss;
  fs.writeFileSync(cssFile, css, 'utf8');
  console.log('Appended auditoria CSS fix to public/c916fe751f9a21e6.css');
} else {
  console.log('CSS already has auditoria fix.');
}

// 2. Patch chunks/auditoria-page.js
const clientFile = 'chunks/auditoria-page.js';
let clientCode = fs.readFileSync(clientFile, 'utf8');

const oldTrStr = 'className:"hover:bg-slate-50/80 dark:hover:bg-slate-850/50 cursor-pointer transition"';
const newTrStr = 'className:"audit-row hover:bg-slate-100/80 dark:hover:bg-slate-800/60 cursor-pointer transition "+(null!=ei&&ei.id===e.id?"audit-row-selected bg-slate-100/90 dark:bg-slate-800/80":"")';

if (clientCode.includes(oldTrStr)) {
  clientCode = clientCode.replace(oldTrStr, newTrStr);
  console.log('Client chunk: Replaced tr className with audit-row and active selection styling!');
} else {
  console.log('Client chunk: oldTrStr not found.');
}

fs.writeFileSync(clientFile, clientCode, 'utf8');

// 3. Patch server/auditoria-page.js
const serverFile = 'server/auditoria-page.js';
if (fs.existsSync(serverFile)) {
  let serverCode = fs.readFileSync(serverFile, 'utf8');
  if (serverCode.includes(oldTrStr)) {
    serverCode = serverCode.replace(oldTrStr, newTrStr);
    console.log('Server page: Replaced tr className with audit-row and active selection styling!');
  }
  fs.writeFileSync(serverFile, serverCode, 'utf8');
}

console.log('=== AUDITORIA FIX COMPLETE ===');
