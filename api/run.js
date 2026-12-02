// Moonlight 오피스 — AI 업무 서버리스 함수 (Vercel)
// 브라우저(index.html)가 /api/run 으로 {step, niche, ...} 를 보내면,
// 이 함수가 Anthropic(Claude) API를 호출해서 실제 결과를 JSON으로 돌려줍니다.
// API 키는 절대 코드에 넣지 말고, Vercel 환경변수 ANTHROPIC_API_KEY 로 넣으세요.
import Anthropic from "@anthropic-ai/sdk";

// 사용 모델: 기본은 가장 똑똑한 Opus. 비용을 아끼고 싶으면 'claude-haiku-5-5' 로 바꾸세요(약 1/40 가격).
const MODEL = "claude-opus-5-5";

function buildPrompt(step, b) {
  const n = b.niche || "블로그";
  if (step === "research")
    return `너는 한국 네이버 블로그 트렌드 조사 담당자야. 블로그 주제: "${n}". 지금 사람들이 네이버에 실제로 검색할 법한, 이 주제에 맞는 '블로그 글감 키워드' 6개를 제안해. 각 키워드는 '지역+특징+대상/상호' 조합처럼 구체적으로. 반드시 JSON만 출력: {"keywords":[{"keyword":"...","why":"지금 좋은 이유 한 줄"}]}`;
  if (step === "strategy1")
    return `너는 콘텐츠 기획 담당자야. 블로그 주제: "${n}". 아래 후보 키워드 중 오늘 쓸 글 1개를 골라 기획해. 후보: ${JSON.stringify((b.kw && b.kw.keywords || []).map((x) => x.keyword))}. 반드시 JSON만: {"pick":"고른 키워드","angle":"글의 각도 한 줄","sections":["소제목1","소제목2","소제목3","소제목4"]}`;
  if (step === "strategy2")
    return `너는 네이버 블로그 SEO 원고 담당자야. 주제: "${n}". 오늘 글: "${b.plan && b.plan.pick}", 각도: "${b.plan && b.plan.angle}". 네이버 SEO 규칙(제목과 첫 문장에 '지역+특징+상호명/키워드'를 자연스럽게 배치)에 맞춰. 말투는 친근한 반말체(~했어요ㅎㅎ). 반드시 JSON만: {"titles":["제목후보1","제목후보2"],"intro":"도입부 2~3문장, 첫 문장에 핵심 검색어 포함"}`;
  if (step === "secretary")
    return `너는 비서실장이야. 아래 오늘 업무를 대표(쩡이)에게 '한 줄 보고'하고, 대표가 오늘 결정할 것 1가지만 제시해. 주제:"${n}" / 오늘글:"${b.plan && b.plan.pick}" / 제목후보:${JSON.stringify((b.draft && b.draft.titles) || [])}. 반드시 JSON만: {"report":"한 줄 보고","decision":"대표가 결정할 것 1가지"}`;
  if (step === "execute") {
    const title = (b.draft && b.draft.titles && b.draft.titles[0]) || (b.plan && b.plan.pick) || n;
    return `너는 네이버 블로그 원고 작성자야. 주제:"${n}". 제목:"${title}". 각도:"${(b.plan && b.plan.angle) || ""}". 소제목:${JSON.stringify((b.plan && b.plan.sections) || [])}. 이 글의 전체 본문을 네이버 SEO(첫 문단에 핵심 검색어 자연스럽게)와 친근한 반말체(~했어요ㅎㅎ)로, 소제목마다 2~3문단, 마지막은 저장·댓글 유도로 마무리해서 써. 반드시 JSON만: {"title":"최종 제목","body":"전체 본문(문단 사이는 빈 줄, 소제목은 줄 맨 앞에 '■ ')"}`;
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
