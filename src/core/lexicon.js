class Lexicon {
  constructor() {
    this.stopwords = new Set([
      'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does',
      'for', 'from', 'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on',
      'or', 'the', 'this', 'that', 'to', 'was', 'we', 'what', 'when', 'where',
      'which', 'who', 'why', 'with', 'would', 'you', 'your'
    ]);

    this.entries = new Map([
      ['ai', {
        definition: 'Artificial intelligence: software that performs tasks associated with learning, reasoning, language, or decision support.',
        aliases: ['artificial intelligence', 'machine intelligence'],
        related: ['machine learning', 'model', 'reasoning']
      }],
      ['tcp', {
        definition: 'Transmission Control Protocol: a reliable, connection-oriented transport protocol.',
        aliases: ['transmission control protocol'],
        related: ['socket', 'port', 'networking']
      }],
      ['udp', {
        definition: 'User Datagram Protocol: a connectionless message transport protocol.',
        aliases: ['user datagram protocol'],
        related: ['datagram', 'discovery', 'networking']
      }],
      ['hash', {
        definition: 'A fixed-length value computed from input data, commonly used for integrity checking.',
        aliases: ['hashing', 'sha-256', 'sha256'],
        related: ['cryptography', 'integrity']
      }],
      ['function', {
        definition: 'A named block of code that can accept input and return a result.',
        aliases: ['method', 'procedure'],
        related: ['javascript', 'programming']
      }],
      ['variable', {
        definition: 'A named reference to a value stored or used by a program.',
        aliases: ['identifier'],
        related: ['programming', 'javascript']
      }]
    ]);
  }

  normalize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9s-]/g, ' ')
      .replace(/s+/g, ' ')
      .trim();
  }

  terms(text) {
    const normalized = this.normalize(text);
    const found = new Set();

    for (const [term, entry] of this.entries) {
      const forms = [term, ...(entry.aliases || [])];
      if (forms.some(form => normalized.includes(form))) found.add(term);
    }

    for (const word of normalized.split(' ')) {
      if (word.length > 2 && !this.stopwords.has(word)) found.add(word);
    }

    return [...found];
  }

  lookup(term) {
    const normalized = this.normalize(term);
    for (const [key, entry] of this.entries) {
      if (key === normalized || (entry.aliases || []).includes(normalized)) {
        return { term: key, ...entry };
      }
    }
    return null;
  }
}

module.exports = Lexicon;
