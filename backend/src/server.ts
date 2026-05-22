import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;
// Flash-Lite & Gemma are lighter and usually less congested than gemini-2.5-flash
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
const FALLBACK_MODELS = [
  ...new Set([PRIMARY_MODEL, 'gemini-2.5-flash','gemma-3-4b-it', 'gemma-3-12b-it']),
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const isModelBusy = (error: unknown) => getErrorMessage(error).includes('503');

const shouldTryNextModel = (error: unknown) => {
  const msg = getErrorMessage(error);
  return (
    isModelBusy(error) ||
    msg.includes('404') ||
    msg.includes('not found') ||
    msg.includes('limit: 0')
  );
};

const toUserFacingError = (error: unknown): string => {
  const msg = getErrorMessage(error).toLowerCase();

  if (isModelBusy(error)) {
    return 'The AI is busy right now. Wait about a minute, then try again.';
  }
  if (msg.includes('quota') || msg.includes('limit: 0') || msg.includes('429')) {
    return 'Usage limit reached. Please wait a bit and try again later.';
  }
  if (msg.includes('api key') || msg.includes('permission')) {
    return 'The AI mentor could not be reached. Please try again later.';
  }
  return 'We could not get an answer right now. Please try again in a moment.';
};

async function generateWithGemini(genAI: GoogleGenerativeAI, prompt: string): Promise<string> {
  let lastError: unknown;

  for (const modelName of FALLBACK_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        if (text) return text;
      } catch (error) {
        lastError = error;
        console.error(`Gemini error (${modelName}, attempt ${attempt + 1}):`, error);

        if (isModelBusy(error) && attempt === 0) {
          await sleep(2000);
          continue;
        }

        if (shouldTryNextModel(error)) break;
        throw error;
      }
    }
  }

  throw lastError;
}

app.use(cors());
app.use(express.json());

app.post('/api/chat', async (req: Request, res: Response) => {
  const { prompt } = req.body as { prompt?: string };

  if (!prompt?.trim()) {
    res.status(400).json({ error: 'Please type a question before sending.' });
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    console.error('Chat error: GEMINI_API_KEY is missing in backend/.env');
    res.status(500).json({
      error: 'The AI mentor is not available right now. Please try again later.',
    });
    return;
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const reply = await generateWithGemini(genAI, prompt);
    res.json({ reply });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: toUserFacingError(error) });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});