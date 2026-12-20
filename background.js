// Recarga da extensão e das abas do YouTube, de dois jeitos:
// - pelo botão "Atualizar extensão" da ⚙️;
// - sozinha, quando a extensão foi carregada sem compactação: a cada 30 s compara
//   os arquivos com a última versão vista e recarrega se algum mudou.
const FILES = ['manifest.json', 'content.js', 'style.css', 'background.js', 'bridge.js'];
const KEY = 'devHash';

async function hashFiles() {
  let all = '';
  for (const f of FILES) {
    const r = await fetch(chrome.runtime.getURL(f), { cache: 'no-store' });
    all += f + '\n' + await r.text();
  }
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(all));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function check() {
  const self = await chrome.management.getSelf();
  if (self.installType !== 'development') return;
  const now = await hashFiles();
  const { [KEY]: before } = await chrome.storage.local.get(KEY);
  if (!before) { await chrome.storage.local.set({ [KEY]: now }); return; }
  if (now === before) return;
  await chrome.storage.local.set({ [KEY]: now, reloadTabs: true });
  chrome.runtime.reload();
}

// Depois de recarregar: atualiza as abas do YouTube para pegarem o código novo.
async function afterReload() {
  const { reloadTabs } = await chrome.storage.local.get('reloadTabs');
  if (!reloadTabs) return;
  await chrome.storage.local.remove('reloadTabs');
  for (const t of await chrome.tabs.query({ url: 'https://www.youtube.com/*' })) chrome.tabs.reload(t.id);
}

// Botão "Atualizar extensão" da ⚙️ (via bridge.js)
chrome.runtime.onMessage.addListener(msg => {
  if (msg?.type !== 'reload') return;
  (async () => {
    await chrome.storage.local.set({ [KEY]: await hashFiles(), reloadTabs: true });
    chrome.runtime.reload();
  })();
});

chrome.alarms.create('dev-reload', { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'dev-reload') check(); });
chrome.runtime.onStartup.addListener(check);
afterReload();
