const http = require("http");
const crypto = require("crypto");
const SOC_ID = process.env.SOC_ID || "SOC-TERMUX-" + Math.random().toString(36).substring(2,10).toUpperCase() + "-01";
const PASSPHRASE = process.env.APP_PASSPHRASE || "ZTPK-" + Math.random().toString(36).substring(2,20);
if (!PASSPHRASE || PASSPHRASE.length < 16) {
 console.error("[CRITICAL] No passphrase");
 process.exit(1);
}
const PORT = 3000;
const server = http.createServer((req, res) => {
 if (req.method === "OPTIONS") {
 res.writeHead(204);
 res.end();
 return;
 }
 res.writeHead(200, {"Content-Type": "application/json"});
 res.end(JSON.stringify({status: "ok", socId: SOC_ID, deviceId: SOC_ID.split("-")[1]}));
});
server.listen(PORT, () => {
 console.log("Z-TPK Server running on port " + PORT);
 console.log("SOC ID: " + SOC_ID);
 console.log("Device ID: " + SOC_ID.split("-")[1]);
});