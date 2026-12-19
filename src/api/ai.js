import { run } from '../db.js';
import { secondLife, CATEGORY_LIST } from '../ai.js';
import { analyseImage, visionStatus } from '../vision.js';
import { HttpError } from '../http.js';

export function register(router) {
  router.get('/api/ai/status', () => visionStatus());

  router.post('/api/ai/analyse', async ({ user, body }) => {
    const image = typeof body.image === 'string' ? body.image : '';
    const hint = String(body.hint || '').trim().slice(0, 300);

    if (!image) throw new HttpError(400, 'Please add a photo of the item first.');

    const result = await analyseImage({ image, hint });

    run(
      `INSERT INTO ai_analyses
        (user_id, item_label, category_slug, confidence, materials, condition_hint,
         reuse_ideas, safety, next_action, weight_kg, co2_kg, engine, features)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      user?.id ?? null,
      result.itemLabel,
      result.category,
      result.confidence,
      JSON.stringify(result.materials),
      result.conditionHint,
      JSON.stringify(result.reuseIdeas),
      JSON.stringify(result.safety),
      JSON.stringify(result.nextAction),
      result.estimate.weightKg,
      result.estimate.co2Kg,
      result.engine,
      JSON.stringify(result.featuresSeen),
    );

    return { analysis: result, categories: CATEGORY_LIST };
  });

  router.post('/api/ai/second-life', ({ body }) => {
    const prompt = String(body.prompt || '').trim().slice(0, 400);
    if (prompt.length < 3) throw new HttpError(400, 'Describe the item you want to reinvent.');
    return { result: secondLife({ prompt, condition: body.condition || 'good' }) };
  });
}
