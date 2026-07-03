const Anthropic = require("@anthropic-ai/sdk");
const { success, error } = require("../utils/response");
const ToolRun = require("../models/ToolRun");

// Only create client if key is real (not a placeholder)
const getClient = () => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "sk-ant-xxx" || key.startsWith("your_") || !key.startsWith("sk-ant-")) {
    return null;
  }
  return new Anthropic({ apiKey: key });
};

exports.runAITool = async (req, res, next) => {
  try {
    const client = getClient();
    if (!client) {
      return res.status(503).json({
        success: false,
        message: "AI tools require an Anthropic API key. Please add your ANTHROPIC_API_KEY to server/.env and restart the server. Get a free key at https://console.anthropic.com",
      });
    }

    const { toolName, input, category, systemPrompt } = req.body;
    if (!input || !input.trim()) {
      return res.status(400).json({ success: false, message: "Input text is required" });
    }

    const start = Date.now();

    const sys = systemPrompt ||
      `You are NanoTools AI. The user is using the "${toolName}" tool in the ${category || "AI"} category. Provide a high-quality, practical, well-formatted output. Be concise and directly useful.`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: sys,
      messages: [{ role: "user", content: input }],
    });

    const output = message.content[0]?.text || "";

    // Track usage if logged in
    if (req.user) {
      req.user.aiCredits = Math.max(0, (req.user.aiCredits || 5) - 1);
      req.user.dailyRuns = (req.user.dailyRuns || 0) + 1;
      await req.user.save();
    }

    // Log tool run async (don't block response)
    ToolRun.create({
      userId: req.user?._id,
      toolName,
      category,
      isAI: true,
      inputSize: input.length,
      outputSize: output.length,
      duration: Date.now() - start,
      status: "success",
      ip: req.ip,
      userAgent: req.get("user-agent"),
    }).catch(() => {});

    success(res, { output, creditsRemaining: req.user?.aiCredits }, "AI tool completed");
  } catch (err) {
    // Surface Anthropic errors clearly
    if (err.status === 401) {
      return res.status(503).json({
        success: false,
        message: "Invalid Anthropic API key. Please check your ANTHROPIC_API_KEY in server/.env",
      });
    }
    if (err.status === 429) {
      return res.status(429).json({
        success: false,
        message: "Anthropic rate limit reached. Please wait a moment and try again.",
      });
    }
    next(err);
  }
};

exports.streamAITool = async (req, res, next) => {
  try {
    const client = getClient();
    if (!client) {
      return res.status(503).json({ success: false, message: "AI tools require ANTHROPIC_API_KEY in server/.env" });
    }

    const { toolName, input, systemPrompt } = req.body;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      stream: true,
      system: systemPrompt || `You are NanoTools AI running the "${toolName}" tool.`,
      messages: [{ role: "user", content: input }],
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    next(err);
  }
};

exports.recommend = async (req, res, next) => {
  try {
    const client = getClient();
    if (!client) {
      return res.status(503).json({ success: false, message: "AI features require ANTHROPIC_API_KEY in server/.env" });
    }

    const { query, tools } = req.body;
    const toolList = (tools || []).map((t) => `${t.name} (${t.category}): ${t.description}`).join("\n");

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: 'You are NanoTools AI assistant. Given a user task, recommend 1-3 tools from the list. Respond ONLY as JSON: { "recommendations": [{"name": "...", "reason": "..."}] }',
      messages: [{ role: "user", content: `Task: ${query}\n\nAvailable tools:\n${toolList}` }],
    });

    let recommendations = [];
    try {
      const text = message.content[0]?.text || "{}";
      recommendations = JSON.parse(text.replace(/```json|```/g, "").trim()).recommendations || [];
    } catch { recommendations = []; }

    success(res, { recommendations });
  } catch (err) {
    next(err);
  }
};
