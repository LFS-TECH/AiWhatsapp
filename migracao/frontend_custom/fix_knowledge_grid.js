const fs = require('fs');

console.log('=== FIXING KNOWLEDGE CARD ACTIONS & GRID ===');

// 1. Update public/c916fe751f9a21e6.css
const cssFile = 'public/c916fe751f9a21e6.css';
let css = fs.readFileSync(cssFile, 'utf8');

const knowledgeGridFixCss = `
/* === KNOWLEDGE CARDS GRID & ACTION BUTTONS FIX === */
/* Ensure knowledge grid columns never crush cards below 320px */
.knowledge-cards-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)) !important;
  gap: 1.25rem !important;
}

/* Ensure action buttons inside cards wrap and never overflow container */
.knowledge-card-actions {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  flex-wrap: wrap !important;
  gap: 0.25rem !important;
  max-width: 100% !important;
  overflow: visible !important;
}

/* On standard screens, hide text labels and keep clean icon tooltips to guarantee zero overflow */
.knowledge-card-actions span.btn-label-text {
  display: none !important;
}

/* Only display text label on very wide viewports if card has ample room (> 460px) */
@media (min-width: 1920px) {
  .knowledge-card-actions span.btn-label-text {
    display: inline !important;
  }
}
`;

if (!css.includes('KNOWLEDGE CARDS GRID & ACTION BUTTONS FIX')) {
  css += knowledgeGridFixCss;
  fs.writeFileSync(cssFile, css, 'utf8');
  console.log('Appended knowledge grid fix to c916fe751f9a21e6.css');
} else {
  console.log('CSS already has knowledge grid fix.');
}

// 2. Patch chunks/conhecimento-page.js
const clientFile = 'chunks/conhecimento-page.js';
let clientCode = fs.readFileSync(clientFile, 'utf8');

// Replace grid container class
const oldGridClass = 'className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5"';
const newGridClass = 'className:"knowledge-cards-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5"';

if (clientCode.includes(oldGridClass)) {
  clientCode = clientCode.replace(oldGridClass, newGridClass);
  console.log('Client chunk: Added knowledge-cards-grid class!');
}

// Replace action bar container class
const oldActionBarClass = 'className:"flex items-center gap-0.5 sm:gap-1 shrink-0"';
const newActionBarClass = 'className:"knowledge-card-actions flex items-center gap-0.5 sm:gap-1 shrink-0 flex-wrap"';

if (clientCode.includes(oldActionBarClass)) {
  clientCode = clientCode.split(oldActionBarClass).join(newActionBarClass);
  console.log('Client chunk: Added knowledge-card-actions class to card action bars!');
}

// Replace button span labels class to use btn-label-text
const oldSpanLabel = 'className:"hidden 2xl:inline text-[11px] font-medium"';
const newSpanLabel = 'className:"btn-label-text hidden 2xl:inline text-[11px] font-medium"';

if (clientCode.includes(oldSpanLabel)) {
  clientCode = clientCode.split(oldSpanLabel).join(newSpanLabel);
  console.log('Client chunk: Tagged span labels with btn-label-text!');
}

fs.writeFileSync(clientFile, clientCode, 'utf8');

// 3. Patch server/conhecimento-page.js
const serverFile = 'server/conhecimento-page.js';
if (fs.existsSync(serverFile)) {
  let serverCode = fs.readFileSync(serverFile, 'utf8');
  
  if (serverCode.includes(oldGridClass)) {
    serverCode = serverCode.replace(oldGridClass, newGridClass);
    console.log('Server page: Added knowledge-cards-grid class!');
  }
  if (serverCode.includes(oldActionBarClass)) {
    serverCode = serverCode.split(oldActionBarClass).join(newActionBarClass);
    console.log('Server page: Added knowledge-card-actions class to card action bars!');
  }
  if (serverCode.includes(oldSpanLabel)) {
    serverCode = serverCode.split(oldSpanLabel).join(newSpanLabel);
    console.log('Server page: Tagged span labels with btn-label-text!');
  }

  fs.writeFileSync(serverFile, serverCode, 'utf8');
}

console.log('=== ALL FIXES APPLIED SUCCESSFULLY ===');
