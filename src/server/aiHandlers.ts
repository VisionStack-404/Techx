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
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Tech+ technical intelligence editor. Be concise, accurate, educational, and transparent about limitations.',
        },
      });
      return {
        status: 200,
        body: { answer: response.text || 'No response generated.' },
      };
    }

    const response = await ai.models.generateContent({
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
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
    return { status: 200, body: parsed };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gemini API request failed';
    return { status: 502, body: { error: msg } };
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
    const response = await ai.models.generateContent({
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
    });

    return {
      status: 200,
      body: JSON.parse((response.text || '{}').trim()) as Record<string, unknown>,
    };
  } catch (err) {
    return {
      status: 502,
      body: {
        error: err instanceof Error ? err.message : 'Failed to generate deep dive',
      },
    };
  }
}
