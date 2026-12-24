# Touchdown Jackpot

Standalone HTML5 slot-game frontend built with JavaScript, PixiJS 8 and Vite. No React, Next.js or backend is required.

## Run locally

```sh
npm install
npm run dev
```

Open the URL printed by Vite. For a production build, run `npm run build` and serve the `dist` folder with a static web server. `npm run preview` previews the build locally.

## Game controls

- Spin or press Space to play with demo coins.
- Auto, fast spin, bonus purchase, bet settings and menu are available from the cabinet controls.
- Twenty paylines pay for three or more matching symbols from the left. Quarterbacks act as wilds. Three trophies trigger seven free spins.
- Winning symbols cascade and the multiplier doubles, up to 32×. Free spins carry the multiplier forward.
- The golden bet costs 1.25× and increases the trophy frequency. Coins have no cash value and reset when the page reloads.

## Artwork and rendering

The cabinet, stadium scene and symbol artwork were extracted from the supplied `rawhtml.html`. PixiJS renders the scene and animated reels with WebGL where available. The portrait layout rearranges the controls for small screens. No Spine skeleton or audio files were included in the source. Reel motion uses PixiJS sprite animation. Action sounds are now included from Kenney’s CC0 packs. The optional Spine integration can animate symbols when compatible exports are supplied.

The extracted assets are committed in `public/assets`. The optional extraction script requires the original `rawhtml.html` and Pillow; the game runs without that source file.

## Optional Spine animations

Place Spine 4.3 exports and their atlas images under `public/assets/spine/`. Add entries to `public/assets/spine/manifest.json`, using a symbol name from `src/logic.js` as the key. For example

```json
{
  "football": {
    "skeleton": "/assets/spine/football.skel",
    "atlas": "/assets/spine/football.atlas",
    "animation": "idle"
  }
}
```

The runtime is subject to the Spine Runtimes License in `public/licenses/spine-runtime.txt`. Review its terms before distributing a build with Spine support.

## Tests

Run `node --test tests/*.test.js` to check the game rules.

## Action sounds

CC0 effects are included for click, spin, stop, win and bonus. The frontend supports local sound clips through `public/assets/sounds/manifest.json`. Add clips you have permission to use and map them to actions, for example

```json
{
  "click": "/assets/sounds/click.mp3",
  "spin": "/assets/sounds/spin.mp3",
  "stop": "/assets/sounds/stop.mp3",
  "win": "/assets/sounds/win.mp3",
  "bonus": "/assets/sounds/bonus.mp3"
}
```

The sound button mutes and unmutes installed clips. With an empty manifest, it opens an explanation. Browsers may require an initial click before allowing playback.

### Sound credits

- Click: [Kenney UI Audio](https://kenney.nl/assets/ui-audio), CC0.
- Spin: [slot machine reels sound](https://freesound.org/people/aghirlandaio/sounds/415074/) by aghirlandaio, CC0. A short faded excerpt loops while the reels move.
- Stop: [robot relay click](https://freesound.org/people/mmmtoop/sounds/674028/) by mmmtoop, CC0. Played when each reel settles.
- Win: [Maquina tragamonedas](https://freesound.org/people/Juanma1008/sounds/363867/) by Juanma1008, CC0. Trimmed to a short payout cue.
- Bonus: [Game Reward](https://freesound.org/people/IENBA/sounds/656643/) by IENBA, CC0. Trimmed to the bonus trigger.

Freesound effects were downloaded from the high-quality previews and converted to local MP3 files. Per-action levels are in `src/sound.js`.
