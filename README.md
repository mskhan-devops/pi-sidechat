# Side Chat Plugin for PI-Desktop

A side chat panel that docks in the right work panel, allowing you to chat with an AI model separately from your main conversation.

## Features

- **Side Panel**: Docks in the right work panel (not a separate window)
- **Model Selection**: Choose from available AI models
- **Conversation History**: Maintains chat history within the plugin
- **Clear Chat**: Reset the conversation anytime
- **Keyboard Shortcuts**: Press `Enter` to send, `Shift+Enter` for new lines

## Installation

### Method 1: Manual Installation

1. Download or clone this repository
2. Copy the `pi.sidechat` folder to your plugins directory:
   - **Windows**: `%USERPROFILE%\.pi-desktop\plugins\installed\`
   - **macOS/Linux**: `~/.pi-desktop/plugins/installed/`
3. Add the plugin to your registry:
   - Open `~/.pi-desktop/plugins/registry.json`
   - Add this entry to the array:
   ```json
   {
     "id": "pi.sidechat",
     "name": "Side Chat",
     "version": "1.0.0",
     "enabled": true,
     "scope": "user",
     "source": "manual",
     "bundled": false,
     "status": "active",
     "permissions": ["ui.view", "agent.complete", "models.list"],
     "path": "installed/pi.sidechat",
     "capabilities": ["view", "commands"],
     "description": "A side chat panel to ask quick questions without interrupting your main conversation.",
     "author": "User"
   }
   ```
4. Restart PI-Desktop

### Method 2: Using the Install Script

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/pi-sidechat.git
cd pi-sidechat

# Run the install script
chmod +x install.sh
./install.sh
```

## Usage

1. Open PI-Desktop
2. Press `Mod+J` to open the command palette
3. Type "Side Chat" or select it from the work panel
4. Start chatting with the AI model

## Development

### Plugin Structure

```
pi.sidechat/
├── manifest.json      # Plugin metadata and configuration
├── main.js           # Backend logic (model calls, history management)
├── renderer/
│   ├── index.html    # Panel HTML structure
│   ├── panel.js      # Frontend logic (UI interactions)
│   └── panel.css     # Styling
```

### Key APIs

- `pi.models.list()` - Get available models
- `pi.agent.complete({ modelKey, messages, system })` - Send messages to AI
- `window.pluginBridge.invoke(channel, payload)` - Renderer to backend communication

## Requirements

- PI-Desktop >= 0.8.0
- At least one configured AI model

## License

MIT License

## Author

User

## Changelog

### 1.0.0
- Initial release
- Side chat panel in work panel
- Model selection
- Conversation history
- Clear chat functionality