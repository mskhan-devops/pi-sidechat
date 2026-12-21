"use strict";

/**
 * Side Chat panel renderer.
 */

const modelSelect = document.getElementById("modelSelect");
const clearBtn = document.getElementById("clearBtn");
const messagesEl = document.getElementById("messages");
const emptyState = document.getElementById("emptyState");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");

let isTyping = false;
let selectedModel = "";

// Initialize
async function init() {
  await loadModels();
  await loadHistory();
  setupEventListeners();
}

// Load available models
async function loadModels() {
  try {
    const result = await window.pluginBridge.invoke("models.list");
    if (result.ok && result.models) {
      // Clear existing options except the first one
      while (modelSelect.options.length > 1) {
        modelSelect.remove(1);
      }
      
      // Add models
      result.models.forEach((model) => {
        const option = document.createElement("option");
        option.value = model.id || model.key;
        option.textContent = model.name || model.id;
        modelSelect.appendChild(option);
      });
    }
  } catch (error) {
    console.error("Failed to load models:", error);
  }
}

// Load conversation history
async function loadHistory() {
  try {
    const result = await window.pluginBridge.invoke("chat.state");
    if (result.ok && result.history && result.history.length > 0) {
      selectedModel = result.selectedModel || "";
      if (selectedModel) {
        modelSelect.value = selectedModel;
      }
      renderMessages(result.history);
    }
  } catch (error) {
    console.error("Failed to load history:", error);
  }
}

// Render messages
function renderMessages(history) {
  if (history.length === 0) {
    emptyState.hidden = false;
    return;
  }
  
  emptyState.hidden = true;
  messagesEl.innerHTML = "";
  
  history.forEach((message) => {
    const messageEl = createMessageElement(message);
    messagesEl.appendChild(messageEl);
  });
  
  scrollToBottom();
}

// Create message element
function createMessageElement(message) {
  const container = document.createElement("div");
  container.className = `message ${message.role}`;
  
  const headerEl = document.createElement("div");
  headerEl.className = "message-header";
  
  const roleEl = document.createElement("div");
  roleEl.className = "message-role";
  roleEl.textContent = message.role === "user" ? "You" : "Assistant";
  
  // Add copy button
  const copyBtn = document.createElement("button");
  copyBtn.className = "copy-button";
  copyBtn.type = "button";
  copyBtn.innerHTML = `
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
      <path d="M2 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6zm2-2v8h8V6H4z"/>
    </svg>
    <span>Copy</span>
  `;
  
  copyBtn.addEventListener("click", async () => {
  copyBtn.addEventListener("click", async () => {
    try {
      // Get text content
      const textToCopy = message.content;
      
      // Use Web Clipboard API directly in renderer
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        // Fallback: create temporary textarea and use execCommand
        const textarea = document.createElement("textarea");
        textarea.value = textToCopy;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      
      // Show copied feedback
      copyBtn.classList.add("copied");
      copyBtn.querySelector("span").textContent = "Copied!";
      
      setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.querySelector("span").textContent = "Copy";
      }, 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
      copyBtn.querySelector("span").textContent = "Failed";
      setTimeout(() => {
        copyBtn.querySelector("span").textContent = "Copy";
      }, 2000);
    }
  });
  });
  
  headerEl.appendChild(roleEl);
  headerEl.appendChild(copyBtn);
  
  const contentEl = document.createElement("div");
  contentEl.className = "message-content";
  
  // Render markdown for assistant messages, plain text for user messages
  if (message.role === "assistant") {
    try {
      const rawHtml = marked.parse(message.content);
      const cleanHtml = DOMPurify.sanitize(rawHtml);
      contentEl.innerHTML = cleanHtml;
    } catch (error) {
      console.error("Failed to parse markdown:", error);
      contentEl.textContent = message.content;
    }
  } else {
    contentEl.textContent = message.content;
  }
  
  container.appendChild(headerEl);
  container.appendChild(contentEl);
  
  return container;
}

// Add message to UI
function addMessage(message) {
  if (emptyState.hidden === false) {
    emptyState.hidden = true;
  }
  
  const messageEl = createMessageElement(message);
  messagesEl.appendChild(messageEl);
  scrollToBottom();
}

// Show typing indicator
function showTypingIndicator() {
  const indicator = document.createElement("div");
  indicator.className = "message assistant";
  indicator.id = "typingIndicator";
  
  const roleEl = document.createElement("div");
  roleEl.className = "message-role";
  roleEl.textContent = "Assistant";
  
  const typingEl = document.createElement("div");
  typingEl.className = "typing-indicator";
  typingEl.innerHTML = "<span></span><span></span><span></span>";
  
  indicator.appendChild(roleEl);
  indicator.appendChild(typingEl);
  messagesEl.appendChild(indicator);
  scrollToBottom();
}

// Hide typing indicator
function hideTypingIndicator() {
  const indicator = document.getElementById("typingIndicator");
  if (indicator) {
    indicator.remove();
  }
}

// Send message
async function sendMessage() {
  const message = input.value.trim();
  if (!message || isTyping) return;
  
  isTyping = true;
  input.value = "";
  sendBtn.disabled = true;
  
  // Add user message to UI
  addMessage({ role: "user", content: message });
  
  // Show typing indicator
  showTypingIndicator();
  
  try {
    const result = await window.pluginBridge.invoke("chat.send", {
      message,
      model: modelSelect.value || undefined,
    });
    
    hideTypingIndicator();
    
    if (result.ok && result.response) {
      addMessage({ role: "assistant", content: result.response });
    } else {
      addMessage({
        role: "assistant",
        content: "Sorry, I couldn't get a response. Please try again.",
      });
    }
  } catch (error) {
    hideTypingIndicator();
    console.error("Failed to send message:", error);
    addMessage({
      role: "assistant",
      content: "Error: " + (error.message || "Failed to get response"),
    });
  } finally {
    isTyping = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

// Clear chat
async function clearChat() {
  try {
    const result = await window.pluginBridge.invoke("chat.clear");
    if (result.ok) {
      messagesEl.innerHTML = "";
      emptyState.hidden = false;
    }
  } catch (error) {
    console.error("Failed to clear chat:", error);
  }
}

// Scroll to bottom
function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Setup event listeners
function setupEventListeners() {
  sendBtn.addEventListener("click", sendMessage);
  
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
  
  clearBtn.addEventListener("click", clearChat);
  
  modelSelect.addEventListener("change", (e) => {
    selectedModel = e.target.value;
  });
}

// Initialize on load
init();