import { storage } from './storage';

const API_URL = 'https://launchpad-app.vercel.app/api/generate';

export interface GenerateRequest {
  jobDescription: string;
  question: string;
  resumeText: string;
  companyName?: string;
  jobTitle?: string;
}

export interface GenerateResult {
  answer: string;
}

export async function generateAnswer(req: GenerateRequest): Promise<GenerateResult> {
  const { allowed, remaining } = await storage.canUseAI();
  if (!allowed) {
    throw new Error(`Daily limit reached (10/day). Resets tomorrow.`);
  }

  const userId = await storage.ensureUserId();

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': userId,
    },
    body: JSON.stringify(req),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || `Server error: ${response.status}`);
  }

  const data = await response.json();
  await storage.incrementAICount();

  return { answer: data.answer };
}
