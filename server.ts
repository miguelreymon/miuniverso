import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/aac',
  'audio/flac',
  'audio/x-m4a',
  'audio/m4a',
]);

let cachedClient: GoogleGenAI | null = null;
function getGenAiClient(): GoogleGenAI {
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function normalizeAudioMime(rawMime: unknown): string {
  if (typeof rawMime !== 'string') return 'audio/webm';
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  if (ALLOWED_AUDIO_MIMES.has(base)) return base;
  if (base.startsWith('audio/')) return base;
  return 'audio/webm';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '14mb' }));

  app.post('/api/voice/transcribe', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'El servicio de transcripción de audio no está disponible ahora mismo.',
        });
      }

      const { audioBase64, mimeType } = (req.body || {}) as {
        audioBase64?: unknown;
        mimeType?: unknown;
      };

      if (typeof audioBase64 !== 'string' || audioBase64.trim().length < 16) {
        return res.status(400).json({ error: 'No se ha recibido audio para transcribir.' });
      }

      const stripped = audioBase64.replace(/^data:[^;]+;base64,/i, '').trim();
      if (!stripped || stripped.length > 12 * 1024 * 1024) {
        return res.status(400).json({ error: 'La grabación es demasiado larga o está vacía.' });
      }

      const cleanMime = normalizeAudioMime(mimeType);
      const ai = getGenAiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: stripped,
              },
            },
            {
              text: 'Transcribe this audio verbatim in Spanish. Return only the spoken text, with natural punctuation and no quotes, prefixes, or commentary. If there is no intelligible speech, return an empty string.',
            },
          ],
        },
      });

      const text = (response.text || '').trim();
      return res.json({ text });
    } catch (err) {
      console.error('Voice transcription error:', err);
      return res.status(500).json({
        error: 'No se pudo transcribir la nota de voz. Inténtalo de nuevo.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mi Universo running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
