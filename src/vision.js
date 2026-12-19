import { HttpError } from './http.js';
import { CATEGORY_LIST } from './ai.js';

const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 45000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const CATEGORY_NAMES = Object.fromEntries(CATEGORY_LIST.map((c) => [c.slug, c.name]));
const CATEGORY_SLUGS = CATEGORY_LIST.map((c) => c.slug);
const CONDITIONS = ['new', 'good', 'fair', 'poor'];
const CONDITION_LABELS = { new: 'Like new', good: 'Good', fair: 'Fair', poor: 'Needs repair' };
const DIFFICULTIES = { easy: 'Easy', medium: 'Medium', advanced: 'Advanced' };

const ACTIONS = {
  repurpose: { type: 'repair', label: 'Keep or repurpose it' },
  list_free: { type: 'donate', label: 'List it for free for neighbors' },
  recycle: { type: 'recycle', label: 'Recycle it' },
};

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    itemDetected: { type: 'BOOLEAN', description: 'True when the photo clearly shows a physical item that can be reused, repaired or recycled. False for blank, unreadable or unrelated photos.' },
    itemName: { type: 'STRING', description: 'Short, specific item name without condition words, for example "Wooden dining chair".' },
    category: { type: 'STRING', enum: CATEGORY_SLUGS },
    condition: { type: 'STRING', enum: CONDITIONS, description: 'new = like new; good = light wear; fair = visible wear but usable; poor = damaged, needs repair or parts.' },
    conditionSummary: { type: 'STRING', description: 'One sentence describing the visible signs that justify the condition.' },
    confidence: { type: 'NUMBER', description: 'How certain the identification is, from 0.3 to 0.99.' },
    materials: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Up to four likely materials.' },
    secondLifeIdeas: {
      type: 'ARRAY',
      description: 'Exactly three distinct, practical ideas to repair, upcycle or repurpose this specific item.',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          description: { type: 'STRING', description: 'One or two sentences explaining what to do and how.' },
          difficulty: { type: 'STRING', enum: ['Easy', 'Medium', 'Advanced'] },
          time: { type: 'STRING', description: 'Realistic time such as "45 min" or "2 hours".' },
          tools: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Zero to four tools needed.' },
        },
        required: ['title', 'description', 'difficulty', 'time', 'tools'],
      },
    },
    wasteSavedKg: { type: 'NUMBER', description: 'Estimated kilograms of waste kept out of landfill if the item is reused instead of discarded.' },
    co2SavedKg: { type: 'NUMBER', description: 'Estimated kilograms of CO2 equivalent avoided by reusing or repairing instead of buying a new replacement.' },
    impactNote: { type: 'STRING', description: 'One short sentence explaining the environmental estimate.' },
    bestAction: { type: 'STRING', enum: Object.keys(ACTIONS), description: 'repurpose = keep and repair or repurpose it; list_free = list it for free for neighbors; recycle = recycle it responsibly.' },
    bestActionReason: { type: 'STRING', description: 'One or two sentences of practical, local advice.' },
    safetyNotes: { type: 'ARRAY', items: { type: 'STRING' }, description: 'One to three short safety cautions, or an empty list when there is nothing to warn about.' },
  },
  required: [
    'itemDetected', 'itemName', 'category', 'condition', 'conditionSummary', 'confidence', 'materials',
    'secondLifeIdeas', 'wasteSavedKg', 'co2SavedKg', 'impactNote', 'bestAction', 'bestActionReason', 'safetyNotes',
  ],
};

const env = (name) => (typeof process !== 'undefined' && process.env ? String(process.env[name] || '') : '').trim();
const currentModel = () => env('GEMINI_MODEL') || DEFAULT_MODEL;
const prettyModel = (id) => id.split(/[-_]+/).filter(Boolean).map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');

function buildPrompt(hint) {
  const note = hint ? `Optional note from the person who took the photo: "${hint}". Use it as context, but trust the photo if they conflict.` : 'No note was provided — rely on the photo alone.';
  return `You are the RE:SOURCE item scanner. You look at a photo of a used household or business item and help someone in Herat, Afghanistan decide how to give it a second life.

Analyse the photo carefully and return one JSON object that matches the schema.

${note}

Guidance:
- Identify the single main item the photo is about. If the photo does not clearly show a physical item (blank, extremely blurry, unreadable), set itemDetected to false and keep the other fields minimal.
- itemName: short and specific, such as "Wooden dining chair" or "Electric kettle". Do not put the condition in the name.
- condition: judge from visible wear, damage, stains, rust or missing parts. Use "new" for like new, "good" for light wear, "fair" for visible wear that still works, "poor" for damaged or incomplete items.
- conditionSummary: one sentence describing what you can see that supports the condition.
- materials: up to four likely materials.
- secondLifeIdeas: exactly three different, practical ways to repair, upcycle or repurpose this specific item. Make them doable in a home or small workshop in Afghanistan. Each idea needs a short title, a clear one or two sentence description, difficulty ("Easy", "Medium" or "Advanced"), a realistic time, and zero to four tools.
- wasteSavedKg: a realistic estimate of kilograms kept out of landfill if the item is reused instead of thrown away.
- co2SavedKg: a realistic estimate of kilograms of CO2e avoided by reusing or repairing it rather than buying a new replacement.
- bestAction: choose "repurpose" when it is worth keeping and repairing or repurposing; "list_free" when it is in good enough shape to list for free for neighbors (or easy for someone else to fix); "recycle" when it is broken or unsafe and should be recycled or disposed of responsibly.
- bestActionReason: one or two short sentences of practical, local advice.
- safetyNotes: one to three short safety cautions specific to this item (wiring, broken glass, mould, sharp edges, child safety). Leave the list empty if there is nothing to warn about.

Rules: base everything on what is visible and the optional note. Do not invent brands or details you cannot see. Never return negative numbers. Write in clear, simple English without markdown.`;
}

export function visionStatus() {
  const model = currentModel();
  return {
    configured: Boolean(env('GEMINI_API_KEY')),
    provider: 'Google Gemini',
    model,
    modelLabel: prettyModel(model),
  };
}

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

function hasValidSignature(mimeType, buffer) {
  if (mimeType === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

function parseImage(dataUrl) {
  const match = DATA_URL.exec(String(dataUrl || '').trim());
  if (!match) throw new HttpError(400, 'Please add a photo of the item first.');
  const mimeType = match[1].toLowerCase();
  const data = match[2];
  const buffer = Buffer.from(data, 'base64');
  if (buffer.length < 64) throw new HttpError(400, 'That image appears to be empty. Please try another photo.');
  if (buffer.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'That photo is too large. Please choose a smaller image.');
  if (!hasValidSignature(mimeType, buffer)) throw new HttpError(400, 'That file does not look like a valid photo. Please choose a JPG, PNG or WebP image.');
  return { mimeType, data };
}

const cleanText = (value, max = 300) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function cleanNumber(value, max = 100000) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(n, max) * 10) / 10;
}

function normalize(raw, engine) {
  if (raw.itemDetected === false) {
    throw new HttpError(422, 'We could not clearly see an item in that photo. Please try a closer, well-lit photo.');
  }

  const itemLabel = cleanText(raw.itemName, 90);
  if (!itemLabel) throw new HttpError(502, 'The AI could not name the item in this photo. Please try again with a clearer photo.');

  const ideas = (Array.isArray(raw.secondLifeIdeas) ? raw.secondLifeIdeas : [])
    .map((idea) => {
      const title = cleanText(idea?.title, 90);
      const desc = cleanText(idea?.description, 420);
      if (!title || !desc) return null;
      return {
        title,
        desc,
        difficulty: DIFFICULTIES[String(idea?.difficulty || '').toLowerCase()] || 'Easy',
        time: cleanText(idea?.time, 40) || 'Varies',
        tools: (Array.isArray(idea?.tools) ? idea.tools : []).map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 4),
      };
    })
    .filter(Boolean)
    .slice(0, 3);

  if (ideas.length < 3) throw new HttpError(502, 'The AI returned an incomplete analysis. Please try again.');

  const category = CATEGORY_SLUGS.includes(raw.category) ? raw.category : 'other';
  const condition = CONDITIONS.includes(raw.condition) ? raw.condition : 'good';
  const confidenceRaw = Number(raw.confidence);
  const confidence = Number.isFinite(confidenceRaw) ? Math.round(Math.max(0.3, Math.min(0.99, confidenceRaw)) * 100) / 100 : 0.7;
  const actionKey = ACTIONS[raw.bestAction] ? raw.bestAction : 'list_free';
  const action = ACTIONS[actionKey];
  const wasteKg = cleanNumber(raw.wasteSavedKg);
  const co2Kg = cleanNumber(raw.co2SavedKg);

  return {
    engine,
    itemLabel,
    category,
    categoryName: CATEGORY_NAMES[category] || 'Other',
    confidence,
    materials: (Array.isArray(raw.materials) ? raw.materials : []).map((m) => cleanText(m, 40)).filter(Boolean).slice(0, 4),
    condition,
    conditionLabel: CONDITION_LABELS[condition],
    conditionHint: cleanText(raw.conditionSummary, 280) || 'Condition estimated from the photo.',
    reuseIdeas: ideas,
    safety: (Array.isArray(raw.safetyNotes) ? raw.safetyNotes : []).map((s) => cleanText(s, 220)).filter(Boolean).slice(0, 3),
    nextAction: {
      type: action.type,
      label: action.label,
      detail: cleanText(raw.bestActionReason, 360) || 'Choose the option that fits your time and the item\'s condition.',
    },
    impact: {
      wasteKg,
      co2Kg,
      note: cleanText(raw.impactNote, 240) || 'Estimated from the item\'s likely weight and materials.',
    },
    estimate: {
      weightKg: wasteKg,
      co2Kg,
      assumptions: 'AI estimate based on what is visible in the photo and typical material weights — not a verified measurement.',
    },
    featuresSeen: {},
  };
}

export async function analyseImage({ image, hint = '' } = {}) {
  const apiKey = env('GEMINI_API_KEY');
  if (!apiKey) {
    throw new HttpError(503, 'The AI scanner is not connected yet. Add GEMINI_API_KEY to your environment variables and restart the app.');
  }

  const { mimeType, data } = parseImage(image);
  const model = currentModel();
  const baseUrl = (env('GEMINI_API_URL') || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const generationConfig = {
    temperature: 0.35,
    maxOutputTokens: 4096,
    responseMimeType: 'application/json',
    responseSchema: RESPONSE_SCHEMA,
  };
  if (/^gemini-2\.5-flash/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };

  const payload = {
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType, data } },
        { text: buildPrompt(cleanText(hint, 300)) },
      ],
    }],
    generationConfig,
  };

  const timeoutMs = Number(env('GEMINI_TIMEOUT_MS')) || REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw new HttpError(504, 'The AI service took too long to answer. Please try again.');
    throw new HttpError(502, 'We could not reach the AI service. Check the internet connection and try again.');
  } finally {
    clearTimeout(timeout);
  }

  let body = null;
  try { body = await res.json(); } catch { /* handled below */ }

  if (!res.ok) {
    const detail = String(body?.error?.message || '').slice(0, 240);
    console.error(`[vision] Gemini ${res.status}: ${detail}`);
    if (res.status === 429) throw new HttpError(429, 'The AI service is busy right now. Please wait a minute and try again.');
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /api key not valid/i.test(detail))) {
      throw new HttpError(503, 'The AI service rejected the API key. Check GEMINI_API_KEY and try again.');
    }
    if (res.status === 404) throw new HttpError(503, 'The AI model set in GEMINI_MODEL is not available. Check the model name and try again.');
    throw new HttpError(502, 'The AI service could not analyze this photo right now. Please try again in a moment.');
  }

  const candidate = body?.candidates?.[0];
  const text = (candidate?.content?.parts || [])
    .filter((part) => !part.thought)
    .map((part) => part.text || '')
    .join('')
    .trim();

  if (!text) {
    if (candidate?.finishReason === 'SAFETY' || candidate?.finishReason === 'RECITATION' || body?.promptFeedback?.blockReason) {
      throw new HttpError(422, 'The AI could not analyze this photo. Please try a different, clearer photo of the item.');
    }
    throw new HttpError(502, 'The AI service returned an empty answer. Please try again.');
  }

  let raw = null;
  try {
    raw = JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    console.error('[vision] Could not parse model output:', text.slice(0, 200));
  }
  if (!raw || typeof raw !== 'object') throw new HttpError(502, 'The AI returned an unexpected answer. Please try again.');

  return normalize(raw, prettyModel(model));
}
