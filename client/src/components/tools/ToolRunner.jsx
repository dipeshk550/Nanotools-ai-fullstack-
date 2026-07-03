import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiSparkles } from "react-icons/hi2";
import { FiCopy, FiX, FiAlertTriangle, FiExternalLink } from "react-icons/fi";
import api from "../../utils/api";
import toast from "react-hot-toast";

const SYSTEM_PROMPTS = {
  "ai-content-writer":   "Write high-quality, engaging content. Format with clear headings and paragraphs.",
  "ai-summarizer":       "Summarize the given text concisely in 3-5 bullet points. Keep key insights.",
  "ai-grammar-checker":  "Fix all grammar, spelling and punctuation errors. Output only the corrected text.",
  "ai-code-generator":   "Generate clean, well-commented code. Include a brief explanation and usage example.",
  "ai-translator":       "Translate accurately. Preserve the tone and meaning of the original text.",
  "ai-resume-builder":   "Build a professional, ATS-friendly resume. Use clear sections: Summary, Experience, Education, Skills.",
  "ai-email-writer":     "Write a professional, concise email with a clear subject line and well-structured body.",
  "ai-blog-writer":      "Write an SEO-optimized blog post with an engaging intro, clear headings, and strong conclusion.",
  "ai-seo-optimizer":    "Optimize for SEO: improve keyword density, readability score, and suggest meta tags.",
  "ai-cover-letter":     "Write a compelling, personalized cover letter. Be professional but show personality.",
  "ai-hashtag-generator":"Generate 20 relevant hashtags. Mix 5 highly popular, 10 medium, 5 niche tags.",
  "ai-prompt-generator": "Generate 5 creative, detailed AI prompts based on the user's goal.",
  "keyword-generator":   "Generate 20 high-value SEO keywords with search intent (informational/commercial/transactional). Format as a list.",
  "meta-tag-generator":  "Generate complete HTML meta tags: title, description, og:title, og:description, twitter:card. Format as HTML.",
};

const PLACEHOLDERS = {
  "ai-content-writer":   "Describe what you want to write about — topic, audience, tone, length...",
  "ai-summarizer":       "Paste the text you want summarized here...",
  "ai-grammar-checker":  "Paste your text and I'll fix all grammar and spelling errors...",
  "ai-code-generator":   "Describe what code you need — language, functionality, requirements...",
  "ai-translator":       "Type: 'Translate to [language]: [your text here]'",
  "ai-resume-builder":   "Describe your experience, skills, education and the job you're applying for...",
  "ai-email-writer":     "Describe the email you need — purpose, recipient, key points to cover...",
  "ai-blog-writer":      "Enter your blog topic, target audience, and any key points to cover...",
  "ai-seo-optimizer":    "Paste your content and I'll optimize it for search engines...",
  "ai-cover-letter":     "Describe the job you're applying for and your relevant experience...",
  "ai-hashtag-generator":"Describe your post topic or paste your caption here...",
  "ai-prompt-generator": "Describe what you want to create or accomplish with AI...",
  "keyword-generator":   "Enter your topic, niche or business description...",
  "meta-tag-generator":  "Describe your page — what it's about, target keywords, page title...",
};

export default function ToolRunner({ tool }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);

  const runTool = async () => {
    if (!input.trim()) { toast.error("Please enter some input first"); return; }
    setLoading(true);
    setOutput("");
    setApiKeyMissing(false);
    try {
      const { data } = await api.post("/ai/run", {
        toolName: tool.name,
        input,
        category: tool.category,
        systemPrompt: SYSTEM_PROMPTS[tool.slug] || undefined,
      });
      setOutput(data.output);
    } catch (err) {
      const msg = err.response?.data?.message || "Something went wrong";
      if (err.response?.status === 503) {
        setApiKeyMissing(true);
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyOutput = () => {
    navigator.clipboard.writeText(output);
    toast.success("Copied to clipboard!");
  };

  return (
    <div className="space-y-4">
      {/* API Key missing warning */}
      {apiKeyMissing && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <FiAlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-800 mb-1">Anthropic API key not configured</p>
              <p className="text-xs text-amber-700 leading-relaxed mb-2">
                To use AI tools, add your API key to <code className="bg-amber-100 px-1 rounded">server/.env</code>:
              </p>
              <code className="block bg-amber-100 text-amber-800 text-xs p-2 rounded-lg mb-2">
                ANTHROPIC_API_KEY=sk-ant-your-key-here
              </code>
              <a href="https://console.anthropic.com" target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-amber-700 hover:text-amber-900 underline">
                Get a free API key at console.anthropic.com <FiExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>
      )}

      <div>
        <label className="text-xs font-medium text-gray-600 block mb-2">Your input</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          placeholder={PLACEHOLDERS[tool.slug] || `Describe what you want ${tool.name} to do...`}
          className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-brand resize-none bg-gray-50 leading-relaxed"
        />
        <div className="flex justify-between mt-1">
          <span className="text-xs text-gray-400">{input.length} characters</span>
          {input && <button onClick={() => setInput("")} className="text-xs text-gray-400 hover:text-gray-600">Clear</button>}
        </div>
      </div>

      <button
        onClick={runTool}
        disabled={loading}
        className="flex items-center gap-2 bg-brand text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-all"
      >
        {loading ? (
          <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Running...</>
        ) : (
          <><HiSparkles size={15} /> Run with AI</>
        )}
      </button>

      <AnimatePresence>
        {output && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-medium text-gray-600 flex items-center gap-1">
                  <HiSparkles size={12} className="text-brand" /> Output
                </span>
                <div className="flex gap-2">
                  <button onClick={copyOutput}
                    className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1 px-2 py-1 rounded border border-gray-200 hover:bg-white transition-colors">
                    <FiCopy size={12} /> Copy
                  </button>
                  <button onClick={() => setOutput("")}
                    className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 rounded border border-gray-200 hover:bg-white transition-colors">
                    <FiX size={12} />
                  </button>
                </div>
              </div>
              <pre className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed font-sans">{output}</pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
