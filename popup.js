const LANGUE = (chrome.i18n?.getUILanguage?.() || navigator.language || 'en').startsWith('fr') ? 'fr' : 'en';
const T = {
  fr: {
    intro: 'Efface l’historique de tes chatbots IA.',
    auto: 'Suppression automatique',
    keepStarred: 'Garder les conversations en favoris',
    keepProjects: 'Garder les conversations des projets',
    analyze: 'Compter les conversations',
    analyzing: 'Analyse en cours…',
    typeDelete: 'Tape DELETE pour confirmer (irréversible)',
    cancel: 'Annuler',
    del: (n) => `Supprimer ${n} conversation${n > 1 ? 's' : ''}`,
    toDelete: (a, t) => `${a} à supprimer / ${t}`,
    none: 'Rien à supprimer.',
    login: 'Connecte-toi à claude.ai dans ce navigateur, puis réessaie.',
    running: (f, t) => `${f} / ${t} supprimées… Tu peux fermer cette fenêtre, la suppression continue dans l’onglet Claude.`,
    done: (f, t, e) => `Terminé : ${f} / ${t} supprimées${e ? `, ${e} échec(s)` : ''}.`,
    others: 'Autres chatbots · page officielle',
    footer: 'Pour les autres chatbots, le lien ouvre la page où se trouve leur bouton officiel « tout supprimer ». Tu confirmes toi-même.',
  },
  en: {
    intro: 'Erase your AI chatbot history.',
    auto: 'Automatic deletion',
    keepStarred: 'Keep starred conversations',
    keepProjects: 'Keep conversations in projects',
    analyze: 'Count conversations',
    analyzing: 'Analyzing…',
    typeDelete: 'Type DELETE to confirm (cannot be undone)',
    cancel: 'Cancel',
    del: (n) => `Delete ${n} conversation${n > 1 ? 's' : ''}`,
    toDelete: (a, t) => `${a} to delete / ${t}`,
    none: 'Nothing to delete.',
    login: 'Log in to claude.ai in this browser, then try again.',
    running: (f, t) => `${f} / ${t} deleted… You can close this popup, deletion continues in the Claude tab.`,
    done: (f, t, e) => `Done: ${f} / ${t} deleted${e ? `, ${e} failed` : ''}.`,
    others: 'Other chatbots · official page',
    footer: 'For other chatbots, the link opens the page with their official “delete all” button. You confirm it yourself.',
  },
}[LANGUE];

const AUTRES = [
  { nom: 'ChatGPT', c: '#10a37f', url: 'https://chatgpt.com/#settings/DataControls', fr: 'Réglages → Contrôles des données / Général → Supprimer toutes les discussions', en: 'Settings → Data controls / General → Delete all chats' },
  { nom: 'Gemini', c: '#4285f4', url: 'https://myactivity.google.com/product/gemini', fr: 'Supprimer → Toute la période', en: 'Delete → All time' },
  { nom: 'Grok', c: '#111111', url: 'https://grok.com/', fr: 'Réglages → Data Controls → Delete All Conversations', en: 'Settings → Data Controls → Delete All Conversations' },
  { nom: 'DeepSeek', c: '#4d6bfe', url: 'https://chat.deepseek.com/', fr: 'Réglages → Données → Supprimer toutes les discussions', en: 'Settings → Data → Delete all chats' },
  { nom: 'Copilot', c: '#0078d4', url: 'https://account.microsoft.com/privacy/copilot', fr: 'Historique d’activité Copilot → Tout supprimer', en: 'Copilot activity history → Delete all' },
  { nom: 'Perplexity', c: '#20808d', url: 'https://www.perplexity.ai/library', fr: 'Bibliothèque → ⋯ à côté de Threads → Supprimer', en: 'Library → ⋯ next to Threads → Delete' },
  { nom: 'Le Chat (Mistral)', c: '#fa500f', url: 'https://chat.mistral.ai/', fr: 'Pas de « tout supprimer » : une par une, via le menu ⋮', en: 'No “delete all”: one by one, from the ⋮ menu' },
];

const $ = (s) => document.querySelector(s);
for (const el of document.querySelectorAll('[data-t]')) el.textContent = T[el.dataset.t];
document.documentElement.lang = LANGUE;

// Autres chatbots
$('#autres').replaceChildren(...AUTRES.map((b) => {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = b.url; a.title = b.url;
  const p = document.createElement('span'); p.className = 'pastille'; p.style.background = b.c; p.textContent = b.nom[0];
  const n = document.createElement('span'); n.className = 'nom';
  const nom = document.createElement('b'); nom.textContent = b.nom;
  const ch = document.createElement('span'); ch.className = 'chemin'; ch.textContent = b[LANGUE];
  n.append(nom, ch);
  const f = document.createElement('span'); f.className = 'fleche'; f.textContent = '↗';
  a.append(p, n, f);
  a.addEventListener('click', (e) => { e.preventDefault(); chrome.tabs.create({ url: b.url }); });
  li.append(a); return li;
}));

// Claude
let analyse = null;
const options = () => ({ garderFavoris: $('#garderFavoris').checked, garderProjets: $('#garderProjets').checked });
function etape(nom) { for (const id of ['depart', 'analyse', 'progres']) $('#etape-' + id).hidden = id !== nom; }
function message(txt, erreur = false) { const m = $('#message'); m.hidden = !txt; m.textContent = txt || ''; m.classList.toggle('erreur', erreur); }

function aSupprimer() {
  if (!analyse) return 0;
  return analyse.orgs.filter((o) => document.getElementById('org-' + o.uuid)?.checked).reduce((s, o) => s + o.aSupprimer, 0);
}
function majBouton() {
  const n = aSupprimer();
  $('#supprimer').textContent = T.del(n);
  $('#supprimer').disabled = !n || $('#mot').value.trim().toUpperCase() !== 'DELETE';
}

$('#analyser').addEventListener('click', async () => {
  message(T.analyzing);
  $('#analyser').disabled = true;
  const r = await chrome.runtime.sendMessage({ type: 'analyser', options: options(), langue: LANGUE });
  $('#analyser').disabled = false;
  if (r?.erreur) return message(r.erreur === 'LOGIN' ? T.login : r.erreur, true);
  analyse = r; message('');
  $('#orgs').replaceChildren(...r.orgs.map((o) => {
    const l = document.createElement('label'); l.className = 'org';
    const g = document.createElement('span'); g.style.cssText = 'display:flex;gap:7px;align-items:center;min-width:0';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'org-' + o.uuid; cb.checked = o.aSupprimer > 0; cb.addEventListener('change', majBouton);
    const nom = document.createElement('span'); nom.textContent = o.nom; nom.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    g.append(cb, nom);
    const c = document.createElement('span'); c.textContent = T.toDelete(o.aSupprimer, o.total);
    l.append(g, c); return l;
  }));
  if (!r.orgs.some((o) => o.aSupprimer)) return message(T.none);
  etape('analyse'); majBouton(); $('#mot').focus();
});
$('#mot').addEventListener('input', majBouton);
$('#annuler').addEventListener('click', () => { etape('depart'); $('#mot').value = ''; analyse = null; });
for (const id of ['garderFavoris', 'garderProjets']) $('#' + id).addEventListener('change', () => { if (analyse) { etape('depart'); analyse = null; } });

$('#supprimer').addEventListener('click', async () => {
  const orgs = analyse.orgs.filter((o) => document.getElementById('org-' + o.uuid)?.checked).map((o) => o.uuid);
  const attendu = aSupprimer();
  etape('progres');
  suivre();
  const r = await chrome.runtime.sendMessage({ type: 'supprimer', options: { ...options(), orgs }, attendu, langue: LANGUE });
  if (r?.erreur && !r.total) message(r.erreur, true);
});

// Suivi de la progression (aussi quand on rouvre la fenêtre pendant une suppression).
let suivi = null;
function suivre() {
  clearInterval(suivi);
  const maj = async () => {
    const { progres } = await chrome.storage.session.get('progres');
    if (!progres) return;
    $('#rempli').style.width = (progres.total ? (progres.fait / progres.total) * 100 : 100) + '%';
    $('#texteProgres').textContent = progres.enCours ? T.running(progres.fait, progres.total) : T.done(progres.fait, progres.total, progres.echecs);
    if (!progres.enCours) clearInterval(suivi);
  };
  maj(); suivi = setInterval(maj, 400);
}
chrome.storage.session.get('progres').then(({ progres }) => { if (progres?.enCours) { etape('progres'); suivre(); } });
