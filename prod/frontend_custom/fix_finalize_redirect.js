const fs = require('fs');

console.log('=== REDIRECT TO DASHBOARD ON FINALIZE CONVERSATION ===');

// 1. Client Chunk: chunks/conversas-page-faa28e8765af303f.js
const clientFile = 'chunks/conversas-page-faa28e8765af303f.js';
let clientCode = fs.readFileSync(clientFile, 'utf8');

const clientFinalizeTarget = 'await o.hi.post("/api/conversations/".concat(eU,"/finalize")),eZ(e=>e.filter(e=>e.id!==eU)),eL(null),eF(null),eM([]),aR()';
const clientFinalizeReplacement = 'await o.hi.post("/api/conversations/".concat(eU,"/finalize")),eZ(e=>e.filter(e=>e.id!==eU)),eL(null),eF(null),eM([]),window.location.href="/"';

if (clientCode.includes(clientFinalizeTarget)) {
  clientCode = clientCode.replace(clientFinalizeTarget, clientFinalizeReplacement);
  console.log('Client chunk updated: Added redirect to / (dashboard) upon finalizing conversation!');
} else {
  console.log('Target string not found in client chunk.');
}

// Also update socket event if the conversation is finalized elsewhere or status becomes FINISHED
const clientSocketTarget = '["FINISHED","RESOLVED","CANCELLED","NO_RESPONSE"].includes(e.status)){eZ(t=>t.filter(t=>t.id!==e.id)),e.id===eU&&(eL(null),eF(null),eM([]));return}';
const clientSocketReplacement = '["FINISHED","RESOLVED","CANCELLED","NO_RESPONSE"].includes(e.status)){eZ(t=>t.filter(t=>t.id!==e.id)),e.id===eU&&(eL(null),eF(null),eM([]),window.location.href="/");return}';

if (clientCode.includes(clientSocketTarget)) {
  clientCode = clientCode.replace(clientSocketTarget, clientSocketReplacement);
  console.log('Client chunk updated: Added redirect to / (dashboard) upon socket finish event!');
} else {
  console.log('Socket target string not found in client chunk.');
}

fs.writeFileSync(clientFile, clientCode, 'utf8');

// 2. Server Page: server/conversas-page.js
const serverFile = 'server/conversas-page.js';
if (fs.existsSync(serverFile)) {
  let serverCode = fs.readFileSync(serverFile, 'utf8');
  
  const serverFinalizeTarget = 'await d.hi.post(`/api/conversations/${ei}/finalize`),eo(e=>e.filter(e=>e.id!==ei)),ec(null),em(null),eh([]),ab()';
  const serverFinalizeReplacement = 'await d.hi.post(`/api/conversations/${ei}/finalize`),eo(e=>e.filter(e=>e.id!==ei)),ec(null),em(null),eh([]),typeof window!=="undefined"&&(window.location.href="/")';

  if (serverCode.includes(serverFinalizeTarget)) {
    serverCode = serverCode.replace(serverFinalizeTarget, serverFinalizeReplacement);
    console.log('Server page updated: Added redirect to / upon finalizing conversation!');
  } else {
    console.log('Server finalize target not found.');
  }

  const serverSocketTarget = '["FINISHED","RESOLVED","CANCELLED","NO_RESPONSE"].includes(e.status)){eo(t=>t.filter(t=>t.id!==e.id)),e.id===ei&&(ec(null),em(null),eh([]));return}';
  const serverSocketReplacement = '["FINISHED","RESOLVED","CANCELLED","NO_RESPONSE"].includes(e.status)){eo(t=>t.filter(t=>t.id!==e.id)),e.id===ei&&(ec(null),em(null),eh([]),typeof window!=="undefined"&&(window.location.href="/"));return}';

  if (serverCode.includes(serverSocketTarget)) {
    serverCode = serverCode.replace(serverSocketTarget, serverSocketReplacement);
    console.log('Server page updated: Added redirect to / upon socket finish event!');
  }

  fs.writeFileSync(serverFile, serverCode, 'utf8');
}

console.log('=== SCRIPT FINISHED ===');
