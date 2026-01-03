# MINI - 완전 독립형 AI 대화 플랫폼

**MINI**는 웹과 CLI 환경에서 모두 사용 가능한 가볍고 빠른 **완전 독립형 AI 대화 플랫폼**입니다. 외부 API에 의존하지 않고 로컬 오픈소스 모델을 기반으로 작동하며, 타이포그래피 중심의 브루탈리즘 디자인을 적용하여 강렬하고 원시적인 시각적 경험을 제공합니다.

## 🎯 주요 특징

### 🔒 완전 독립형 (No External Dependencies)
- **로컬 LLM**: Ollama를 통한 오픈소스 모델 (Mistral, Llama2, Orca-mini 등)
- **로컬 이미지 생성**: Stable Diffusion WebUI를 통한 완전 자체 구현
- **로컬 음성 처리**: Whisper.cpp (STT) + Piper TTS (음성 생성)
- **외부 API 없음**: OpenAI, Google, Microsoft 등 클라우드 서비스 의존 제거

### 💬 실시간 AI 대화
- **자연스러운 채팅**: 로컬 LLM 모델을 활용한 고품질 대화
- **스트리밍 응답**: 실시간으로 AI의 답변을 표시하여 빠른 피드백 제공
- **마크다운 지원**: 코드 블록, 표, 서식 있는 텍스트 완벽 지원
- **대화 히스토리**: 모든 대화를 데이터베이스에 자동 저장 및 관리

### 🎨 음성 및 이미지 기능
- **음성 입력**: Whisper.cpp를 통한 음성-텍스트 변환
- **음성 출력**: Piper TTS를 통한 텍스트-음성 변환
- **이미지 생성**: Stable Diffusion을 활용한 텍스트 기반 이미지 생성
- **통합 인터페이스**: 채팅 내에서 직접 이미지 생성 및 표시

### 🔧 모델 선택 및 커스터마이징
- **다양한 모델 지원**: Mistral, Llama2, Orca-mini, Neural-chat 등
- **성능 최적화**: 모델 크기와 성능에 따라 선택 가능
- **로컬 미세조정**: 필요시 모델을 로컬에서 미세조정 가능

### 🎨 디자인 철학

MINI는 **타이포그래피 중심의 브루탈리즘** 디자인을 채택합니다:

- **순백색 배경**: 최대한의 명확성과 집중력 제공
- **초대형 고중량 산세리프**: IBM Plex Sans 900 가중치로 강렬한 시각적 위계 구축
- **기하학적 선**: 4px 이상의 두꺼운 테두리로 원시적이고 산업적 분위기 조성
- **비대칭 레이아웃**: 여백을 활용한 강렬한 시각적 구성
- **단순함의 미학**: 스케일과 타이포그래피만으로 모든 정보 전달

## 🚀 빠른 시작

### 필수 요구사항

#### 하드웨어
- **GPU**: NVIDIA GPU (CUDA 지원) 또는 AMD GPU (ROCm 지원) - 권장
  - 최소: 4GB VRAM
  - 권장: 8GB+ VRAM
- **CPU**: 최소 4코어 프로세서
- **RAM**: 최소 16GB
- **저장소**: 최소 50GB (모델 저장용)

#### 소프트웨어
- Node.js 22.13.0 이상
- pnpm 10.4.1 이상
- Python 3.9 이상
- MySQL/TiDB 데이터베이스
- Docker & Docker Compose (선택사항)

### 설치

#### 1단계: 저장소 클론

```bash
git clone https://github.com/hdongug/Mini-AI.git
cd Mini-AI
```

#### 2단계: 로컬 AI 서비스 설치

**Ollama 설치 (LLM)**

```bash
# Ollama 설치
curl https://ollama.ai/install.sh | sh

# Ollama 서버 시작
ollama serve

# 다른 터미널에서 모델 다운로드
ollama pull orca-mini  # 빠른 모델 (2.0 GB)
# 또는
ollama pull mistral    # 고품질 모델 (3.8 GB)
ollama pull llama2     # 대형 모델 (3.8 GB)
```

**Stable Diffusion 설치 (이미지 생성)**

```bash
git clone https://github.com/AUTOMATIC1111/stable-diffusion-webui
cd stable-diffusion-webui
./webui.sh --listen 127.0.0.1 --port 7860 --api
```

**Whisper.cpp 설치 (음성 인식)**

```bash
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp
make
bash ./models/download-ggml-model.sh base
```

**Piper TTS 설치 (음성 생성)**

```bash
pip install piper-tts
# 모델은 처음 사용 시 자동 다운로드됨
```

#### 3단계: MINI 애플리케이션 설정

```bash
# 프로젝트 디렉토리로 이동
cd /path/to/Mini-AI

# 환경 변수 설정
cat > .env.local << EOF
# LLM 설정 (Ollama)
LLM_API_URL=http://localhost:11434
LLM_MODEL=orca-mini

# 이미지 생성 설정 (Stable Diffusion)
DIFFUSION_API_URL=http://localhost:7860
DIFFUSION_MODEL=sd-v1-5

# 음성 설정
WHISPER_MODEL_PATH=./models/whisper/ggml-base.bin
PIPER_MODEL_PATH=./models/piper

# 데이터베이스 설정
DATABASE_URL=mysql://user:password@localhost:3306/mini

# 저장소 설정
STORAGE_PATH=./data/storage
MODEL_CACHE_PATH=./models
EOF

# 의존성 설치
pnpm install

# 데이터베이스 마이그레이션
pnpm db:push

# 개발 서버 시작
pnpm dev
```

### Docker를 사용한 설치 (권장)

```bash
# docker-compose.yml이 준비되어 있습니다
docker-compose up -d

# 모델 다운로드
docker exec mini-ollama ollama pull orca-mini

# 로그 확인
docker-compose logs -f
```

## 📚 사용 방법

### 웹 UI 사용

1. 브라우저에서 `http://localhost:3000` 접속
2. "START CHATTING" 버튼 클릭
3. 메시지 입력 후 전송
4. 실시간으로 AI 응답 확인

### CLI 도구 사용

```bash
# 간단한 채팅
mini chat "안녕하세요"

# 대화 히스토리 조회
mini history

# 새 대화 시작
mini new

# 설정 변경
mini config set model mistral
```

## 🏗️ 프로젝트 구조

```
MINI/
├── client/                 # React 프론트엔드
│   ├── src/
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── components/    # UI 컴포넌트
│   │   └── lib/           # 유틸리티 및 tRPC 클라이언트
│   └── public/            # 정적 자산
├── server/                # Express 백엔드
│   ├── services/          # 로컬 AI 서비스
│   │   ├── localLLM.ts    # Ollama 통합
│   │   ├── localImageGeneration.ts  # Stable Diffusion 통합
│   │   └── localSpeech.ts # Whisper + Piper 통합
│   ├── routers/           # tRPC 라우터
│   └── db.ts              # 데이터베이스 쿼리
├── drizzle/               # 데이터베이스 스키마
├── shared/                # 공유 타입 및 상수
└── docs/                  # 문서
    ├── SETUP_INDEPENDENT_AI.md
    └── TROUBLESHOOTING.md
```

## 🔌 API 엔드포인트

### 채팅 API

```typescript
// 메시지 전송
POST /api/trpc/chat.sendMessage
{
  "conversationId": "uuid",
  "message": "안녕하세요",
  "model": "orca-mini"
}

// 대화 조회
GET /api/trpc/chat.getConversation
{
  "conversationId": "uuid"
}

// 대화 목록
GET /api/trpc/chat.listConversations
```

### 이미지 생성 API

```typescript
// 이미지 생성
POST /api/trpc/chat.generateImage
{
  "prompt": "A beautiful sunset",
  "conversationId": "uuid"
}
```

### 음성 처리 API

```typescript
// 음성 전사
POST /api/trpc/chat.transcribeAudio
{
  "audioUrl": "https://...",
  "conversationId": "uuid"
}
```

## 🛠️ 개발

### 의존성 설치

```bash
pnpm install
```

### 개발 서버 실행

```bash
pnpm dev
```

### 타입 체크

```bash
pnpm check
```

### 테스트 실행

```bash
pnpm test
```

### 빌드

```bash
pnpm build
```

### 프로덕션 실행

```bash
pnpm start
```

## 📊 성능 최적화

### GPU 활용

```bash
# NVIDIA GPU 확인
nvidia-smi

# Ollama에서 GPU 사용 (자동)
ollama serve
```

### 메모리 최적화

```bash
# Ollama 메모리 제한
export OLLAMA_MEMORY_LIMIT=8000000000  # 8GB

# Stable Diffusion 메모리 최적화
./webui.sh --medvram  # 중간 메모리 사용
./webui.sh --lowvram  # 낮은 메모리 사용
```

### 모델 선택 가이드

| 모델 | 크기 | 속도 | 품질 | 권장 상황 |
|------|------|------|------|----------|
| Orca-mini | 2.0GB | ⚡⚡⚡ | ⭐⭐⭐ | 빠른 응답 필요 |
| Mistral | 3.8GB | ⚡⚡ | ⭐⭐⭐⭐ | 균형잡힌 성능 |
| Llama2 | 3.8GB | ⚡ | ⭐⭐⭐⭐⭐ | 고품질 응답 필요 |
| Neural-chat | 3.8GB | ⚡⚡ | ⭐⭐⭐⭐ | 대화 최적화 |

## 🐛 문제 해결

자세한 문제 해결 가이드는 [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)를 참고하세요.

### 일반적인 문제

**Q: "Ollama에 연결할 수 없습니다" 오류**
A: Ollama 서버가 실행 중인지 확인하세요.
```bash
curl http://localhost:11434/api/tags
```

**Q: 응답이 느립니다**
A: GPU를 사용하고 있는지 확인하고, 더 가벼운 모델을 선택하세요.
```bash
ollama pull orca-mini
```

**Q: 메모리 부족 오류**
A: 메모리 제한을 설정하거나 더 작은 모델을 사용하세요.
```bash
export OLLAMA_MEMORY_LIMIT=4000000000
```

## 📖 추가 문서

- [완전 독립형 AI 설정 가이드](./SETUP_INDEPENDENT_AI.md)
- [문제 해결 가이드](./TROUBLESHOOTING.md)
- [개발자 가이드](./docs/DEVELOPER.md)

## 🤝 기여

버그 리포트, 기능 제안, 풀 리퀘스트를 환영합니다!

1. 저장소를 포크합니다
2. 기능 브랜치를 생성합니다 (`git checkout -b feature/amazing-feature`)
3. 변경사항을 커밋합니다 (`git commit -m 'Add amazing feature'`)
4. 브랜치에 푸시합니다 (`git push origin feature/amazing-feature`)
5. 풀 리퀘스트를 생성합니다

## 📄 라이선스

MIT License - 자유롭게 사용, 수정, 배포할 수 있습니다.

## 🙏 감사의 말

이 프로젝트는 다음 오픈소스 프로젝트를 기반으로 합니다:

- [Ollama](https://ollama.ai) - 로컬 LLM 실행
- [Stable Diffusion](https://github.com/CompVis/stable-diffusion) - 이미지 생성
- [Whisper](https://github.com/openai/whisper) - 음성 인식
- [Piper](https://github.com/rhasspy/piper) - 음성 생성
- [React](https://react.dev) - UI 프레임워크
- [tRPC](https://trpc.io) - 타입 안전 API
- [Tailwind CSS](https://tailwindcss.com) - 스타일링

## 📞 지원

문제가 발생하면:

1. [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)를 확인하세요
2. [GitHub Issues](https://github.com/hdongug/Mini-AI/issues)에 보고하세요
3. 상세한 오류 메시지와 시스템 정보를 포함해주세요

---

**MINI - 완전 독립형 AI 대화 플랫폼** 🚀

외부 의존성 없이 로컬에서 강력한 AI를 경험하세요.
