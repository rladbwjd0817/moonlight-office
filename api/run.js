// Moonlight 오피스 — AI 업무 서버리스 함수 (Vercel)
// 브라우저(index.html)가 /api/run 으로 {step, niche, ...} 를 보내면,
// 이 함수가 Anthropic(Claude) API를 호출해서 실제 결과를 JSON으로 돌려줍니다.
// API 키는 절대 코드에 넣지 말고, Vercel 환경변수 ANTHROPIC_API_KEY 로 넣으세요.
import Anthropic from "@anthropic-ai/sdk";

// 사용 모델: 기본은 가장 똑똑한 Opus. 비용을 아끼고 싶으면 'claude-haiku-5-5' 로 바꾸세요(약 1/40 가격).
const MODEL = "claude-opus-5-5";

function buildPrompt(step, b) {
  const n = b.niche || "유아교육 현장";
  if (step === "research")
    return `너는 유아교육 현장을 돕는 에듀테크 기획자야. 현장 주제 또는 불편: "${n}". 어린이집·유치원 현장에서 교사나 아이들에게 실제로 도움이 될 '디지털 도구·교구 아이디어' 6개를 제안해. 각 아이디어는 화면으로 만들 수 있는 구체적인 도구 형태로(예: 색깔악보 만들기, 활동 타이머, 이름 뽑기판). 반드시 JSON만 출력: {"keywords":[{"keyword":"도구 아이디어 이름","why":"현장에 도움되는 이유 한 줄"}]}`;
  if (step === "strategy1")
    return `너는 유아교육 에듀테크 기획 담당자야. 현장 주제: "${n}". 아래 아이디어 중 오늘 만들 도구 1개를 골라 기획해. 후보: ${JSON.stringify((b.kw && b.kw.keywords || []).map((x) => x.keyword))}. 반드시 JSON만: {"pick":"고른 도구 이름","angle":"이 도구가 현장에서 해결하는 것 한 줄","sections":["핵심 기능1","핵심 기능2","핵심 기능3","핵심 기능4"]}`;
  if (step === "strategy2")
    return `너는 유아 도구 UX·기능 설계 담당자야. 도구: "${b.plan && b.plan.pick}", 해결: "${b.plan && b.plan.angle}". 만 3~5세 아이와 교사가 쓰기 쉽게 '입력 방식'(예: 숫자버튼/색 터치/드래그)과 '내보내기'(예: PDF·이미지 저장)를 정해. 큰 글씨·큰 버튼 원칙. 반드시 JSON만: {"titles":["입력 방식 결정 한 줄","내보내기·출력 결정 한 줄"],"intro":"화면 구성과 아이가 쓰는 흐름을 2~3문장으로"}`;
  if (step === "secretary")
    return `너는 비서실장이야. 아래 오늘 기획을 대표(쩡이)에게 '한 줄 보고'하고, 대표가 오늘 결정할 것 1가지만 제시해. 도구:"${b.plan && b.plan.pick}" / 설계 포인트:${JSON.stringify((b.draft && b.draft.titles) || [])}. 반드시 JSON만: {"report":"한 줄 보고","decision":"대표가 결정할 것 1가지"}`;
  if (step === "execute") {
    const title = (b.draft && b.draft.titles && b.draft.titles[0]) || (b.plan && b.plan.pick) || n;
    return `너는 유아교육 에듀테크 제품 기획자야. 만들 도구:"${(b.plan && b.plan.pick) || title}". 해결:"${(b.plan && b.plan.angle) || ""}". 핵심 기능:${JSON.stringify((b.plan && b.plan.sections) || [])}. 이 도구를 실제로 만들기 위한 '제작 명세서'를 써. 반드시 포함: ■ 한 줄 소개 / ■ 핵심 기능 / ■ 입력·조작 방식(아이 기준) / ■ 화면 구성 / ■ 추천 기술(HTML·캔버스 등, 상업적 이용 무료 글꼴 포함) / ■ 내보내기(PDF·이미지) / ■ 현장 사용 팁. 친근한 설명체. 반드시 JSON만: {"title":"도구 이름","body":"전체 명세서(소제목은 줄 맨 앞에 '■ ', 문단 사이는 빈 줄)"}`;
  }
  return null;
}

function parseJSON(text) {
  let t = (text || "").trim();
  // ```json ... ``` 코드펜스 제거
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(t);
  } catch (_) {
    const s = t.indexOf("{"), e = t.lastIndexOf("}");
    if (s !== -1 && e !== -1 && e > s) return JSON.parse(t.slice(s, e + 1));
    throw new Error("AI 응답을 JSON으로 읽지 못했어요.");
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }
  try {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) {
      res.status(500).json({ error: "ANTHROPIC_API_KEY 환경변수가 설정되지 않았어요. Vercel 프로젝트 Settings → Environment Variables 에 넣어주세요." });
      return;
    }
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const prompt = buildPrompt(body.step, body);
    if (!prompt) {
      res.status(400).json({ error: "알 수 없는 step 이에요." });
      return;
    }
    const anthropic = new Anthropic({ apiKey: key });
    const msg = await anthropic.messages.create({
      model: MODEL,
      max_tokens: body.step === "execute" ? 3200 : 1500,
      messages: [{ role: "user", content: prompt }],
    });
    const text = (msg.content || []).map((blk) => (blk.type === "text" ? blk.text : "")).join("").trim();
    res.status(200).json({ data: parseJSON(text) });
  } catch (e) {
    const m = (e && (e.message || String(e))) || "서버 오류";
    res.status(500).json({ error: m });
  }
}
