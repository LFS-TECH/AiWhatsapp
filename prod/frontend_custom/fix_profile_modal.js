const fs = require('fs');

console.log('=== FIXING PROFILE MODAL DARK THEME ===');

// 1. Update public/c916fe751f9a21e6.css
const cssFile = 'public/c916fe751f9a21e6.css';
let css = fs.readFileSync(cssFile, 'utf8');

const profileDarkCss = `
/* === PROFILE MODAL DARK THEME ADAPTERS === */
.dark .dark\\:bg-\\[\\#070e1b\\],
.dark div.bg-slate-50[class*="rounded-2xl"],
.dark div.bg-slate-50[class*="border-slate-800"] {
  background-color: #0e192c !important;
  border-color: rgba(51, 65, 85, 0.6) !important;
}

.dark .dark\\:bg-\\[\\#080f1a\\],
.dark input.bg-slate-50,
.dark input.bg-white {
  background-color: #080f1a !important;
  border-color: #1e293b !important;
  color: #f8fafc !important;
}

.dark .dark\\:bg-\\[\\#050a13\\] {
  background-color: #070c14 !important;
  border-color: rgba(51, 65, 85, 0.6) !important;
}
`;

if (!css.includes('PROFILE MODAL DARK THEME ADAPTERS')) {
  css += profileDarkCss;
  fs.writeFileSync(cssFile, css, 'utf8');
  console.log('Appended profile modal dark CSS rules to c916fe751f9a21e6.css');
} else {
  console.log('Profile modal CSS already present.');
}

// 2. Update chunks/layout-f3ffad2e943c6aff.js
const layoutFile = 'chunks/layout-f3ffad2e943c6aff.js';
let layoutCode = fs.readFileSync(layoutFile, 'utf8');

// Replace dark:bg-[#070e1b] with dark:bg-[#0e192c]
if (layoutCode.includes('dark:bg-[#070e1b]')) {
  layoutCode = layoutCode.split('dark:bg-[#070e1b]').join('dark:bg-[#0e192c]');
  console.log('Replaced dark:bg-[#070e1b] with dark:bg-[#0e192c] in layout chunk!');
}

// Replace dark:bg-[#050a13] with dark:bg-[#0e192c]
if (layoutCode.includes('dark:bg-[#050a13]')) {
  layoutCode = layoutCode.split('dark:bg-[#050a13]').join('dark:bg-[#0e192c]');
  console.log('Replaced dark:bg-[#050a13] with dark:bg-[#0e192c] in layout chunk!');
}

// Replace password input bg-white with bg-slate-50 dark:bg-[#080f1a]
const oldPassInput = 'className:"w-full px-3.5 py-2.5 bg-white dark:bg-[#080f1a]';
// Check if present
console.log('Password input bg-white count:', layoutCode.split(oldPassInput).length - 1);

fs.writeFileSync(layoutFile, layoutCode, 'utf8');

console.log('=== PROFILE MODAL FIX COMPLETE ===');
