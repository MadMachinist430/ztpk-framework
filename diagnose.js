const fs = require('fs');
const path = require('path');

const files = [
  'system/forensic/ledger.js',
  'system/security/ztpk-framework.js',
  'system/config/integration.js',
  'package.json'
];

console.log('=== ZTPK DIAGNOSTIC ===');
console.log('CWD:', process.cwd());
console.log('__dirname:', __dirname);
console.log('');

files.forEach(f => {
  const full = path.join(__dirname, f);
  console.log(`${f}: ${fs.existsSync(full) ? 'FOUND' : 'MISSING'} at ${full}`);
});

