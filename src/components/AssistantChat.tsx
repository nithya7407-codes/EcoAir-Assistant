import { useState, type FormEvent } from "react";
import { Loader2, MessageSquare, Send } from "lucide-react";
import type { AqiCategoryId, ChatMessage, LifestylePreferences } from "../types";
import { getCategoryById } from "../utils/aqiScale";

interface AssistantChatProps {
  locationLabel: string;
  selectedCategoryId: AqiCategoryId;
  preferences: LifestylePreferences;
}

export function AssistantChat({
  locationLabel,
  selectedCategoryId,
  preferences,
}: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const selectedCategory = getCategoryById(selectedCategoryId);

  const starterQuestions = selectedCategory.outdoorSafe
    ? [
        `What low-emission habits work well during ${selectedCategory.label} air days?`,
        "When is the best time of day to ventilate our home?",
        "What is the difference between reducing emissions and reducing exposure?",
        "How can our family cut everyday indoor dust and cooking smoke?",
      ]
    : [
        `Should I keep windows closed during ${selectedCategory.label} air conditions?`,
        `Is it safe for children to play outside when air quality is ${selectedCategory.label}?`,
        "How can I keep indoor air cleaner without expensive equipment?",
        "What is the difference between reducing emissions and protecting my family?",
      ];

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatError(null);
    setIsSending(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          locationName: locationLabel,
          categoryId: selectedCategoryId,
          preferences,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setChatError(
          data?.message ||
            "Sorry, I couldn't answer that right now. Please try again."
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply,
        },
      ]);
    } catch {
      setChatError(
        "Unable to reach the assistant due to a network error. Please try again."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <section
      id="assistant"
      aria-labelledby="assistant-section-heading"
      className="scroll-mt-24"
    >
      <div className="mb-5">
        <h2
          id="assistant-section-heading"
          className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
        >
          Ask a Follow-Up Question
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ask plain-language questions about{" "}
          <span className="font-medium text-slate-800">
            {selectedCategory.label}
          </span>{" "}
          air conditions
          {locationLabel ? ` in ${locationLabel}` : ""}, indoor air care, or practical everyday choices for your household.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Suggested starter prompts */}
        <div className="p-5 sm:p-6 border-b border-slate-100">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Common questions
          </p>
          <div className="flex flex-wrap gap-2">
            {starterQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => void sendQuestion(q)}
                className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs sm:text-sm text-slate-700 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Thread */}
        {messages.length > 0 && (
          <div className="p-5 sm:p-6 space-y-4 max-h-[420px] overflow-y-auto border-b border-slate-100">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-teal-700 text-white"
                      : "bg-[#F3F8F9] text-slate-800"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl bg-[#F3F8F9] px-4 py-3 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                  Thinking...
                </div>
              </div>
            )}
          </div>
        )}

        {chatError && (
          <div className="px-5 sm:px-6 py-3 bg-amber-50 text-xs sm:text-sm text-amber-900 border-b border-amber-100">
            {chatError}
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 flex items-center gap-3"
        >
          <div className="relative flex-1">
            <MessageSquare className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about indoor air care, ventilation, masks, or low-emission habits..."
              maxLength={500}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>
    </section>
  );
}
