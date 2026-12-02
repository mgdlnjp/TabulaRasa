// Suppression automatique des conversations Claude : le code est injecté dans un onglet claude.ai
// (même origine, session déjà connectée) et utilise les adresses internes du site web.
// Ces adresses ne sont pas publiques : si Claude change son site, il faudra les mettre à jour.

chrome.runtime.onMessage.addListener((msg, _s, repondre) => {
  if (msg?.type === 'analyser' || msg?.type === 'supprimer') {
    executer(msg).then(repondre, (e) => repondre({ erreur: e.message }));
    return true;
  }
  if (msg?.type === 'progres') chrome.storage.session.set({ progres: msg });
});

async function ongletClaude() {
  const [t] = await chrome.tabs.query({ url: 'https://claude.ai/*' });
  if (t) return t.id;
  const nouveau = await chrome.tabs.create({ url: 'https://claude.ai/recents', active: false });
  await new Promise((ok) => {
    const ecoute = (id, info) => { if (id === nouveau.id && info.status === 'complete') { chrome.tabs.onUpdated.removeListener(ecoute); ok(); } };
    chrome.tabs.onUpdated.addListener(ecoute);
    setTimeout(ok, 15000);
  });
  return nouveau.id;
}

async function executer(msg) {
  const tabId = await ongletClaude();
  const func = msg.type === 'analyser' ? analyserClaude : supprimerClaude;
  if (msg.type === 'supprimer') await chrome.storage.session.set({ progres: { fait: 0, total: msg.attendu, enCours: true } });
  const [res] = await chrome.scripting.executeScript({ target: { tabId }, func, args: [msg.options || {}, msg.langue || 'en'] });
  if (msg.type === 'supprimer') await chrome.storage.session.set({ progres: { ...(res?.result || {}), enCours: false } });
  return res?.result ?? { erreur: 'No result' };
}

/* ---------- Fonctions exécutées DANS la page claude.ai (autonomes, sans variables extérieures) ---------- */

async function analyserClaude(options) {
  const api = async (chemin) => {
    const r = await fetch('/api' + chemin, { credentials: 'include' });
    if (r.status === 401 || r.status === 403) throw new Error('LOGIN');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  try {
    const orgs = await api('/organizations');
    const resultat = [];
    for (const org of orgs) {
      const convs = [];
      for (let offset = 0; offset < 50000; offset += 100) {
        const d = await api(`/organizations/${org.uuid}/chat_conversations?limit=100&offset=${offset}`);
        const items = Array.isArray(d) ? d : d?.data ?? [];
        convs.push(...items);
        if (items.length < 100) break;
      }
      const garder = (c) => (options.garderFavoris && c.is_starred) || (options.garderProjets && (c.project_uuid || c.project));
      resultat.push({ uuid: org.uuid, nom: org.name, total: convs.length, aSupprimer: convs.filter((c) => !garder(c)).length });
    }
    return { orgs: resultat };
  } catch (e) {
    return { erreur: e.message === 'LOGIN' ? 'LOGIN' : e.message };
  }
}

async function supprimerClaude(options, langue) {
  const T = langue === 'fr'
    ? { titre: 'Tabula Rasa · suppression en cours', fini: 'Terminé', ferme: "Ne ferme pas cet onglet tant que ce n'est pas fini.", recharge: 'Recharger la page' }
    : { titre: 'Tabula Rasa · deleting', fini: 'Done', ferme: "Keep this tab open until it's finished.", recharge: 'Reload page' };
  const api = async (chemin, init = {}) => fetch('/api' + chemin, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...init });

  // Bandeau de progression dans la page.
  const bandeau = document.createElement('div');
  bandeau.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483647;background:#1a1714;color:#f2ece3;font:600 14px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;padding:12px 18px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);min-width:300px';
  const ligne = document.createElement('div'); const sous = document.createElement('div');
  sous.style.cssText = 'font-weight:400;font-size:12px;opacity:.75;margin-top:2px';
  const barre = document.createElement('div'); barre.style.cssText = 'height:4px;background:#3a342d;border-radius:4px;margin-top:8px;overflow:hidden';
  const rempli = document.createElement('div'); rempli.style.cssText = 'height:100%;width:0;background:#d9481f;transition:width .2s';
  barre.append(rempli); bandeau.append(ligne, sous, barre); document.body.append(bandeau);
  sous.textContent = T.ferme;

  const montrer = (fait, total) => {
    ligne.textContent = `${T.titre} : ${fait} / ${total}`;
    rempli.style.width = (total ? (fait / total) * 100 : 100) + '%';
    try { chrome.runtime.sendMessage({ type: 'progres', fait, total, enCours: true }); } catch {}
  };

  let fait = 0, echecs = 0, total = 0;
  try {
    const orgs = await (await api('/organizations')).json();
    const cibles = [];
    for (const org of orgs) {
      if (options.orgs && !options.orgs.includes(org.uuid)) continue;
      for (let offset = 0; offset < 50000; offset += 100) {
        const d = await (await api(`/organizations/${org.uuid}/chat_conversations?limit=100&offset=${offset}`)).json();
        const items = Array.isArray(d) ? d : d?.data ?? [];
        for (const c of items) {
          const garder = (options.garderFavoris && c.is_starred) || (options.garderProjets && (c.project_uuid || c.project));
          if (!garder) cibles.push({ org: org.uuid, uuid: c.uuid });
        }
        if (items.length < 100) break;
      }
    }
    total = cibles.length;
    montrer(0, total);

    const unParUn = async (c) => {
      for (let essai = 0; essai < 2; essai++) {
        const r = await api(`/organizations/${c.org}/chat_conversations/${c.uuid}`, { method: 'DELETE', body: JSON.stringify(c.uuid) });
        if (r.ok || r.status === 404) return true;
        await new Promise((ok) => setTimeout(ok, 1000));
      }
      return false;
    };

    // Par paquets de 50 (suppression groupée du site), sinon une par une, 3 à la fois.
    for (let i = 0; i < cibles.length; i += 50) {
      const paquet = cibles.slice(i, i + 50);
      const org = paquet[0].org;
      const memeOrg = paquet.every((c) => c.org === org);
      const r = memeOrg ? await api(`/organizations/${org}/chat_conversations/delete_many`, { method: 'POST', body: JSON.stringify({ conversation_uuids: paquet.map((c) => c.uuid) }) }) : { ok: false };
      if (r.ok) { fait += paquet.length; montrer(fait, total); continue; }
      let j = 0;
      await Promise.all(Array.from({ length: 3 }, async () => {
        while (j < paquet.length) {
          const c = paquet[j++];
          if (await unParUn(c)) fait++; else echecs++;
          montrer(fait, total);
        }
      }));
    }
    ligne.textContent = `${T.fini} : ${fait} / ${total}` + (echecs ? ` (${echecs} ✕)` : '');
    rempli.style.width = '100%';
    const b = document.createElement('button');
    b.textContent = T.recharge;
    b.style.cssText = 'margin-top:10px;border:0;border-radius:8px;padding:6px 12px;background:#d9481f;color:#fff;font:inherit;cursor:pointer';
    b.onclick = () => location.reload();
    sous.replaceWith(b);
    return { fait, total, echecs };
  } catch (e) {
    ligne.textContent = 'Tabula Rasa : ' + e.message;
    return { fait, total, echecs, erreur: e.message };
  }
}
