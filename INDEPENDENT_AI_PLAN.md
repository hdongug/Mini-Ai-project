# MINI 완전 독립형 AI 플랫폼 재구성 계획

## 🎯 목표
외부 API(OpenAI, Manus 등) 의존성을 완전히 제거하고, 오픈소스 모델을 기반으로 한 순수 자체 제작 AI 시스템으로 재구성합니다.

## 📋 기술 스택 변경

### 이전 (외부 API 의존)
```
OpenAI API (GPT, DALL-E, Whisper)
    ↓
Manus 플랫폼 내장 API
    ↓
MINI 플랫폼
```

### 이후 (완전 독립형)
```
로컬 LLM (Ollama + Mistral/Llama)
    ↓
로컬 이미지 생성 (Stable Diffusion)
    ↓
로컬 음성 처리 (Whisper.cpp + Piper TTS)
    ↓
MINI 플랫폼 (자체 구현)
```

## 🔧 구현 기술 상세

### 1. 텍스트 생성 (LLM)
**선택: Ollama + Mistral 7B**

- **Ollama**: 로컬 LLM 실행 엔진
- **모델**: Mistral 7B (경량, 빠른 성능)
- **대안**: Llama 2, Neural Chat
- **통신**: HTTP REST API (Ollama 제공)

```
설치: curl https://ollama.ai/install.sh | sh
실행: ollama serve
모델 다운로드: ollama pull mistral
API 호출: POST http://localhost:11434/api/generate
```

### 2. 이미지 생성
**선택: Stable Diffusion (로컬 실행)**

- **프레임워크**: Stable Diffusion WebUI 또는 Invoke AI
- **GPU 활용**: CUDA/ROCm 지원
- **모델**: Stable Diffusion 1.5 또는 2.1
- **통신**: REST API 또는 WebSocket

```
설치: git clone https://github.com/AUTOMATIC1111/stable-diffusion-webui
실행: ./webui.sh
API 호출: POST http://localhost:7860/api/txt2img
```

### 3. 음성 처리

#### 음성 인식 (STT)
**선택: Whisper.cpp (로컬 실행)**

- **모델**: OpenAI Whisper (오픈소스)
- **장점**: 매우 정확, 오프라인 작동
- **언어**: 99개 언어 지원

```
설치: git clone https://github.com/ggerganov/whisper.cpp
컴파일: make
모델 다운로드: ./models/download-ggml-model.sh base
실행: ./main -f audio.wav
```

#### 음성 생성 (TTS)
**선택: Piper TTS**

- **모델**: 경량 신경망 기반
- **언어**: 한국어 포함 다국어 지원
- **속도**: 실시간 처리 가능

```
설치: pip install piper-tts
실행: echo "안녕하세요" | piper --model ko_KR-kss-medium --output_file output.wav
```

## 📁 프로젝트 구조 변경

```
MINI/
├── server/
│   ├── services/
│   │   ├── llm.ts              # Ollama 통합
│   │   ├── imageGeneration.ts  # Stable Diffusion 통합
│   │   ├── speechToText.ts     # Whisper.cpp 통합
│   │   └── textToSpeech.ts     # Piper TTS 통합
│   ├── routers/
│   │   └── chat.ts             # 수정된 채팅 라우터
│   └── _core/
│       └── localModels.ts      # 로컬 모델 관리
│
├── models/                      # 로컬 모델 저장소
│   ├── llm/                     # LLM 모델
│   ├── diffusion/               # Diffusion 모델
│   ├── whisper/                 # Whisper 모델
│   └── piper/                   # Piper 모델
│
├── docker/
│   ├── Dockerfile              # 컨테이너 설정
│   └── docker-compose.yml       # 다중 서비스 오케스트레이션
│
└── docs/
    └── SETUP.md                # 로컬 모델 설정 가이드
```

## 🚀 구현 단계

### Phase 1: Ollama LLM 통합
1. Ollama 서버 연동 코드 작성
2. 기존 `invokeLLM` 함수를 Ollama API로 대체
3. 모델 선택 옵션 구현 (Mistral, Llama 등)
4. 스트리밍 응답 구현

### Phase 2: Stable Diffusion 이미지 생성
1. Stable Diffusion WebUI 연동
2. 기존 `generateImage` 함수를 로컬 Diffusion으로 대체
3. 이미지 생성 파라미터 최적화
4. 캐싱 메커니즘 구현

### Phase 3: 음성 처리
1. Whisper.cpp를 통한 STT 구현
2. Piper를 통한 TTS 구현
3. 음성 파일 처리 파이프라인
4. 실시간 음성 스트리밍

### Phase 4: 통합 및 최적화
1. 모든 서비스 통합
2. 성능 최적화 (GPU 활용)
3. 에러 처리 및 폴백 메커니즘
4. 테스트 및 문서화

## 💾 저장소 구조

```
로컬 저장소:
- 대화 히스토리: SQLite/MySQL (기존 유지)
- 생성된 이미지: 로컬 디스크 + DB 메타데이터
- 음성 파일: 로컬 디스크 + DB 메타데이터
- 모델 캐시: ~/.ollama, ~/.cache/huggingface 등
```

## 🔐 보안 고려사항

1. **로컬 실행**: 모든 데이터가 로컬에서 처리되므로 개인정보 보호 강화
2. **API 보안**: 로컬 API는 localhost에서만 접근 가능하도록 제한
3. **모델 검증**: 다운로드한 모델의 체크섬 검증
4. **리소스 제한**: 메모리/GPU 사용량 모니터링

## 📊 성능 예상

| 작업 | 예상 시간 | 하드웨어 요구사항 |
|------|---------|-----------------|
| 텍스트 생성 (100 토큰) | 2-5초 | GPU 4GB+ |
| 이미지 생성 | 10-30초 | GPU 6GB+ |
| 음성 인식 (10초) | 1-3초 | CPU 충분 |
| 음성 생성 (10초) | 0.5-1초 | CPU 충분 |

## 🐳 Docker 배포

```dockerfile
FROM nvidia/cuda:12.1.0-runtime-ubuntu22.04

# 필수 도구 설치
RUN apt-get update && apt-get install -y \
    curl git nodejs npm python3 python3-pip

# Ollama 설치
RUN curl https://ollama.ai/install.sh | sh

# Whisper.cpp 설치
RUN git clone https://github.com/ggerganov/whisper.cpp && \
    cd whisper.cpp && make

# Piper TTS 설치
RUN pip install piper-tts

# Node 의존성
WORKDIR /app
COPY package*.json ./
RUN npm install

# 앱 복사 및 실행
COPY . .
EXPOSE 3000 11434 7860
CMD ["npm", "start"]
```

## 📝 설정 파일 예시

### .env.local
```env
# LLM 설정
LLM_API_URL=http://localhost:11434
LLM_MODEL=mistral

# 이미지 생성 설정
DIFFUSION_API_URL=http://localhost:7860
DIFFUSION_MODEL=sd-v1-5

# 음성 설정
WHISPER_MODEL_PATH=./models/whisper/ggml-base.bin
PIPER_MODEL_PATH=./models/piper/ko_KR-kss-medium.onnx

# 저장소 설정
STORAGE_PATH=./data/storage
MODEL_CACHE_PATH=./models
```

## ✅ 마이그레이션 체크리스트

- [ ] Ollama 서버 설정 및 테스트
- [ ] Stable Diffusion WebUI 설정 및 테스트
- [ ] Whisper.cpp 설정 및 테스트
- [ ] Piper TTS 설정 및 테스트
- [ ] 백엔드 API 재구현
- [ ] 프론트엔드 호환성 확인
- [ ] 성능 테스트 및 최적화
- [ ] 문서화 완료
- [ ] Docker 이미지 빌드 및 테스트

## 🎓 참고 자료

- [Ollama 공식 문서](https://ollama.ai)
- [Stable Diffusion WebUI](https://github.com/AUTOMATIC1111/stable-diffusion-webui)
- [Whisper.cpp](https://github.com/ggerganov/whisper.cpp)
- [Piper TTS](https://github.com/rhasspy/piper)
- [Mistral AI 모델](https://mistral.ai)

## 💡 장점

✅ **완전한 독립성**: 외부 서비스 의존성 없음
✅ **개인정보 보호**: 모든 데이터가 로컬에서 처리
✅ **비용 절감**: API 비용 없음
✅ **커스터마이징**: 모델 및 파라미터 완전 제어
✅ **오프라인 작동**: 인터넷 연결 불필요

## ⚠️ 고려사항

⚠️ **하드웨어 요구**: GPU 필수 (최소 4GB VRAM)
⚠️ **초기 설정 복잡**: 여러 모델 설치 필요
⚠️ **응답 속도**: 클라우드 API보다 느릴 수 있음
⚠️ **메모리 사용**: 로컬 모델 실행으로 인한 높은 메모리 사용
