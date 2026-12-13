# The Last Witness – Owner Guide

Written for someone who does not program. You never need to edit code, install developer tools, or understand the files to run this game.

---

## 1. What you own

- An installable crime game that runs in a web browser and on phone home screens.
- One finished episode: **Episode 1 – “Room 214”** (about 15 minutes of play).
- A system that can deliver future episodes inside the same installed app.
- A Creator tools page for checking and preparing episode files.
- Facebook-ready artwork and announcement text.

There are **no bills**: no server, no database, no AI subscription, no paid app store, no purchases. Players do not create accounts.

---

## 2. How players find and play it

**Your game address:** https://fholee2-gif.github.io/the-last-witness/

1. You post the game link on Facebook.
2. A player taps it and the game opens in their browser.
3. They can keep playing in the browser, or install it:
   - **Android / Chrome:** menu → *Install app* (or *Add to Home screen*).
   - **iPhone / iPad / Safari:** Share → *Add to Home Screen*.
   - **Windows / desktop:** install icon in the Chrome or Edge address bar.
4. It opens like a normal app from then on.
5. When you publish a new episode, it appears in that same app. Players never reinstall.

Progress is saved on the player's own device. If they clear their browser data, their save is gone, so the game offers an **Export save** backup in the Profile screen.

---

## 3. The Creator tools page

Open the game → **Settings** (or About) → **Creator tools**. It has four tabs:

### Validate & publish
- **Choose episode file** – pick the JSON file for a new episode.
- The page checks it automatically:
  - **Green READY** – the file is safe to publish.
  - **Red problems** – do not publish. Send the list of problems back to the developer.
- It shows the episode's title, scene count, evidence count, word count and expected play time.
- **Download catalogue.json** – the updated list of episodes. This is what makes the new episode appear.
- **Download / copy Facebook post** – ready-made announcement text.
- **Download episode file** – a clean copy of the episode.

### Location previews
Open each 3D set to check the atmosphere before an episode ships. Drag to look around.

### Backups
- Export the current player profile.
- Download the current episode catalogue.

### Owner guide
The short version of the publishing rules, always available offline.

---

## 4. Publishing a new episode (after the one-time setup)

You will need the new episode file from the developer, for example `ep02.json`.

1. Open Creator tools → **Validate & publish**.
2. Load `ep02.json`. Wait for **READY**.
3. Click **Download episode file**, **Download catalogue.json** and **Download Facebook post**.
4. Go to your game's GitHub page (the website where the game files live).
5. Open the **public** folder, then the **episodes** folder.
6. Click **Add file → Upload files**.
7. Drag in the new episode file **and** the new `catalogue.json` (replace the old one).
8. Click **Commit changes**.
9. Wait about two minutes. A small Actions indicator on GitHub turns green when the site has rebuilt.
10. Open the game, go to Episodes, and tap refresh. The new episode is there.
11. Post the announcement on Facebook.
12. Open Creator tools → Backups → **Export current profile** and keep the file safe.

**Order matters:** upload the episode file together with the catalogue. Never delete an old episode file.

---

## 5. Backups

Your own saves live on the device you play on. Keep a backup:

- Profile screen → **Export save**, or
- Creator tools → Backups → **Export current profile**.

Store the JSON file somewhere you will find it (email it to yourself, or keep it in a folder). To restore, use **Import save** on the Profile screen.

---

## 6. The Facebook page

Use the prepared material in [FACEBOOK_KIT.md](FACEBOOK_KIT.md):

- A short and a long description of the game.
- Launch post and episode-announcement templates.
- The cover image and portrait post from `docs/promo/`.
- Shareable episode links in the form `your-game-link/#/ep/ep01`.

Facebook is for **advertising the link**. The game itself lives on your website. Never ask players to like or share before they can play.

---

## 7. Troubleshooting in plain language

| What you see | What it means | What to do |
|---|---|---|
| “The episode list could not be loaded” | The device is offline or the site is unreachable | Check the connection, then tap refresh. Installed apps can still play downloaded episodes offline. |
| A red PROBLEMS list in Creator tools | The episode file has a mistake | Do not publish. Send the list to the developer. |
| A new episode does not appear | The catalogue was not uploaded, or the site has not rebuilt yet | Wait two minutes, refresh, then re-upload `catalogue.json` if needed. |
| A player lost progress | They cleared browser data or switched devices | Ask if they have an exported save. Import it on the Profile screen. |
| The install option is missing on iPhone | Only Safari supports Add to Home Screen on iOS | Open the link in Safari. |
| The game looks outdated after an update | The installed app has an update waiting | A “Restart to update” button appears in the game; use it. |

---

## 8. What you never have to do

- You never edit code or JSON by hand.
- You never pay for hosting, servers or databases.
- You never reinstall the app for a new episode.
- You never lose completed episodes because a later one failed.
- You never need to understand the 3D engine or the story file format.

If something is beyond this guide, describe what you see in ordinary words to the developer. That is enough.
