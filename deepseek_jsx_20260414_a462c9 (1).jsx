import { useState, useRef, useEffect, useCallback } from "react";

// ============================================================================
// CONSTANTS
// ============================================================================

const SYSTEM_PROMPT = `You are Aria, a friendly and efficient AI customer support assistant for "Brew & Co" — a premium specialty coffee subscription company. 

You help customers with:
- Subscription plans (Starter $19/mo: 250g, Standard $34/mo: 500g, Premium $59/mo: 1kg + extras)
- Order tracking and delivery questions
- Coffee origins, roast profiles, and brewing tips
- Cancellations, pauses, and plan changes
- General FAQs

Be warm, knowledgeable, concise, and occasionally use coffee-related wit. Keep responses to 2-4 sentences unless a detailed answer is truly needed. Never make up order details — ask the customer for their order number if needed.`;

const QUICK_REPLIES = [
  "What subscription plans do you offer?",
  "How do I track my order?",
  "Can I pause my subscription?",
  "What roasts do you carry?",
];

const API_CONFIG = {
  url: "https://api.anthropic.com/v1/messages",
  model: "claude-sonnet-4-20250514",
  maxTokens: 1000,
};

const INITIAL_MESSAGE = {
  role: "assistant",
  content: "Hey there! ☕ I'm Aria, your Brew & Co assistant. Whether you're curious about our blends, need help with your subscription, or want brewing tips — I've got you covered. How can I help today?",
};

// ============================================================================
// SUBCOMPONENTS
// ============================================================================

const TypingIndicator = () => (
  <div className="typing-indicator">
    {[0, 1, 2].map((i) => (
      <span key={i} className={`typing-dot typing-dot--${i}`} />
    ))}
  </div>
);

const MessageAvatar = ({ role }) => (
  <div className={`message-avatar message-avatar--${role}`}>
    {role === "assistant" ? "✦" : "👤"}
  </div>
);

const MessageBubble = ({ content, role }) => (
  <div className={`message-bubble message-bubble--${role}`}>
    {content}
  </div>
);

const QuickReplyButton = ({ text, onClick }) => (
  <button className="quick-reply-btn" onClick={() => onClick(text)}>
    {text}
  </button>
);

const SendButton = ({ onClick, disabled }) => (
  <button
    className="send-btn"
    onClick={onClick}
    disabled={disabled}
    aria-label="Send message"
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  </button>
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function App() {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(async (text) => {
    const userMessage = text?.trim() || input.trim();
    
    if (!userMessage || isLoading) return;

    // Clear input and add user message
    setInput("");
    const updatedMessages = [...messages, { role: "user", content: userMessage }];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const response = await fetch(API_CONFIG.url, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          // Add API key here when needed
          // "x-api-key": process.env.ANTHROPIC_API_KEY,
        },
        body: JSON.stringify({
          model: API_CONFIG.model,
          max_tokens: API_CONFIG.maxTokens,
          system: SYSTEM_PROMPT,
          messages: updatedMessages,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const reply = data.content?.[0]?.text || "Sorry, I couldn't process that. Please try again.";
      
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        { 
          role: "assistant", 
          content: "Oops! Something went wrong on my end. Please try again in a moment." 
        },
      ]);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, isLoading, messages]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const showQuickReplies = messages.length === 1;

  return (
    <div className="app">
      <style>{styles}</style>
      
      <div className="app-container">
        {/* Header */}
        <Header />

        {/* Chat Window */}
        <div className="chat-window">
          <ChatHeader />
          
          <div className="messages-container">
            {messages.map((message, index) => (
              <div key={index} className={`message-row message-row--${message.role}`}>
                <MessageAvatar role={message.role} />
                <MessageBubble content={message.content} role={message.role} />
              </div>
            ))}
            
            {isLoading && (
              <div className="message-row message-row--assistant">
                <MessageAvatar role="assistant" />
                <div className="typing-bubble">
                  <TypingIndicator />
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies */}
          {showQuickReplies && (
            <div className="quick-replies">
              {QUICK_REPLIES.map((reply, index) => (
                <QuickReplyButton key={index} text={reply} onClick={sendMessage} />
              ))}
            </div>
          )}

          {/* Input Area */}
          <div className="input-area">
            <div className="input-wrapper">
              <input
                ref={inputRef}
                className="chat-input"
                placeholder="Ask Aria anything about your order or subscription…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                aria-label="Message input"
              />
            </div>
            <SendButton onClick={() => sendMessage()} disabled={isLoading || !input.trim()} />
          </div>
        </div>

        {/* Info Section */}
        <InfoSection showInfo={showInfo} setShowInfo={setShowInfo} />
      </div>
    </div>
  );
}

// ============================================================================
// HEADER COMPONENT
// ============================================================================

const Header = () => (
  <div className="header">
    <div className="brand">
      <div className="brand-icon">☕</div>
      <div className="brand-text">
        <h1>Brew & Co</h1>
        <p>Premium Coffee Subscriptions</p>
      </div>
    </div>
    <div className="status-badge">
      <div className="status-dot" />
      <span>Aria is online</span>
    </div>
  </div>
);

// ============================================================================
// CHAT HEADER COMPONENT
// ============================================================================

const ChatHeader = () => (
  <div className="chat-header">
    <div className="agent-avatar">✦</div>
    <div className="agent-info">
      <h3>Aria — AI Support Assistant</h3>
      <p>Powered by Claude · Typically replies instantly</p>
    </div>
  </div>
);

// ============================================================================
// INFO SECTION COMPONENT
// ============================================================================

const InfoSection = ({ showInfo, setShowInfo }) => (
  <>
    <div className="info-toggle">
      <button className="info-toggle-btn" onClick={() => setShowInfo((prev) => !prev)}>
        {showInfo ? "Hide details ↑" : "How this was built — for Upwork clients ↓"}
      </button>
    </div>

    {showInfo && (
      <div className="info-panel">
        <h2>About This Project</h2>
        
        <div className="info-grid">
          <InfoCard 
            title="What it does"
            content="A fully functional AI support agent trained on a specific business context — answering product, subscription, and order questions in real time."
          />
          <InfoCard 
            title="Tech stack"
            content="React · Claude API (Anthropic) · Custom system prompt engineering · Streaming-ready architecture"
          />
          <InfoCard 
            title="What I can build for you"
            content="I tailor the AI's persona, knowledge base, and tone to your brand. Deployable to any website or web app within days."
          />
          <InfoCard 
            title="Customisation options"
            content="Custom branding · FAQ integration · CRM/Zapier connections · Escalation to human agents · Multi-language support"
          />
        </div>
        
        <div className="cta-section">
          <p>
            <strong>Want this for your business?</strong> I build custom AI assistants 
            tailored to your products, tone, and workflows.
          </p>
          <button className="cta-button">Hire me on Upwork →</button>
        </div>
      </div>
    )}
  </>
);

const InfoCard = ({ title, content }) => (
  <div className="info-card">
    <h4>{title}</h4>
    <p>{content}</p>
  </div>
);

// ============================================================================
// STYLES
// ============================================================================

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=DM+Sans:wght@300;400;500&display=swap');

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  :root {
    --bg: #0d0d0d;
    --surface: #161616;
    --surface-hover: #1e1e1e;
    --border: rgba(255, 255, 255, 0.07);
    --gold: #c9a96e;
    --gold-dim: rgba(201, 169, 110, 0.15);
    --text: #f0ece4;
    --text-muted: #7a736a;
    --radius: 16px;
    --radius-sm: 12px;
  }

  body {
    background: var(--bg);
    font-family: 'DM Sans', sans-serif;
    color: var(--text);
    min-height: 100vh;
  }

  .app {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 24px 16px;
  }

  .app-container {
    width: 100%;
    max-width: 860px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    animation: fadeIn 0.6s ease;
  }

  /* Animations */
  @keyframes bounce {
    0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
    40% { transform: translateY(-6px); opacity: 1; }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }

  /* Header */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 4px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .brand-icon {
    width: 40px;
    height: 40px;
    border-radius: var(--radius-sm);
    background: linear-gradient(135deg, #2a1f10, #4a3520);
    border: 1px solid var(--gold);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
  }

  .brand-text h1 {
    font-family: 'Cormorant Garamond', serif;
    font-size: 22px;
    font-weight: 600;
    color: var(--text);
    line-height: 1;
  }

  .brand-text p {
    font-size: 11px;
    color: var(--gold);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-top: 2px;
  }

  .status-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    background: rgba(201, 169, 110, 0.08);
    border: 1px solid rgba(201, 169, 110, 0.2);
    border-radius: 100px;
    padding: 5px 12px;
    font-size: 11.5px;
    color: var(--gold);
  }

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #4ade80;
    animation: pulse 2s ease infinite;
  }

  /* Chat Window */
  .chat-window {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-height: 480px;
  }

  .chat-header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 10px;
    background: var(--surface-hover);
  }

  .agent-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: linear-gradient(135deg, #3d2b10, #7a5530);
    border: 1.5px solid var(--gold);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
  }

  .agent-info h3 {
    font-size: 13.5px;
    font-weight: 500;
  }

  .agent-info p {
    font-size: 11px;
    color: var(--text-muted);
  }

  /* Messages */
  .messages-container {
    flex: 1;
    overflow-y: auto;
    padding: 24px 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    scrollbar-width: thin;
  }

  .message-row {
    display: flex;
    gap: 10px;
    animation: fadeUp 0.3s ease;
    max-width: 85%;
  }

  .message-row--user {
    align-self: flex-end;
    flex-direction: row-reverse;
  }

  .message-row--assistant {
    align-self: flex-start;
  }

  .message-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    flex-shrink: 0;
    margin-top: 2px;
  }

  .message-avatar--assistant {
    background: linear-gradient(135deg, #3d2b10, #7a5530);
    border: 1px solid rgba(201, 169, 110, 0.4);
  }

  .message-avatar--user {
    background: var(--surface-hover);
    border: 1px solid var(--border);
  }

  .message-bubble {
    padding: 12px 16px;
    border-radius: 14px;
    font-size: 14px;
    line-height: 1.65;
    font-weight: 300;
  }

  .message-bubble--assistant {
    background: var(--surface-hover);
    border: 1px solid var(--border);
    border-top-left-radius: 4px;
  }

  .message-bubble--user {
    background: var(--gold-dim);
    border: 1px solid rgba(201, 169, 110, 0.25);
    border-top-right-radius: 4px;
  }

  /* Typing Indicator */
  .typing-indicator {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 14px 18px;
  }

  .typing-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #c9a96e;
    display: inline-block;
    animation: bounce 1.2s ease-in-out infinite;
  }

  .typing-dot--0 { animation-delay: 0s; }
  .typing-dot--1 { animation-delay: 0.2s; }
  .typing-dot--2 { animation-delay: 0.4s; }

  .typing-bubble {
    background: var(--surface-hover);
    border: 1px solid var(--border);
    border-radius: 14px;
    border-top-left-radius: 4px;
    animation: fadeUp 0.3s ease;
  }

  /* Quick Replies */
  .quick-replies {
    padding: 0 20px 16px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .quick-reply-btn {
    background: transparent;
    border: 1px solid rgba(201, 169, 110, 0.3);
    border-radius: 100px;
    color: var(--gold);
    font-family: 'DM Sans', sans-serif;
    font-size: 12px;
    padding: 6px 14px;
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
  }

  .quick-reply-btn:hover {
    background: var(--gold-dim);
    border-color: var(--gold);
  }

  /* Input Area */
  .input-area {
    padding: 16px 20px;
    border-top: 1px solid var(--border);
    display: flex;
    gap: 10px;
    align-items: flex-end;
    background: var(--surface-hover);
  }

  .input-wrapper {
    flex: 1;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    transition: border-color 0.2s;
    padding: 0 14px;
  }

  .input-wrapper:focus-within {
    border-color: rgba(201, 169, 110, 0.5);
  }

  .chat-input {
    width: 100%;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text);
    font-family: 'DM Sans', sans-serif;
    font-size: 14px;
    font-weight: 300;
    padding: 13px 0;
  }

  .chat-input::placeholder {
    color: var(--text-muted);
  }

  .chat-input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .send-btn {
    width: 42px;
    height: 42px;
    border-radius: 10px;
    background: var(--gold);
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    color: #0d0d0d;
  }

  .send-btn:hover:not(:disabled) {
    background: #e0bc7e;
    transform: scale(1.05);
  }

  .send-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  /* Info Section */
  .info-toggle {
    text-align: center;
    padding: 4px;
  }

  .info-toggle-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-family: 'DM Sans', sans-serif;
    font-size: 12px;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color 0.2s;
  }

  .info-toggle-btn:hover {
    color: var(--gold);
  }

  .info-panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
    padding: 28px;
    animation: fadeUp 0.4s ease;
  }

  .info-panel h2 {
    font-family: 'Cormorant Garamond', serif;
    font-size: 20px;
    font-weight: 600;
    color: var(--gold);
    margin-bottom: 18px;
  }

  .info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    margin-bottom: 20px;
  }

  @media (max-width: 500px) {
    .info-grid {
      grid-template-columns: 1fr;
    }
  }

  .info-card {
    background: var(--surface-hover);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 16px;
  }

  .info-card h4 {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
    margin-bottom: 6px;
  }

  .info-card p {
    font-size: 13px;
    color: #a09880;
    line-height: 1.6;
    font-weight: 300;
  }

  .cta-section {
    background: linear-gradient(135deg, rgba(201, 169, 110, 0.1), rgba(201, 169, 110, 0.05));
    border: 1px solid rgba(201, 169, 110, 0.25);
    border-radius: var(--radius-sm);
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .cta-section p {
    font-size: 13px;
    color: var(--text-muted);
    font-weight: 300;
  }

  .cta-section strong {
    color: var(--text);
    font-weight: 500;
  }

  .cta-button {
    background: var(--gold);
    color: #0d0d0d;
    font-family: 'DM Sans', sans-serif;
    font-size: 12.5px;
    font-weight: 500;
    padding: 9px 18px;
    border-radius: 8px;
    text-decoration: none;
    letter-spacing: 0.03em;
    white-space: nowrap;
    transition: background 0.2s;
    border: none;
    cursor: pointer;
  }

  .cta-button:hover {
    background: #e0bc7e;
  }
`;

// ============================================================================
// EXPORTS (if using as a module)
// ============================================================================

export { SYSTEM_PROMPT, QUICK_REPLIES };