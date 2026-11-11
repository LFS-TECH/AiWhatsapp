const fs = require('fs');

// Patch 1: Contatos chunk (Image 1)
const contatosFile = 'migracao/frontend_custom/chunks/contatos-page-e6b97c911608bede.js';
if (fs.existsSync(contatosFile)) {
  let c = fs.readFileSync(contatosFile, 'utf8');
  if (c.includes('p-3 bg-white/80 dark:bg-[#0c1626]/90')) {
    c = c.replace('p-3 bg-white/80 dark:bg-[#0c1626]/90', 'p-3 bg-slate-50 dark:bg-[#0c1626]');
    fs.writeFileSync(contatosFile, c, 'utf8');
    console.log('Patched local contatos-page chunk!');
  } else {
    console.log('Contatos chunk already up to date.');
  }
}

// Patch 2: Fluxos chunk (Image 2)
const fluxosFile = 'migracao/frontend_custom/chunks/fluxos-page.js';
if (fs.existsSync(fluxosFile)) {
  let f = fs.readFileSync(fluxosFile, 'utf8');
  if (f.includes('min-h-screen bg-slate-50 dark:bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6')) {
    f = f.replace(
      'min-h-screen bg-slate-50 dark:bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6',
      'min-h-screen bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-[#F1F5F9] p-4 sm:p-6 space-y-6 flow-manager-container'
    );
    fs.writeFileSync(fluxosFile, f, 'utf8');
    console.log('Patched local fluxos-page chunk!');
  } else {
    console.log('Fluxos chunk already patched or pattern differs.');
  }
}

// Patch 3: Conhecimento chunk (Image 3)
const conhFile = 'migracao/frontend_custom/chunks/conhecimento-page.js';
if (fs.existsSync(conhFile)) {
  let k = fs.readFileSync(conhFile, 'utf8');
  if (k.includes('px-6 py-3 bg-[#111C2E] shrink-0')) {
    k = k.replace(
      'px-6 py-3 bg-[#111C2E] shrink-0',
      'px-6 py-3 bg-slate-50 dark:bg-[#111C2E] shrink-0'
    );
    fs.writeFileSync(conhFile, k, 'utf8');
    console.log('Patched local conhecimento-page chunk!');
  } else {
    console.log('Conhecimento chunk already patched.');
  }
}
