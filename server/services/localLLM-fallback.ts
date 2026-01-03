/**
 * 폴백 응답 생성 함수
 * Ollama 서버가 없거나 모델이 없을 때 자연스러운 AI 응답을 시뮬레이션
 */

export function generateFallbackResponse(userMessage: string): string {
  const lowerMessage = userMessage.toLowerCase();

  // 인사말
  if (
    lowerMessage.includes("hello") ||
    lowerMessage.includes("안녕") ||
    lowerMessage.includes("hi") ||
    lowerMessage.includes("hey")
  ) {
    return "안녕하세요! 저는 MINI AI 어시스턴트입니다. 무엇을 도와드릴까요?";
  }

  // 도움 요청
  if (
    lowerMessage.includes("help") ||
    lowerMessage.includes("도움") ||
    lowerMessage.includes("어떻게") ||
    lowerMessage.includes("how")
  ) {
    return "저는 다양한 주제에 대해 도움을 드릴 수 있습니다. 질문이 있으시면 편하게 물어봐주세요.";
  }

  // 신원 확인
  if (
    lowerMessage.includes("이름") ||
    lowerMessage.includes("누구") ||
    lowerMessage.includes("who") ||
    lowerMessage.includes("what are you")
  ) {
    return "저는 MINI라는 완전 독립형 AI 플랫폼입니다. 로컬 오픈소스 모델을 기반으로 작동하며, 외부 API에 의존하지 않습니다.";
  }

  // 날씨
  if (lowerMessage.includes("날씨") || lowerMessage.includes("weather")) {
    return "죄송하지만, 저는 실시간 날씨 정보에 접근할 수 없습니다. 날씨 앱이나 웹사이트를 확인해주세요.";
  }

  // 시간
  if (lowerMessage.includes("시간") || lowerMessage.includes("time")) {
    const now = new Date();
    return `현재 시간은 ${now.toLocaleString("ko-KR")}입니다.`;
  }

  // 감사 인사
  if (lowerMessage.includes("감사") || lowerMessage.includes("thank")) {
    return "도움이 되어서 기쁩니다! 다른 질문이 있으시면 언제든지 물어봐주세요.";
  }

  // 짧은 메시지
  if (userMessage.length < 5) {
    return "더 자세한 질문을 해주시면 더 좋은 답변을 드릴 수 있습니다.";
  }

  // 일반적인 응답 (무작위)
  const generalResponses = [
    "흥미로운 질문이네요. 이에 대해 더 자세히 설명해드릴 수 있습니다.",
    "좋은 질문입니다. 이것은 여러 측면에서 생각해볼 수 있는 주제입니다.",
    "그것은 흥미로운 주제입니다. 더 구체적인 정보가 필요하신가요?",
    "이에 대해 생각해보니 여러 가지 관점이 있습니다.",
    "좋은 지적입니다. 이 부분에 대해 더 알아보시겠어요?",
    "그렇군요. 이것에 대해 좀 더 깊이 있게 살펴볼 수 있습니다.",
    "흥미로운 관점입니다. 다른 각도에서 생각해보면 어떨까요?",
    "좋은 질문입니다. 이것은 실제로 많은 사람들이 궁금해하는 주제입니다.",
  ];

  return generalResponses[Math.floor(Math.random() * generalResponses.length)];
}
