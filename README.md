# Tabula Rasa

Chrome extension to erase your AI chatbot history.

- **Claude**: automatic deletion of all conversations (optionally keeps starred ones and project conversations), with a count first and a typed DELETE confirmation.
- **ChatGPT, Gemini, Grok, DeepSeek, Copilot, Perplexity, Le Chat**: one click opens the page with the official delete-all option.

Claude deletion uses claude.ai's internal web endpoints (not a public API): it may need updates if the site changes. Deletion cannot be undone.

Install: chrome://extensions → Developer mode → Load unpacked → this folder.
