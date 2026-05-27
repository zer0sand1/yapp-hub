import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import SpotifyWebApi from 'spotify-web-api-node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../public/yappwithme.db');
const songsPath = path.join(__dirname, '../src/data/songs.json');

const MOOD_QUERIES = {
  reflective: 'ambient piano relaxing',
  playful: 'upbeat indie fun',
  vulnerable: 'emotional acoustic sad',
  joyful: 'happy upbeat positive',
  nostalgic: 'retro lofi dreamy',
  curious: 'adventure electronic instrumental',
  philosophical: 'cinematic ambient ethereal',
  conversational: 'acoustic chill easy listening',
  social: 'soul rnb community',
  romantic: 'love songs romantic acoustic'
};

const FALLBACK_SONGS = [
  { title: 'River Flows in You', artist: 'Yiruma', mood_bucket: 'reflective' },
  { title: 'Clair de Lune', artist: 'Debussy', mood_bucket: 'reflective' },
  { title: 'Gymnopédie No.1', artist: 'Erik Satie', mood_bucket: 'reflective' },
  { title: 'Weightless', artist: 'Marconi Union', mood_bucket: 'reflective' },
  { title: 'Watermark', artist: 'Enya', mood_bucket: 'reflective' },
  { title: 'Happy', artist: 'Pharrell Williams', mood_bucket: 'joyful' },
  { title: 'Walking on Sunshine', artist: 'Katrina and the Waves', mood_bucket: 'joyful' },
  { title: 'Good Vibrations', artist: 'The Beach Boys', mood_bucket: 'joyful' },
  { title: 'Dancing in the Street', artist: 'Martha and the Vandellas', mood_bucket: 'joyful' },
  { title: 'I Got a Feeling', artist: 'Black Eyed Peas', mood_bucket: 'joyful' },
  { title: 'The Night We Met', artist: 'Lord Huron', mood_bucket: 'nostalgic' },
  { title: 'Everybody Talks', artist: 'Neon Trees', mood_bucket: 'nostalgic' },
  { title: 'Somewhere Only We Know', artist: 'Keane', mood_bucket: 'nostalgic' },
  { title: 'Pumped Up Kicks', artist: 'Foster the People', mood_bucket: 'nostalgic' },
  { title: 'Rivers and Roads', artist: 'The Head and the Heart', mood_bucket: 'nostalgic' },
  { title: 'Mr. Brightside', artist: 'The Killers', mood_bucket: 'playful' },
  { title: 'Electric Feel', artist: 'MGMT', mood_bucket: 'playful' },
  { title: 'Dog Days Are Over', artist: 'Florence + The Machine', mood_bucket: 'playful' },
  { title: 'Feel It Still', artist: 'Portugal. The Man', mood_bucket: 'playful' },
  { title: 'Got to Feel It', artist: 'The Black Keys', mood_bucket: 'playful' },
  { title: 'Someone Like You', artist: 'Adele', mood_bucket: 'vulnerable' },
  { title: 'Hallelujah', artist: 'Jeff Buckley', mood_bucket: 'vulnerable' },
  { title: 'Creep', artist: 'Radiohead', mood_bucket: 'vulnerable' },
  { title: 'The Sound of Silence', artist: 'Simon & Garfunkel', mood_bucket: 'vulnerable' },
  { title: 'Everybody Hurts', artist: 'R.E.M.', mood_bucket: 'vulnerable' },
  { title: 'Portal', artist: 'Zachary Liang', mood_bucket: 'curious' },
  { title: 'Experience', artist: 'Ludovico Einaudi', mood_bucket: 'curious' },
  { title: 'Time', artist: 'Hans Zimmer', mood_bucket: 'curious' },
  { title: 'Supermarket Flowers', artist: 'Coldplay', mood_bucket: 'curious' },
  { title: 'Main Theme', artist: 'Hans Zimmer', mood_bucket: 'curious' },
  { title: 'Time', artist: 'Hans Zimmer', mood_bucket: 'philosophical' },
  { title: 'Space Song', artist: 'Beach House', mood_bucket: 'philosophical' },
  { title: 'Cosmic Love', artist: 'Florence + The Machine', mood_bucket: 'philosophical' },
  { title: 'Starlight', artist: 'Muse', mood_bucket: 'philosophical' },
  { title: 'The Void', artist: 'Disturbed', mood_bucket: 'philosophical' },
  { title: 'Fast Car', artist: 'Tracy Chapman', mood_bucket: 'conversational' },
  { title: 'Budapest', artist: 'George Ezra', mood_bucket: 'conversational' },
  { title: 'Riptide', artist: 'Vance Joy', mood_bucket: 'conversational' },
  { title: 'Ho Hey', artist: 'The Lumineers', mood_bucket: 'conversational' },
  { title: 'Home', artist: 'Edward Sharpe & The Magnetic Zeros', mood_bucket: 'conversational' },
  { title: 'Stand By Me', artist: 'Ben E. King', mood_bucket: 'social' },
  { title: 'Lovely Day', artist: 'Bill Withers', mood_bucket: 'social' },
  { title: 'Ain\'t No Mountain High Enough', artist: 'Marvin Gaye', mood_bucket: 'social' },
  { title: 'Walking in the Rain', artist: 'The Whispers', mood_bucket: 'social' },
  { title: 'Lean on Me', artist: 'Bill Withers', mood_bucket: 'social' },
  { title: 'Perfect', artist: 'Ed Sheeran', mood_bucket: 'romantic' },
  { title: 'At Last', artist: 'Etta James', mood_bucket: 'romantic' },
  { title: 'Unchained Melody', artist: 'The Righteous Brothers', mood_bucket: 'romantic' },
  { title: 'Make You Feel My Love', artist: 'Adele', mood_bucket: 'romantic' },
  { title: 'All of Me', artist: 'John Legend', mood_bucket: 'romantic' }
];

async function fetchSongsFromSpotify() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.log('SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET not set, using fallback songs');
    return null;
  }

  const spotifyApi = new SpotifyWebApi({
    clientId,
    clientSecret
  });

  try {
    const data = await spotifyApi.clientCredentialsGrant();
    spotifyApi.setAccessToken(data.body['access_token']);
    console.log('Spotify access token obtained');

    const songs = [];
    const moods = Object.keys(MOOD_QUERIES);

    for (const mood of moods) {
      console.log(`Searching Spotify for ${mood} songs...`);
      const query = MOOD_QUERIES[mood];

      const searchResult = await spotifyApi.searchTracks(query, { limit: 10 });
      const tracks = searchResult.body.tracks.items.slice(0, 5);

      for (const track of tracks) {
        const albumArt = track.album?.images?.[1]?.url || track.album?.images?.[0]?.url || null;
        songs.push({
          title: track.name,
          artist: track.artists.map(a => a.name).join(', '),
          spotify_uri: track.uri,
          album_art_url: albumArt,
          mood_bucket: mood
        });
      }
    }

    console.log(`Fetched ${songs.length} songs from Spotify`);
    return songs;
  } catch (error) {
    console.error('Spotify API error:', error.message);
    return null;
  }
}

async function main() {
  console.log('Fetching songs from Spotify...');

  let songs = await fetchSongsFromSpotify();

  if (!songs) {
    console.log('Using fallback songs');
    songs = FALLBACK_SONGS;
  }

  const songsWithId = songs.map((song, index) => ({
    id: index + 1,
    ...song,
    youtube_id: null,
    duration_seconds: null,
    album_art_url: song.album_art_url || null
  }));

  fs.writeFileSync(songsPath, JSON.stringify(songsWithId, null, 2));
  console.log(`Saved ${songsWithId.length} songs to ${songsPath}`);

  const db = new Database(dbPath);

  try {
    db.exec('ALTER TABLE songs ADD COLUMN album_art_url TEXT');
  } catch (e) {
    // Column already exists, fine
  }

  const insertSong = db.prepare(`
    INSERT OR REPLACE INTO songs (id, title, artist, youtube_id, mood_bucket, duration_seconds, album_art_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((songs) => {
    for (const song of songs) {
      insertSong.run(
        song.id,
        song.title,
        song.artist,
        song.youtube_id,
        song.mood_bucket,
        song.duration_seconds,
        song.album_art_url
      );
    }
  });

  insertMany(songsWithId);
  console.log(`Inserted ${songsWithId.length} songs into database`);

  const count = db.prepare('SELECT COUNT(*) as count FROM songs').get();
  console.log(`Songs in DB: ${count.count}`);

  db.close();
  console.log('Done!');
}

main();