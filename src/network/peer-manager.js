const net = require('net');
const Peer = require('./peer');
const PeerDiscovery = require('./discovery');
const crypto = require('crypto');

class PeerManager {
  constructor(config = {}) {
    this.port = config.port || 9000;
    this.deviceId = config.deviceId || process.env.DEVICE_ID || 'unknown';
    this.socId = config.socId || process.env.SOC_ID || 'unknown';
    this.secret = config.passphrase || process.env.APP_PASSPHRASE || 'default';
    
    this.peers = new Map(); // id -> Peer
    this.server = null;
    this.discovery = null;
    this.messageHandlers = [];
    this.running = false;
    
    // Message cache for gossip deduplication
    this.seenMessages = new Set();
    this.maxCacheSize = 1000;
  }

  start() {
    if (this.running) return;
    this.running = true;

    // Start TCP server for incoming peers
    this.server = net.createServer((socket) => {
      this._handleIncoming(socket);
    });

    // Desk fix 2026-12-16: a port collision on this OPTIONAL subsystem
    // used to throw an unhandled 'error' event that killed the whole
    // server (EADDRINUSE on 9000 took down the mirror). P2P is fail-soft
    // now: log, keep the desk alive. Port override: ZTPK_P2P_PORT.
    this.server.on('error', (err) => {
      console.error(`[NETWORK] TCP server disabled: ${err.message} — desk continues without p2p`);
      this.running = false;
      this.server = null;
    });

    this.server.listen(process.env.ZTPK_P2P_PORT || this.port, () => {
      console.log(`[NETWORK] TCP server listening on port ${process.env.ZTPK_P2P_PORT || this.port}`);
    });

    // Start UDP discovery
    this.discovery = new PeerDiscovery({
      deviceId: this.deviceId,
      socId: this.socId,
      discoveryPort: this.port
    });
    
    this.discovery.onPeerFound = (peerInfo) => {
      this._connectToPeer(peerInfo.address, peerInfo.port, peerInfo.id);
    };
    
    this.discovery.start();

    // Periodic peer cleanup
    this.cleanupInterval = setInterval(() => this._cleanupPeers(), 10000);
  }

  _handleIncoming(socket) {
    const peerId = `incoming-${socket.remoteAddress}:${socket.remotePort}`;
    const peer = new Peer(socket, peerId, false);
    
    this._setupPeer(peer);
    
    // Send challenge
    peer.initiateChallenge(this.secret);
  }

  _connectToPeer(address, port, knownId = null) {
    // Don't connect to self
    if (knownId === this.deviceId) return;
    // Don't duplicate connections
    if (knownId && this.peers.has(knownId)) return;
    
    const socket = new net.Socket();
    
    socket.connect(port, address, () => {
      const peer = new Peer(socket, knownId || `${address}:${port}`, true);
      this._setupPeer(peer);
      
      // Respond to challenge we'll receive
      // (In full impl, we'd track pending challenges)
    });
    
    socket.on('error', () => {
      // Connection failed — discovery will retry
    });
  }

  _setupPeer(peer) {
    let buffer = '';
    
    peer.socket.on('data', (data) => {
      buffer += data.toString();
      let lines = buffer.split('\n');
      buffer = lines.pop(); // Keep incomplete line
      
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          this._handleMessage(peer, msg);
        } catch (e) {
          // Malformed message
        }
      }
    });

    peer.socket.on('close', () => {
      this.peers.delete(peer.id);
    });
  }

  _handleMessage(peer, msg) {
    peer.lastSeen = Date.now();
    
    switch (msg.type) {
      case 'CHALLENGE':
        peer.respondToChallenge(msg.payload.challenge, this.secret);
        break;
        
      case 'CHALLENGE_RESPONSE':
        peer.verifyResponse(msg.payload.response, msg.sender, this.secret);
        if (!this.peers.has(peer.id)) {
          this.peers.set(peer.id, peer);
          console.log(`[NETWORK] Peer verified: ${peer.id}`);
        }
        break;
        
      case 'GOSSIP':
        this._handleGossip(msg.payload);
        break;
        
      case 'DIRECT':
        this._notifyHandlers('direct', msg.payload, peer.id);
        break;
        
      default:
        this._notifyHandlers(msg.type, msg.payload, peer.id);
    }
  }

  _handleGossip(payload) {
    const msgId = payload.messageId;
    
    // Deduplicate
    if (this.seenMessages.has(msgId)) return;
    this.seenMessages.add(msgId);
    
    // Trim cache
    if (this.seenMessages.size > this.maxCacheSize) {
      const first = this.seenMessages.values().next().value;
      this.seenMessages.delete(first);
    }
    
    // Notify local handlers
    this._notifyHandlers('gossip', payload, payload.origin);
    
    // Forward to other peers (gossip propagation)
    this.broadcast('GOSSIP', payload, payload.origin);
  }

  // Broadcast to all connected peers
  broadcast(type, payload, excludeId = null) {
    const messageId = payload.messageId || crypto.randomBytes(8).toString('hex');
    
    const enriched = {
      ...payload,
      messageId,
      origin: payload.origin || this.deviceId,
      timestamp: payload.timestamp || Date.now(),
      hops: (payload.hops || 0) + 1
    };
    
    // Stop gossip after 10 hops
    if (enriched.hops > 10) return enriched;

    let sent = 0;
    for (const [id, peer] of this.peers) {
      if (id !== excludeId && peer.isAlive() && peer.verified) {
        peer.send(type, enriched);
        sent++;
      }
    }
    
    return enriched;
  }

  // Send direct message to specific peer
  sendTo(peerId, type, payload) {
    const peer = this.peers.get(peerId);
    if (peer && peer.isAlive()) {
      return peer.send(type, payload);
    }
    return false;
  }

  // Gossip a message to the network
  gossip(payload) {
    return this.broadcast('GOSSIP', payload);
  }

  onMessage(handler) {
    this.messageHandlers.push(handler);
  }

  _notifyHandlers(type, payload, senderId) {
    for (const handler of this.messageHandlers) {
      try {
        handler(type, payload, senderId);
      } catch (e) {
        // Handler error — don't crash
      }
    }
  }

  getPeers() {
    const list = [];
    for (const [id, peer] of this.peers) {
      list.push({
        id,
        address: peer.address,
        port: peer.port,
        verified: peer.verified,
        connectedAt: peer.connectedAt,
        lastSeen: peer.lastSeen
      });
    }
    return list;
  }

  getDiscoveredPeers() {
    return this.discovery ? this.discovery.getDiscoveredPeers() : [];
  }

  _cleanupPeers() {
    const now = Date.now();
    for (const [id, peer] of this.peers) {
      if (!peer.isAlive() || (now - peer.lastSeen > 60000)) {
        peer.disconnect();
        this.peers.delete(id);
      }
    }
  }

  stop() {
    this.running = false;
    
    if (this.cleanupInterval) clearInterval(this.cleanupInterval);
    if (this.discovery) this.discovery.stop();
    
    for (const peer of this.peers.values()) {
      peer.disconnect();
    }
    this.peers.clear();
    
    if (this.server) {
      this.server.close();
    }
  }
}

module.exports = PeerManager;
