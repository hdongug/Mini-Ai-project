import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Streamdown } from "streamdown";
import { Loader2, Send, Trash2, Plus, Mic, Image as ImageIcon } from "lucide-react";
import { useLocation } from "wouter";

export default function Chat() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Queries
  const { data: conversations } = trpc.chat.listConversations.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: conversationData } = trpc.chat.getConversation.useQuery(
    { conversationId: selectedConversationId! },
    { enabled: !!selectedConversationId }
  );

  const { data: userSettings } = trpc.chat.getUserSettings.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Mutations
  const createConvMutation = trpc.chat.createConversation.useMutation();
  const sendMessageMutation = trpc.chat.sendMessage.useMutation();
  const deleteConvMutation = trpc.chat.deleteConversation.useMutation();
  const generateImageMutation = trpc.chat.generateImage.useMutation();
  const transcribeAudioMutation = trpc.chat.transcribeAudio.useMutation();

  // Update messages when conversation changes
  useEffect(() => {
    if (conversationData?.messages) {
      setMessages(conversationData.messages);
      scrollToBottom();
    }
  }, [conversationData?.messages]);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Create new conversation
  const handleNewConversation = async () => {
    try {
      const result = await createConvMutation.mutateAsync({
        title: `Chat ${new Date().toLocaleDateString()}`,
        model: userSettings?.defaultModel || "gpt-4o-mini",
      });
      setSelectedConversationId(result.id);
      setMessages([]);
      setInputValue("");
    } catch (error) {
      console.error("Failed to create conversation:", error);
    }
  };

  // Send message
  const handleSendMessage = async () => {
    if (!inputValue.trim() || !selectedConversationId || isLoading) return;

    const userMessage = inputValue;
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await sendMessageMutation.mutateAsync({
        conversationId: selectedConversationId,
        message: userMessage,
      });

      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: "user", content: userMessage, createdAt: new Date() },
        { id: Date.now() + 1, role: "assistant", content: response.aiResponse, createdAt: new Date() },
      ]);
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setIsLoading(false);
      scrollToBottom();
    }
  };

  // Delete conversation
  const handleDeleteConversation = async (convId: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;

    try {
      await deleteConvMutation.mutateAsync({ conversationId: convId });
      if (selectedConversationId === convId) {
        setSelectedConversationId(null);
        setMessages([]);
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    }
  };

  // Generate image
  const handleGenerateImage = async () => {
    if (!inputValue.trim() || !selectedConversationId) return;

    const prompt = inputValue;
    setInputValue("");
    setIsLoading(true);

    try {
      const result = await generateImageMutation.mutateAsync({
        conversationId: selectedConversationId,
        prompt,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: `Generated image: ${prompt}`,
          imageUrl: result.imageUrl,
          createdAt: new Date(),
        },
      ]);
    } catch (error) {
      console.error("Failed to generate image:", error);
    } finally {
      setIsLoading(false);
      scrollToBottom();
    }
  };

  // Record audio
  const handleRecordAudio = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Your browser does not support audio recording");
      return;
    }

    try {
      if (!isRecording) {
        setIsRecording(true);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        const chunks: BlobPart[] = [];

        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunks, { type: "audio/webm" });
          // Upload blob to storage and get URL, then transcribe
          // This is a simplified version - you'd need to upload to S3 first
          console.log("Audio recorded:", blob);
        };

        mediaRecorder.start();
        setTimeout(() => {
          mediaRecorder.stop();
          setIsRecording(false);
          stream.getTracks().forEach((track) => track.stop());
        }, 5000);
      }
    } catch (error) {
      console.error("Failed to record audio:", error);
      setIsRecording(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <h1 className="text-6xl font-black mb-4">MINI</h1>
          <p className="text-xl mb-8">Please log in to continue</p>
          <Button onClick={() => setLocation("/")}>Go to Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-b md:border-r-4 border-black p-6 md:p-8 bg-white">
        <div className="mb-8">
          <h2 className="text-3xl font-black mb-4 brutal-text">CONVERSATIONS</h2>
          <Button
            onClick={handleNewConversation}
            className="w-full brutal-border mb-4 flex items-center justify-center gap-2"
          >
            <Plus size={20} /> NEW
          </Button>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {conversations?.map((conv) => (
            <div
              key={conv.id}
              className={`p-3 cursor-pointer border-2 border-black transition-all ${
                selectedConversationId === conv.id ? "bg-black text-white" : "hover:bg-gray-100"
              }`}
              onClick={() => setSelectedConversationId(conv.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{conv.title}</p>
                  <p className="text-xs opacity-75">{conv.model}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(conv.id);
                  }}
                  className="p-1 hover:bg-red-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {selectedConversationId ? (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <h3 className="text-4xl font-black mb-4">START CONVERSATION</h3>
                    <p className="text-lg opacity-75">Type your message below to begin</p>
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-2xl brutal-border ${
                        msg.role === "user"
                          ? "bg-black text-white"
                          : "bg-white text-black border-black"
                      } p-4`}
                    >
                      {msg.imageUrl && (
                        <img src={msg.imageUrl} alt="Generated" className="mb-4 max-w-full" />
                      )}
                      <Streamdown>{msg.content}</Streamdown>
                    </div>
                  </div>
                ))
              )}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 text-black">
                    <Loader2 className="animate-spin" size={20} />
                    <span className="font-bold">AI is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="border-t-4 border-black p-6 md:p-8 bg-white">
              <div className="flex gap-2 mb-4">
                <Button
                  onClick={handleRecordAudio}
                  className={`brutal-border flex items-center gap-2 ${
                    isRecording ? "bg-red-500 text-white" : ""
                  }`}
                  disabled={isLoading}
                >
                  <Mic size={20} /> {isRecording ? "RECORDING..." : "VOICE"}
                </Button>
                <Button
                  onClick={handleGenerateImage}
                  className="brutal-border flex items-center gap-2"
                  disabled={isLoading || !inputValue.trim()}
                >
                  <ImageIcon size={20} /> IMAGE
                </Button>
              </div>

              <div className="flex gap-2">
                <textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Type your message..."
                  className="flex-1 brutal-border p-4 font-mono resize-none"
                  rows={3}
                  disabled={isLoading}
                />
                <Button
                  onClick={handleSendMessage}
                  className="brutal-border flex items-center justify-center"
                  disabled={isLoading || !inputValue.trim()}
                >
                  <Send size={20} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-5xl font-black mb-4">NO CONVERSATION</h2>
              <p className="text-lg mb-8 opacity-75">Create a new conversation to start chatting</p>
              <Button onClick={handleNewConversation} className="brutal-border text-lg py-3 px-6">
                CREATE CONVERSATION
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
