const fs = require('fs');

console.log('=== INJECTING DYNAMIC FAVICON & PWA LINKS INTO LAYOUT ===');

const f = 'chunks/layout-f3ffad2e943c6aff.js';
let c = fs.readFileSync(f, 'utf8');

const targetStr = '(0,s.useEffect)(()=>{let e=localStorage.getItem("whatsapp_ai_theme")||"dark"';
const injectionStr = '(0,s.useEffect)(()=>{try{if(typeof document!=="undefined"){let l=document.querySelector("link[rel*=\'icon\']");if(!l){l=document.createElement("link");l.rel="shortcut icon";document.head.appendChild(l)}l.href="/favicon.ico?v="+Date.now();let a=document.querySelector("link[rel=\'apple-touch-icon\']");if(!a){a=document.createElement("link");a.rel="apple-touch-icon";document.head.appendChild(a)}a.href="/icon-64.png"}}catch(e){}},[]);' + targetStr;

if (c.includes(targetStr) && !c.includes('link[rel*=\'icon\']')) {
  c = c.replace(targetStr, injectionStr);
  fs.writeFileSync(f, c, 'utf8');
  console.log('Successfully injected favicon script into layout client chunk!');
} else {
  console.log('Target string not found or already injected.');
}
