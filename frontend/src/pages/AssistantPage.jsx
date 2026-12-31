import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, Send, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { aiService } from "../services/aiService.js";
import { categoryService } from "../services/categoryService.js";
import ProviderCard from "../components/common/ProviderCard.jsx";
import { Alert, Button, Card, EmptyState, Input, Select, Skeleton, Spinner, Textarea } from "../components/ui/index.js";
import "./AssistantPage.css";

const SUGGESTIONS = ["My tap is leaking", "I need a fan repaired", "Who can paint my room?"];

function newMessage(role, text, suggestedCategory = null) {
  return { id: `${Date.now()}-${Math.random()}`, role, text, suggestedCategory };
}

export default function AssistantPage() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("chat");
  const [messages, setMessages] = useState([
    newMessage("assistant", "Hi! Tell me what you need help with, and I’ll suggest a service category."),
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatRequest, setChatRequest] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [location, setLocation] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [recommendations, setRecommendations] = useState(null);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [recommendError, setRecommendError] = useState("");
  const [recommendRequest, setRecommendRequest] = useState(null);
  const [formError, setFormError] = useState("");
  const messagesEndRef = useRef(null);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError("");
    try {
      const data = await categoryService.list();
      setCategories(Array.isArray(data?.categories) ? data.categories : []);
    } catch (error) {
      setCategoriesError(error.message || "Could not load service categories.");
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && !authLoading) loadCategories();
  }, [user, authLoading, loadCategories]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, chatLoading]);

  const runChat = useCallback(async (request) => {
    setChatLoading(true);
    setChatError("");
    try {
      const result = await aiService.chat(request);
      setMessages((current) => [...current, newMessage("assistant", result.reply, result.suggested_category)]);
      setChatRequest(null);
    } catch (error) {
      setChatError(error.message || "The assistant could not reply. Please try again.");
      setChatRequest(request);
    } finally {
      setChatLoading(false);
    }
  }, []);

  function sendChatMessage(value = chatInput) {
    const message = value.trim();
    if (!message || chatLoading) return;
    const history = messages.map(({ role, text }) => ({ role, content: text }));
    setMessages((current) => [...current, newMessage("user", message)]);
    setChatInput("");
    const request = { message, history };
    setChatRequest(request);
    runChat(request);
  }

  async function runRecommendation(request) {
    setRecommendLoading(true);
    setRecommendError("");
    setRecommendations(null);
    try {
      const result = await aiService.recommend(request);
      setRecommendations(Array.isArray(result?.recommendations) ? result.recommendations : []);
      setRecommendRequest(null);
    } catch (error) {
      setRecommendError(error.message || "Could not find providers. Please try again.");
      setRecommendRequest(request);
    } finally {
      setRecommendLoading(false);
    }
  }

  function submitRecommendations(event) {
    event.preventDefault();
    setFormError("");
    if (!description.trim()) {
      setFormError("Please describe the work you need help with.");
      return;
    }
    if (maxBudget !== "" && (!Number.isFinite(Number(maxBudget)) || Number(maxBudget) < 0)) {
      setFormError("Enter a valid maximum budget.");
      return;
    }
    const request = {
      description: description.trim(),
      category_id: categoryId || undefined,
      location: location.trim() || undefined,
      max_budget: maxBudget === "" ? undefined : Number(maxBudget),
    };
    setRecommendRequest(request);
    runRecommendation(request);
  }

  if (authLoading) {
    return <main className="assistant-page container"><div className="assistant-loading"><Spinner label="Checking your session" /></div></main>;
  }

  if (!user) {
    return (
      <main className="assistant-page container">
        <Card className="assistant-guest-card" padding="lg">
          <span className="assistant-hero-icon" aria-hidden="true"><Sparkles size={24} /></span>
          <h1>Log in to use the AI Assistant</h1>
          <p>Get help describing a job or finding a local service provider.</p>
          <div className="assistant-guest-actions">
            <Link className="ui-btn ui-btn--primary ui-btn--md" to="/login">Log in</Link>
            <Link className="ui-btn ui-btn--secondary ui-btn--md" to="/register">Join</Link>
          </div>
        </Card>
      </main>
    );
  }

  const isMockMode = import.meta.env.VITE_AI_MODE !== "api";
  const categoryOptions = categories.map((category) => ({
    value: String(category.category_id),
    label: category.category_name,
  }));

  return (
    <main className="assistant-page container">
      <header className="assistant-heading">
        <span className="assistant-hero-icon" aria-hidden="true"><Sparkles size={24} /></span>
        <div>
          <h1>AI Assistant</h1>
          <p>Describe what you need and get help finding the right local service.</p>
        </div>
      </header>

      {isMockMode && <p className="assistant-preview-note">AI preview - answers are simulated</p>}

      <div className="assistant-tabs" role="tablist" aria-label="Assistant tools">
        <button id="assistant-chat-tab" className="assistant-tab" role="tab" type="button" aria-selected={activeTab === "chat"} aria-controls="assistant-chat-panel" onClick={() => setActiveTab("chat")}>
          <Bot size={18} aria-hidden="true" /> Chat Assistant
        </button>
        <button id="assistant-provider-tab" className="assistant-tab" role="tab" type="button" aria-selected={activeTab === "provider"} aria-controls="assistant-provider-panel" onClick={() => setActiveTab("provider")}>
          <Sparkles size={18} aria-hidden="true" /> Find a Provider
        </button>
      </div>

      {activeTab === "chat" ? (
        <section id="assistant-chat-panel" className="assistant-panel" role="tabpanel" aria-labelledby="assistant-chat-tab">
          <Card className="assistant-chat-card">
            <div className="assistant-messages" aria-live="polite" aria-label="Conversation">
              {messages.map((message) => (
                <div key={message.id} className={`assistant-message assistant-message--${message.role}`}>
                  <div className="assistant-message__bubble">{message.text}</div>
                  {message.suggestedCategory && <Link className="assistant-category-link" to={`/services?category_id=${encodeURIComponent(String(message.suggestedCategory.category_id))}`}>
                    Browse {message.suggestedCategory.category_name}
                  </Link>}
                </div>
              ))}
              {chatLoading && <div className="assistant-message assistant-message--assistant"><div className="assistant-message__bubble assistant-typing">typing...</div></div>}
              <div ref={messagesEndRef} />
            </div>

            {chatError && <Alert variant="error" message={chatError} onRetry={() => chatRequest && runChat(chatRequest)} />}

            <div className="assistant-suggestions" aria-label="Suggested messages">
              {SUGGESTIONS.map((suggestion) => <button className="assistant-suggestion" type="button" key={suggestion} disabled={chatLoading} onClick={() => sendChatMessage(suggestion)}>{suggestion}</button>)}
            </div>

            <form className="assistant-chat-form" onSubmit={(event) => { event.preventDefault(); sendChatMessage(); }}>
              <Textarea
                label="Your message"
                rows={2}
                placeholder="Describe what you need help with..."
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendChatMessage();
                  }
                }}
                disabled={chatLoading}
              />
              <Button type="submit" loading={chatLoading} disabled={!chatInput.trim()}>
                <Send size={16} aria-hidden="true" /> Send
              </Button>
            </form>
          </Card>
        </section>
      ) : (
        <section id="assistant-provider-panel" className="assistant-panel" role="tabpanel" aria-labelledby="assistant-provider-tab">
          <Card className="assistant-find-card" padding="lg">
            <h2>Tell us what you need</h2>
            <p className="assistant-muted">We’ll look for up to three providers that fit your request.</p>
            {categoriesError ? <Alert variant="error" message={categoriesError} onRetry={loadCategories} /> : categoriesLoading ? (
              <div className="assistant-category-skeleton" aria-label="Loading categories"><Skeleton height="2.75rem" /><Skeleton height="2.75rem" /></div>
            ) : <form className="assistant-find-form" onSubmit={submitRecommendations}>
              <Textarea label="Describe your problem" required rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What needs to be fixed or done?" />
              <div className="assistant-find-form__row">
                <Select label="Category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} options={categoryOptions} placeholder="Any category" />
                <Input label="Location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="For example, Dhaka" />
                <Input label="Maximum budget (৳)" type="number" min="0" step="1" value={maxBudget} onChange={(event) => setMaxBudget(event.target.value)} placeholder="Optional" />
              </div>
              {formError && <Alert variant="error" message={formError} />}
              <Button type="submit" loading={recommendLoading} disabled={categoriesLoading}>
                <Sparkles size={17} aria-hidden="true" /> Find providers
              </Button>
            </form>}
          </Card>

          {recommendError && <Alert className="assistant-result-alert" variant="error" message={recommendError} onRetry={() => recommendRequest && runRecommendation(recommendRequest)} />}
          {recommendLoading && <div className="assistant-recommendation-skeletons" aria-label="Finding providers">
            {[0, 1, 2].map((item) => <Card key={item}><Skeleton height="2rem" width="60%" /><Skeleton lines={2} height="1rem" /></Card>)}
          </div>}
          {!recommendLoading && recommendations && recommendations.length === 0 && <EmptyState title="No matching providers yet" description="Try another category or location, or increase your maximum budget." />}
          {!recommendLoading && recommendations?.length > 0 && <div className="assistant-recommendations">
            {recommendations.map((item) => <article className="assistant-recommendation" key={String(item.provider.provider_id)}>
              <ProviderCard provider={item.provider} />
              <div className="assistant-why"><strong>Why this provider</strong><p>{item.reason}</p></div>
            </article>)}
          </div>}
        </section>
      )}
    </main>
  );
}
