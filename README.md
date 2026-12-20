# YT Custom

Chrome extension to remove useless buttons and let you personalize the interface.

## Features

**Buttons below the video**
- Removes Share, Download and Report.
- Playlist buttons: one click saves the video to a playlist, another click removes it. In ⚙️ you can add as many as you want, change each button's playlist, delete them or drag them to reorder.
- Speed button: click it for preset speeds (0.5x to 4x), or scroll over it to go up or down.
- ⚙️ settings: playlist buttons, sidebar playlists, scroll step (0.5x or 1x), video quality (Auto, 1080p, 1440p or 4K) and a button to reload the extension.

**Player**
- Speed control on the player too, with Ctrl + scroll over the video or Shift + > / <, using the same step.
- The chosen speed carries over to the next videos.
- Scroll over the volume button to change the volume.
- Videos opened in a background tab stay paused until you switch to that tab.
- Ctrl+R resumes where the video was instead of restarting at 0:00.
- Chapter titles show up immediately when seeking with the arrow keys.

**Playlists**
- A trash button on hover for each video in a playlist, like YouTube used to have.

**Sidebar**
- Hides Home, Shorts, Downloads, Explore, Your videos, Podcasts, Report history and the footer.
- Subscription channels only show after clicking Show more.
- The You section stays expanded, with shortcuts to the playlists you pick in ⚙️, right after Watch later.

## How it works

- A content script runs in `world: MAIN` to access the player and YouTube's navigation events (`yt-navigate-finish`).
- Saving to and removing from playlists uses YouTube's internal API (`youtubei/v1/playlist/get_add_to_playlist` and `browse/edit_playlist`), authenticated with a `SAPISIDHASH` header built from the session cookie. Nothing leaves the browser.
- The UI is built with `createElement` instead of `innerHTML`, because YouTube enforces Trusted Types.
- A `MutationObserver` puts the buttons back whenever YouTube re-renders the page.
- The reload button in ⚙️ reloads the extension through the service worker (`background.js`). The request goes through `bridge.js`, which runs in the isolated world and has access to the Chrome extension API.
- Settings are stored in youtube.com's `localStorage` (`ytc.*` keys).

## Installing

The extension isn't on the Chrome Web Store, so it has to be installed manually. It takes about 2 minutes and works in Chrome, Edge, Brave and other Chromium-based browsers.

1. **Download the code:** on this page, click the green **Code** button, then **Download ZIP**.
2. **Extract the ZIP:** right-click the downloaded file and choose **Extract All**. You'll get a `yt-custom-main` folder. Keep it somewhere permanent (for example, Documents): the browser loads the extension straight from that folder, so if it's deleted, the extension stops working.
3. **Open the extensions page:** type `chrome://extensions` in the address bar and press Enter. In Edge it's `edge://extensions`.
4. **Turn on Developer mode:** it's a toggle in the top-right corner of the page (in Edge, it's in the left menu).
5. **Load the extension:** click **Load unpacked** and select the `yt-custom-main` folder (the one with `manifest.json` inside).
6. **Done:** open or reload YouTube.

### First use

- Open any video. Below it you'll see the speed button (`1x`) and ⚙️.
- In ⚙️, click **Adicionar botão** (Add button) and pick one of your playlists to get a one-click save button.
- You need to be signed in to YouTube for the playlist buttons to work.
- Works with YouTube set to English or Portuguese.

### Updating to a new version

1. Download the ZIP again (steps 1 and 2) and replace the files in the old folder with the new ones.
2. On any YouTube video, click **⚙️ → Atualizar extensão** (Reload extension).

Your settings are kept.

### Uninstalling

In `chrome://extensions`, click **Remove** on the YT Custom card.
