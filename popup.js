// Chaque lien mène à l'endroit où le chatbot propose de supprimer toutes les conversations.
// « etape » = ce qu'il reste à cliquer une fois sur la page.
const FR = (chrome.i18n?.getUILanguage?.() || navigator.language || 'en').startsWith('fr');
const IA = [
  { nom: 'Claude', c: '#d97757', url: 'https://claude.ai/recents', fr: 'Tout sélectionner → Supprimer', en: 'Select all → Delete' },
  { nom: 'ChatGPT', c: '#10a37f', url: 'https://chatgpt.com/#settings/DataControls', fr: 'Supprimer toutes les discussions', en: 'Delete all chats' },
  { nom: 'Gemini', c: '#4285f4', url: 'https://myactivity.google.com/product/gemini', fr: 'Supprimer → Toute la période', en: 'Delete → All time' },
  { nom: 'Copilot', c: '#0078d4', url: 'https://account.microsoft.com/privacy/copilot', fr: 'Tout supprimer', en: 'Delete all activity' },
  { nom: 'Grok', c: '#111111', url: 'https://grok.com/?_s=data', fr: 'Delete All Conversations', en: 'Delete All Conversations' },
  { nom: 'DeepSeek', c: '#4d6bfe', url: 'https://chat.deepseek.com/', fr: 'Données → Tout supprimer', en: 'Data → Delete all chats' },
  { nom: 'Perplexity', c: '#20808d', url: 'https://www.perplexity.ai/library', fr: '⋯ → Supprimer', en: '⋯ → Delete' },
  { nom: 'Meta AI', c: '#0866ff', url: 'https://www.meta.ai/', fr: 'Données → Tout supprimer', en: 'Data & privacy → Delete all' },
  { nom: 'Microsoft 365 Copilot', c: '#5b5fc7', url: 'https://myaccount.microsoft.com/settingsandprivacy/privacy', fr: 'Historique Copilot → Supprimer', en: 'Copilot interaction history → Delete' },
  { nom: 'Google Assistant', c: '#34a853', url: 'https://myactivity.google.com/product/assistant', fr: 'Supprimer → Toute la période', en: 'Delete → All time' },
  { nom: 'Alexa', c: '#00a8e1', url: 'https://www.amazon.com/alexa-privacy/apd/rvh', fr: 'Tout l’historique → Tout supprimer', en: 'All history → Delete all' },
  { nom: 'HuggingChat', c: '#ff9d00', url: 'https://huggingface.co/chat/settings', fr: 'Supprimer toutes les conversations', en: 'Delete all conversations' },
  { nom: 'Duck.ai', c: '#de5833', url: 'https://duck.ai/', fr: '🔥 → Supprimer les chats', en: '🔥 → Delete chats' },
  { nom: 'Venice', c: '#c2410c', url: 'https://venice.ai/', fr: 'Réglages → Delete Chat History', en: 'Settings → Delete Chat History' },
];

document.getElementById('liste').replaceChildren(...IA.map((ia) => {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = ia.url;
  a.title = ia.url;
  const p = document.createElement('span'); p.className = 'pastille'; p.style.background = ia.c; p.textContent = ia.nom[0];
  const t = document.createElement('span'); t.className = 'txt';
  const n = document.createElement('span'); n.className = 'nom'; n.textContent = ia.nom;
  const e = document.createElement('span'); e.className = 'etape'; e.textContent = FR ? ia.fr : ia.en; e.title = e.textContent;
  t.append(n, e);
  const f = document.createElement('span'); f.className = 'fleche'; f.textContent = '↗';
  a.append(p, t, f);
  a.addEventListener('click', (ev) => { ev.preventDefault(); chrome.tabs.create({ url: ia.url }); window.close(); });
  li.append(a);
  return li;
}));
