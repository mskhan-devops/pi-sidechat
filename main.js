"use strict";

/**
 * Side Chat — PI-Desktop plugin.
 *
 * Provides a side chat panel for quick questions without interrupting
 * the main conversation.
 *
 * Permissions:
 * - ui.view: work-panel view
 * - agent.complete: send messages to AI model
 * - models.list: list available models
 */

let conversationHistory = [];
let selectedModel = null;

async function getAvailableModels() {
  try {
    const models = await pi.models.list();
    return models || [];
  } catch (error) {
    console.error("[sidechat] Failed to list models:", error);
    return [];
  }
}

async function sendMessage(message, modelKey) {
  if (!message || typeof message !== "string") {
    throw new Error("Message is required");
  }

  // Add user message to history
  conversationHistory.push({
    role: "user",
    content: message,
  });

  // Build messages array for the model
  const messages = conversationHistory.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  try {
    // If no model specified, try to get the first available model
    let finalModelKey = modelKey || selectedModel;
    if (!finalModelKey) {
      const models = await getAvailableModels();
      if (models.length > 0) {
        // Use the first model's key (should be in providerid/modelid format)
        finalModelKey = models[0].id || models[0].key || models[0].modelKey;
        console.log("[sidechat] Using default model:", finalModelKey);
      }
    }

    if (!finalModelKey) {
      throw new Error("No model selected. Please select a model from the dropdown.");
    }

    console.log("[sidechat] Calling pi.agent.complete with modelKey:", finalModelKey);
    const result = await pi.agent.complete({
      modelKey: finalModelKey,
      messages,
      system: "You are a helpful assistant. Provide concise, accurate answers.",
    });

    // Add assistant response to history
    const response = result?.text || result?.content || "";
    conversationHistory.push({
      role: "assistant",
      content: response,
    });

    return {
      ok: true,
      response,
    };
  } catch (error) {
    console.error("[sidechat] Complete failed:", error);
    console.error("[sidechat] Error details:", {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    throw error;
  }
}

async function clearHistory() {
  conversationHistory = [];
  return { ok: true };
}

async function openPanel() {
  const toast = "Side Chat is in the work panel. Press Mod+J, then choose Side Chat.";
  await pi.ui.showToast(toast, "info").catch(() => {});
  return {
    ok: true,
    note: "Side Chat requested in the work panel.",
  };
}

// Panel bridge
async function onPanelInvoke(channel, payload) {
  const args = payload || {};
  switch (channel) {
    case "chat.state":
      return {
        ok: true,
        history: conversationHistory,
        selectedModel,
      };
    case "models.list":
      const models = await getAvailableModels();
      return { ok: true, models };
    case "chat.send":
      return sendMessage(args.message, args.model);
    case "chat.clear":
      return clearHistory();
    case "clipboard.copy":
      // Copy text to system clipboard
      if (!args.text || typeof args.text !== "string") {
        throw new Error("No text provided");
      }
      try {
        // Try multiple approaches in order of preference
        
        // 1. Try using pi.ui.copyToClipboard if available
        if (pi.ui && typeof pi.ui.copyToClipboard === "function") {
          await pi.ui.copyToClipboard(args.text);
          return { ok: true };
        }
        
        // 2. Try Electron clipboard
        try {
          const { clipboard } = require("electron");
          clipboard.writeText(args.text);
          return { ok: true };
        } catch (e) {
          // Electron clipboard not available, continue
        }
        
        // 3. Use Node.js child_process to copy via system clipboard command
        const { exec } = require("child_process");
        const { promisify } = require("util");
        const execAsync = promisify(exec);
        
        // Detect platform and use appropriate clipboard command
        if (process.platform === "darwin") {
          await execAsync(`echo ${JSON.stringify(args.text)} | pbcopy`);
        } else if (process.platform === "win32") {
          await execAsync(`clip`, { input: args.text });
        } else {
          // Linux - try xclip or xsel
          await execAsync(`echo ${JSON.stringify(args.text)} | xclip -selection clipboard`);
        }
        
        return { ok: true };
      } catch (error) {
        console.error("[sidechat] Clipboard copy failed:", error);
        throw new Error("Clipboard copy not available: " + error.message);
      }
    default:
      throw new Error(`Unsupported channel: ${channel}`);
  }
}

// Lifecycle
async function onLoad() {
  await pi.commands.register({
    id: "sidechat.open",
    title: "Side Chat: Open",
    keywords: ["chat", "side", "question", "ask"],
    run: () => openPanel(),
  });
}

async function onUnload() {
  await pi.commands.unregister("sidechat.open").catch(() => {});
}

module.exports = {
  onLoad,
  onUnload,
  onPanelInvoke,
};