import { all, get, run } from '../db.js';
import { HttpError } from '../http.js';

export function register(router) {
  router.get('/api/community', () => {
    const items = all(
      `SELECT p.*, u.name AS author_name, u.role AS author_role, u.org_name AS author_org,
              u.verified AS author_verified
       FROM community_posts p LEFT JOIN users u ON u.id = p.author_id
       ORDER BY p.id DESC LIMIT 30`,
    ).map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      kind: p.kind,
      createdAt: p.created_at,
      author: {
        id: p.author_id,
        name: p.author_name || 'RE:SOURCE community',
        role: p.author_role,
        orgName: p.author_org,
        verified: !!p.author_verified,
      },
    }));
    return { items };
  });

  router.post('/api/community', ({ user, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to share a story.');
    const title = String(body.title || '').trim().slice(0, 140);
    const text = String(body.body || '').trim().slice(0, 2000);
    if (title.length < 4) throw new HttpError(400, 'Please add a short title.');
    if (text.length < 10) throw new HttpError(400, 'Please write a little more about it.');
    const kind = ['story', 'initiative', 'request'].includes(body.kind) ? body.kind : 'story';
    const result = run(
      'INSERT INTO community_posts (author_id, title, body, kind) VALUES (?, ?, ?, ?)',
      user.id, title, text, kind,
    );
    return { ok: true, id: Number(result.lastInsertRowid) };
  });

  router.post('/api/contact', ({ body }) => {
    const name = String(body.name || '').trim().slice(0, 80);
    const email = String(body.email || '').trim().slice(0, 160);
    const message = String(body.body || '').trim().slice(0, 2000);
    if (name.length < 2) throw new HttpError(400, 'Please add your name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) throw new HttpError(400, 'Please add a valid email address.');
    if (message.length < 10) throw new HttpError(400, 'Please write a short message.');
    run(
      'INSERT INTO contact_messages (name, email, topic, body) VALUES (?, ?, ?, ?)',
      name, email, String(body.topic || 'general').slice(0, 40), message,
    );
    return { ok: true };
  });

  router.post('/api/reports', ({ user, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to report a problem.');
    const reason = String(body.reason || '').trim().slice(0, 1000);
    if (reason.length < 5) throw new HttpError(400, 'Please describe the problem.');
    run(
      'INSERT INTO reports (reporter_id, target_type, target_id, reason) VALUES (?, ?, ?, ?)',
      user.id,
      ['listing', 'user', 'message', 'other'].includes(body.targetType) ? body.targetType : 'other',
      Number(body.targetId) || null,
      reason,
    );
    return { ok: true };
  });
}
