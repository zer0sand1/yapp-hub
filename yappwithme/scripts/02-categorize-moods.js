import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const questionsPath = path.join(__dirname, '../src/data/questions.json');
const dbPath = path.join(__dirname, '../public/yappwithme.db');

import { categorizeQuestion } from '../src/utils/moodEngine.js';

console.log('Categorizing questions into mood buckets...');

const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf-8'));
console.log(`Loaded ${questions.length} questions`);

const moodCounts = {};

for (const question of questions) {
  const mood = categorizeQuestion(question.text);
  question.mood = mood;

  if (!moodCounts[mood]) {
    moodCounts[mood] = 0;
  }
  moodCounts[mood]++;
}

console.log('\nQuestions per mood:');
for (const [mood, count] of Object.entries(moodCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${mood}: ${count}`);
}

fs.writeFileSync(questionsPath, JSON.stringify(questions, null, 2));
console.log('\nUpdated questions.json with mood assignments');

const db = new Database(dbPath);

const updateMood = db.prepare('UPDATE questions SET mood_bucket = ? WHERE id = ?');

const updateMany = db.transaction((questions) => {
  for (const q of questions) {
    updateMood.run(q.mood, q.id);
  }
});

updateMany(questions);
console.log(`Updated ${questions.length} questions in database`);

db.close();
console.log('Done!');