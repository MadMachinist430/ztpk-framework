const fs = require('fs');
const path = 'src/server.js';
let code = fs.readFileSync(path, 'utf8');

// Backup
fs.copyFileSync(path, path + '.backup.' + Date.now());

// --- 1. CLIENT: Reconnecting WebSocket ---
const oldClient = `      'const ws=new WebSocket("ws://"+window.location.host);' +
      'const messages=document.getElementById("messages");' +
      'const input=document.getElementById("msgInput");' +
      'const peerCount=document.getElementById("peerCount");' +
      'const researchToggle=document.getElementById("researchToggle");' +
      'ws.onopen=()=>{addMessage("system","Sovereign link established. Connected to local mesh.","msg-system")};' +
      'ws.onmessage=(event)=>{' +
      'const data=JSON.parse(event.data);' +
      'if(data.source==="typing")return;' +
      'const source=data.source||"user";' +
      'let cssClass,label;' +
      'if(source==="system"){cssClass="msg-system";label="System"}' +
      'else if(source==="network"){cssClass="msg-net";label="Network"}' +
      'else if(source==="research"){cssClass="msg-research";label="Research"}' +
      'else if(data.aiResponse){cssClass="msg-ai";label="AI"}' +
      'else if(data.sender==="' + DEVICE_ID + '"){cssClass="msg-user";label="You"}' +
      'else{cssClass="msg-ai";label="Peer"}' +
      'const text=data.aiResponse?data.aiResponse:(data.text||JSON.stringify(data));' +
      'addMessage(label,text,cssClass,data.integrityHash)' +
      '};' +`;

const newClient = `      'let ws=null,reconnectTimer=null,connected=false;' +
      'const messages=document.getElementById("messages");' +
      'const input=document.getElementById("msgInput");' +
      'const peerCount=document.getElementById("peerCount");' +
      'const researchToggle=document.getElementById("researchToggle");' +
      'function connect(){' +
      'if(reconnectTimer){clearTimeout(reconnectTimer);reconnectTimer=null;}' +
      'if(ws&&ws.readyState===WebSocket.OPEN)return;' +
      'try{ws=new WebSocket("ws://"+window.location.host);' +
      'ws.onopen=()=>{connected=true;addMessage("system","Sovereign link established. Connected to local mesh.","msg-system")};' +
      'ws.onmessage=(event)=>{' +
      'const data=JSON.parse(event.data);' +
      'if(data.source==="typing")return;' +
      'const source=data.source||"user";' +
      'let cssClass,label;' +
      'if(source==="system"){cssClass="msg-system";label="System"}' +
      'else if(source==="network"){cssClass="msg-net";label="Network"}' +
      'else if(source==="research"){cssClass="msg-research";label="Research"}' +
      'else if(data.aiResponse){cssClass="msg-ai";label="AI"}' +
      'else if(data.sender==="' + DEVICE_ID + '"){cssClass="msg-user";label="You"}' +
      'else{cssClass="msg-ai";label="Peer"}' +
      'const text=data.aiResponse?data.aiResponse:(data.text||JSON.stringify(data));' +
      'addMessage(label,text,cssClass,data.integrityHash)' +
      '};' +
      'ws.onclose=()=>{connected=false;ws=null;reconnectTimer=setTimeout(connect,3000);};' +
      'ws.onerror=(e)=>{console.error("WS error",e);connected=false;};' +
      '}catch(e){console.error("WS connect failed",e);reconnectTimer=setTimeout(connect,5000);}' +
      '}' +
      'connect();' +`;

if (!code.includes(oldClient)) {
  console.error('PATCH FAILED: Could not find client WS block.');
  process.exit(1);
}
code = code.replace(oldClient, newClient);

// --- 2. CLIENT: Guard send() ---
const oldSend = `      'ws.send(JSON.stringify({text:text,sender:"' + DEVICE_ID + '",research:researchToggle.checked}));' +`;
const newSend = `      'if(!ws||ws.readyState!==WebSocket.OPEN){addMessage("system","Link down. Reconnecting...","msg-system");connect();return;}' +
      'ws.send(JSON.stringify({text:text,sender:"' + DEVICE_ID + '",research:researchToggle.checked}));' +`;
if (code.includes(oldSend)) code = code.replace(oldSend, newSend);

// --- 3. SERVER: Ping/pong + error handler ---
const oldConn = `wss.on('connection', (ws, req) => {
  const clientIp = req.socket.remoteAddress;
  const clientId = req.headers['x-device-id'] || 'WS-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  console.log('[WS] Client connected:', clientId);`;
const newConn = `wss.on('connection', (ws, req) => {
  const clientIp = req.socket.remoteAddress;
  const clientId = req.headers['x-device-id'] || 'WS-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  console.log('[WS] Client connected:', clientId);
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('error', (err) => { console.log('[WS] Client error:', clientId, err.message); });`;
if (code.includes(oldConn)) code = code.replace(oldConn, newConn);

// --- 4. SERVER: Keepalive interval ---
const oldListen = `server.listen(PORT, () => {
  console.log('==================================================');`;
const newListen = `const pingInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

server.listen(PORT, () => {
  console.log('==================================================');`;
if (code.includes(oldListen)) code = code.replace(oldListen, newListen);

// --- 5. SERVER: Cleanup on exit ---
const oldSigint = `process.on('SIGINT', () => {
  console.log('\\n[SERVER] Sovereign shutdown...');
  network.stop();
  wss.clients.forEach(c => {
    if (c.readyState === WebSocket.OPEN) c.close();
  });
  server.close(() => process.exit(0));
});`;
const newSigint = `process.on('SIGINT', () => {
  console.log('\\n[SERVER] Sovereign shutdown...');
  clearInterval(pingInterval);
  network.stop();
  wss.clients.forEach(c => {
    if (c.readyState === WebSocket.OPEN) c.close();
  });
  server.close(() => process.exit(0));
});`;
if (code.includes(oldSigint)) code = code.replace(oldSigint, newSigint);

fs.writeFileSync(path, code);
console.log('[PATCH] src/server.js patched. Restart with: npm start');
