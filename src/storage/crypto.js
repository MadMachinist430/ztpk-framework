const crypto = require('crypto');

class CryptoVault {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.keyLength = 32;
    this.ivLength = 16;
    this.tagLength = 16;
  }

  // Generate a secure key (returns base64 string)
  generateKey() {
    return crypto.randomBytes(this.keyLength).toString('base64');
  }

  // Encrypt message (returns base64 cipher)
  encrypt(keyB64, message) {
    const key = Buffer.from(keyB64, 'base64');
    const iv = crypto.randomBytes(this.ivLength);
    const cipher = crypto.createCipheriv(this.algorithm, key, iv);
    
    let encrypted = cipher.update(message, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    
    const tag = cipher.getAuthTag();
    
    // Format: iv.tag.ciphertext (all base64)
    return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted}`;
  }

  // Decrypt message
  decrypt(keyB64, cipherPackage) {
    const key = Buffer.from(keyB64, 'base64');
    const [ivB64, tagB64, encrypted] = cipherPackage.split('.');
    
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    
    const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
    decipher.setAuthTag(tag);
    
    let decrypted = decipher.update(encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  // Deterministic hash for integrity
  hash(data, salt = '') {
    return crypto.createHash('sha256')
      .update(String(data) + String(salt))
      .digest('hex');
  }

  // Termux-friendly text watermark (deterministic visual signature)
  createWatermark(text) {
    const seed = this.hash(text);
    const blocks = ['█', '▓', '▒', '░', '▀', '▄', '▌', '▐', '■', '□'];
    let watermark = '';
    
    // Generate 8x8 grid from hash
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const idx = parseInt(seed[(row * 8 + col) % seed.length], 16) % blocks.length;
        watermark += blocks[idx];
      }
      watermark += '\n';
    }
    
    return {
      text: text,
      hash: seed,
      visual: watermark,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new CryptoVault();
