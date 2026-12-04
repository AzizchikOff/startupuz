
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, pw TEXT, name TEXT, role TEXT, contact TEXT DEFAULT '', bio TEXT DEFAULT '', active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER REFERENCES users, expires INTEGER);
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, owner INTEGER REFERENCES users, draft TEXT, live TEXT, state TEXT, reason TEXT DEFAULT '', created INTEGER);
CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, owner INTEGER REFERENCES users, data BLOB);
CREATE TABLE IF NOT EXISTS favorites(uid INTEGER REFERENCES users, pid INTEGER REFERENCES projects, PRIMARY KEY(uid,pid));
CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY, pid INTEGER REFERENCES projects, investor INTEGER REFERENCES users, founder INTEGER REFERENCES users, message TEXT, state TEXT, created INTEGER, decided INTEGER, reason TEXT DEFAULT '', investor_contact TEXT, founder_contact TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS request_unique ON requests(pid, investor) WHERE state IN ('pending','accepted');
CREATE TABLE IF NOT EXISTS notices(id INTEGER PRIMARY KEY, uid INTEGER REFERENCES users, text TEXT, seen INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, uid INTEGER REFERENCES users, pid INTEGER REFERENCES projects, reason TEXT, closed INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, uid INTEGER REFERENCES users, action TEXT, target INTEGER, reason TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS investor_directory(uid INTEGER PRIMARY KEY REFERENCES users, sectors TEXT NOT NULL, stage TEXT NOT NULL, currency TEXT NOT NULL, min_amount INTEGER, max_amount INTEGER);
CREATE TABLE IF NOT EXISTS founder_invitations(request_id INTEGER PRIMARY KEY REFERENCES requests);
CREATE TABLE IF NOT EXISTS chat_messages(id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES requests, sender INTEGER NOT NULL REFERENCES users, body TEXT NOT NULL, created INTEGER NOT NULL, client_key TEXT, UNIQUE(request_id,sender,client_key));
CREATE INDEX IF NOT EXISTS chat_request_idx ON chat_messages(request_id,id);
CREATE TABLE IF NOT EXISTS chat_read(request_id INTEGER REFERENCES requests, uid INTEGER REFERENCES users, last_id INTEGER NOT NULL, PRIMARY KEY(request_id,uid));
CREATE TABLE IF NOT EXISTS app_meta(key TEXT PRIMARY KEY);
