# MINI AI 플랫폼 문제 해결 가이드

## 🔴 "Failed to send message" 오류

### 원인
이 오류는 Ollama 서버(로컬 LLM)에 연결할 수 없을 때 발생합니다.

### 해결 방법

#### 1단계: Ollama 서버 설치 및 실행 확인

```bash
# Ollama가 설치되어 있는지 확인
which ollama

# Ollama 서버 시작 (아직 실행 중이 아니라면)
ollama serve

# 다른 터미널에서 서버 상태 확인
curl http://localhost:11434/api/tags
```

**예상 응답:**
```json
{
  "models": [
    {
      "name": "mistral:latest",
      "modified_at": "2024-01-02T00:00:00.000Z",
      "size": 3800000000
    }
  ]
}
```

#### 2단계: 모델 다운로드

```bash
# 모델 다운로드
ollama pull mistral
ollama pull llama2
ollama pull neural-chat

# 다운로드된 모델 확인
ollama list
```

**예상 출력:**
```
NAME                  ID              SIZE      MODIFIED
mistral:latest        2dfb...          3.8 GB    2 hours ago
llama2:latest         78fb...          3.8 GB    1 day ago
neural-chat:latest    42ab...          3.8 GB    2 days ago
```

#### 3단계: MINI 애플리케이션 설정 확인

`.env.local` 파일에서 다음을 확인하세요:

```env
# LLM 설정 (Ollama)
LLM_API_URL=http://localhost:11434
LLM_MODEL=mistral
```

#### 4단계: 포트 확인

Ollama가 올바른 포트에서 실행 중인지 확인:

```bash
# 포트 11434가 사용 중인지 확인
netstat -tlnp | grep 11434

# 또는
lsof -i :11434
```

**예상 출력:**
```
LISTEN     0      128    127.0.0.1:11434    0.0.0.0:*    PROCESS_ID/ollama
```

### 빠른 진단

다음 명령어를 실행하여 모든 서비스 상태를 확인하세요:

```bash
# 1. Ollama 서버 상태
curl -s http://localhost:11434/api/tags | jq . || echo "❌ Ollama 서버 연결 실패"

# 2. 모델 확인
ollama list || echo "❌ Ollama 명령어 실패"

# 3. 테스트 요청
curl -X POST http://localhost:11434/api/generate \
  -H "Content-Type: application/json" \
  -d '{"model":"mistral","prompt":"Hello","stream":false}' \
  | jq . || echo "❌ 모델 생성 실패"
```

## 🟡 느린 응답 속도

### 원인
- GPU가 사용되지 않고 CPU만 사용 중
- 모델이 너무 큼
- 시스템 리소스 부족

### 해결 방법

#### GPU 활용 확인

```bash
# NVIDIA GPU 확인
nvidia-smi

# Ollama에서 GPU 사용 확인
# 로그에서 "Using GPU" 메시지 확인
tail -f ~/.ollama/logs/server.log | grep -i gpu
```

#### 더 가벼운 모델 사용

```bash
# 빠른 모델 다운로드
ollama pull orca-mini  # 매우 빠름 (3.3GB)
ollama pull phi        # 초고속 (2.7GB)

# .env.local 업데이트
LLM_MODEL=orca-mini
```

#### 메모리 최적화

```bash
# Ollama 메모리 제한 설정
export OLLAMA_MEMORY_LIMIT=8000000000  # 8GB로 제한

# 서버 재시작
ollama serve
```

## 🟠 "Stable Diffusion 연결 실패"

### 해결 방법

```bash
# 1. Stable Diffusion WebUI 설치 확인
cd stable-diffusion-webui

# 2. 서버 시작
./webui.sh --listen 127.0.0.1 --port 7860 --api

# 3. 상태 확인
curl http://localhost:7860/api/progress
```

## 🔵 "Whisper 모델 찾을 수 없음"

### 해결 방법

```bash
# 1. Whisper.cpp 설치 확인
cd whisper.cpp

# 2. 모델 다운로드
bash ./models/download-ggml-model.sh base

# 3. 경로 확인
ls -la ./models/ggml-base.bin
```

## 📊 성능 모니터링

### 리소스 사용량 확인

```bash
# 실시간 모니터링
watch -n 1 'echo "=== GPU ==="; nvidia-smi; echo "=== Memory ==="; free -h; echo "=== Disk ==="; df -h'

# 또는 더 상세한 GPU 모니터링
nvidia-smi dmon -s pucvmet
```

### 로그 확인

```bash
# Ollama 로그
tail -f ~/.ollama/logs/server.log

# MINI 애플리케이션 로그
# 브라우저 개발자 도구 (F12) → Console 탭에서 확인
```

## 🆘 추가 도움말

### 완전 재설정

문제가 계속되면 다음 단계를 따르세요:

```bash
# 1. 모든 서비스 중지
pkill ollama
pkill -f "stable-diffusion"

# 2. 캐시 삭제
rm -rf ~/.ollama
rm -rf ~/.cache/huggingface

# 3. 모델 재다운로드
ollama pull mistral

# 4. 서버 재시작
ollama serve
```

### Docker를 사용한 재설정

```bash
# Docker Compose로 모든 서비스 재시작
docker-compose down
docker-compose up -d

# 로그 확인
docker-compose logs -f
```

## ✅ 정상 작동 확인

다음 단계를 따라 모든 기능이 정상 작동하는지 확인하세요:

1. **Ollama 서버 확인**
   ```bash
   curl http://localhost:11434/api/tags
   ```
   ✅ 모델 목록이 반환되면 정상

2. **채팅 기능 테스트**
   - 웹 브라우저에서 http://localhost:3000 접속
   - "START CHATTING" 버튼 클릭
   - 메시지 입력 후 전송
   - AI 응답이 나타나면 정상

3. **이미지 생성 테스트**
   - 채팅 화면에서 🖼️ 버튼 클릭
   - 프롬프트 입력 후 생성
   - 이미지가 나타나면 정상

4. **음성 기능 테스트**
   - 채팅 화면에서 🎤 버튼 클릭
   - 음성 입력 후 전송
   - 텍스트로 변환되면 정상

## 📞 지원

문제가 해결되지 않으면:

1. GitHub Issues에 상세한 오류 메시지와 함께 보고
2. 다음 정보 포함:
   - OS 및 버전
   - GPU 정보 (nvidia-smi 출력)
   - 메모리 정보 (free -h 출력)
   - 에러 로그 (콘솔 및 파일 로그)

---

**MINI AI 플랫폼 문제 해결 가이드** 🚀
