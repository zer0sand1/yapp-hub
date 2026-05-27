import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const scripts = [
  { name: 'Parse questions', file: '01-parse-questions.js' },
  { name: 'Categorize moods', file: '02-categorize-moods.js' },
  { name: 'Tag tiers + Jackie Luo questions', file: '07-tag-tiers.js' },
  { name: 'Build database', file: '06-build-database.js' },
];

function runScript(script) {
  return new Promise((resolve, reject) => {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`Running: ${script.name}`);
    console.log('='.repeat(50));

    const proc = spawn('node', [path.join(__dirname, script.file)], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
    });

    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Script ${script.name} failed with code ${code}`));
    });
  });
}

async function main() {
  console.log('Starting build data pipeline...');
  console.log(`Running ${scripts.length} scripts in order`);

  for (const script of scripts) {
    try {
      await runScript(script);
    } catch (error) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  }

  console.log(`\n${'='.repeat(50)}`);
  console.log('Build data pipeline complete!');
  console.log('='.repeat(50));
}

main();
