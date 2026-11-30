# projectVOID

A modded build of **[Web Dashers](https://github.com/web-dashers/web-dashers.github.io)** (a fan-made browser mod of the Geometry Dash Web Demo) with a built-in 2020-style ClickGUI mod menu and a black-hole themed main menu and loading screen.

> Geometry Dash and all of its assets belong to **RobTop Games**. The game engine and base project are by the **Web Dashers** team. projectVOID only adds the mod menu and theme on top.

## Features

### Main menu and loading screen
- An animated black hole sits behind the play button: spinning accretion disk, glowing photon ring, particles falling in and a rotating starfield.
- The background and ground slowly pulse between dark violet and void blue.
- New projectVOID logo; the "O" is a little black hole.
- The loading screen has its own black hole, which spins faster as loading progresses, plus void-themed loading messages and a purple progress bar.

### Mod menu (Right Shift)
A 2020-style ClickGUI. **Left click** a module to toggle it, **right click** it to open its settings and keybind, and drag the panels by their headers (right-click a header to collapse it). Enabled modules show in a rainbow **ArrayList** in the top-right corner.

| Category | Modules |
| --- | --- |
| **Player** | Noclip (own version: no Web Dashers text; accuracy and deaths appear in the ArrayList), Speedhack, AutoClicker, HoldJump, AirJump, InstantRespawn, Freeze, AutoCheckpoint, NoDeathEffect, PracticeMusic, Restart, KillSelf, Practice, InstantWin |
| **Render** | Hitboxes, HidePlayer, PlayerOpacity, SolidWave, NoParticles, NoGlow, LowDetail, Accurate%, HidePercent, ProgressBar, ShowFPS, ShowCPS, HideAttempts, HidePauseBtn, HidePracticeUI, StatusHUD |
| **Level** | UnlockAll, CoinESP (boxes, tracers, labels with distance), XRay, Zoom, NoBackground, NoGround, SmartStartPos |
| **Icon** | RainbowIcon, Colors (primary/secondary/glow pickers), IconGlow, StartPosSwitch |
| **Fun** | **TungTung** (every icon becomes Tung Tung Tung Sahur, with a *tung* on every jump), DrunkCam, UpsideDown, Earthquake, Disco, Spinny, BigIcon, Jelly, PartyMode (confetti), TungRain, ColorJump, DeathBoom, MirrorScreen, Inverted, Noir, HueShift, VHS, BarrelRoll |
| **Sprites** | CustomSprites, plus a slot for each gamemode (cube, ship, ball, UFO, wave, robot, spider, swing) |
| **Macro** | Record, StopRecord, Play, StopPlay, Export, Import |
| **Perf** | FPSBoost (LDM, no glow, no particles, tight culling), LiteMenu |
| **Client** | Notifications, ArrayList, Watermark, HideWDLabels, ClickGUI (accent, rainbow GUI, opacity, menu key, reset) |

### Levels
- **Dash (2.2)** is now in the level select. Web Dashers already shipped the level and song but hid them.
- **UnlockAll** opens every coin-locked level and also shows The Challenge.

### Performance fixes
- Low Detail Mode used to loop over every object in the level every frame. Now it does that once per level, so LDM actually makes things faster.
- The game asks the browser for the high-performance GPU (helps on laptops with two GPUs).
- The mod menu HUD does less layout work each frame.

## Files added or changed

- `assets/scripts/projectvoid/modmenu.js`: the mod menu
- `assets/scripts/projectvoid/void-theme.js`: black hole, logo, main menu and loading screen theme (wraps `UIScene._createMenuUI` and `BootScene.preload`)
- `assets/scripts/core/game-scene.js`: menu background palette (search for `projectVOID`)
- `index.html`: title, metadata and script tags
- `assets/scripts/core/level.js`: LDM performance fix
- `assets/scripts/core/main.js`: high-performance GPU request
- `assets/scripts/core/ui-scene.js`: Dash unhidden, UnlockAll hook
- `extras/projectVOID-modmenu.user.js`: the same mod menu as a Tampermonkey userscript for the original site

## Running locally

```sh
python3 -m http.server 5000
# open http://localhost:5000
```

## Deploying to GitHub Pages

1. Create a new GitHub repository, for example `projectVOID`.
2. Push this folder to it.
3. Open **Settings → Pages**, set **Source: Deploy from a branch**, choose **Branch: `main` / root**, and save.
4. After a minute or so the site will be live at `https://<your-username>.github.io/projectVOID/`.

All paths are relative, so it also works from a subfolder like that.
