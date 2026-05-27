import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../public/yappwithme.db');
const schemaPath = path.join(__dirname, '../src/database/schema.sql');
const questionsPath = path.join(__dirname, '../src/data/questions.json');

if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
}

console.log('Building database...');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);
console.log('Database schema created');

const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf-8'));
console.log(`Loaded ${questions.length} questions`);

const insertQuestion = db.prepare(
  'INSERT INTO questions (id, text, mood, tier, tier_number) VALUES (?, ?, ?, ?, ?)'
);

const insertQuestions = db.transaction((questions) => {
  for (const q of questions) {
    insertQuestion.run(q.id, q.text, q.mood, q.tier, q.tierNumber);
  }
});

insertQuestions(questions);
console.log(`Inserted ${questions.length} questions into database`);

const count = db.prepare('SELECT COUNT(*) as count FROM questions').get();
console.log(`Questions in DB: ${count.count}`);

db.close();
console.log('Done!');
