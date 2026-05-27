const MOOD_KEYWORDS = {
  reflective: [
    'grateful', 'gratitude', 'lesson', 'advice', 'learn', 'learned', '反思', '回忆', '思考',
    'meaning', 'purpose', 'insight', 'realize', 'realized', 'understanding', 'value', 'belief',
    'changed', 'growth', 'personal', 'self', 'mindset', 'perspective'
  ],
  playful: [
    'fun', 'funny', 'joke', 'laugh', 'humor', 'silly', 'play', 'game', 'amusing', 'entertaining',
    'quirky', 'weird', 'strange', 'absurd', 'ridiculous', 'comedy', 'humorous', 'lighthearted'
  ],
  vulnerable: [
    'fear', 'scared', 'afraid', 'anxious', 'worried', 'nervous', 'sad', 'cry', 'crying', 'tears',
    'hurt', 'pain', 'painful', 'vulnerable', 'exposed', 'shame', 'embarrass', 'fail', 'failure',
    'insecure', 'weak', 'struggle', 'hard', 'difficult', 'alone', 'lonely'
  ],
  joyful: [
    'happy', 'happiness', 'joy', 'joyful', 'excited', 'excitement', 'wonderful', 'amazing',
    'love', 'loving', 'loved', 'favorite', 'best', 'great', 'awesome', 'beautiful', 'delight',
    'pleasure', 'enjoy', 'enjoyed', 'grin', 'smile', 'laughing', 'thrilled', 'blessed'
  ],
  nostalgic: [
    'childhood', 'memory', 'memories', 'nostalgia', 'nostalgic', 'past', 'remember', 'remembered',
    'old', 'young', 'years', 'decade', 'back then', 'used to', 'flashback', 'classic', 'retro',
    'vintage', 'wonderland', 'dream', 'innocence', 'simpler'
  ],
  curious: [
    'curious', 'curiosity', 'wonder', 'wondering', 'what if', 'imagine', 'imagine', 'fantasy',
    'secret', 'secrets', 'mystery', 'mysterious', 'discover', 'explore', 'adventure', 'unknown',
    'question', 'why', 'how', 'interesting', 'fascinating', 'intriguing'
  ],
  philosophical: [
    'life', 'death', 'universe', 'world', 'exist', 'existence', 'truth', 'reality', 'deep',
    'think', 'thought', 'thinking', 'philosophy', 'meaning', 'purpose', 'soul', 'spirit',
    'universe', 'cosmic', 'infinite', 'eternal', 'beyond', 'abstract', 'theory'
  ],
  conversational: [
    'talk', 'talked', 'conversation', 'chat', 'tell', 'tell me', 'share', 'shared', 'story',
    'discuss', 'describe', 'explain', 'storytelling', 'conversation', 'dialogue', 'speak',
    'hear', 'listen', ' opinion', 'think', 'believe', 'feel'
  ],
  social: [
    'friend', 'friends', 'family', 'parents', 'mother', 'father', 'sibling', 'brother', 'sister',
    'relationship', 'people', 'others', 'together', 'group', 'community', 'social', 'party',
    'connection', 'bond', 'trust', 'support', 'team', 'colleague', 'coworker'
  ],
  romantic: [
    'love', 'romantic', 'romance', 'heart', 'crush', 'dating', 'date', 'partner', 'soulmate',
    'kiss', 'embrace', 'passion', 'affection', 'devotion', 'intimate', 'attraction', 'desire',
    'longing', 'miss', 'missing', 'wedding', 'marriage', 'couple'
  ]
};

const MOOD_PRIORITY = [
  'joyful', 'vulnerable', 'reflective', 'nostalgic', 'social',
  'playful', 'curious', 'philosophical', 'romantic', 'conversational'
];

function tokenize(text) {
  return text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 0);
}

function categorizeQuestion(text) {
  if (!text || typeof text !== 'string') {
    return 'reflective';
  }

  const tokens = tokenize(text);
  const scores = {};

  for (const mood of Object.keys(MOOD_KEYWORDS)) {
    scores[mood] = 0;
  }

  for (const token of tokens) {
    for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
      if (keywords.some(keyword => token.includes(keyword))) {
        scores[mood] += 1;
      }
    }
  }

  let maxScore = -1;
  let topMoods = [];

  for (const [mood, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      topMoods = [mood];
    } else if (score === maxScore && score > 0) {
      topMoods.push(mood);
    }
  }

  if (topMoods.length === 0 || maxScore === 0) {
    return 'reflective';
  }

  if (topMoods.length === 1) {
    return topMoods[0];
  }

  for (const mood of MOOD_PRIORITY) {
    if (topMoods.includes(mood)) {
      return mood;
    }
  }

  return topMoods[0];
}

export { categorizeQuestion, MOOD_KEYWORDS, MOOD_PRIORITY };