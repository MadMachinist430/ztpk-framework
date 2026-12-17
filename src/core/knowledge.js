class KnowledgeBase {
  constructor() {
    this.topics = new Map();
    this._loadCoreKnowledge();
  }

  _loadCoreKnowledge() {
    // Format: { keywords: [...], facts: [...], related: [...] }
 
    this.addTopic('quantum physics', {
      keywords: ['quantum', 'physics', 'particle', 'wave', 'superposition', 'entanglement', 'qubit', 'heisenberg', 'schrodinger'],
      facts: [
        'Quantum physics describes nature at the smallest scales of energy levels of atoms and subatomic particles.',
        'Wave-particle duality: particles like electrons exhibit both wave and particle properties.',
        'Quantum superposition: a particle can exist in multiple states simultaneously until measured.',
        'Quantum entanglement: particles can become correlated so that the state of one instantly affects another, regardless of distance.',
        'The Heisenberg Uncertainty Principle states you cannot simultaneously know a particle\'s exact position and momentum.',
        'Quantum mechanics was pioneered by Planck, Einstein, Bohr, Heisenberg, Schrödinger, and Dirac in the early 20th century.'
      ],
      related: ['physics', 'science', 'relativity']
    });

    this.addTopic('relativity', {
      keywords: ['relativity', 'einstein', 'spacetime', 'gravity', 'time dilation', 'general relativity', 'special relativity'],
      facts: [
        'Special Relativity (1905): laws of physics are the same for all non-accelerating observers, and light speed is constant.',
        'General Relativity (1915): gravity is not a force but curvature of spacetime caused by mass and energy.',
        'Time dilation: time moves slower for objects moving near light speed or in strong gravitational fields.',
        'GPS satellites must account for both special and general relativistic effects to maintain accuracy.',
        'Black holes are regions where spacetime curvature becomes extreme, trapping even light.'
      ],
      related: ['physics', 'black holes']
    });

    this.addTopic('black holes', {
      keywords: ['black hole', 'event horizon', 'singularity', 'hawking', 'gravity'],
      facts: [
        'A black hole is a region of spacetime where gravity is so strong that nothing—no particles or light—can escape.',
        'The boundary beyond which escape is impossible is called the event horizon.',
        'At the center lies a singularity: a point of infinite density where known physics breaks down.',
        'Stephen Hawking discovered that black holes emit radiation, now called Hawking radiation, and can eventually evaporate.',
        'Supermassive black holes millions of times the Sun\'s mass exist at the centers of most galaxies, including our Milky Way.'
      ],
      related: ['relativity', 'physics', 'space']
    });

    this.addTopic('programming', {
      keywords: ['programming', 'code', 'software', 'developer', 'javascript', 'python', 'algorithm'],
      facts: [
        'Programming is the process of creating instructions for computers to execute.',
        'JavaScript is a high-level, interpreted language primarily used for web development, now also powering servers via Node.js.',
        'Python emphasizes readability and is widely used in AI, data science, and automation.',
        'An algorithm is a step-by-step procedure for solving a problem or accomplishing a task.',
        'Version control systems like Git allow tracking changes and collaborating on code across distributed teams.'
      ],
      related: ['computers', 'ai', 'technology']
    });

    this.addTopic('artificial intelligence', {
      keywords: ['ai', 'artificial intelligence', 'machine learning', 'neural network', 'llm', 'deep learning'],
      facts: [
        'Artificial Intelligence is the simulation of human intelligence by machines, especially computer systems.',
        'Machine Learning is a subset of AI where systems learn patterns from data without explicit programming.',
        'Neural networks are computing systems inspired by biological brains, composed of interconnected nodes.',
        'Large Language Models (LLMs) like GPT process vast text corpora to generate human-like responses.',
        'Current AI lacks true consciousness or understanding; it predicts patterns based on training data.'
      ],
      related: ['programming', 'technology', 'computers']
    });

    this.addTopic('cryptography', {
      keywords: ['cryptography', 'encryption', 'cipher', 'aes', 'sha', 'rsa', 'hash', 'blockchain'],
      facts: [
        'Cryptography is the practice of securing communication through mathematical techniques.',
        'AES-256 is a symmetric encryption standard used worldwide; a brute-force attack would take longer than the age of the universe.',
        'SHA-256 is a cryptographic hash function producing a fixed 64-character hex output from any input.',
        'Public-key cryptography uses key pairs: a public key to encrypt and a private key to decrypt.',
        'Blockchain technology uses cryptographic hashing to create immutable, tamper-evident ledgers.'
      ],
      related: ['security', 'blockchain', 'technology']
    });

    this.addTopic('space', {
      keywords: ['space', 'universe', 'galaxy', 'star', 'planet', 'mars', 'nasa', 'spacex'],
      facts: [
        'The observable universe is approximately 93 billion light-years in diameter.',
        'Our Milky Way galaxy contains 100-400 billion stars and is part of the Local Group of galaxies.',
        'Mars is the most explored planet beyond Earth, with multiple rovers and orbiters studying its geology and potential for past life.',
        'A light-year is the distance light travels in one year: about 9.46 trillion kilometers.',
        'The James Webb Space Telescope observes infrared light, allowing it to see through cosmic dust and detect the earliest galaxies.'
      ],
      related: ['black holes', 'physics', 'science']
    });

    this.addTopic('history', {
      keywords: ['history', 'world war', 'ancient', 'rome', 'egypt', 'revolution', 'civilization'],
      facts: [
        'Ancient Egypt, along with Mesopotamia, is considered one of the earliest cradles of civilization, beginning around 3100 BCE.',
        'The Roman Empire lasted from 27 BCE to 476 CE in the West, shaping law, language, and governance in Europe.',
        'World War I (1914-1918) and World War II (1939-1945) fundamentally reshaped global geopolitics.',
        'The Industrial Revolution (1760-1840) transformed economies from agrarian to industrial, beginning in Britain.',
        'The internet evolved from ARPANET (1969), a US military research project, into the global network we use today.'
      ],
      related: ['technology', 'computers', 'science']
    });

    this.addTopic('mathematics', {
      keywords: ['math', 'mathematics', 'calculus', 'algebra', 'geometry', 'prime', 'theorem'],
      facts: [
        'Mathematics is the abstract science of number, quantity, and space.',
        'Calculus, developed independently by Newton and Leibniz, deals with rates of change and accumulation.',
        'A prime number is a natural number greater than 1 with no positive divisors other than 1 and itself.',
        'Euler\'s identity e^(iπ) + 1 = 0 is often called the most beautiful equation in mathematics.',
        'The Riemann Hypothesis, about the distribution of prime numbers, remains one of the seven Millennium Prize Problems.'
      ],
      related: ['physics', 'programming', 'science']
    });
  }

  addTopic(name, data) {
    this.topics.set(name.toLowerCase(), {
      name,
      keywords: data.keywords.map(k => k.toLowerCase()),
      facts: data.facts,
      related: data.related || []
    });
  }

  // Score how relevant a topic is to the query.
  // Desk fix 2026-12-16: whole-word / phrase matching ONLY. The old
  // bidirectional substring test (k.includes(word) || word.includes(k))
  // let the 2-char keyword 'ai' match inside 'explain' ("expl-ai-n")
  // and 3-letter noise ('the') match inside 'theorem' — Moby Dick
  // answered as artificial intelligence. Returns { score, matchLen }:
  // matchLen (longest matched keyword) breaks ties deterministically
  // toward the more specific topic instead of insertion order.
  _scoreTopic(topic, queryWords) {
    let score = 0;
    let matchLen = 0;
    const q = ' ' + queryWords.join(' ') + ' ';
    const wordSet = new Set(queryWords);

    // Direct name match (whole phrase, word-bounded)
    const name = topic.name.toLowerCase();
    if (q.includes(' ' + name + ' ')) {
      score += 10;
      matchLen = Math.max(matchLen, name.length);
    }

    for (const kw of topic.keywords) {
      if (kw.includes(' ')) {
        // Multi-word keyword: phrase match, word-bounded
        if (q.includes(' ' + kw + ' ')) {
          score += 5;
          matchLen = Math.max(matchLen, kw.length);
        }
      } else if (wordSet.has(kw)) {
        // Single-word keyword: exact whole-word match only
        score += 3;
        matchLen = Math.max(matchLen, kw.length);
      }
    }

    return { score, matchLen };
  }

  findRelevant(query) {
    const words = query.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length >= 2);

    if (words.length === 0) return null;

    let best = null;
    let bestScore = 0;
    let bestLen = 0;

    for (const [, topic] of this.topics) {
      const { score, matchLen } = this._scoreTopic(topic, words);
      if (score > bestScore ||
          (score === bestScore && score > 0 && matchLen > bestLen)) {
        bestScore = score;
        bestLen = matchLen;
        best = topic;
      }
    }

    // Threshold: need at least one exact keyword/name hit to match
    return bestScore >= 3 ? best : null;
  }

  getAnswer(query) {
    const topic = this.findRelevant(query);
    if (!topic) return null;

    // Deterministically pick a fact based on query hash
    const hash = this._simpleHash(query);
    const factIndex = hash % topic.facts.length;
    const fact = topic.facts[factIndex];

    return {
      topic: topic.name,
      answer: fact,
      related: topic.related,
      confidence: 'high'
    };
  }

  _simpleHash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  // List all available topics
  listTopics() {
    return Array.from(this.topics.keys());
  }
}

module.exports = KnowledgeBase;
