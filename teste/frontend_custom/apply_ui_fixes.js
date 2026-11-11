const fs = require('fs');

const cssPath = '/app/.next/static/css/c916fe751f9a21e6.css';
let css = fs.readFileSync(cssPath, 'utf8');

const dynamicCssRules = `
/* === DYNAMIC THEME & GRID ENHANCEMENTS === */

/* 1. Light Mode Adapters for Knowledge & Flows Hardcoded Dark Colors */
html:not(.dark) .bg-\\[\\#111C2E\\],
html:not(.dark) .bg-\\[\\#111c2e\\],
html:not(.dark) .bg-\\[\\#0B1220\\],
html:not(.dark) .bg-\\[\\#0b1220\\] {
  background-color: var(--surface) !important;
  color: var(--text-primary) !important;
}

html:not(.dark) .bg-\\[\\#0E1726\\],
html:not(.dark) .bg-\\[\\#162236\\],
html:not(.dark) .bg-\\[\\#1C2B42\\],
html:not(.dark) .bg-\\[\\#243550\\] {
  background-color: var(--surface-secondary) !important;
  color: var(--text-primary) !important;
}

html:not(.dark) .text-\\[\\#F1F5F9\\],
html:not(.dark) .text-\\[\\#f1f5f9\\] {
  color: var(--text-primary) !important;
}

html:not(.dark) .text-\\[\\#94A3B8\\],
html:not(.dark) .text-\\[\\#94a3b8\\] {
  color: var(--text-secondary) !important;
}

html:not(.dark) .border-\\[\\#243247\\],
html:not(.dark) .border-\\[\\#243247\\]\\/60,
html:not(.dark) .border-\\[\\#243247\\]\\/70 {
  border-color: var(--border) !important;
}

/* 2. Fix Modal Procedimento Footer in Light Mode */
html:not(.dark) div.border-t.bg-\\[\\#111C2E\\],
html:not(.dark) form + div.bg-\\[\\#111C2E\\],
html:not(.dark) div.shrink-0.bg-\\[\\#111C2E\\] {
  background-color: var(--surface-secondary) !important;
  border-color: var(--border) !important;
}

/* 3. Fix File Input Selector Button in Light & Dark modes */
input[type="file"]::file-selector-button {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  border: 1px solid #cbd5e1 !important;
  padding: 0.375rem 0.75rem !important;
  border-radius: 0.5rem !important;
  font-size: 0.75rem !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  transition: all 0.2s ease-in-out !important;
}
input[type="file"]::file-selector-button:hover {
  background-color: #e2e8f0 !important;
}
.dark input[type="file"]::file-selector-button {
  background-color: #1c2b42 !important;
  color: #f1f5f9 !important;
  border: 1px solid #243247 !important;
}
.dark input[type="file"]::file-selector-button:hover {
  background-color: #243550 !important;
}

/* 4. Fix Ultra-wide layout stretching for Flow Manager and main lists */
.flow-manager-container {
  max-width: 1400px !important;
  margin-left: auto !important;
  margin-right: auto !important;
  width: 100% !important;
}
`;

if (!css.includes('DYNAMIC THEME & GRID ENHANCEMENTS')) {
  css += dynamicCssRules;
  fs.writeFileSync(cssPath, css, 'utf8');
  console.log('CSS updated successfully. New length:', css.length);
} else {
  console.log('CSS already has enhancements.');
}

// 2. Patch Contatos Page Chunk
const contatosChunkPath = '/app/.next/static/chunks/app/(dashboard)/contatos/page-e6b97c911608bede.js';
let contatos = fs.readFileSync(contatosChunkPath, 'utf8');

// Replace sector container class:
// Old: p-3 bg-white/80 dark:bg-[#0c1626]/90 border border-emerald-500/30 rounded-xl space-y-2.5 shadow-xs animate-in fade-in duration-150
// New: p-3 bg-white dark:bg-[#0c1626] border border-emerald-500/30 rounded-xl space-y-2.5 shadow-xs animate-in fade-in duration-150
if (contatos.includes('bg-white/80 dark:bg-[#0c1626]/90')) {
  contatos = contatos.replace(
    'p-3 bg-white/80 dark:bg-[#0c1626]/90',
    'p-3 bg-slate-50 dark:bg-[#0c1626]'
  );
  fs.writeFileSync(contatosChunkPath, contatos, 'utf8');
  console.log('Contatos chunk updated for dark/light sectors container.');
}

// 3. Patch Fluxos Page Chunk to add max-width and grid safety
const fluxosChunkPath = '/app/.next/static/chunks/app/(dashboard)/fluxos/page-561f475c3efcd049.js';
let fluxos = fs.readFileSync(fluxosChunkPath, 'utf8');

// Old: min-h-screen bg-slate-50 dark:bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6
// New: min-h-screen bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6 flow-manager-container
if (fluxos.includes('dark:bg-slate-50 dark:bg-[#0B1220]')) {
  fluxos = fluxos.replace(
    'min-h-screen bg-slate-50 dark:bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6',
    'min-h-screen bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6 flow-manager-container'
  );
  fs.writeFileSync(fluxosChunkPath, fluxos, 'utf8');
  console.log('Fluxos chunk updated with container constraints.');
}

// Also check and update Conhecimento Chunk if needed
const conhChunkPath = '/app/.next/static/chunks/app/(dashboard)/conhecimento/page-6684f07f320b6f73.js';
let conh = fs.readFileSync(conhChunkPath, 'utf8');
// Fix bottom footer of modal:
// Old: border-t border-slate-200 dark:border-[#243247] px-6 py-3 bg-[#111C2E] shrink-0
// New: border-t border-slate-200 dark:border-[#243247] px-6 py-3 bg-slate-50 dark:bg-[#111C2E] shrink-0
if (conh.includes('px-6 py-3 bg-[#111C2E] shrink-0')) {
  conh = conh.replace(
    'px-6 py-3 bg-[#111C2E] shrink-0',
    'px-6 py-3 bg-slate-50 dark:bg-[#111C2E] shrink-0'
  );
  fs.writeFileSync(conhChunkPath, conh, 'utf8');
  console.log('Conhecimento modal footer updated to adapt dynamically.');
}
