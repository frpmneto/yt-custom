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
- O botão de atualizar da ⚙️ recarrega a extensão pelo service worker (`background.js`). O pedido passa pelo `bridge.js`, que roda isolado e tem acesso à API do Chrome.
- As configurações ficam no `localStorage` do youtube.com (chaves `ytc.*`).

## Instalar

A extensão não está na Chrome Web Store, então a instalação é manual. Leva uns 2 minutos e funciona no Chrome, no Edge, no Brave e em outros navegadores baseados no Chrome.

1. **Baixe o código:** nesta página, clique no botão verde **Code** e depois em **Download ZIP**.
2. **Extraia o ZIP:** clique com o botão direito no arquivo baixado e escolha **Extrair tudo**. Vai aparecer uma pasta `yt-custom-main`. Deixe essa pasta num lugar fixo (por exemplo, em Documentos), porque o navegador lê a extensão direto dela. Se a pasta for apagada, a extensão para de funcionar.
3. **Abra a página de extensões:** digite `chrome://extensions` na barra de endereço e aperte Enter. No Edge é `edge://extensions`.
4. **Ligue o Modo do desenvolvedor:** é uma chave no canto superior direito da página (no Edge, fica no menu da esquerda).
5. **Carregue a extensão:** clique em **Carregar sem compactação** e escolha a pasta `yt-custom-main`, a que tem o arquivo `manifest.json` dentro.
6. **Pronto:** abra ou recarregue o YouTube.

### Primeiro uso

- Abra qualquer vídeo. Embaixo dele aparecem o botão de velocidade (`1x`) e a ⚙️.
- Na ⚙️, clique em **Adicionar botão** e escolha uma playlist sua para ganhar um botão de salvar com 1 clique.
- Para os botões de playlist funcionarem, você precisa estar logado no YouTube.
- Funciona com o YouTube em português ou em inglês.

### Atualizar para uma versão nova

1. Baixe o ZIP de novo (passos 1 e 2) e substitua os arquivos da pasta antiga pelos novos.
2. Num vídeo do YouTube, clique em **⚙️ → Atualizar extensão**.

As suas configurações continuam salvas.

### Desinstalar

Em `chrome://extensions`, clique em **Remover** no cartão da YT Custom.
