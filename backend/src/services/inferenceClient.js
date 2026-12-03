import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { config } from '../config/env.js';
import { CATEGORY_NAMES } from '../constants/categories.js';
import { HttpError } from '../middleware/error.js';

const inferenceResponseSchema = z.object({
  predictedClass: z.enum(CATEGORY_NAMES),
  confidence: z.number().min(0).max(100),
  scores: z.array(z.object({ label: z.string().max(80), value: z.number().min(0).max(100) })).max(12).default([]),
  modelVersion: z.string().max(80).optional()
});

function resolvePredictEndpoint(rawUrl) {
  const parsed = new URL(rawUrl);
  if (!parsed.pathname || parsed.pathname === '/') {
    parsed.pathname = '/predict';
  }
  return parsed.toString();
}

export function resolveHealthEndpoint(rawUrl) {
  const parsed = new URL(rawUrl);
  parsed.pathname = '/health';
  return parsed.toString();
}

/**
 * Forward an uploaded image to the configured Python AI inference service.
 * Never fabricates or mocks predictions when the model or service is unavailable.
 */
export async function runModelInference(file) {
  if (!config.inferenceUrl) {
    throw new HttpError(
      503,
      'AI inference service is not configured. Set INFERENCE_URL in backend/.env and start the Python AI service with trained model weights.',
      'AI_NOT_CONFIGURED'
    );
  }

  let endpoint;
  try {
    endpoint = resolvePredictEndpoint(config.inferenceUrl);
  } catch {
    throw new HttpError(500, 'INFERENCE_URL is not a valid URL.', 'AI_BAD_URL');
  }

  const form = new FormData();
  const bytes = await readFile(file.path);
  form.append('image', new Blob([bytes], { type: file.mimetype }), file.filename);

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(30_000)
    });
  } catch {
    throw new HttpError(
      503,
      'Cannot reach the AI inference service. Ensure the Python FastAPI service is running.',
      'AI_UNREACHABLE'
    );
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = payload?.detail || payload?.error || `AI service returned HTTP ${res.status}.`;
    throw new HttpError(res.status === 503 ? 503 : 502, detail, payload?.code || 'AI_MODEL_UNAVAILABLE');
  }

  const parsed = inferenceResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(502, 'AI service returned an invalid prediction schema.', 'AI_INVALID_RESPONSE');
  }

  return parsed.data;
}

export async function checkInferenceServiceHealth() {
  if (!config.inferenceUrl) {
    return { configured: false, reachable: false, modelLoaded: false, reason: 'INFERENCE_URL is empty' };
  }
  try {
    const healthUrl = resolveHealthEndpoint(config.inferenceUrl);
    const res = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
    const data = await res.json().catch(() => ({}));
    return {
      configured: true,
      reachable: res.ok,
      modelLoaded: Boolean(data?.modelLoaded),
      modelVersion: data?.modelVersion || null,
      reason: data?.reason || null
    };
  } catch {
    return { configured: true, reachable: false, modelLoaded: false, reason: 'AI service unreachable' };
  }
}
