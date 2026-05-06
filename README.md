# AI Defect Inspector 🔬

**LightOn+ Lab** — AI 기반 제품 결함 검사 시스템

## 주요 기능

- 🔍 **AI 결함 감지**: GPT-4o Vision으로 스크래치, 균열, 오염, 변형 등 자동 감지
- 📍 **위치 시각화**: 결함 위치를 바운딩 박스로 이미지 위에 오버레이
- 📊 **심각도 분류**: Critical / Major / Minor 3단계 분류
- 📋 **검사 보고서**: JSON 형식 보고서 다운로드
- 📜 **검사 기록**: 세션 내 검사 이력 관리
- 🏭 **제품 유형 지정**: 렌즈, PCB, 금속 등 제품 유형별 맞춤 검사

## 기술 스택

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **AI Engine**: OpenAI GPT-4o Vision API
- **UI**: Lucide Icons, Custom animations

## 실행 방법

```bash
# 패키지 설치
npm install

# 환경변수 설정
cp .env.local.example .env.local
# .env.local에 OPENAI_API_KEY 입력

# 개발 서버
npm run dev
```

## 사용 방법

1. 검사할 제품 이미지를 드래그 & 드롭 또는 클릭하여 업로드
2. (선택) 제품 유형 입력 (예: 렌즈, PCB, 금속 부품)
3. "검사 시작" 버튼 클릭
4. AI가 결함을 분석하고 결과를 시각화
5. 필요시 검사 보고서를 JSON으로 다운로드

## 검사 가능 항목

| 결함 유형 | 설명 |
|-----------|------|
| 스크래치 | 표면 긁힘 |
| 균열 | 크랙, 파손 |
| 오염 | 이물질, 먼지 |
| 변형 | 형태 뒤틀림 |
| 변색 | 색상 변질 |
| 칩핑 | 깨짐, 떨어져나감 |
| 찌그러짐 | 눌림 자국 |
| 기포 | 내부 공기방울 |
| 이물질 | 외부 입자 |

## 활용 시나리오

- **광학 렌즈 품질 검사**: 코팅 결함, 스크래치 감지
- **PCB 보드 검사**: 납땜 불량, 부품 누락
- **금속 부품 검사**: 표면 처리 결함, 부식
- **유리/디스플레이 검사**: 균열, 얼룩, 기포

---

© 2026 LightOn+ Lab. All rights reserved.
