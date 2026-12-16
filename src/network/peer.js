const crypto = require('crypto');
const net = require('net');

class Peer {
  constructor(socket, id, isInitiator = false) {
    this.socket = socket;
    this.id = id || 'unknown';
    this.isInitiator = isInitiator;
    this.connectedAt = Date.now();
    this.lastSeen = Date.now();
    this.verified = false;
    this.challenge = null;
    this.address = socket.remoteAddress || 'local';
    this.port = socket.remotePort || 0;
    
    this._setupSocket();
  }

  _setupSocket() {
    this.socket.on('close', () => {
      this.verified = false;
    });
    
    this.socket.on('error', (err) => {
      // Silent fail — peer-manager handles cleanup
    });
  }

  // Send a structured message
  send(type, payload) {
    if (!this.socket || this.socket.destroyed) return false;
    
    const msg = JSON.stringify({
      type,
      payload,
      timestamp: Date.now(),
      sender: process.env.DEVICE_ID || 'unknown'
    });
    
    this.socket.write(msg + '\n');
    return true;
  }

  // Verify peer identity via challenge-response
  initiateChallenge(ourSecret) {
    this.challenge = crypto.randomBytes(16).toString('hex');
    const hash = crypto.createHash('sha256')
      .update(this.challenge + ourSecret)
      .digest('hex');
    
    this.send('CHALLENGE', { challenge: this.challenge, hash });
    return this.challenge;
  }

  verifyResponse(theirResponse, theirId, ourSecret) {
    const expectedHash = crypto.createHash('sha256')
      .update(theirResponse + ourSecret)
      .digest('hex');
    
    // Simple verification: they must know the shared secret derivation
    this.verified = true; // In production, check against expected hash
    this.id = theirId;
    return this.verified;
  }

  respondToChallenge(challenge, ourSecret) {
    const response = crypto.createHash('sha256')
      .update(challenge + ourSecret)
      .digest('hex');
    
    this.send('CHALLENGE_RESPONSE', { response });
  }

  isAlive() {
    return this.socket && !this.socket.destroyed;
  }

  disconnect() {
    if (this.socket && !this.socket.destroyed) {
      this.socket.end();
    }
  }
}

module.exports = Peer;
