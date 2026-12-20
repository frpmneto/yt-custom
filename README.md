# YT Custom

Extensão do Chrome (Manifest V3) que deixa o YouTube do meu jeito. Substitui o Enhancer for YouTube só com o que eu uso.

## O que faz

**Botões embaixo do vídeo**
- Tira Compartilhar, Download e Denunciar.
- Botões de playlist: um clique salva o vídeo na playlist, outro clique tira. Na ⚙️ você adiciona quantos quiser, troca a playlist de cada um, apaga ou arrasta para mudar a ordem.
- Botão de velocidade: o clique abre os valores prontos (0.5x a 4x) e a roda do mouse em cima dele aumenta ou diminui.
- ⚙️ com as configurações: botões de playlist, playlists do menu lateral, passo da roda (0.5x ou 1x) e qualidade (Auto, 1080p, 1440p ou 4K) e um botão para atualizar a extensão.

**Player**
- Velocidade também no player, com Ctrl + roda em cima do vídeo e com Shift + > / <, usando o mesmo passo.
- A velocidade escolhida vale para os próximos vídeos.
- Volume na roda do mouse em cima do botão de volume.
- Vídeos abertos em aba de segundo plano ficam pausados até você ir para a aba.
- Ctrl+R continua de onde o vídeo estava, em vez de voltar para 0:00.
- Os títulos dos capítulos aparecem na hora ao avançar ou voltar com as setas.

**Playlists**
- Lixeira ao passar o mouse em um vídeo da playlist, como o YouTube tinha antes.

**Menu lateral**
- Sem Home, Shorts, Downloads, Explore, Your videos, Podcasts, Report history e o rodapé.
- Os canais de Subscriptions só aparecem ao clicar em Show more.
- A seção You fica sempre aberta, com atalhos para as playlists que você marcar na ⚙️, logo depois de Watch later.

## Como funciona

- Um content script em `world: MAIN`, para ter acesso ao player e aos eventos de navegação do YouTube (`yt-navigate-finish`).
- Salvar e tirar de playlists usa a API interna do YouTube (`youtubei/v1/playlist/get_add_to_playlist` e `browse/edit_playlist`), autenticada com o cabeçalho `SAPISIDHASH` montado a partir do cookie da sessão. Nada sai do navegador.
- A interface é montada com `createElement` em vez de `innerHTML`, porque o YouTube exige Trusted Types.
- Um `MutationObserver` recoloca os botões quando o YouTube redesenha a página.
- Um service worker (`background.js`) recarrega a extensão pelo botão da ⚙️ (o pedido passa pelo `bridge.js`, que roda isolado e tem acesso à API do Chrome) e sozinho quando os arquivos mudam, no modo de desenvolvedor.
- As configurações ficam no `localStorage` do youtube.com (chaves `ytc.*`).

## Instalar

1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta.

Carregada sem compactação, a extensão confere os próprios arquivos a cada 30 segundos. Se algum mudou, ela se recarrega sozinha e atualiza as abas do YouTube (`background.js`).
