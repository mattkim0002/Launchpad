import type { VercelRequest, VercelResponse } from '@vercel/node';

const DAILY_LIMIT = 10;

// In-memory rate limiting (resets on cold start — acceptable for MVP)
// For production, use a KV store like Upstash Redis
const dailyCounts = new Map<string, { count: number; date: string }>();

function today(): string {
  return new Date().toISOString().split('T')[0];
}

function checkRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const todayStr = today();
  const entry = dailyCounts.get(userId);

  if (!entry || entry.date !== todayStr) {
    dailyCounts.set(userId, { count: 0, date: todayStr });
    return { allowed: true, remaining: DAILY_LIMIT };
  }

  const remaining = DAILY_LIMIT - entry.count;
  return { allowed: remaining > 0, remaining };
}

function incrementCount(userId: string): void {
  const todayStr = today();
  const entry = dailyCounts.get(userId);
  if (entry && entry.date === todayStr) {
    entry.count++;
  } else {
    dailyCounts.set(userId, { count: 1, date: todayStr });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-User-Id');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const userId = (req.headers['x-user-id'] as string) || 'anonymous';
  const { allowed, remaining } = checkRateLimit(userId);

  if (!allowed) {
    return res.status(429).json({
      error: `Daily limit of ${DAILY_LIMIT} AI generations reached. Resets tomorrow.`,
    });
  }

  const { jobDescription, question, resumeText, companyName, jobTitle } = req.body || {};

  if (!question || !resumeText) {
    return res.status(400).json({ error: 'Missing required fields: question, resumeText' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are a professional job application assistant. Generate concise, authentic answers for job application questions.

Rules:
- Write in first person as the applicant
- Keep answers 2-4 sentences unless more detail is clearly needed
- Reference specific details from the resume and job description
- Match tone to context (startup = casual, enterprise = formal)
- NEVER fabricate experiences not in the resume
- NEVER use filler phrases like "I am passionate about..." or "I would be thrilled to..."
- Be specific: reference actual skills, projects, and experiences from the resume`,
          },
          {
            role: 'user',
            content: `COMPANY: ${companyName || 'Unknown'}
JOB TITLE: ${jobTitle || 'Unknown'}

JOB DESCRIPTION:
${(jobDescription || '').slice(0, 3000)}

MY RESUME:
${resumeText.slice(0, 3000)}

APPLICATION QUESTION:
"${question}"

Write a strong, specific answer based on my resume and this job description.`,
          },
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.error('OpenAI error:', errData);
      return res.status(502).json({ error: 'AI service error. Please try again.' });
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content?.trim() || '';

    if (!answer) {
      return res.status(502).json({ error: 'Empty response from AI. Please try again.' });
    }

    incrementCount(userId);

    return res.status(200).json({ answer, remaining: remaining - 1 });
  } catch (error) {
    console.error('Handler error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
