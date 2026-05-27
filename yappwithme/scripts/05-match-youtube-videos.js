import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import YoutubeSearchApi from 'youtube-search-api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../public/yappwithme.db');
const songsPath = path.join(__dirname, '../src/data/songs.json');

const FALLBACK_YOUTUBE_IDS = {
  reflective: '5qap5aO4i9A',
  playful: 'fJ9rUzIMcZQ',
  vulnerable: 'hT_nvWreIhg',
  joyful: 'fJ9rUzIMcZQ',
  nostalgic: 'hT_nvWreIhg',
  curious: '5qap5aO4i9A',
  philosophical: '5qap5aO4i9A',
  conversational: 'fJ9rUzIMcZQ',
  social: 'hT_nvWreIhg',
  romantic: 'fJ9rUzIMcZQ'
};

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function searchYouTube(query, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const results = await YoutubeSearchApi.GetListByKeyword(query, false, 1);
      if (results.items && results.items.length > 0) {
        return results.items[0].id;
      }
      return null;
    } catch (error) {
      console.log(`Search error for "${query}": ${error.message}`);
      if (i < retries - 1) {
        await delay(1000);
      }
    }
  }
  return null;
}

async function matchSongsToYouTube() {
  console.log('Matching songs to YouTube videos...');

  const db = new Database(dbPath);
  const songs = db.prepare('SELECT id, title, artist, mood_bucket FROM songs').all();
  console.log(`Loaded ${songs.length} songs from database`);

  let matchedCount = 0;
  let fallbackCount = 0;

  for (let i = 0; i < songs.length; i++) {
    const song = songs[i];
    let youtubeId = null;

    try {
      const searchQuery1 = `${song.title} ${song.artist} official audio`;
      youtubeId = await searchYouTube(searchQuery1);

      if (!youtubeId) {
        const searchQuery2 = `${song.title} audio`;
        youtubeId = await searchYouTube(searchQuery2);
      }

      if (!youtubeId) {
        youtubeId = FALLBACK_YOUTUBE_IDS[song.mood_bucket] || FALLBACK_YOUTUBE_IDS.reflective;
        fallbackCount++;
      } else {
        matchedCount++;
      }
    } catch (error) {
      console.log(`Error for "${song.title}": ${error.message}`);
      youtubeId = FALLBACK_YOUTUBE_IDS[song.mood_bucket] || FALLBACK_YOUTUBE_IDS.reflective;
      fallbackCount++;
    }

    const updateStmt = db.prepare('UPDATE songs SET youtube_id = ? WHERE id = ?');
    updateStmt.run(youtubeId, song.id);

    const progress = i + 1;
    if (progress % 5 === 0 || progress === songs.length) {
      console.log(`Matched ${progress}/${songs.length} songs to YouTube`);
    }

    await delay(200);
  }

  console.log(`\nMatched ${matchedCount} songs with YouTube search`);
  console.log(`Used ${fallbackCount} fallback YouTube IDs`);

  const updatedSongs = db.prepare('SELECT * FROM songs').all();
  fs.writeFileSync(songsPath, JSON.stringify(updatedSongs, null, 2));
  console.log(`Saved updated songs to ${songsPath}`);

  const withYoutube = db.prepare('SELECT COUNT(*) as count FROM songs WHERE youtube_id IS NOT NULL').get();
  console.log(`Songs with YouTube IDs in DB: ${withYoutube.count}`);

  db.close();
  console.log('Done!');
}

matchSongsToYouTube();