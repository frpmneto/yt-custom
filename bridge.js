// Ponte entre o content.js (mundo da página, sem acesso à API do Chrome) e o background.js.
window.addEventListener('ytc-reload', () => chrome.runtime.sendMessage({ type: 'reload' }));
