import { all, get, run } from '../db.js';
import { HttpError } from '../http.js';

function participant(conv, userId) {
  return conv.user_a === userId || conv.user_b === userId;
}

function conversationRow(id, userId) {
  const conv = get(
    `SELECT c.*, l.title AS listing_title, l.image_url AS listing_image, l.status AS listing_status
     FROM conversations c LEFT JOIN listings l ON l.id = c.listing_id
     WHERE c.id = ?`,
    id,
  );
  if (!conv) throw new HttpError(404, 'That conversation could not be found.');
  if (!participant(conv, userId)) throw new HttpError(403, 'This conversation is not yours.');
  const otherId = conv.user_a === userId ? conv.user_b : conv.user_a;
  const other = get('SELECT id, name, role, org_name, verified, district FROM users WHERE id = ?', otherId);
  return {
    id: conv.id,
    listingId: conv.listing_id,
    listingTitle: conv.listing_title,
    listingImage: conv.listing_image,
    listingStatus: conv.listing_status,
    other: other
      ? { id: other.id, name: other.name, role: other.role, orgName: other.org_name, verified: !!other.verified, district: other.district }
      : null,
    createdAt: conv.created_at,
  };
}

export function register(router) {
  router.get('/api/conversations', ({ user }) => {
    if (!user) throw new HttpError(401, 'Please log in to see your messages.');
    const rows = all(
      'SELECT id FROM conversations WHERE user_a = ? OR user_b = ? ORDER BY id DESC',
      user.id, user.id,
    );
    const items = rows.map((row) => {
      const conv = conversationRow(row.id, user.id);
      const last = get(
        'SELECT body, sender_id, created_at FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1',
        row.id,
      );
      return {
        ...conv,
        lastMessage: last ? { body: last.body, senderId: last.sender_id, createdAt: last.created_at } : null,
      };
    });
    return { items };
  });

  router.post('/api/conversations', ({ user, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to send a message.');
    const listingId = Number(body.listingId);
    const listing = get('SELECT * FROM listings WHERE id = ?', listingId);
    if (!listing) throw new HttpError(404, 'That listing could not be found.');

    let otherId = listing.owner_id;
    if (listing.owner_id === user.id) {
      // Owners can reach out to someone who asked for this kind of item.
      const to = Number(body.toUserId);
      if (!to || to === user.id || !get('SELECT id FROM users WHERE id = ?', to)) {
        throw new HttpError(400, 'This is your own listing — choose who to offer it to.');
      }
      otherId = to;
    }

    const a = Math.min(user.id, otherId);
    const b = Math.max(user.id, otherId);
    let conv = get('SELECT * FROM conversations WHERE listing_id = ? AND user_a = ? AND user_b = ?', listingId, a, b);
    if (!conv) {
      const result = run(
        'INSERT INTO conversations (listing_id, user_a, user_b) VALUES (?, ?, ?)',
        listingId, a, b,
      );
      conv = { id: Number(result.lastInsertRowid) };
    }

    const text = String(body.body || '').trim().slice(0, 2000);
    if (!text) throw new HttpError(400, 'Please write a short message.');
    run('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)', conv.id, user.id, text);

    return { conversation: conversationRow(conv.id, user.id) };
  });

  router.get('/api/conversations/:id', ({ user, params }) => {
    if (!user) throw new HttpError(401, 'Please log in to see your messages.');
    const conversation = conversationRow(Number(params.id), user.id);
    const messages = all(
      'SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC',
      conversation.id,
    ).map((m) => ({ id: m.id, senderId: m.sender_id, body: m.body, createdAt: m.created_at, mine: m.sender_id === user.id }));
    return { conversation, messages };
  });

  router.post('/api/conversations/:id/messages', ({ user, params, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to send a message.');
    const conversation = conversationRow(Number(params.id), user.id);
    const text = String(body.body || '').trim().slice(0, 2000);
    if (!text) throw new HttpError(400, 'Please write a short message.');
    run('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)', conversation.id, user.id, text);
    return { ok: true };
  });
}
