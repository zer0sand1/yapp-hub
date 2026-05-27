import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const questionsPath = path.join(__dirname, '../src/data/questions.json');

const MOOD_PRIORITY = [
  'joyful', 'vulnerable', 'reflective', 'nostalgic', 'social',
  'playful', 'curious', 'philosophical', 'romantic', 'conversational',
];

const MOOD_KEYWORDS = {
  reflective: ['grateful', 'gratitude', 'lesson', 'advice', 'learn', 'learned', 'meaning', 'purpose', 'insight', 'realize', 'realized', 'understanding', 'value', 'belief', 'changed', 'growth', 'personal', 'self', 'mindset', 'perspective'],
  playful: ['fun', 'funny', 'joke', 'laugh', 'humor', 'silly', 'play', 'game', 'amusing', 'entertaining', 'quirky', 'weird', 'strange', 'absurd', 'ridiculous', 'comedy', 'humorous', 'lighthearted'],
  vulnerable: ['fear', 'scared', 'afraid', 'anxious', 'worried', 'nervous', 'sad', 'cry', 'crying', 'tears', 'hurt', 'pain', 'painful', 'vulnerable', 'exposed', 'shame', 'embarrass', 'fail', 'failure', 'insecure', 'weak', 'struggle', 'hard', 'difficult', 'alone', 'lonely'],
  joyful: ['happy', 'happiness', 'joy', 'joyful', 'excited', 'excitement', 'wonderful', 'amazing', 'love', 'loving', 'loved', 'favorite', 'best', 'great', 'awesome', 'beautiful', 'delight', 'pleasure', 'enjoy', 'enjoyed', 'grin', 'smile', 'laughing', 'thrilled', 'blessed'],
  nostalgic: ['childhood', 'memory', 'memories', 'nostalgia', 'nostalgic', 'past', 'remember', 'remembered', 'old', 'young', 'years', 'decade', 'back then', 'used to', 'flashback', 'classic', 'retro', 'vintage', 'wonderland', 'dream', 'innocence', 'simpler'],
  curious: ['curious', 'curiosity', 'wonder', 'wondering', 'what if', 'imagine', 'fantasy', 'secret', 'secrets', 'mystery', 'mysterious', 'discover', 'explore', 'adventure', 'unknown', 'question', 'why', 'how', 'interesting', 'fascinating', 'intriguing'],
  philosophical: ['life', 'death', 'universe', 'world', 'exist', 'existence', 'truth', 'reality', 'deep', 'think', 'thought', 'thinking', 'philosophy', 'meaning', 'purpose', 'soul', 'spirit', 'cosmic', 'infinite', 'eternal', 'beyond', 'abstract', 'theory'],
  conversational: ['talk', 'talked', 'conversation', 'chat', 'tell', 'tell me', 'share', 'shared', 'story', 'discuss', 'describe', 'explain', 'storytelling', 'dialogue', 'speak', 'hear', 'listen', 'opinion', 'think', 'believe', 'feel'],
  social: ['friend', 'friends', 'family', 'parents', 'mother', 'father', 'sibling', 'brother', 'sister', 'relationship', 'people', 'others', 'together', 'group', 'community', 'social', 'party', 'connection', 'bond', 'trust', 'support', 'team', 'colleague', 'coworker'],
  romantic: ['love', 'romantic', 'romance', 'heart', 'crush', 'dating', 'date', 'partner', 'soulmate', 'kiss', 'embrace', 'passion', 'affection', 'devotion', 'intimate', 'attraction', 'desire', 'longing', 'miss', 'missing', 'wedding', 'marriage', 'couple'],
};

function categorizeQuestion(text) {
  if (!text || typeof text !== 'string') return 'reflective';

  const tokens = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 0);

  const scores = {};
  for (const mood of Object.keys(MOOD_KEYWORDS)) scores[mood] = 0;

  for (const token of tokens) {
    for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
      if (keywords.some(kw => token.includes(kw))) scores[mood] += 1;
    }
  }

  let maxScore = -1;
  let topMoods = [];
  for (const [mood, score] of Object.entries(scores)) {
    if (score > maxScore) { maxScore = score; topMoods = [mood]; }
    else if (score === maxScore && score > 0) topMoods.push(mood);
  }

  if (topMoods.length === 0 || maxScore === 0) return 'reflective';
  if (topMoods.length === 1) return topMoods[0];
  for (const mood of MOOD_PRIORITY) {
    if (topMoods.includes(mood)) return mood;
  }
  return topMoods[0];
}

function assignTierFromMood(mood) {
  const tier1Moods = ['conversational', 'playful', 'social'];
  const tier2Moods = ['reflective', 'curious', 'philosophical', 'romantic', 'nostalgic'];
  const tier3Moods = ['vulnerable', 'joyful'];
  if (tier1Moods.includes(mood)) return 1;
  if (tier2Moods.includes(mood)) return 2;
  if (tier3Moods.includes(mood)) return 3;
  return 1;
}

function applyKeywordBump(text, baseTier) {
  const lower = text.toLowerCase();
  const tier2Keywords = ['regret', 'lesson', 'value', 'believe', 'family', 'friend', 'goal', 'dream'];
  const tier3Keywords = ['insecure', 'insecurity', 'love', 'relationship', 'hurt', 'cry', 'trauma', 'death', 'fear', 'intimate', 'regret'];

  let bumpedTier = baseTier;
  for (const kw of tier2Keywords) {
    if (lower.includes(kw) && bumpedTier < 2) bumpedTier = 2;
  }
  for (const kw of tier3Keywords) {
    if (lower.includes(kw) && bumpedTier < 3) bumpedTier = 3;
  }
  if (bumpedTier === 3 && baseTier === 3 && lower.includes('grateful') || lower.includes('gratitude')) {
    if (baseTier === 3) bumpedTier = 2;
  }
  return bumpedTier;
}

const JACKIE_TIER_1 = [
  'What was the best part of your day? Week? Year?',
  'Tell me something about yourself that you wouldn\'t mention the first time you met someone.',
  'What\'s the best gift you\'ve ever given or received?',
  'What\'s your aesthetic? How did you arrive at it?',
  'Do you have any nicknames? If so, what\'s the story behind them?',
  'When was the last time you did something for the first time?',
  'What is your latest discovery about or in the city in which you live?',
  'Would you like to be famous? In what way or for what?',
  'What\'s your best memory from high school?',
  'What\'s the best compliment you\'ve ever received?',
  'What would constitute a perfect day for you?',
  'If you could gain any quality or ability, what would it be?',
  'Give the choice of anyone in the world, who would you want as a dinner guest?',
  'What\'s a work (book, movie, etc.) that shaped the person you are today?',
  'Tell me about a time that you were spontaneous.',
  'What\'s the most illegal act you\'ve ever done and are comfortable sharing?',
  'When did you last leave your comfort zone?',
  'What was your last epiphany?',
  'Would you pick a different career path if you did life again?',
  'What\'s one specific fact about what it\'s like to live in your particular body?',
];

const JACKIE_TIER_2 = [
  'What was your most memorable first kiss?',
  'With whom do you have the best connection in your family? Why?',
  'What\'s the most memorable date you\'ve ever had?',
  'Tell me about your biggest crush.',
  'Who do you respect most in your life? Why?',
  'Do you have an enemy? If so, why?',
  'How did your best friend become your best friend?',
  'How did your parents\' values shape your career choice?',
  'What do you value most in a friendship?',
  'For what in the past year do you feel most grateful?',
  'Is there something you\'ve dreamed of doing for a long time? Why haven\'t you done it?',
  'What\'s your greatest accomplishment?',
  'What\'s an embarrassing moment in your life that you still remember?',
  'What does it mean to you to live a good life?',
  'What experience have you had that made you a more compassionate person?',
  'When was the last time you faced a big ethical dilemma? What did you do?',
  'What brings you joy?',
  'Do you feel fulfilled by your work? Why or why not?',
  'When was the last time you were really proud of yourself?',
  'What\'s the most important self-discovery you made about yourself in the past year?',
  'What\'s an experience in your past that really shaped your worldview? Why?',
  'How do you hope you\'ll change as a person in the future?',
  'What excites you most about the world in which we live?',
  'What frustrates you most about the world in which we live?',
  'What are three of your personal qualities of which you\'re most proud?',
];

const JACKIE_TIER_3 = [
  'What have you always wanted in romantic relationships but never had?',
  'If you were to die with no warning, what would you most regret not telling someone? Why haven\'t you told them yet?',
  'What liberates you?',
  'Do you have enough love and affection in your life? Why or why not?',
  'Tell me about your hardest breakup and why it happened.',
  'What were the major tipping points in your life that shaped your identity most? How did they affect you?',
  'What\'s your biggest insecurity?',
  'Tell me about a time that someone really hurt you.',
  'Tell me about a time that you really hurt someone else.',
  'What makes you look down on other people?',
  'What do you think makes other people look down on you?',
  'Imagine you\'re a parent. How would you raise your child differently from the way you were raised?',
  'How do you feel about your relationship with your mother?',
  'How do you feel about your relationship with your father?',
  'Are your passions, morals, ideals, etc., consistent with the way you live your life? If not, why not?',
  'How do you assign self-worth?',
  'If you knew that, in one year, you would die suddenly, would you change anything about the way you\'re living now? Why?',
  'What life experience made you grow the most?',
  'What\'s your most treasured memory?',
  'Are you content? Why or why not?',
  'If you could change one decision you made in your life, what would it be? Why?',
  'When did you last cry in front of another person? By yourself?',
  'What\'s the most depressed you\'ve ever been? What happened?',
  'What\'s the hardest experience you\'ve ever had to undergo?',
  'What made you feel most insecure in your childhood?',
  'What\'s your biggest regret?',
  'What\'s a major problem you\'re facing in your life right now?',
  'What do you see as your responsibilities to the world? Your loved ones? Yourself?',
  'What are three of your personal qualities of which you\'re most ashamed?',
  'Where in your life are you giving more than you\'re taking? What about taking more than you\'re giving?',
];

function main() {
  console.log('Loading questions...');
  const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf-8'));
  console.log(`Loaded ${questions.length} existing questions`);

  let nextId = Math.max(...questions.map(q => q.id)) + 1;

  const jackieQuestions = [];

  for (const text of JACKIE_TIER_1) {
    const mood = categorizeQuestion(text);
    jackieQuestions.push({ id: nextId++, text, mood, tier: 1 });
  }

  for (const text of JACKIE_TIER_2) {
    const mood = categorizeQuestion(text);
    jackieQuestions.push({ id: nextId++, text, mood, tier: 2 });
  }

  for (const text of JACKIE_TIER_3) {
    const mood = categorizeQuestion(text);
    jackieQuestions.push({ id: nextId++, text, mood, tier: 3 });
  }

  console.log(`Added ${jackieQuestions.length} Jackie Luo questions`);

  const allQuestions = [...questions, ...jackieQuestions];

  const tagged = allQuestions.map(q => {
    const baseTier = q.tier || assignTierFromMood(q.mood);
    const tier = applyKeywordBump(q.text, baseTier);
    return { ...q, tier };
  });

  const tier1 = tagged.filter(q => q.tier === 1).map((q, i) => ({ ...q, tierNumber: i + 1 }));
  const tier2 = tagged.filter(q => q.tier === 2).map((q, i) => ({ ...q, tierNumber: i + 1 }));
  const tier3 = tagged.filter(q => q.tier === 3).map((q, i) => ({ ...q, tierNumber: i + 1 }));

  const sorted = [...tier1, ...tier2, ...tier3];
  sorted.sort((a, b) => a.id - b.id);

  fs.writeFileSync(questionsPath, JSON.stringify(sorted, null, 2), 'utf-8');
  console.log(`Written ${sorted.length} questions to questions.json`);

  console.log(`\nTier distribution:`);
  console.log(`  Tier 1: ${tier1.length} questions`);
  console.log(`  Tier 2: ${tier2.length} questions`);
  console.log(`  Tier 3: ${tier3.length} questions`);

  const total = tier1.length + tier2.length + tier3.length;
  console.log(`  Total: ${total} questions`);
}

main();
