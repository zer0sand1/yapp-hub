import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import { pipeline } from '@xenova/transformers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../public/yappwithme.db');

async function generateEmbeddings() {
  console.log('Generating question embeddings...');
  console.log('This may take a few minutes on first run (model download)...');

  const db = new Database(dbPath);

  const questions = db.prepare('SELECT id, text FROM questions').all();
  console.log(`Loaded ${questions.length} questions from database`);

  console.log('Loading sentence-transformers model (all-MiniLM-L6-v2)...');
  const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  console.log('Model loaded!');

  const insertEmbedding = db.prepare('INSERT OR REPLACE INTO question_embeddings (question_id, embedding) VALUES (?, ?)');

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const output = await embedder(q.text, {
      pooling: 'mean',
      normalize: true
    });
    const embedding = Array.from(output.data);
    insertEmbedding.run(q.id, JSON.stringify(embedding));

    const progress = i + 1;
    if (progress % 10 === 0 || progress === questions.length) {
      console.log(`Generated embedding for question ${progress}/${questions.length}`);
    }
  }
  console.log(`Inserted ${questions.length} embeddings into database`);

  const count = db.prepare('SELECT COUNT(*) as count FROM question_embeddings').get();
  console.log(`Embeddings in DB: ${count.count}`);

  db.close();
  console.log('Done!');
}

generateEmbeddings();