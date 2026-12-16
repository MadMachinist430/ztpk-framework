const dgram = require('dgram');
const crypto = require('crypto');
const os = require('os');

class PeerDiscovery {
  constructor(config = {}) {
    this.port = config.discoveryPort || 9001;
    this.broadcastPort = config.broadcastPort || 9002;
    this.deviceId = config.deviceId || process.env.DEVICE_ID || 'unknown';
    this.socId = config.socId || process.env.SOC_ID || 'unknown';
    this.announceInterval = config.announceInterval || 5000; // 5 seconds
    
    this.socket = null;
    this.peersFound = new Map(); // { address: { id, lastSeen, port } }
    this.onPeerFound = null; // Callback
    this.running = false;
  }

  start() {
    if (this.running) return;
    this.running = true;

    // Create UDP socket for listening
    this.socket = dgram.createSocket('udp4');
    
    this.socket.on('message', (msg, rinfo) => {
      try {
        const data = JSON.parse(msg.toString());
        
        // Ignore self
        if (data.deviceId === this.deviceId) return;
        
        // Validate basic structure
        if (data.type === 'ANNOUNCE' && data.deviceId && data.port) {
          const key = `${rinfo.address}:${data.port}`;
          
          this.peersFound.set(key, {
            id: data.deviceId,
            socId: data.socId,
            address: rinfo.address,
            port: data.port,
            lastSeen: Date.now(),
            signature: data.signature
          });
          
          if (this.onPeerFound) {
            this.onPeerFound({
              id: data.deviceId,
              address: rinfo.address,
              port: data.port,
              socId: data.socId
            });
          }
        }
      } catch (e) {
        // Ignore malformed packets
      }
    });

    this.socket.on('error', (err) => {
      // UDP errors are usually non-fatal on mobile
      this.running = false;
    });

    this.socket.bind(this.port, () => {
      this.socket.setBroadcast(true);
      this._startAnnouncing();
    });
  }

  _startAnnouncing() {
    // Announce ourselves periodically
    this.announceTimer = setInterval(() => {
      this._broadcast();
    }, this.announceInterval);
    
    // First announce immediately
    this._broadcast();
  }

  _broadcast() {
    if (!this.socket || this.socket.destroyed) return;
    
    const message = JSON.stringify({
      type: 'ANNOUNCE',
      deviceId: this.deviceId,
      socId: this.socId,
      port: this.port, // TCP port we'll listen on
      timestamp: Date.now(),
      signature: this._signAnnouncement()
    });

    // Try broadcast on all interfaces
    const interfaces = os.networkInterfaces();
    for (const name in interfaces) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          // Calculate broadcast address
          const parts = iface.address.split('.');
          const broadcast = `${parts[0]}.${parts[1]}.${parts[2]}.255`;
          
          try {
            this.socket.send(message, this.broadcastPort, broadcast);
          } catch (e) {
            // Broadcast might fail on mobile networks — that's OK
          }
          
          // Also try multicast (more reliable on some networks)
          try {
            this.socket.send(message, this.broadcastPort, '224.0.0.251');
          } catch (e) {}
        }
      }
    }
  }

  _signAnnouncement() {
    // Simple deterministic signature
    return crypto.createHash('sha256')
      .update(this.deviceId + this.socId + String(Math.floor(Date.now() / 10000)))
      .digest('hex')
      .substring(0, 16);
  }

  getDiscoveredPeers() {
    const now = Date.now();
    const valid = [];
    
    for (const [key, peer] of this.peersFound) {
      // Expire peers not seen in 30 seconds
      if (now - peer.lastSeen > 30000) {
        this.peersFound.delete(key);
      } else {
        valid.push(peer);
      }
    }
    
    return valid;
  }

  stop() {
    this.running = false;
    if (this.announceTimer) clearInterval(this.announceTimer);
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}

module.exports = PeerDiscovery;
