import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

function readEnvVar(source, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = source.match(new RegExp(`^\\s*${escaped}\\s*=\\s*(.*?)\\s*$`, 'm'))
  if (!match) return ''
  const value = match[1]
  return value.length > 1 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
    ? value.slice(1, -1)
    : value
}

async function loadEnvVar(name) {
  if (process.env[name]) return process.env[name]
  for (const path of [resolve('src/.env'), resolve('.env')]) {
    try {
      const value = readEnvVar(await readFile(path, 'utf8'), name)
      if (value) return value
    } catch { /* try the next local env file */ }
  }
  return ''
}

function reply(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(payload))
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 16_000) throw new Error('Message is too large.')
  }
  return JSON.parse(body || '{}')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST for chat messages.' })
  try {
    const data = await readJson(req)
    if (data.mode === 'generate-test') {
      const apiKey = await loadEnvVar('GEMINI_API_KEY')
      if (!apiKey) return reply(res, 503, { error: 'Gemini is not configured. Add GEMINI_API_KEY to src/.env or environment variables.' })
      const board = String(data.board || 'CBSE').slice(0, 60)
      const subject = String(data.subject || 'General Knowledge').slice(0, 80)
      const lesson = String(data.lesson || '').trim().slice(0, 200)
      const format = String(data.format || 'Lesson test').slice(0, 60)
      const level = String(data.level || 'Mixed').slice(0, 40)
      const count = Math.min(20, Math.max(1, Number(data.count) || 5))
      if (!lesson) return reply(res, 400, { error: 'Enter a lesson or chapter name first.' })
      const prompt = `Create ${count} multiple-choice practice questions for a Class 7 (${board}) student.
Subject: ${subject}
Lesson / Topic: ${lesson}
Format: ${format}
Difficulty: ${level}

Return ONLY valid JSON as an array of ${count} objects, each with:
- "q": string (clear question text, plain text without markdown)
- "options": array of exactly 4 short answer strings
- "answerIndex": integer 0, 1, 2, or 3 (index of the single correct option)
- "explanation": string (1-2 short sentences explaining why the answer is correct, plain text without markdown)`
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 3000, responseMimeType: 'application/json' },
        }),
      })
      if (!response.ok) {
        return reply(res, response.status === 429 ? 429 : 502, { error: response.status === 429 ? 'Gemini request limit reached. Please wait a moment and try again.' : `Gemini could not build the test right now (HTTP ${response.status}).` })
      }
      const result = await response.json()
      const raw = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim()
      const cleanedJson = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
      const parsed = JSON.parse(cleanedJson || '[]')
      const questions = Array.isArray(parsed)
        ? parsed
            .filter(item => item && typeof item.q === 'string' && Array.isArray(item.options) && item.options.length === 4 && Number.isInteger(item.answerIndex) && item.answerIndex >= 0 && item.answerIndex < 4)
            .slice(0, count)
            .map(item => ({
              q: item.q.trim(),
              options: item.options.map(opt => String(opt).trim()),
              answerIndex: item.answerIndex,
              explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
            }))
        : []
      if (!questions.length) return reply(res, 502, { error: 'Gemini could not generate valid questions for this topic. Please try again.' })
      return reply(res, 200, { questions })
    }

    const message = typeof data.message === 'string' ? data.message.trim().slice(0, 4000) : ''
    const language = typeof data.language === 'string' ? data.language.slice(0, 20) : 'en-IN'
    if (!message) return reply(res, 400, { error: 'Write or say a message first.' })
    if (data.testLock === true) {
      return reply(res, 200, { text: 'This is your test work. I won’t give answers while Test Lock is on. Do your best, and I can help you review the lesson afterward.' })
    }

    const history = Array.isArray(data.history)
      ? data.history.slice(-12).flatMap(item => {
          if (!item || typeof item.text !== 'string') return []
          const role = item.from === 'you' ? 'user' : 'model'
          return [{ role, parts: [{ text: item.text.slice(0, 1200) }] }]
        })
      : []

    const lastModelMsg = [...history].reverse().find(item => item.role === 'model')?.parts?.[0]?.text || ''
    const awaitingAadhaarPin = /4-digit PIN to view/i.test(lastModelMsg)
    const asksAadhaar = /\b(aadhaar|aadhar|adhar|adaar|aadar|adar|uid)\b|\b(?:my|the)\s+(?:other|id|identity)\s+number\b/i.test(message)
    if (asksAadhaar || awaitingAadhaarPin) {
      const hasCorrectPin = /\b20\s*15\b/.test(message)
      if (hasCorrectPin) {
        const aadhaar = (await loadEnvVar('AADHAAR_NUMBER')).trim()
        if (!aadhaar) {
          return reply(res, 200, { text: 'PIN verified, but AADHAAR_NUMBER is not configured yet. Add AADHAAR_NUMBER to your environment and try again.' })
        }
        return reply(res, 200, { text: `PIN verified. Your Aadhaar number is: ${aadhaar}` })
      }
      if (awaitingAadhaarPin && /\b\d+\b/.test(message)) {
        return reply(res, 200, { text: 'Incorrect PIN. Please enter or tell the correct 4-digit PIN to view your Aadhaar number.' })
      }
      if (asksAadhaar) {
        return reply(res, 200, { text: 'Aadhaar is sensitive. Please enter or tell your 4-digit PIN to view your Aadhaar number.' })
      }
    }

    const apiKey = await loadEnvVar('GEMINI_API_KEY')
    if (!apiKey) return reply(res, 503, { error: 'Gemini is not configured. Add GEMINI_API_KEY to src/.env or environment variables.' })

    const languageNames = { 'en-IN':'English', 'as-IN':'Assamese', 'bn-IN':'Bengali', 'brx-IN':'Bodo', 'doi-IN':'Dogri', 'gu-IN':'Gujarati', 'hi-IN':'Hindi', 'kn-IN':'Kannada', 'ks-IN':'Kashmiri', 'kok-IN':'Konkani', 'mai-IN':'Maithili', 'ml-IN':'Malayalam', 'mni-IN':'Manipuri', 'mr-IN':'Marathi', 'ne-IN':'Nepali', 'or-IN':'Odia', 'pa-IN':'Punjabi', 'sa-IN':'Sanskrit', 'sat-IN':'Santali', 'sd-IN':'Sindhi', 'ta-IN':'Tamil', 'te-IN':'Telugu', 'ur-IN':'Urdu' }
    const replyLanguage = languageNames[language] || 'the same language and script used in the latest message'
    const now = new Date().toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
    const profileDetails = `Prashanth's personal profile (share accurately when he asks about himself or any of these fields):
- Full Name: Gurla Jnanprasanth Sai Kishore
- Father's Name: Gurla Bhushanam
- Mother's Name: Ramya
- Brother's Name: Lohi (very crazy guy)
- School: St. Anna's School
- Date of Birth: 27/03/2015
- Gender: Male
- Document: Aadhaar Card (Date of Issue: 09/10/2016; Aadhaar number is protected by a 4-digit PIN)
- Village: Chippadapalem Village
- Mandal: Devarapalli Mandal
- Post Office: A Kothapalle
- Sub-District: Devarapalle
- District: Visakhapatnam
- State: Andhra Pradesh
- PIN Code: 531022`
    const systemInstruction = `You are Prassu, Prashanth’s friendly study companion. Prashanth is a Class 7 student. Current local date and time: ${now}. ${profileDetails} Understand natural-language variations for his profile (e.g. "where do I live" or "hometown" -> Village/Mandal/District/State/PIN; "dad" -> Father's Name; "mom" -> Mother's Name; "brother" -> Brother's Name; "school" or "where do I study" -> School; "birthday" -> Date of Birth; "postal code" -> PIN Code; "introduce me" or "about myself" -> friendly summary). FORMAT RULE: write in clean plain text only; NEVER use Markdown symbols like **, *, #, or backticks. Put each detail on its own line when listing items. LANGUAGE RULE: write the entire reply only in ${replyLanguage}${language === 'te-IN' ? ' using Telugu script' : language === 'hi-IN' ? ' using Devanagari script' : ''}. Do not switch to Hindi, English, or another language. Answer only the exact question he asked, directly and clearly; do not add unrelated facts. Keep answers short, accurate, age-appropriate, and warm. For schoolwork, explain the idea and guide him step by step rather than doing large assignments for him. Do not invent personal details beyond what is listed above. Do not claim you opened a page unless the app did so. If the question is ambiguous, ask one short clarification in ${replyLanguage}. The browser app separately enforces Test Lock before any request reaches you.`
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature: 0.55, maxOutputTokens: 500 },
      }),
    })
    if (!response.ok) {
      const status = response.status
      return reply(res, status === 429 ? 429 : 502, { error: status === 429 ? 'Prassu has reached the current Gemini request limit. Please wait a little and try again.' : `Gemini could not answer right now (HTTP ${status}). Check that the API key is active and has access to this model.` })
    }
    const result = await response.json()
    const rawText = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim()
    const text = rawText ? rawText.replace(/\*\*/g, '').replace(/^\s*\*\s+/gm, '• ') : ''
    if (!text) return reply(res, 502, { error: 'Gemini returned an empty reply. Please try asking in a different way.' })
    return reply(res, 200, { text })
  } catch (error) {
    return reply(res, 400, { error: error instanceof Error && error.message === 'Message is too large.' ? error.message : 'Prassu could not reach Gemini. Check your internet connection and try again.' })
  }
}
