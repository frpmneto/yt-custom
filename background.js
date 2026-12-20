// Botão "Atualizar extensão" da ⚙️: o pedido chega pelo bridge.js, a extensão se
// recarrega e, ao voltar, atualiza as abas do YouTube para pegarem o código novo.
chrome.runtime.onMessage.addListener(async msg => {
  if (msg?.type !== 'reload') return;
  await chrome.storage.local.set({ reloadTabs: true });
  chrome.runtime.reload();
});

async function afterReload() {
  const { reloadTabs } = await chrome.storage.local.get('reloadTabs');
  if (!reloadTabs) return;
  await chrome.storage.local.remove('reloadTabs');
  for (const t of await chrome.tabs.query({ url: 'https://www.youtube.com/*' })) chrome.tabs.reload(t.id);
}
afterReload();
