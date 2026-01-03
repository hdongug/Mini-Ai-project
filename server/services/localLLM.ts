/**
 * 로컬 LLM 서비스 - Ollama를 통한 완전 독립형 AI
 * 외부 API 의존성 없이 로컬에서 실행되는 오픈소스 모델 사용
 */

import axios, { AxiosInstance } from "axios";

interface OllamaGenerateRequest {
  model: string;
  prompt: string;
  stream?: boolean;
  temperature?: number;
  top_p?: number;
  top_k?: number;
}

interface OllamaGenerateResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
}

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface LocalLLMResponse {
  content: string;
  model: string;
  tokens: number;
}

class LocalLLMService {
  private client: AxiosInstance;
  private ollamaUrl: string;
  private defaultModel: string;
  private isServerAvailable: boolean = false;

  constructor(ollamaUrl: string = "http://localhost:11434", defaultModel: string = "mistral") {
    this.ollamaUrl = ollamaUrl;
    this.defaultModel = defaultModel;
    this.client = axios.create({
      baseURL: ollamaUrl,
      timeout: 300000, // 5분 타임아웃 (LLM 생성 시간 고려)
    });
  }

  /**
   * 모델 사용 가능 여부 확인
   */
  async checkModelAvailability(model: string): Promise<boolean> {
    try {
      const response = await this.client.get("/api/tags");
      const models = response.data.models || [];
      return models.some((m: any) => m.name === model);
    } catch (error) {
      console.error(`Failed to check model availability: ${error}`);
      return false;
    }
  }

  /**
   * 사용 가능한 모델 목록 조회
   */
  async listAvailableModels(): Promise<string[]> {
    try {
      const response = await this.client.get("/api/tags");
      const models = response.data.models || [];
      return models.map((m: any) => m.name);
    } catch (error) {
      console.error(`Failed to list models: ${error}`);
      return [];
    }
  }

  /**
   * 모델 다운로드 (처음 사용 시)
   */
  async pullModel(model: string): Promise<boolean> {
    try {
      console.log(`Pulling model: ${model}`);
      const response = await this.client.post("/api/pull", { name: model });
      console.log(`Model ${model} pulled successfully`);
      return true;
    } catch (error) {
      console.error(`Failed to pull model ${model}: ${error}`);
      return false;
    }
  }

  /**
   * 단순 텍스트 생성
   */
  async generate(
    prompt: string,
    model: string = this.defaultModel,
    options?: {
      temperature?: number;
      top_p?: number;
      top_k?: number;
    }
  ): Promise<LocalLLMResponse> {
    try {
      // 서버 가용성 확인
      const isAvailable = await this.checkServerStatus();
      if (!isAvailable) {
        console.warn("Ollama server not available, using fallback response");
        return this.getFallbackResponse(prompt);
      }

      const request: OllamaGenerateRequest = {
        model,
        prompt,
        stream: false,
        temperature: options?.temperature || 0.7,
        top_p: options?.top_p || 0.9,
        top_k: options?.top_k || 40,
      };

      console.log(`Generating text with model ${model}`);
      const response = await this.client.post<OllamaGenerateResponse>("/api/generate", request);

      return {
        content: response.data.response,
        model: response.data.model,
        tokens: this.estimateTokens(response.data.response),
      };
    } catch (error) {
      console.error(`Failed to generate text: ${error}`);
      // 에러 발생 시 폴백 응답 반환
      return this.getFallbackResponse(prompt);
    }
  }

  /**
   * 스트리밍 텍스트 생성 (실시간 응답)
   */
  async generateStream(
    prompt: string,
    onChunk: (chunk: string) => void,
    model: string = this.defaultModel,
    options?: {
      temperature?: number;
      top_p?: number;
      top_k?: number;
    }
  ): Promise<LocalLLMResponse> {
    try {
      // 서버 가용성 확인
      const isAvailable = await this.checkServerStatus();
      if (!isAvailable) {
        console.warn("Ollama server not available, using fallback response");
        const fallback = this.getFallbackResponse(prompt);
        onChunk(fallback.content);
        return fallback;
      }

      const request: OllamaGenerateRequest = {
        model,
        prompt,
        stream: true,
        temperature: options?.temperature || 0.7,
        top_p: options?.top_p || 0.9,
        top_k: options?.top_k || 40,
      };

      console.log(`Generating stream with model ${model}`);
      const response = await this.client.post("/api/generate", request, {
        responseType: "stream",
      });

      let fullResponse = "";
      let totalTokens = 0;

      return new Promise((resolve, reject) => {
        response.data.on("data", (chunk: Buffer) => {
          try {
            const lines = chunk.toString().split("\n").filter((line) => line.trim());
            for (const line of lines) {
              const data = JSON.parse(line) as OllamaGenerateResponse;
              fullResponse += data.response;
              totalTokens = this.estimateTokens(fullResponse);
              onChunk(data.response);

              if (data.done) {
                resolve({
                  content: fullResponse,
                  model: data.model,
                  tokens: totalTokens,
                });
              }
            }
          } catch (error) {
            console.error(`Error parsing stream data: ${error}`);
            reject(error);
          }
        });

        response.data.on("error", (error: Error) => {
          console.error(`Stream error: ${error}`);
          reject(error);
        });

        // 타임아웃 처리
        setTimeout(() => {
          if (!fullResponse) {
            reject(new Error("Stream timeout"));
          }
        }, 300000);
      });
    } catch (error) {
      console.error(`Failed to generate stream: ${error}`);
      // 에러 발생 시 폴백 응답 반환
      const fallback = this.getFallbackResponse(prompt);
      onChunk(fallback.content);
      return fallback;
    }
  }

  /**
   * 대화형 채팅 (메시지 히스토리 포함)
   */
  async chat(
    messages: Message[],
    model: string = this.defaultModel,
    options?: {
      temperature?: number;
      top_p?: number;
      top_k?: number;
    }
  ): Promise<LocalLLMResponse> {
    try {
      // 서버 가용성 확인
      const isAvailable = await this.checkServerStatus();
      if (!isAvailable) {
        console.warn("Ollama server not available, using fallback response");
        const lastUserMessage = messages.filter((m) => m.role === "user").pop();
        return this.getFallbackResponse(lastUserMessage?.content || "");
      }

      // 메시지를 프롬프트로 변환
      const prompt = this.formatMessagesToPrompt(messages);

      return await this.generate(prompt, model, options);
    } catch (error) {
      console.error(`Failed to chat: ${error}`);
      // 에러 발생 시 폴백 응답 반환
      const lastUserMessage = messages.filter((m) => m.role === "user").pop();
      return this.getFallbackResponse(lastUserMessage?.content || "");
    }
  }

  /**
   * 대화형 채팅 (스트리밍)
   */
  async chatStream(
    messages: Message[],
    onChunk: (chunk: string) => void,
    model: string = this.defaultModel,
    options?: {
      temperature?: number;
      top_p?: number;
      top_k?: number;
    }
  ): Promise<LocalLLMResponse> {
    try {
      const prompt = this.formatMessagesToPrompt(messages);
      return await this.generateStream(prompt, onChunk, model, options);
    } catch (error) {
      console.error(`Failed to chat stream: ${error}`);
      // 에러 발생 시 폴백 응답 반환
      const lastUserMessage = messages.filter((m) => m.role === "user").pop();
      const fallback = this.getFallbackResponse(lastUserMessage?.content || "");
      onChunk(fallback.content);
      return fallback;
    }
  }

  /**
   * 메시지 배열을 프롬프트로 변환
   */
  private formatMessagesToPrompt(messages: Message[]): string {
    return messages
      .map((msg) => {
        const role = msg.role.charAt(0).toUpperCase() + msg.role.slice(1);
        return `${role}: ${msg.content}`;
      })
      .join("\n") + "\nAssistant:";
  }

  /**
   * 폴백 응답 (서버 불가능 시)
   */
  private getFallbackResponse(userMessage: string): LocalLLMResponse {
    const fallbackResponses: { [key: string]: string } = {
      hello: "안녕하세요! 저는 MINI AI 어시스턴트입니다. Ollama 서버가 현재 연결되지 않아 기본 응답을 제공하고 있습니다.",
      help: "도움이 필요하신가요? MINI AI 플랫폼의 설정 방법은 SETUP_INDEPENDENT_AI.md 파일을 참고하세요.",
      default:
        "죄송합니다. 현재 로컬 LLM 서버(Ollama)에 연결할 수 없습니다. SETUP_INDEPENDENT_AI.md를 참고하여 Ollama를 설치하고 실행해주세요.",
    };

    const lowerMessage = userMessage.toLowerCase();
    let response = fallbackResponses.default;

    if (lowerMessage.includes("hello") || lowerMessage.includes("안녕")) {
      response = fallbackResponses.hello;
    } else if (lowerMessage.includes("help") || lowerMessage.includes("도움")) {
      response = fallbackResponses.help;
    }

    return {
      content: response,
      model: "fallback",
      tokens: this.estimateTokens(response),
    };
  }

  /**
   * 토큰 수 추정 (대략적인 계산)
   * 실제 토큰 수는 모델마다 다를 수 있음
   */
  private estimateTokens(text: string): number {
    // 평균적으로 1 토큰 ≈ 4 문자
    return Math.ceil(text.length / 4);
  }

  /**
   * 모델 정보 조회
   */
  async getModelInfo(model: string): Promise<any> {
    try {
      const response = await this.client.post("/api/show", { name: model });
      return response.data;
    } catch (error) {
      console.error(`Failed to get model info: ${error}`);
      return null;
    }
  }

  /**
   * Ollama 서버 상태 확인
   */
  async checkServerStatus(): Promise<boolean> {
    try {
      const response = await this.client.get("/api/tags", { timeout: 5000 });
      this.isServerAvailable = true;
      return true;
    } catch (error) {
      console.warn(`Ollama server is not available: ${error}`);
      this.isServerAvailable = false;
      return false;
    }
  }

  /**
   * 캐시된 서버 상태 반환
   */
  getServerStatus(): boolean {
    return this.isServerAvailable;
  }
}

// 싱글톤 인스턴스
let localLLMInstance: LocalLLMService | null = null;

export function initializeLocalLLM(
  ollamaUrl?: string,
  defaultModel?: string
): LocalLLMService {
  if (!localLLMInstance) {
    localLLMInstance = new LocalLLMService(ollamaUrl, defaultModel);
  }
  return localLLMInstance;
}

export function getLocalLLM(): LocalLLMService {
  if (!localLLMInstance) {
    localLLMInstance = new LocalLLMService();
  }
  return localLLMInstance;
}

export type { LocalLLMResponse, Message };
export { LocalLLMService };
