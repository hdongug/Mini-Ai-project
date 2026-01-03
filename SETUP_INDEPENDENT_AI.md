# MINI 완전 독립형 AI 플랫폼 설정 가이드

이 가이드는 MINI를 완전히 독립적인 AI 플랫폼으로 설정하는 방법을 설명합니다. 모든 외부 API 의존성이 제거되고, 로컬 오픈소스 모델을 사용합니다.

## 📋 필수 요구사항

### 하드웨어
- **GPU**: NVIDIA GPU (CUDA 지원) 또는 AMD GPU (ROCm 지원)
  - 최소: 4GB VRAM
  - 권장: 8GB+ VRAM
- **CPU**: 최소 4코어 프로세서
- **RAM**: 최소 16GB
- **저장소**: 최소 50GB (모델 저장용)

### 소프트웨어
- Ubuntu 22.04 또는 동등한 Linux 배포판
- Docker & Docker Compose (선택사항)
- Node.js 22.13.0+
- Python 3.9+
- Git

## 🚀 설치 단계

### 1단계: Ollama 설치 (LLM 서버)

```bash
# Ollama 설치
curl https://ollama.ai/install.sh | sh

# Ollama 서버 시작
ollama serve

# 다른 터미널에서 모델 다운로드
ollama pull mistral
ollama pull llama2
ollama pull neural-chat

# 다운로드된 모델 확인
ollama list
```

**모델 선택 가이드:**
- **Mistral 7B** (권장): 빠르고 가벼움, 한국어 지원 양호
- **Llama 2 7B**: 높은 품질, 약간 느림
- **Neural Chat**: 대화 최적화, 빠른 응답

### 2단계: Stable Diffusion 설치 (이미지 생성)

```bash
# 저장소 클론
git clone https://github.com/AUTOMATIC1111/stable-diffusion-webui
cd stable-diffusion-webui

# 필수 패키지 설치
pip install -r requirements.txt

# 모델 다운로드 (처음 실행 시 자동)
# Stable Diffusion 1.5 또는 2.1 모델이 필요합니다

# WebUI 시작
./webui.sh --listen 127.0.0.1 --port 7860

# 또는 API 모드로 시작
./webui.sh --listen 127.0.0.1 --port 7860 --api
```

**모델 다운로드:**
1. Hugging Face에서 모델 다운로드: https://huggingface.co/runwayml/stable-diffusion-v1-5
2. `models/Stable-diffusion/` 디렉토리에 저장

### 3단계: Whisper.cpp 설치 (음성 인식)

```bash
# 저장소 클론
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp

# 컴파일
make

# 모델 다운로드
bash ./models/download-ggml-model.sh base

# 테스트
./main -f samples/jfk.wav
```

### 4단계: Piper TTS 설치 (음성 생성)

```bash
# Python 패키지 설치
pip install piper-tts

# 모델 다운로드 (처음 사용 시 자동)
piper --model ko_KR-kss-medium --output_file test.wav <<< "안녕하세요"

# 사용 가능한 모델 확인
piper --list-models
```

### 5단계: MINI 프로젝트 설정

```bash
# 프로젝트 디렉토리로 이동
cd /home/ubuntu/MINI

# 환경 변수 설정
cat > .env.local << EOF
# LLM 설정 (Ollama)
LLM_API_URL=http://localhost:11434
LLM_MODEL=mistral

# 이미지 생성 설정 (Stable Diffusion)
DIFFUSION_API_URL=http://localhost:7860
DIFFUSION_MODEL=sd-v1-5

# 음성 설정
WHISPER_MODEL_PATH=./models/whisper/ggml-base.bin
PIPER_MODEL_PATH=./models/piper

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

## 🐳 Docker를 사용한 설치 (권장)

모든 서비스를 Docker 컨테이너에서 실행하면 설정이 훨씬 간편합니다.

```bash
# docker-compose.yml 파일 생성
cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  ollama:
    image: ollama/ollama:latest
    container_name: mini-ollama
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0:11434
    command: serve

  stable-diffusion:
    image: ghcr.io/automatic1111/stable-diffusion-webui:latest
    container_name: mini-diffusion
    ports:
      - "7860:7860"
    volumes:
      - sd_models:/app/models
      - sd_outputs:/app/outputs
    environment:
      - CUDA_VISIBLE_DEVICES=0
    command: python -m launch --listen 0.0.0.0 --port 7860 --api

  mini-app:
    build: .
    container_name: mini-app
    ports:
      - "3000:3000"
    depends_on:
      - ollama
      - stable-diffusion
    environment:
      - LLM_API_URL=http://ollama:11434
      - DIFFUSION_API_URL=http://stable-diffusion:7860
      - DATABASE_URL=mysql://user:password@mysql:3306/mini
    volumes:
      - ./data:/app/data
    command: pnpm dev

  mysql:
    image: mysql:8.0
    container_name: mini-mysql
    environment:
      - MYSQL_ROOT_PASSWORD=root
      - MYSQL_DATABASE=mini
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

volumes:
  ollama_data:
  sd_models:
  sd_outputs:
  mysql_data:
EOF

# 서비스 시작
docker-compose up -d

# 모델 다운로드 (Ollama)
docker exec mini-ollama ollama pull mistral
docker exec mini-ollama ollama pull llama2

# 로그 확인
docker-compose logs -f
```

## ✅ 설정 확인

### 1. Ollama 확인

```bash
# Ollama 서버 상태 확인
curl http://localhost:11434/api/tags

# 응답 예시:
# {"models":[{"name":"mistral:latest","modified_at":"2024-01-02T00:00:00.000Z","size":3800000000}]}
```

### 2. Stable Diffusion 확인

```bash
# Stable Diffusion API 확인
curl http://localhost:7860/api/progress

# 응답 예시:
# {"progress":0,"eta_relative":0}
```

### 3. MINI 애플리케이션 확인

```bash
# 브라우저에서 접속
http://localhost:3000

# 또는 curl로 확인
curl http://localhost:3000/api/trpc/chat.checkServicesStatus
```

## 📊 성능 최적화

### GPU 활용 설정

#### NVIDIA GPU (CUDA)
```bash
# CUDA 설치 확인
nvidia-smi

# Ollama에서 GPU 사용
export CUDA_VISIBLE_DEVICES=0
ollama serve

# Stable Diffusion에서 GPU 사용
# webui.sh 실행 시 자동으로 감지됨
```

#### AMD GPU (ROCm)
```bash
# ROCm 설치
wget -q -O - https://repo.radeon.com/rocm/rocm.gpg.key | sudo apt-key add -

# Ollama에서 ROCm 사용
export OLLAMA_CUDA_COMPUTE_CAP=gfx90a
ollama serve
```

### 메모리 최적화

```bash
# Ollama 메모리 제한
export OLLAMA_MEMORY_LIMIT=8000000000  # 8GB

# Stable Diffusion 메모리 최적화
# webui.sh --medvram (중간 메모리 사용)
# webui.sh --lowvram (낮은 메모리 사용)
```

## 🔧 문제 해결

### Ollama 연결 실패

```bash
# Ollama 서버 상태 확인
ps aux | grep ollama

# 서버 재시작
pkill ollama
ollama serve

# 포트 확인
netstat -tlnp | grep 11434
```

### Stable Diffusion 시작 실패

```bash
# 의존성 확인
pip install -r requirements.txt

# CUDA 확인
python -c "import torch; print(torch.cuda.is_available())"

# 메모리 확인
free -h
```

### 음성 처리 오류

```bash
# Whisper 모델 확인
ls -la ./models/whisper/

# Piper 설치 확인
pip list | grep piper

# 테스트
echo "안녕하세요" | piper --model ko_KR-kss-medium --output_file test.wav
```

## 📈 모니터링

### 리소스 사용량 모니터링

```bash
# 실시간 모니터링
watch -n 1 'nvidia-smi; echo "---"; free -h; echo "---"; df -h'

# 또는 더 상세한 모니터링
nvidia-smi dmon -s pucvmet
```

### 로그 확인

```bash
# Ollama 로그
tail -f ~/.ollama/logs/server.log

# Stable Diffusion 로그
tail -f stable-diffusion-webui/logs/

# MINI 애플리케이션 로그
pnpm dev  # 콘솔에서 직접 확인
```

## 🎓 추가 리소스

- [Ollama 공식 문서](https://ollama.ai)
- [Stable Diffusion WebUI](https://github.com/AUTOMATIC1111/stable-diffusion-webui)
- [Whisper.cpp](https://github.com/ggerganov/whisper.cpp)
- [Piper TTS](https://github.com/rhasspy/piper)

## 💡 팁

1. **모델 선택**: 처음에는 Mistral 7B로 시작하고, 필요에 따라 다른 모델 추가
2. **메모리 관리**: 여러 모델을 동시에 로드하지 않도록 주의
3. **캐싱**: 자주 사용하는 응답은 캐싱하여 성능 향상
4. **배치 처리**: 많은 요청이 있을 때는 큐 시스템 구현 고려

## 🚨 주의사항

- **첫 실행**: 모델 다운로드에 시간이 걸릴 수 있습니다 (수십 분)
- **저장소**: 모델들이 많은 저장소를 차지합니다 (각 모델 3-7GB)
- **GPU 메모리**: 동시에 여러 작업을 실행할 때 메모리 부족 가능
- **인터넷**: 모델 다운로드 시 안정적인 인터넷 필요

---

완전 독립형 AI 플랫폼 MINI 설정이 완료되었습니다! 🎉
