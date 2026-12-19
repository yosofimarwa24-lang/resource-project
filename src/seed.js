import { all, get, run } from './db.js';
import { hashPassword } from './auth.js';

const DEMO_PASSWORD = 'resource123';

const CATEGORIES = [
  ['furniture', 'Furniture & woodwork', 'furniture', 'Tables, chairs, shelves, doors and timber.'],
  ['textiles', 'Clothing & textiles', 'textiles', 'Clothes, fabric, blankets, curtains and shoes.'],
  ['electronics', 'Electronics', 'electronics', 'Phones, computers, screens, cables and parts.'],
  ['appliances', 'Appliances', 'appliances', 'Fridges, washing machines, heaters and small appliances.'],
  ['kitchenware', 'Kitchen & household', 'kitchenware', 'Pots, pans, plates, cutlery and utensils.'],
  ['glass-ceramics', 'Glass & ceramics', 'glass', 'Jars, bottles, tableware, tiles and mirrors.'],
  ['books-paper', 'Books & paper', 'paper', 'Books, school material, cardboard and paper.'],
  ['metal', 'Metal', 'metal', 'Scrap steel, aluminium, copper, pipes and tools.'],
  ['bicycles', 'Bicycles & transport', 'bicycle', 'Bicycles, wheels, carts and spare parts.'],
  ['toys', 'Toys & children', 'toy', 'Toys, strollers, games and children’s equipment.'],
  ['shoes-bags', 'Shoes & bags', 'shoe', 'Footwear, bags, belts and leather goods.'],
  ['construction', 'Building materials', 'brick', 'Bricks, tiles, timber, pipe and leftover material.'],
  ['packaging', 'Packaging', 'box', 'Cartons, crates, pallets and plastic film.'],
  ['garden', 'Garden & outdoor', 'leaf', 'Tools, planters, hoses and outdoor equipment.'],
  ['other', 'Other', 'other', 'Anything that does not fit the categories above.'],
];

const USERS = [
  {
    key: 'zahra', name: 'Zahra Ahmadi', email: 'zahra@example.com', role: 'individual',
    city: 'Herat', district: 'District 4',
    about: 'Mother of three, clearing out the house a little at a time and happy to pass things on.',
  },
  {
    key: 'ahmad', name: 'Ahmad Reshad', email: 'ahmad@example.com', role: 'individual',
    city: 'Herat', district: 'District 7',
    about: 'Student and part-time repair helper. I fix what I can before letting anything go.',
  },
  {
    key: 'najib', name: 'Najibullah Karimi', email: 'wood@example.com', role: 'business',
    orgName: 'Herat Wood Workshop', city: 'Herat', district: 'District 2',
    about: 'Family carpentry workshop since 1998. We reuse timber offcuts for small furniture.',
  },
  {
    key: 'fatima', name: 'Fatima Noori', email: 'textiles@example.com', role: 'business',
    orgName: 'Noor Textiles', city: 'Herat', district: 'District 5',
    about: 'Tailoring and fabric shop. Surplus rolls and offcuts are offered to students and neighbours.',
  },
  {
    key: 'aid', name: 'Herat Community Aid', email: 'aid@example.com', role: 'organization',
    orgName: 'Herat Community Aid', city: 'Herat', district: 'District 3', verified: 1,
    about: 'Local NGO distributing household goods, school material and winter supplies to families in Herat province.',
  },
  {
    key: 'maryam', name: 'Maryam Sultani', email: 'maryam@example.com', role: 'individual',
    city: 'Herat', district: 'Injil',
    about: 'Runs a small home sewing business in Injil and teaches two apprentices.',
  },
  {
    key: 'emran', name: 'Emran Electronics Repair', email: 'electronics@example.com', role: 'business',
    orgName: 'Emran Electronics Repair', city: 'Herat', district: 'District 6',
    about: 'Repair shop for phones, laptops and small appliances. We take working parts from dead devices.',
  },
  {
    key: 'green', name: 'Green Herat Recyclers', email: 'green@example.com', role: 'business',
    orgName: 'Green Herat Recyclers', city: 'Herat', district: 'District 9', verified: 1,
    about: 'Collection and sorting point for metal, glass, cardboard and plastic in Herat city.',
  },
  {
    key: 'admin', name: 'RE:SOURCE Admin', email: 'admin@example.com', role: 'admin',
    city: 'Herat', district: 'District 1', verified: 1,
    about: 'Platform moderation and verification team.',
  },
];

const LISTINGS = [
  {
    owner: 'najib', title: 'Oak dining table, one leg needs re-gluing', category: 'furniture',
    type: 'repair', condition: 'fair', days: 2,
    description: 'Solid oak top, 160 × 90 cm. One leg joint has come loose after the move. The top is in very good shape and only needs a light sand and oil.',
    ai: { label: 'Wooden furniture', confidence: 0.91, summary: 'Solid timber table with a repairable joint. High reuse value.' },
  },
  {
    owner: 'najib', title: 'Pine offcuts from window frames', category: 'furniture',
    type: 'donation', condition: 'good', days: 5,
    description: 'About 40 pieces between 30 and 90 cm long, clean and dry. Good for shelves, toy boxes or small repairs. Collection from the workshop in District 2.',
    ai: { label: 'Wooden furniture', confidence: 0.72, summary: 'Clean timber offcuts, best routed to a workshop or maker.' },
  },
  {
    owner: 'najib', title: 'Wooden chairs, set of four', category: 'furniture',
    type: 'sale', condition: 'good', price: 3200, days: 9,
    description: 'Four matching chairs with solid frames. Two seats have small stains that come out with a cover. Sold as a set only.',
    ai: { label: 'Wooden furniture', confidence: 0.88, summary: 'Matching chair set in good structural condition.' },
  },
  {
    owner: 'fatima', title: 'Cotton fabric rolls, about 12 metres', category: 'textiles',
    type: 'donation', condition: 'good', days: 1,
    description: 'End-of-roll cotton in mixed plain colours. Enough for aprons, bags or children’s clothes. Ideal for a tailoring class.',
    ai: { label: 'Clothing & fabric', confidence: 0.83, summary: 'Clean cotton yardage suitable for small sewing projects.' },
  },
  {
    owner: 'fatima', title: 'Children’s winter coats, sizes 4–8', category: 'textiles',
    type: 'donation', condition: 'good', days: 4,
    description: 'Eleven coats, washed and checked. A few missing buttons. Best for a school or family with several children.',
    ai: { label: 'Clothing & fabric', confidence: 0.79, summary: 'Wearable winter clothing, high demand in the cold season.' },
  },
  {
    owner: 'fatima', title: 'Sewing machine, serviced and working', category: 'appliances',
    type: 'sale', condition: 'good', price: 4500, days: 12,
    description: 'Straight-stitch machine, recently serviced with a new belt. Comes with two bobbins and a set of needles. Ideal for a home tailoring business.',
    ai: { label: 'Small appliance', confidence: 0.86, summary: 'Working mechanical sewing machine, good resale value.' },
  },
  {
    owner: 'zahra', title: 'Two-seat sofa, faded fabric', category: 'furniture',
    type: 'exchange', condition: 'fair', days: 3,
    description: 'Frame and cushions are solid, fabric is faded from the window. Open to exchanging for a small table or shelving unit.',
    ai: { label: 'Upholstered seating', confidence: 0.84, summary: 'Sound frame with worn upholstery — recover instead of replacing.' },
  },
  {
    owner: 'zahra', title: 'Kitchen pots and pans, mixed set', category: 'kitchenware',
    type: 'donation', condition: 'fair', days: 6,
    description: 'Six pots and two frying pans. One pan has a scratched coating so I am keeping that one. The rest are clean and usable.',
    ai: { label: 'Kitchenware', confidence: 0.81, summary: 'Usable cookware set; discard the damaged non-stick pan.' },
  },
  {
    owner: 'zahra', title: 'Glass jars with lids, 20 pieces', category: 'glass-ceramics',
    type: 'donation', condition: 'new', days: 8,
    description: 'Washed jam and pickle jars with matching lids. Perfect for dry storage of rice, beans, tea or spices.',
    ai: { label: 'Glass or ceramics', confidence: 0.9, summary: 'Clean food-grade glass jars with lids.' },
  },
  {
    owner: 'zahra', title: 'Baby stroller, folds flat', category: 'toys',
    type: 'donation', condition: 'good', days: 14,
    description: 'Used for one year, all wheels turn freely. Small tear on the basket underneath. Free to a family who needs it.',
    ai: { label: 'Toys & children’s items', confidence: 0.77, summary: 'Functional stroller with minor cosmetic damage.' },
  },
  {
    owner: 'ahmad', title: 'Laptop, needs a new battery', category: 'electronics',
    type: 'repair', condition: 'fair', days: 2,
    description: 'Works only while plugged in. 8 GB memory, 256 GB drive, screen is clean. A replacement battery costs less than a new machine.',
    ai: { label: 'Computer or laptop', confidence: 0.89, summary: 'Working laptop with a failing battery — cheap repair, good reuse case.' },
  },
  {
    owner: 'ahmad', title: 'Old smartphone, cracked screen', category: 'electronics',
    type: 'sale', condition: 'poor', price: 1800, days: 10,
    description: 'Everything works except the touch on the top edge. Good for parts or a screen replacement by a repair shop.',
    ai: { label: 'Phone or small device', confidence: 0.85, summary: 'Partially working device, best routed to a repair shop.' },
  },
  {
    owner: 'ahmad', title: 'School textbooks, grades 7–9', category: 'books-paper',
    type: 'donation', condition: 'good', days: 7,
    description: 'Complete set of maths, physics and Dari textbooks. No writing inside. Free to a student or school library.',
    ai: { label: 'Books & paper', confidence: 0.8, summary: 'Complete textbook set, strong demand from students.' },
  },
  {
    owner: 'aid', title: 'School desks, 12 units', category: 'furniture',
    type: 'donation', condition: 'good', days: 3,
    description: 'Metal-frame desks with wooden tops, from a classroom that was re-equipped. Two need a new top. Collection by arrangement.',
    ai: { label: 'Wooden furniture', confidence: 0.76, summary: 'Bulk desk donation suitable for a school or training centre.' },
  },
  {
    owner: 'aid', title: 'Children’s books, about 200 titles', category: 'books-paper',
    type: 'donation', condition: 'good', days: 11,
    description: 'Picture books and early readers in Dari and English. Sorted into boxes. Ideal for a reading corner in a clinic or school.',
    ai: { label: 'Books & paper', confidence: 0.82, summary: 'Large children’s book collection for a community library.' },
  },
  {
    owner: 'maryam', title: 'Bicycle, needs new tyres', category: 'bicycles',
    type: 'repair', condition: 'fair', days: 4,
    description: 'Frame and gears are fine, both tyres are perished from sitting outside. A pair of tyres is about 600 AFN at the market.',
    ai: { label: 'Bicycle or transport item', confidence: 0.87, summary: 'Sound bicycle needing cheap consumable parts.' },
  },
  {
    owner: 'maryam', title: 'Seedling trays and small pots', category: 'packaging',
    type: 'donation', condition: 'good', days: 13,
    description: 'Around 60 plastic trays from last season’s seedlings, washed. Good for anyone starting a kitchen garden.',
    ai: { label: 'Packaging & cartons', confidence: 0.7, summary: 'Reusable plastic trays for plant propagation.' },
  },
  {
    owner: 'emran', title: 'Computer monitors, 6 working units', category: 'electronics',
    type: 'sale', condition: 'good', price: 1500, days: 5,
    description: '19-inch monitors, all tested and working with cables. Sold individually or as a set for an office or internet café.',
    ai: { label: 'Computer or laptop', confidence: 0.84, summary: 'Tested working monitors, good bulk resale item.' },
  },
  {
    owner: 'emran', title: 'Copper wire offcuts, 3 kg', category: 'metal',
    type: 'sale', condition: 'good', price: 900, days: 8,
    description: 'Stripped copper offcuts collected from repairs. Clean and dry, weighed at the shop.',
    ai: { label: 'Metal items', confidence: 0.79, summary: 'Clean copper scrap with a stable local price.' },
  },
  {
    owner: 'green', title: 'Crushed glass for construction', category: 'glass-ceramics',
    type: 'sale', condition: 'good', price: 600, days: 6,
    description: 'Washed and crushed mixed glass, sold by the sack. Used as aggregate in paths and decorative concrete.',
    ai: { label: 'Glass or ceramics', confidence: 0.73, summary: 'Processed glass aggregate for building work.' },
  },
  {
    owner: 'green', title: 'Cardboard bales, dry and sorted', category: 'packaging',
    type: 'sale', condition: 'good', price: 300, days: 16,
    description: 'Dry corrugated cardboard, baled and stored under cover. Collection from our yard in District 9.',
    ai: { label: 'Packaging & cartons', confidence: 0.81, summary: 'Dry sorted cardboard with full recycling value.' },
  },
  {
    owner: 'green', title: 'Steel scrap, about 40 kg', category: 'metal',
    type: 'sale', condition: 'fair', price: 2200, days: 20,
    description: 'Mixed steel offcuts and old pipe. Some surface rust, no painted or coated pieces. Weighed on site.',
    ai: { label: 'Metal items', confidence: 0.86, summary: 'Mixed steel scrap suitable for a local fabricator.' },
  },
];

const REQUESTS = [
  {
    owner: 'aid', title: 'Winter blankets for 40 families', category: 'textiles', urgency: 'high', days: 2,
    description: 'Our distribution list for Injil and Guzara has 40 families without adequate bedding this winter. Clean blankets and quilts of any size are welcome.',
  },
  {
    owner: 'aid', title: 'Classroom chairs for a girls’ school', category: 'furniture', urgency: 'high', days: 4,
    description: 'We are reopening a classroom in District 5 and need 20 chairs or benches. We can arrange transport.',
  },
  {
    owner: 'maryam', title: 'Looking for a working sewing machine', category: 'appliances', urgency: 'normal', days: 3,
    description: 'I teach two apprentices at home and we share one machine. A second working machine would let us take on more orders.',
  },
  {
    owner: 'ahmad', title: 'Study desk for two children', category: 'furniture', urgency: 'normal', days: 6,
    description: 'Anything sturdy enough for two children to share, even if it needs sanding. I can collect within Herat city.',
  },
  {
    owner: 'zahra', title: 'Plates and cups for a new household', category: 'kitchenware', urgency: 'low', days: 9,
    description: 'Helping a neighbour set up a home after moving. A set of plates, bowls and cups would help a lot.',
  },
  {
    owner: 'emran', title: 'Old laptops wanted for spare parts', category: 'electronics', urgency: 'low', days: 12,
    description: 'We repair laptops and often need screens, keyboards and chargers from dead machines. Anything is useful, even water-damaged.',
  },
  {
    owner: 'fatima', title: 'Fabric offcuts for a tailoring class', category: 'textiles', urgency: 'normal', days: 5,
    description: 'Our class of eight students needs practice fabric every week. Offcuts and old curtains are perfect.',
  },
];

const POSTS = [
  {
    owner: 'aid', kind: 'story', days: 3,
    title: 'Twelve broken desks became a library corner',
    body: 'We collected twelve desks that a school had replaced. Two needed new tops, the rest only needed tightening. With two volunteers and one afternoon they are now a reading corner used by about sixty children every week.',
  },
  {
    owner: 'najib', kind: 'initiative', days: 8,
    title: 'Repair afternoon every Thursday in District 2',
    body: 'Our workshop opens its doors on Thursday afternoons. Bring a broken chair, a door, or a small table and we will help you fix it. Bring your own screws if you can, we supply the tools and the tea.',
  },
  {
    owner: 'fatima', kind: 'story', days: 14,
    title: '120 kg of textile waste diverted this month',
    body: 'Between our shop and three tailoring classes we kept about 120 kg of fabric out of the waste stream. Most of it became practice material, bags and cleaning cloths. The rest went to a paper recycler.',
  },
  {
    owner: 'maryam', kind: 'story', days: 21,
    title: 'A twenty-year-old bicycle, back on the road',
    body: 'The tyres were finished and the chain was rusted solid. Two new tyres, a chain and an hour of cleaning later it rides well. My daughter uses it to get to school and we saved about 6,000 AFN against a new one.',
  },
];

function addDays(days) {
  return `datetime('now', '-${days} days')`;
}

export function seed() {
  for (const [slug, name, icon, blurb] of CATEGORIES) {
    run('INSERT OR IGNORE INTO categories (slug, name, icon, blurb) VALUES (?, ?, ?, ?)', slug, name, icon, blurb);
  }

  const catId = (slug) => get('SELECT id FROM categories WHERE slug = ?', slug)?.id ?? null;
  const ids = {};
  const pw = hashPassword(DEMO_PASSWORD);

  for (const u of USERS) {
    const result = run(
      `INSERT INTO users (name, email, password_hash, role, org_name, about, city, district, verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-60 days'))`,
      u.name, u.email, pw, u.role, u.orgName ?? null, u.about ?? null,
      u.city ?? 'Herat', u.district ?? null, u.verified ?? 0,
    );
    ids[u.key] = Number(result.lastInsertRowid);
  }

  const listingIds = [];
  for (const l of LISTINGS) {
    const result = run(
      `INSERT INTO listings
        (owner_id, title, description, category_id, condition, listing_type, price, city, district,
         image_url, status, views, ai_label, ai_confidence, ai_summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ${addDays(l.days)})`,
      ids[l.owner],
      l.title,
      l.description,
      catId(l.category),
      l.condition,
      l.type,
      l.price ?? null,
      'Herat',
      USERS.find((u) => u.key === l.owner)?.district ?? 'District 4',
      null,
      12 + Math.floor(Math.random() * 90),
      l.ai?.label ?? null,
      l.ai?.confidence ?? null,
      l.ai?.summary ?? null,
    );
    const id = Number(result.lastInsertRowid);
    listingIds.push(id);
    if (l.ai) {
      run(
        `INSERT INTO ai_analyses
          (listing_id, user_id, item_label, category_slug, confidence, materials, condition_hint,
           reuse_ideas, safety, next_action, weight_kg, co2_kg, engine, features, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'resource-heuristics-v1', '{}', ${addDays(l.days)})`,
        id, ids[l.owner], l.ai.label, l.category, l.ai.confidence,
        JSON.stringify([]), null, JSON.stringify([]), JSON.stringify([]), null, null, null,
      );
    }
  }

  for (const r of REQUESTS) {
    run(
      `INSERT INTO requests (requester_id, title, description, category_id, urgency, city, district, created_at)
       VALUES (?, ?, ?, ?, ?, 'Herat', ?, ${addDays(r.days)})`,
      ids[r.owner], r.title, r.description, catId(r.category), r.urgency,
      USERS.find((u) => u.key === r.owner)?.district ?? 'District 3',
    );
  }

  for (const p of POSTS) {
    run(
      `INSERT INTO community_posts (author_id, title, body, kind, created_at)
       VALUES (?, ?, ?, ?, ${addDays(p.days)})`,
      ids[p.owner], p.title, p.body, p.kind,
    );
  }

  const IMPACT = [
    { listing: 0, owner: 'najib', kind: 'reuse', kg: 22, co2: 52.8, note: 'Oak table repaired and returned to use', days: 1 },
    { listing: 3, owner: 'fatima', kind: 'donation', kg: 3.2, co2: 48.6, note: 'Cotton rolls donated to a tailoring class', days: 2 },
    { listing: 4, owner: 'fatima', kind: 'donation', kg: 8.4, co2: 82.3, note: 'Eleven winter coats distributed', days: 3 },
    { listing: 7, owner: 'zahra', kind: 'donation', kg: 4.1, co2: 34.9, note: 'Cookware set given to a new household', days: 4 },
    { listing: 13, owner: 'aid', kind: 'donation', kg: 96, co2: 230.4, note: 'School desks delivered to a classroom', days: 6 },
    { listing: 15, owner: 'maryam', kind: 'reuse', kg: 14, co2: 46.2, note: 'Bicycle repaired with new tyres', days: 8 },
    { listing: 9, owner: 'zahra', kind: 'donation', kg: 6.5, co2: 20.8, note: 'Stroller passed to a family in District 4', days: 11 },
    { listing: 11, owner: 'ahmad', kind: 'reuse', kg: 1.8, co2: 50.4, note: 'Phone screen replaced, device back in use', days: 13 },
    { listing: 20, owner: 'green', kind: 'recycle', kg: 240, co2: 384, note: 'Cardboard bales sent for recycling', days: 16 },
    { listing: 21, owner: 'green', kind: 'recycle', kg: 40, co2: 76, note: 'Steel scrap sold to a fabricator', days: 19 },
    { listing: 2, owner: 'najib', kind: 'sale', kg: 18, co2: 43.2, note: 'Chair set sold and reused', days: 22 },
    { listing: 14, owner: 'aid', kind: 'donation', kg: 46, co2: 50.6, note: 'Children’s books opened a reading corner', days: 26 },
    { listing: 18, owner: 'emran', kind: 'sale', kg: 12, co2: 336, note: 'Six monitors sold to a training centre', days: 31 },
    { listing: 1, owner: 'najib', kind: 'donation', kg: 15, co2: 36, note: 'Timber offcuts collected by a maker', days: 38 },
    { listing: 16, owner: 'maryam', kind: 'donation', kg: 2, co2: 3.2, note: 'Seedling trays reused for a kitchen garden', days: 44 },
  ];

  for (const e of IMPACT) {
    run(
      `INSERT INTO impact_events (listing_id, user_id, kind, weight_kg, co2_kg, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ${addDays(e.days)})`,
      listingIds[e.listing] ?? null, ids[e.owner], e.kind, e.kg, e.co2, e.note,
    );
  }

  run(
    'INSERT INTO favorites (user_id, listing_id) VALUES (?, ?), (?, ?)',
    ids.zahra, listingIds[0], ids.zahra, listingIds[3],
  );

  const conv = run(
    `INSERT INTO conversations (listing_id, user_a, user_b, created_at)
     VALUES (?, ?, ?, ${addDays(2)})`,
    listingIds[6], Math.min(ids.zahra, ids.ahmad), Math.max(ids.zahra, ids.ahmad),
  );
  const convId = Number(conv.lastInsertRowid);
  run(
    `INSERT INTO messages (conversation_id, sender_id, body, created_at) VALUES
       (?, ?, ?, ${addDays(2)}),
       (?, ?, ?, ${addDays(2)}),
       (?, ?, ?, ${addDays(1)})`,
    convId, ids.ahmad, 'Salam — is the sofa still available? I have a small wooden table I could swap.',
    convId, ids.zahra, 'Salam Ahmad, yes it is still here. Send me a photo of the table and we can compare.',
    convId, ids.ahmad, 'I will take one this evening and send it here.',
  );

  return { users: USERS.length, listings: LISTINGS.length, requests: REQUESTS.length };
}

export function seedIfEmpty() {
  const existing = get('SELECT COUNT(*) AS n FROM users').n;
  if (existing > 0) return false;
  seed();
  return true;
}
