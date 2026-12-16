// Shared by the two Cloudflare Pages Functions. Needs a D1 database bound as DB.
// Tables are made on first use, so nothing has to be set up by hand.
let ready = null;
export function db(env) {
  if (!env.DB) throw new Error('no_db');
  if (!ready) ready = env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, day TEXT NOT NULL, rec TEXT NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS events_day ON events(day)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL)')
  ]).catch(e => { ready = null; throw e; });
  return ready.then(() => env.DB);
}
export function day(d) { return d.toISOString().slice(0, 10); }
