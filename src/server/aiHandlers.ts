import { GoogleGenAI, Type } from '@google/genai';

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ExplainRequestBody {
  headline?: unknown;
  sourceName?: unknown;
  summary?: unknown;
  url?: unknown;
  level?: unknown;
  question?: unknown;
}

export interface DeepDiveRequestBody {
  topic?: unknown;
  level?: unknown;
}

export interface ApiJsonResponse {
  status: number;
  body: Record<string, unknown>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Gemini API request failed');
  let parsedCode: number | undefined;
  let parsedMessage: string | undefined;

  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
        code?: number;
        message?: string;
      };
      parsedCode = parsed.error?.code ?? parsed.code;
      parsedMessage = parsed.error?.message ?? parsed.message;
    } catch {
      // Fall back to raw message inspection
    }
  }

  const message = (parsedMessage || raw).trim();
  const lower = message.toLowerCase();

  if (parsedCode === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'AI model is temporarily busy due to high demand. Please try again in a few seconds.',
    };
  }
  if (parsedCode === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please try again shortly or check your API key tier.',
    };
  }
  if (parsedCode === 400 || lower.includes('api_key_invalid') || lower.includes('invalid argument')) {
    return {
      status: 400,
      message: 'Gemini API rejected the request or API key. Verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (parsedCode === 403 || lower.includes('permission_denied')) {
    return {
      status: 403,
      message: 'Gemini API key lacks permission for this model. Verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  return { status: 502, message };
}

function isRetryableGeminiError(status: number, message: string): boolean {
  if (status === 503 || status === 429) return true;
  const lower = message.toLowerCase();
  return (
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed') ||
    lower.includes('temporarily')
  );
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const { status, message } = extractGeminiError(err);
      if (attempt < maxRetries && isRetryableGeminiError(status, message)) {
        await sleep(350 * Math.pow(2, attempt));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function parseGeminiJson(rawText: string | undefined): Record<string, unknown> {
  const cleaned = (rawText || '{}')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as Record<string, unknown>;
}

export async function handleExplainRequest(rawBody: ExplainRequestBody): Promise<ApiJsonResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error:
          'GEMINI_API_KEY is not configured in environment secrets. Showing grounded source breakdown instead.',
      },
    };
  }

  const { headline, sourceName, summary, url, level, question } = rawBody ?? {};
  if (typeof headline !== 'string' || headline.trim().length < 3) {
    return { status: 400, body: { error: 'Invalid story headline.' } };
  }

  const safeLevel =
    level === 'Simple' || level === 'Technical' || level === 'Advanced' ? level : 'Technical';

  const safeQuestion = typeof question === 'string' && question.trim().length > 0 ? question : null;

  const prompt = safeQuestion
    ? `Answer this reader question clearly and concisely using only verifiable technical concepts grounded in the story below. Do not invent benchmarks, dates, or quotes.\nStory: ${headline}\nSource: ${typeof sourceName === 'string' ? sourceName : 'Unknown'}\nExcerpt: ${typeof summary === 'string' ? summary : ''}\nURL: ${typeof url === 'string' ? url : ''}\nReader Level: ${safeLevel}\nQuestion: ${safeQuestion.slice(0, 400)}`
    : `Produce a grounded ${safeLevel}-level technology intelligence breakdown for a developer/student based strictly on this story. Never invent fake statistics or attribute unverified claims as confirmed facts.\nHeadline: ${headline}\nSource: ${typeof sourceName === 'string' ? sourceName : 'Unknown'}\nExcerpt: ${typeof summary === 'string' ? summary : ''}\nURL: ${typeof url === 'string' ? url : ''}`;

  try {
    if (safeQuestion) {
      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are the Tech+ technical intelligence editor. Be concise, accurate, educational, and transparent about limitations.',
          },
        })
      );
      return {
        status: 200,
        body: { answer: response.text || 'No response generated.' },
      };
    }

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Tech+ intelligence engine. Return structured JSON grounded strictly in the provided story details.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              whatHappened: { type: Type.STRING },
              whyItMatters: { type: Type.STRING },
              technicalExplanation: { type: Type.STRING },
              howItWorks: { type: Type.STRING },
              whatToLearn: { type: Type.STRING },
            },
            required: [
              'summary',
              'whatHappened',
              'whyItMatters',
              'technicalExplanation',
              'howItWorks',
              'whatToLearn',
            ],
          },
        },
      })
    );

    const parsed = parseGeminiJson(response.text);
    return { status: 200, body: parsed };
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    return { status, body: { error: message } };
  }
}

export async function handleDeepDiveRequest(rawBody: DeepDiveRequestBody): Promise<ApiJsonResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured in environment secrets.',
      },
    };
  }

  const { topic, level } = rawBody ?? {};
  if (typeof topic !== 'string' || topic.trim().length < 2) {
    return { status: 400, body: { error: 'Please provide a valid technology topic.' } };
  }

  try {
    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a structured Deep Dive learning outline on "${topic.slice(0, 120)}" tailored for a ${typeof level === 'string' && level ? level : 'Intermediate'} learner.`,
        config: {
          systemInstruction:
            'You are a senior technology educator. Return concise, accurate structured JSON without fabricated metrics.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              introduction: { type: Type.STRING },
              beginnerExplanation: { type: Type.STRING },
              technicalExplanation: { type: Type.STRING },
              workflowSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              realWorldApplications: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              limitations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'introduction',
              'beginnerExplanation',
              'technicalExplanation',
              'workflowSteps',
              'realWorldApplications',
              'limitations',
            ],
          },
        },
      })
    );

    return {
      status: 200,
      body: parseGeminiJson(response.text),
    };
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    return { status, body: { error: message } };
  }
}
