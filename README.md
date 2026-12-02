# 🌙 MOONLIGHT 오피스 — Vercel 배포본

쩡이가 기획·디자인한 1인 유아교육 에듀테크 스튜디오. 직원들이 **현장 불편 발견 → 아이디어 기획 → 기능 설계 → 비서실 보고 → 제작 명세서**까지 진행하는 인터랙티브 픽셀 오피스입니다. 첫 출시작은 '색깔악보 만들기'.

구조:
- `index.html` — 오피스 화면(프론트엔드). AI 버튼을 누르면 `/api/run` 을 호출.
- `api/run.js` — 서버리스 함수. Anthropic(Claude) API를 호출해 실제 결과를 돌려줌.
- `package.json` — 서버 함수가 쓰는 라이브러리(@anthropic-ai/sdk).

---

## 배포 방법 (택 1)

### 방법 A — Vercel CLI (터미널)
1. 이 폴더(`moonlight-site`)에서 터미널 열기
2. 아래 실행 (처음이면 브라우저로 로그인 창이 떠요):
   ```
   npx vercel
   ```
   질문이 뜨면 거의 다 Enter(기본값)로 넘어가면 됩니다.
3. **API 키 넣기** (한 번만):
   ```
   npx vercel env add ANTHROPIC_API_KEY
   ```
   - 값에는 본인의 Anthropic API 키(`sk-ant-...`)를 붙여넣기
   - 환경은 Production / Preview / Development 전부 선택(스페이스바로 체크)
4. 다시 배포해서 키를 반영:
   ```
   npx vercel --prod
   ```
5. 끝! 터미널에 뜬 주소(`https://...vercel.app`)로 접속해서 **오늘 업무 시작 (AI)** 눌러보기

### 방법 B — GitHub + Vercel 대시보드
1. 이 폴더를 GitHub 저장소에 올리기
2. [vercel.com](https://vercel.com) → **Add New → Project** → 그 저장소 선택 → Deploy
3. 프로젝트 → **Settings → Environment Variables** 에서
   `ANTHROPIC_API_KEY` = 본인 키(`sk-ant-...`) 추가 후 **Redeploy**

---

## 🔑 Anthropic API 키는?
- https://console.anthropic.com → API Keys 에서 발급
- **돌릴 때마다 소액 과금**돼요. (기본 모델은 Opus — 비용을 많이 아끼려면 `api/run.js` 의 `MODEL` 을 `claude-haiku-5-5` 로 바꾸면 약 1/40 가격)

## ⚠️ 보안
- API 키를 `api/run.js`나 `index.html`에 **절대 직접 쓰지 마세요.** 반드시 Vercel 환경변수로만.
- 이 폴더를 남에게 공유할 때 키가 코드에 없는지 꼭 확인하세요.

---
기반 오피스 영감: 갓생맘 🎀 @godseng.mom · 기획·디자인·개발: 쩡이
