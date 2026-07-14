import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const readBody = (request) =>
  new Promise((resolve, reject) => {
    let body = ''

    request.on('data', (chunk) => {
      body += chunk
    })

    request.on('end', () => resolve(body))
    request.on('error', reject)
  })

const sendJson = (response, statusCode, payload) => {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(payload))
}

const buildSearchPrompt = (query) => `
You are an AI search engine that gives direct, factual, useful answers.

Search request: "${query}"

If the request is a place, person, concept, product, technology, event, or general topic, answer about that exact topic.
For example, if the query is "Taj Mahal", explain what the Taj Mahal is, where it is, why it is famous, and key facts about it.
Do not give generic advice about searching. Do not describe your process.

Return only valid JSON with this exact shape:
{
  "title": "topic name or direct answer title",
  "summary": "direct factual answer in 2-3 sentences",
  "confidence": 85,
  "points": ["important fact one", "important fact two", "important fact three"],
  "sources": [
    { "name": "AI knowledge", "type": "Summary" },
    { "name": "Historical context", "type": "Background" },
    { "name": "Related facts", "type": "Useful context" }
  ]
}

Keep confidence between 70 and 96. If you are uncertain, say so in the summary. Do not include markdown.
`

const parseGeminiJson = (text) => {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')

  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')

    if (start === -1 || end === -1) {
      throw new Error('Gemini returned a response that was not valid JSON.')
    }

    return JSON.parse(cleaned.slice(start, end + 1))
  }
}

const normalizeResult = (query, parsedResult) => ({
  title:
    typeof parsedResult.title === 'string'
      ? parsedResult.title
      : `AI result for "${query}"`,
  summary:
    typeof parsedResult.summary === 'string'
      ? parsedResult.summary
      : 'Gemini generated a result, but the summary was not available.',
  confidence:
    typeof parsedResult.confidence === 'number'
      ? Math.max(70, Math.min(96, Math.round(parsedResult.confidence)))
      : 82,
  points: Array.isArray(parsedResult.points)
    ? parsedResult.points.slice(0, 3).map(String)
    : ['Review the generated answer.', 'Validate important claims.', 'Use the result as a starting point.'],
  sources: Array.isArray(parsedResult.sources)
    ? parsedResult.sources.slice(0, 3).map((source, index) => ({
        name: String(source?.name || `Signal ${index + 1}`),
        type: String(source?.type || 'AI generated'),
      }))
    : [
        { name: 'Gemini response', type: 'AI generated' },
        { name: 'Prompt analysis', type: 'Reasoned' },
        { name: 'Search intent', type: 'Interpreted' },
      ],
})

const extractGeminiText = (payload) =>
  payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter(Boolean)
    .join('\n')

function geminiSearchApiPlugin(env) {
  return {
    name: 'gemini-search-api',
    configureServer(server) {
      server.middlewares.use('/api/ai-search', async (request, response) => {
        if (request.method !== 'POST') {
          sendJson(response, 405, { message: 'Only POST requests are allowed.' })
          return
        }

        const apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY
        const model = env.GEMINI_MODEL || process.env.GEMINI_MODEL || 'gemini-2.0-flash'

        if (!apiKey) {
          sendJson(response, 500, {
            message: 'Missing GEMINI_API_KEY. Add it to a .env file and restart the dev server.',
          })
          return
        }

        try {
          const body = JSON.parse(await readBody(request))
          const query = String(body.query || '').trim()

          if (!query) {
            sendJson(response, 400, { message: 'Search query is required.' })
            return
          }

          const geminiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [{ text: buildSearchPrompt(query) }],
                  },
                ],
                generationConfig: {
                  temperature: 0.35,
                  responseMimeType: 'application/json',
                },
              }),
            },
          )

          const geminiPayload = await geminiResponse.json()

          if (!geminiResponse.ok) {
            sendJson(response, geminiResponse.status, {
              message:
                geminiPayload?.error?.message ||
                'Gemini could not complete this search.',
            })
            return
          }

          const geminiText = extractGeminiText(geminiPayload)

          if (!geminiText) {
            sendJson(response, 502, {
              message: 'Gemini returned an empty response.',
            })
            return
          }

          sendJson(response, 200, {
            result: normalizeResult(query, parseGeminiJson(geminiText)),
          })
        } catch (error) {
          sendJson(response, 500, {
            message: error.message || 'Something went wrong while searching.',
          })
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), geminiSearchApiPlugin(env)],
  }
})
