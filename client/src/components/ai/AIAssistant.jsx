import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiSparkles } from "react-icons/hi2";
import { FiX, FiSend } from "react-icons/fi";
import api from "../../utils/api";
import { TOOLS } from "../../utils/constants";

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! Tell me what you need to do and I'll recommend the right tools." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = { role: "user", content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const toolList = TOOLS.slice(0, 30).map(t => `${t.name} (${t.category}): ${t.description}`).join("\n");
      const { data } = await api.post("/ai/run", {
        toolName: "AI Assistant",
        input: `User task: ${input}\n\nAvailable tools:\n${toolList}`,
        category: "AI",
        systemPrompt: "You are NanoTools AI assistant. Recommend 1-3 specific tools from the list for the user's task. Be friendly and concise (under 60 words). Name each tool exactly as listed.",
      });
      setMessages(prev => [...prev, { role: "assistant", content: data.output }]);
    } catch (err) {
      const status = err.response?.status;
      const msg = status === 503
        ? "AI tools need an Anthropic API key in server/.env to work."
        : "Having trouble connecting. Please check the server is running.";
      setMessages(prev => [...prev, { role: "assistant", content: msg }]);
    }
    setLoading(false);
  };

  return (
    <>
      <button
        data-ai-btn
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-12 h-12 bg-brand text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform z-40"
      >
        <HiSparkles size={20} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: .95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: .95 }}
            className="fixed bottom-20 right-6 w-80 bg-white border border-gray-200 rounded-2xl shadow-xl z-40 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-brand-light">
              <div className="flex items-center gap-2">
                <HiSparkles size={16} className="text-brand-mid" />
                <span className="text-sm font-medium text-brand-mid">AI Assistant</span>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
                <FiX size={16} />
              </button>
            </div>

            <div className="h-64 overflow-y-auto p-3 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  {m.role === "assistant" && (
                    <div className="w-6 h-6 rounded-full bg-brand-light flex items-center justify-center shrink-0">
                      <HiSparkles size={12} className="text-brand-mid" />
                    </div>
                  )}
                  <div className={`text-xs leading-relaxed px-3 py-2 rounded-xl max-w-[85%] ${m.role === "user" ? "bg-brand text-white" : "bg-gray-100 text-gray-800"}`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand-light flex items-center justify-center shrink-0">
                    <HiSparkles size={12} className="text-brand-mid" />
                  </div>
                  <div className="text-xs text-gray-400 bg-gray-100 px-3 py-2 rounded-xl flex items-center gap-1.5">
                    <span className="w-3 h-3 border-2 border-gray-300 border-t-brand rounded-full animate-spin" />
                    Thinking...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="flex gap-2 p-3 border-t border-gray-100">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder="What do you need help with?"
                className="flex-1 text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-brand"
              />
              <button
                onClick={send}
                disabled={loading || !input.trim()}
                className="px-3 py-2 bg-brand text-white rounded-lg hover:opacity-90 disabled:opacity-50"
              >
                <FiSend size={13} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
