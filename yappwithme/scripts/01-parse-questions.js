import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputPath = path.join(__dirname, '../../questions.txt');
const outputPath = path.join(__dirname, '../src/data/questions.json');

console.log('Parsing questions from:', inputPath);

const content = fs.readFileSync(inputPath, 'utf-8');
const lines = content.split('\n');

const questions = [];
let currentQuestion = null;
let inTitle = true;

for (const line of lines) {
  const trimmedLine = line.trim();

  if (inTitle && trimmedLine && !trimmedLine.match(/^\d+\./)) {
    continue;
  }

  if (trimmedLine.match(/^(\d+)\.\s*(.*)/)) {
    if (currentQuestion) {
      questions.push(currentQuestion);
    }

    const match = trimmedLine.match(/^(\d+)\.\s*(.*)/);
    const id = parseInt(match[1], 10);
    const text = match[2] || '';

    currentQuestion = {
      id,
      text: text.trim()
    };

    inTitle = false;
  } else if (currentQuestion && trimmedLine) {
    currentQuestion.text += ' ' + trimmedLine;
  }
}

if (currentQuestion) {
  questions.push(currentQuestion);
}

console.log(`Parsed ${questions.length} questions`);

if (questions.length !== 308) {
  console.warn(`Warning: Expected 308 questions, got ${questions.length}`);
}

const invalidQuestions = questions.filter(q => !q.text || q.text.trim() === '');
if (invalidQuestions.length > 0) {
  console.warn(`Warning: ${invalidQuestions.length} questions have empty text`);
}

fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2));
console.log('Saved to:', outputPath);