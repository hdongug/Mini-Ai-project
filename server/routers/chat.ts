import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { getLocalLLM } from "../services/localLLM";
import { getImageGeneration } from "../services/localImageGeneration";
import { getSpeechService } from "../services/localSpeech";
import { notifyOwner } from "../_core/notification";
import {
  getUserConversations,
  getConversationById,
  createConversation,
  deleteConversation,
  getConversationMessages,
  addMessage,
  getUserSettings,
  createOrUpdateUserSettings,
  addImageGeneration,
} from "../db";

const KEYWORDS_FOR_NOTIFICATION = ["urgent", "critical", "important", "alert", "emergency"];

function shouldNotifyOwner(content: string): boolean {
  const lowerContent = content.toLowerCase();
  return KEYWORDS_FOR_NOTIFICATION.some((keyword) => lowerContent.includes(keyword));
}

export const chatRouter = router({
  // Get all conversations for the current user
  listConversations: protectedProcedure.query(async ({ ctx }) => {
    try {
      const conversations = await getUserConversations(ctx.user.id);
      return conversations;
    } catch (error) {
      console.error("Failed to list conversations:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to list conversations",
      });
    }
  }),

  // Get a specific conversation with all messages
  getConversation: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const conversation = await getConversationById(input.conversationId, ctx.user.id);
        if (!conversation) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Conversation not found",
          });
        }

        const messages = await getConversationMessages(input.conversationId);
        return { conversation, messages };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Failed to get conversation:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get conversation",
        });
      }
    }),

  // Create a new conversation
  createConversation: protectedProcedure
    .input(z.object({ title: z.string().optional(), model: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const title = input.title || `Conversation ${new Date().toLocaleDateString()}`;
        const model = input.model || "mistral";

        await createConversation(ctx.user.id, title, model);
        const conversations = await getUserConversations(ctx.user.id);
        return conversations[0];
      } catch (error) {
        console.error("Failed to create conversation:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create conversation",
        });
      }
    }),

  // Delete a conversation
  deleteConversation: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        await deleteConversation(input.conversationId, ctx.user.id);
        return { success: true };
      } catch (error) {
        console.error("Failed to delete conversation:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete conversation",
        });
      }
    }),

  // Send a message and get AI response (using local LLM)
  sendMessage: protectedProcedure
    .input(
      z.object({
        conversationId: z.number(),
        message: z.string(),
        imageUrl: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Verify conversation ownership
        const conversation = await getConversationById(input.conversationId, ctx.user.id);
        if (!conversation) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Conversation not found",
          });
        }

        // Add user message
        await addMessage(input.conversationId, "user", input.message, input.imageUrl);

        // Get conversation history
        const messages = await getConversationMessages(input.conversationId);

        // Prepare messages for local LLM
        const llmMessages = messages.map((msg) => ({
          role: msg.role as "user" | "assistant" | "system",
          content: msg.content,
        }));

        // Add current user message
        llmMessages.push({
          role: "user" as const,
          content: input.message,
        });

        // Get AI response from local LLM (Ollama)
        const llm = getLocalLLM();
        const aiResponse = await llm.chat(llmMessages, conversation.model);

        // Add AI response to database
        await addMessage(input.conversationId, "assistant", aiResponse.content);

        // Check if notification should be sent
        if (shouldNotifyOwner(input.message)) {
          await notifyOwner({
            title: "Important message detected in MINI",
            content: `User: ${input.message.substring(0, 100)}...`,
          });
        }

        return {
          userMessage: input.message,
          aiResponse: aiResponse.content,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("Failed to send message:", errorMessage);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Failed to send message: ${errorMessage}. Please ensure Ollama server is running at http://localhost:11434`,
        });
      }
    }),

  // Generate image from prompt (using local Stable Diffusion)
  generateImage: protectedProcedure
    .input(
      z.object({
        conversationId: z.number(),
        prompt: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Verify conversation ownership
        const conversation = await getConversationById(input.conversationId, ctx.user.id);
        if (!conversation) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Conversation not found",
          });
        }

        // Generate image using local Stable Diffusion
        const imageService = getImageGeneration();
        const imageResult = await imageService.generateImage(input.prompt, {
          steps: 20,
          cfgScale: 7.5,
          width: 512,
          height: 512,
        });

        // Save image generation to database
        await addImageGeneration(
          input.conversationId,
          ctx.user.id,
          input.prompt,
          imageResult.imageUrl
        );

        // Add image generation message to conversation
        await addMessage(
          input.conversationId,
          "assistant",
          `Generated image: ${input.prompt}`,
          imageResult.imageUrl
        );

        return {
          imageUrl: imageResult.imageUrl,
          prompt: input.prompt,
        };
      } catch (error) {
        console.error("Failed to generate image:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to generate image",
        });
      }
    }),

  // Transcribe audio to text (using local Whisper)
  transcribeAudio: protectedProcedure
    .input(
      z.object({
        audioUrl: z.string(),
        language: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Transcribe audio using local Whisper
        const speechService = getSpeechService();
        const transcriptionResult = await speechService.speechToText(input.audioUrl, {
          language: input.language,
        });

        return {
          text: transcriptionResult.text,
          language: transcriptionResult.language,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Failed to transcribe audio:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to transcribe audio",
        });
      }
    }),

  // Generate speech from text (using local Piper TTS)
  generateSpeech: protectedProcedure
    .input(
      z.object({
        text: z.string(),
        language: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const speechService = getSpeechService();
        const result = await speechService.textToSpeech(input.text, {
          language: input.language,
        });

        return {
          audioUrl: result.audioUrl,
          duration: result.duration,
        };
      } catch (error) {
        console.error("Failed to generate speech:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to generate speech",
        });
      }
    }),

  // Get user settings
  getUserSettings: protectedProcedure.query(async ({ ctx }) => {
    try {
      const settings = await getUserSettings(ctx.user.id);
      return settings || { userId: ctx.user.id, defaultModel: "mistral", theme: "light" };
    } catch (error) {
      console.error("Failed to get user settings:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to get user settings",
      });
    }
  }),

  // Update user settings
  updateUserSettings: protectedProcedure
    .input(
      z.object({
        defaultModel: z.string().optional(),
        theme: z.string().optional(),
        notificationsEnabled: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const data: Record<string, unknown> = {};
        if (input.defaultModel) data.defaultModel = input.defaultModel;
        if (input.theme) data.theme = input.theme;
        if (input.notificationsEnabled !== undefined)
          data.notificationsEnabled = input.notificationsEnabled ? 1 : 0;

        await createOrUpdateUserSettings(ctx.user.id, data);
        const settings = await getUserSettings(ctx.user.id);
        return settings;
      } catch (error) {
        console.error("Failed to update user settings:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update user settings",
        });
      }
    }),

  // Get available LLM models
  getAvailableLLMModels: publicProcedure.query(async () => {
    try {
      const llm = getLocalLLM();
      const models = await llm.listAvailableModels();
      return models.length > 0 ? models : ["mistral", "llama2", "neural-chat"];
    } catch (error) {
      console.error("Failed to get LLM models:", error);
      return ["mistral", "llama2", "neural-chat"];
    }
  }),

  // Check local services status
  checkServicesStatus: publicProcedure.query(async () => {
    try {
      const llm = getLocalLLM();
      const imageService = getImageGeneration();
      const speechService = getSpeechService();

      const llmStatus = await llm.checkServerStatus();
      const diffusionStatus = await imageService.checkServerStatus();
      const whisperStatus = await speechService.checkWhisperModel();
      const piperStatus = await speechService.checkPiperModel();

      return {
        llm: llmStatus,
        diffusion: diffusionStatus,
        whisper: whisperStatus,
        piper: piperStatus,
      };
    } catch (error) {
      console.error("Failed to check services status:", error);
      return {
        llm: false,
        diffusion: false,
        whisper: false,
        piper: false,
      };
    }
  }),
});
