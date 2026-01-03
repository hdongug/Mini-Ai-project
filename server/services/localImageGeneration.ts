/**
 * 로컬 이미지 생성 서비스 - Stable Diffusion 기반
 * 외부 API 없이 로컬에서 이미지 생성
 */

import axios, { AxiosInstance } from "axios";
import * as fs from "fs";
import * as path from "path";

interface StableDiffusionRequest {
  prompt: string;
  negative_prompt?: string;
  steps?: number;
  cfg_scale?: number;
  width?: number;
  height?: number;
  seed?: number;
  sampler_name?: string;
}

interface StableDiffusionResponse {
  images: string[]; // Base64 encoded images
  info: string;
}

interface LocalImageGenerationResponse {
  imageUrl: string;
  prompt: string;
  generatedAt: Date;
  model: string;
}

class LocalImageGenerationService {
  private client: AxiosInstance;
  private diffusionUrl: string;
  private storageDir: string;

  constructor(
    diffusionUrl: string = "http://localhost:7860",
    storageDir: string = "./data/generated-images"
  ) {
    this.diffusionUrl = diffusionUrl;
    this.storageDir = storageDir;
    this.client = axios.create({
      baseURL: diffusionUrl,
      timeout: 300000, // 5분 타임아웃
    });

    // 저장소 디렉토리 생성
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
  }

  /**
   * 텍스트 프롬프트로 이미지 생성
   */
  async generateImage(
    prompt: string,
    options?: {
      negativePrompt?: string;
      steps?: number;
      cfgScale?: number;
      width?: number;
      height?: number;
      seed?: number;
      samplerName?: string;
    }
  ): Promise<LocalImageGenerationResponse> {
    try {
      const request: StableDiffusionRequest = {
        prompt,
        negative_prompt: options?.negativePrompt || "blurry, low quality, distorted",
        steps: options?.steps || 20,
        cfg_scale: options?.cfgScale || 7.5,
        width: options?.width || 512,
        height: options?.height || 512,
        seed: options?.seed || -1,
        sampler_name: options?.samplerName || "Euler",
      };

      console.log(`Generating image with prompt: ${prompt}`);

      const response = await this.client.post<StableDiffusionResponse>(
        "/api/txt2img",
        request
      );

      if (!response.data.images || response.data.images.length === 0) {
        throw new Error("No images generated");
      }

      // Base64 이미지를 파일로 저장
      const imageBase64 = response.data.images[0];
      const imageBuffer = Buffer.from(imageBase64, "base64");
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.png`;
      const filePath = path.join(this.storageDir, fileName);

      fs.writeFileSync(filePath, imageBuffer);

      return {
        imageUrl: `/api/images/${fileName}`,
        prompt,
        generatedAt: new Date(),
        model: "Stable Diffusion",
      };
    } catch (error) {
      console.error(`Failed to generate image: ${error}`);
      throw new Error(`Image generation failed: ${error}`);
    }
  }

  /**
   * 이미지 편집 (기존 이미지 기반)
   */
  async editImage(
    imagePath: string,
    maskPath: string,
    prompt: string,
    options?: {
      negativePrompt?: string;
      steps?: number;
      cfgScale?: number;
      denoisingStrength?: number;
    }
  ): Promise<LocalImageGenerationResponse> {
    try {
      // 이미지를 Base64로 변환
      const imageBuffer = fs.readFileSync(imagePath);
      const imageBase64 = imageBuffer.toString("base64");

      const maskBuffer = fs.readFileSync(maskPath);
      const maskBase64 = maskBuffer.toString("base64");

      const request = {
        init_images: [imageBase64],
        mask: maskBase64,
        prompt,
        negative_prompt: options?.negativePrompt || "blurry, low quality",
        steps: options?.steps || 20,
        cfg_scale: options?.cfgScale || 7.5,
        denoising_strength: options?.denoisingStrength || 0.75,
      };

      console.log(`Editing image with prompt: ${prompt}`);

      const response = await this.client.post<StableDiffusionResponse>(
        "/api/img2img",
        request
      );

      if (!response.data.images || response.data.images.length === 0) {
        throw new Error("No images generated");
      }

      const imageBase64Result = response.data.images[0];
      const imageBuffer2 = Buffer.from(imageBase64Result, "base64");
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.png`;
      const filePath = path.join(this.storageDir, fileName);

      fs.writeFileSync(filePath, imageBuffer2);

      return {
        imageUrl: `/api/images/${fileName}`,
        prompt,
        generatedAt: new Date(),
        model: "Stable Diffusion (Inpainting)",
      };
    } catch (error) {
      console.error(`Failed to edit image: ${error}`);
      throw new Error(`Image editing failed: ${error}`);
    }
  }

  /**
   * 사용 가능한 샘플러 목록 조회
   */
  async getAvailableSamplers(): Promise<string[]> {
    try {
      const response = await this.client.get("/api/samplers");
      return response.data.map((s: any) => s.name);
    } catch (error) {
      console.error(`Failed to get samplers: ${error}`);
      return ["Euler", "DPM++ 2M Karras", "Heun"];
    }
  }

  /**
   * 사용 가능한 모델 목록 조회
   */
  async getAvailableModels(): Promise<string[]> {
    try {
      const response = await this.client.get("/api/sd-models");
      return response.data.map((m: any) => m.title);
    } catch (error) {
      console.error(`Failed to get models: ${error}`);
      return [];
    }
  }

  /**
   * 현재 모델 변경
   */
  async switchModel(modelName: string): Promise<boolean> {
    try {
      await this.client.post("/api/options", {
        sd_model_checkpoint: modelName,
      });
      console.log(`Switched to model: ${modelName}`);
      return true;
    } catch (error) {
      console.error(`Failed to switch model: ${error}`);
      return false;
    }
  }

  /**
   * 서버 상태 확인
   */
  async checkServerStatus(): Promise<boolean> {
    try {
      await this.client.get("/api/progress");
      return true;
    } catch (error) {
      console.error(`Stable Diffusion server is not available: ${error}`);
      return false;
    }
  }

  /**
   * 생성된 이미지 조회
   */
  getImagePath(fileName: string): string {
    return path.join(this.storageDir, fileName);
  }

  /**
   * 이미지 파일 존재 여부 확인
   */
  imageExists(fileName: string): boolean {
    const filePath = this.getImagePath(fileName);
    return fs.existsSync(filePath);
  }

  /**
   * 이미지 파일 읽기
   */
  readImage(fileName: string): Buffer {
    const filePath = this.getImagePath(fileName);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Image not found: ${fileName}`);
    }
    return fs.readFileSync(filePath);
  }

  /**
   * 생성된 이미지 목록 조회
   */
  listGeneratedImages(limit: number = 50): string[] {
    try {
      const files = fs.readdirSync(this.storageDir);
      return files
        .filter((f) => f.endsWith(".png"))
        .sort()
        .reverse()
        .slice(0, limit);
    } catch (error) {
      console.error(`Failed to list images: ${error}`);
      return [];
    }
  }

  /**
   * 이미지 삭제
   */
  deleteImage(fileName: string): boolean {
    try {
      const filePath = this.getImagePath(fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to delete image: ${error}`);
      return false;
    }
  }
}

// 싱글톤 인스턴스
let imageGenerationInstance: LocalImageGenerationService | null = null;

export function initializeImageGeneration(
  diffusionUrl?: string,
  storageDir?: string
): LocalImageGenerationService {
  if (!imageGenerationInstance) {
    imageGenerationInstance = new LocalImageGenerationService(diffusionUrl, storageDir);
  }
  return imageGenerationInstance;
}

export function getImageGeneration(): LocalImageGenerationService {
  if (!imageGenerationInstance) {
    imageGenerationInstance = new LocalImageGenerationService();
  }
  return imageGenerationInstance;
}

export type { LocalImageGenerationResponse };
export { LocalImageGenerationService };
