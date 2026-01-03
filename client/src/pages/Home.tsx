import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { MessageSquare, Zap, Mic, Image as ImageIcon } from "lucide-react";

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Header */}
      <header className="border-b-4 border-black p-6 md:p-8">
        <div className="container flex items-center justify-between">
          <h1 className="text-4xl md:text-5xl font-black brutal-text">MINI</h1>
          <nav className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="font-bold">{user?.name}</span>
                <Button
                  onClick={() => setLocation("/chat")}
                  className="brutal-border"
                >
                  CHAT
                </Button>
                <Button
                  onClick={logout}
                  className="brutal-border"
                >
                  LOGOUT
                </Button>
              </>
            ) : (
              <Button
                onClick={() => (window.location.href = getLoginUrl())}
                className="brutal-border"
              >
                LOGIN
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 md:py-32 px-6 md:px-8 border-b-4 border-black">
        <div className="container">
          <div className="max-w-4xl">
            <h2 className="text-6xl md:text-8xl font-black brutal-text mb-8">
              AI CONVERSATION
            </h2>
            <p className="text-xl md:text-2xl font-bold mb-12 max-w-2xl">
              LIGHTWEIGHT. FAST. POWERFUL.
            </p>
            <div className="flex gap-4 flex-wrap">
              {isAuthenticated ? (
                <Button
                  onClick={() => setLocation("/chat")}
                  className="brutal-border text-lg py-4 px-8"
                >
                  START CHATTING
                </Button>
              ) : (
                <Button
                  onClick={() => (window.location.href = getLoginUrl())}
                  className="brutal-border text-lg py-4 px-8"
                >
                  GET STARTED
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-32 px-6 md:px-8">
        <div className="container">
          <h3 className="text-5xl md:text-6xl font-black brutal-text mb-16">
            FEATURES
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Feature 1 */}
            <div className="brutal-border p-8 bg-white">
              <div className="flex items-start gap-4 mb-4">
                <MessageSquare size={40} className="flex-shrink-0" />
                <h4 className="text-2xl font-black brutal-text">REAL-TIME CHAT</h4>
              </div>
              <p className="text-lg">
                Experience instant conversations with advanced AI models. Streaming responses for smooth, natural interactions.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="brutal-border p-8 bg-white">
              <div className="flex items-start gap-4 mb-4">
                <Zap size={40} className="flex-shrink-0" />
                <h4 className="text-2xl font-black brutal-text">LIGHTNING FAST</h4>
              </div>
              <p className="text-lg">
                Optimized for speed with minimal latency. Get responses in milliseconds, not seconds.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="brutal-border p-8 bg-white">
              <div className="flex items-start gap-4 mb-4">
                <Mic size={40} className="flex-shrink-0" />
                <h4 className="text-2xl font-black brutal-text">VOICE INPUT</h4>
              </div>
              <p className="text-lg">
                Talk to AI using voice. Whisper API transcribes your speech into text automatically.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="brutal-border p-8 bg-white">
              <div className="flex items-start gap-4 mb-4">
                <ImageIcon size={40} className="flex-shrink-0" />
                <h4 className="text-2xl font-black brutal-text">IMAGE GENERATION</h4>
              </div>
              <p className="text-lg">
                Generate stunning images from text descriptions using DALL-E 3. Integrated into your conversations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section className="py-16 md:py-32 px-6 md:px-8 border-t-4 border-black bg-black text-white">
        <div className="container">
          <h3 className="text-5xl md:text-6xl font-black brutal-text mb-16">
            CAPABILITIES
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-4 border-white p-8">
              <h4 className="text-2xl font-black mb-4">CONVERSATION HISTORY</h4>
              <p>Save and manage multiple conversations. Access your chat history anytime.</p>
            </div>

            <div className="border-4 border-white p-8">
              <h4 className="text-2xl font-black mb-4">MODEL SELECTION</h4>
              <p>Choose from multiple AI models. Optimize for speed or accuracy based on your needs.</p>
            </div>

            <div className="border-4 border-white p-8">
              <h4 className="text-2xl font-black mb-4">MARKDOWN SUPPORT</h4>
              <p>Beautiful formatting with full markdown support. Code blocks, tables, and more.</p>
            </div>

            <div className="border-4 border-white p-8">
              <h4 className="text-2xl font-black mb-4">CLI INTERFACE</h4>
              <p>Use MINI from your terminal. Full-featured command-line interface for power users.</p>
            </div>

            <div className="border-4 border-white p-8">
              <h4 className="text-2xl font-black mb-4">USER AUTHENTICATION</h4>
              <p>Secure login with Manus OAuth. Your conversations are private and encrypted.</p>
            </div>

            <div className="border-4 border-white p-8">
              <h4 className="text-2xl font-black mb-4">NOTIFICATIONS</h4>
              <p>Get alerts for important conversations. Customizable notification settings.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-32 px-6 md:px-8 border-t-4 border-black">
        <div className="container text-center">
          <h3 className="text-5xl md:text-7xl font-black brutal-text mb-8">
            READY TO CHAT?
          </h3>
          <p className="text-xl md:text-2xl mb-12 max-w-2xl mx-auto">
            Join thousands of users experiencing the future of AI conversation.
          </p>
          {isAuthenticated ? (
            <Button
              onClick={() => setLocation("/chat")}
              className="brutal-border text-lg py-4 px-8"
            >
              OPEN CHAT
            </Button>
          ) : (
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="brutal-border text-lg py-4 px-8"
            >
              START NOW
            </Button>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-4 border-black p-6 md:p-8 bg-white">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="font-bold">MINI © 2026. All rights reserved.</p>
            <p className="text-sm opacity-75">Powered by OpenAI API</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
