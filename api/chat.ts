// Vercel Serverless Function: Grounded Financial Disclosure Q&A (Gemini 2.5 Flash)
// Falls back cleanly to client-side quantitative engine if GEMINI_API_KEY is not configured.

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?:
    | string
    | {
        question?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        context?: unknown;
        localDraft?: string;
      };
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

// Lightweight in-memory per-IP rate limiter (5 req/min, 30 req/hour)
const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const MAX_PER_MINUTE = 5;
const MAX_PER_HOUR = 30;
const MAX_QUESTION_LEN = 250;

const ipLog = new Map<string, number[]>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = (ipLog.get(ip) ?? []).filter((ts) => now - ts < HOUR_MS);
  const lastMin = prev.filter((ts) => now - ts < MINUTE_MS);
  if (lastMin.length >= MAX_PER_MINUTE || prev.length >= MAX_PER_HOUR) {
    ipLog.set(ip, prev);
    return false;
  }
  prev.push(now);
  ipLog.set(ip, prev);
  return true;
}

function getClientIp(req: VercelReq): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  if (Array.isArray(fwd) && fwd[0]) return fwd[0].split(',')[0].trim();
  return 'unknown';
}

const SYSTEM_INSTRUCTION = `당신은 대한민국 5대 금융지주(KB·신한·하나·우리·NH농협) 경영공시 전문 애널리스트입니다.

[엄격한 답변 원칙]
1. 반드시 함께 제공된 [공시 데이터 JSON]과 [정량 사전 분해 결과]에 존재하는 숫자와 사실만을 근거로 답변하세요.
2. 제공된 데이터에 없는 외부 사실, 뉴스, 추정치는 절대 지어내지 마세요. 공시에 없는 세부 사유를 묻는 경우 "제공된 공시 요약 데이터에는 해당 세부 사유가 명시되어 있지 않습니다"라고 명확히 밝히세요.
3. 수치 변동(예: CET1 급등/급락)을 설명할 때는 분자(보통주자본·순이익·기타자본변동)와 분모(신용·시장·운영 RWA)의 기여도(bp)를 구조적으로 설명하세요.
4. 한국어로 간결하고 명확하게, 핵심 불릿(•)과 **굵은 숫자**를 사용해 정리하고, 마지막 줄에 공시 출처(PDF 페이지)를 표기하세요.`;

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ mode: 'fallback', reason: 'no_key' });
  }

  const parsedBody =
    typeof req.body === 'string'
      ? (JSON.parse(req.body) as {
          question?: string;
          history?: Array<{ role: 'user' | 'assistant'; text: string }>;
          context?: unknown;
          localDraft?: string;
        })
      : (req.body ?? {});

  const { question, history, context, localDraft } = parsedBody;
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Question is required' });
  }

  const trimmedQuestion = question.trim().slice(0, MAX_QUESTION_LEN);
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(200).json({ mode: 'fallback', reason: 'rate_limit' });
  }

  const historyText =
    Array.isArray(history) && history.length > 0
      ? history
          .slice(-4)
          .map((m) => `${m.role === 'user' ? '사용자' : '애널리스트'}: ${m.text.slice(0, 300)}`)
          .join('\n')
      : '없음';

  const userPrompt = `[최근 대화 맥락]
${historyText}

[현재 사용자 질문]
${trimmedQuestion}

[정량 사전 분해 참고 (코드 검산 완료)]
${localDraft ?? '없음'}

[공시 데이터 JSON (2025-1Q ~ 2026-3Q)]
${JSON.stringify(context ?? {})}`;

  const candidateModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite'];
  let lastStatus = 0;

  try {
    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const generationConfig: Record<string, unknown> = {
        temperature: 0.15,
        maxOutputTokens: 1500,
      };
      if (model.startsWith('gemini-2.5')) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig,
        }),
      });

      if (!response.ok) {
        lastStatus = response.status;
        if (response.status === 404 || response.status === 503 || response.status === 429) {
          continue;
        }
        return res.status(200).json({ mode: 'fallback', reason: `http_${response.status}` });
      }

      const json = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) {
        return res.status(200).json({ mode: 'ai', answer: text });
      }
    }

    return res
      .status(200)
      .json({ mode: 'fallback', reason: lastStatus ? `http_${lastStatus}` : 'empty_text' });
  } catch {
    return res.status(200).json({ mode: 'fallback', reason: 'exception' });
  }
}
