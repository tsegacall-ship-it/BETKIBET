const { DatabaseSync } = require('node:sqlite');
const database = new DatabaseSync('C:\\tsega webapp project\\selam games\\database\\kasa_games.db');

const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'sport_match%' ORDER BY name").all();
console.log('sport_match tables:', tables.map(t => t.name));

const schema = database.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='sport_match_posts'").get();
console.log('sport_match_posts schema:', schema ? schema.sql : 'no table');
