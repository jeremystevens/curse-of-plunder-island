<div align="center">

<img src="docs/images/banner.svg" alt="Curse of Plunder Island: Captain Clown Nose faces the enemy captain across a neon sea" width="100%">

### Seven levels. Seven boss fights. One cursed golden skull.

**A free pirate platformer that runs in your browser. No install, no account, no ads.**

<a href="https://jeremystevens.github.io/curse-of-plunder-island/"><img src="docs/images/play-now.svg" alt="Play now in your browser" width="360"></a>

`FREE` &nbsp;·&nbsp; `OPEN SOURCE` &nbsp;·&nbsp; `PLAIN JAVASCRIPT` &nbsp;·&nbsp; `KEYBOARD + TOUCH` &nbsp;·&nbsp; `GPL 3.0`

[**How to play**](#-how-to-play) &nbsp;•&nbsp; [**The seven levels**](#-the-seven-levels) &nbsp;•&nbsp; [**The bosses**](#-most-wanted) &nbsp;•&nbsp; [**Mod it**](#-open-the-hood)

<img src="docs/images/gameplay.gif" alt="Gameplay: smashing a totem, lightning on the deck, and fights with the Whale, the Bald Pirate, Big Guy and the Captain" width="100%">

*Real gameplay, straight from the game.*

</div>

## 📡 Incoming transmission

> **SIGNAL FOUND.** Origin: an island on no chart.
> One captain has washed ashore. He has a clown's nose, a very large hat and no sword.
> Somewhere ahead: his blade, a golden skull with a curse on it, and a rival captain with a ship full of bombs.
>
> **Your orders:** run, jump, slash, and get off the island alive.

## ⚡ How to play

**[Play it online](https://jeremystevens.github.io/curse-of-plunder-island/)**, right now, in any modern browser. Turn your sound on, press Enter, and pick **Easy** or **Hard**.

**Or keep a copy** and play without the internet:

1. Press the green **Code** button at the top of this page, then **Download ZIP**.
2. Unzip it.
3. Open **`index.html`** in your browser.

| Control | Key |
| :-- | :-- |
| **Walk** | <kbd>←</kbd> <kbd>→</kbd> |
| **Jump** | <kbd>Space</kbd> |
| **Attack** | <kbd>S</kbd> or <kbd>R</kbd>, or click |
| **Pause** | <kbd>P</kbd> |
| **Sound on or off** | <kbd>M</kbd> |

On a phone or tablet, touch buttons appear on the screen.

## 🗺 The seven levels

<table>
  <tr>
    <td width="50%"><img src="docs/images/level-1-island.png" alt="Fighting the Bald Pirate on the beach"><br><b>01 · The Island</b><br>Find your sword. Learn to use it fast.</td>
    <td width="50%"><img src="docs/images/level-2-pirate-ship.png" alt="Fighting Bomb Guy below deck"><br><b>02 · The Pirate Ship</b><br>Cannons, sharks, and a chest that needs a key.</td>
  </tr>
  <tr>
    <td><img src="docs/images/level-3-cursed-shore.png" alt="A totem exploding under a full moon"><br><b>03 · The Cursed Shore</b><br>The skull is cursed. The totems are awake.</td>
    <td><img src="docs/images/level-4-storm.png" alt="Lightning striking the deck in a storm"><br><b>04 · The Storm</b><br>Hop from boat to boat. If the deck sparks, run.</td>
  </tr>
  <tr>
    <td><img src="docs/images/level-5-lost-vault.png" alt="A swinging spiked ball and the Bald Pirate inside the vault"><br><b>05 · The Lost Vault</b><br>Four pieces of a map. One gate. Two bosses.</td>
    <td><img src="docs/images/level-6-deep-cave.png" alt="Fighting Big Guy by lamplight in the cave"><br><b>06 · The Deep Cave</b><br>Drop into the dark, and watch the ceiling.</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/images/level-7-captains-ship.png" alt="Trading blows with the Captain in his cabin" width="100%"><br><b>07 · The Captain's Ship</b><br>Bombs, saws, fire, and the man himself. Hit his bombs back.</td>
  </tr>
</table>

## ☠ Most wanted

<table>
  <tr align="center">
    <td width="33%"><img src="docs/images/boss-bald-pirate.gif" alt="Bald Pirate" width="160"><br><b>Bald Pirate</b><br>Kicks first. Never asks questions.</td>
    <td width="33%"><img src="docs/images/boss-bomb-guy.gif" alt="Bomb Guy" width="160"><br><b>Bomb Guy</b><br>Return his gifts.</td>
    <td width="33%"><img src="docs/images/boss-cucumber.gif" alt="Cursed Cucumber" width="160"><br><b>Cursed Cucumber</b><br>Blows you off your feet.</td>
  </tr>
  <tr align="center">
    <td width="33%"><img src="docs/images/boss-whale.gif" alt="The Whale" width="160"><br><b>The Whale</b><br>Inhales captains.</td>
    <td width="33%"><img src="docs/images/boss-big-guy.gif" alt="Big Guy" width="160"><br><b>Big Guy</b><br>Brings the roof down.</td>
    <td width="33%"><img src="docs/images/boss-captain.gif" alt="The Captain" width="160"><br><b>The Captain</b><br>Saves the worst for last.</td>
  </tr>
</table>

Every boss is dizzy for a moment after a big move. That is your opening.

## 🎚 Choose your fate

| | Easy | Hard |
| :-- | :-- | :-- |
| **Lives** | 5 | 3 |
| **Bosses** | Less health | Full health |
| **From level 4 on** | Normal speed | Faster enemies, and hits that throw you off ledges |
| **Falling in the water** | Costs a life | Costs a life |

Run out of lives and you can carry on from your last checkpoint.

## 🛠 Open the hood

There is no engine, no framework and no build step. The game is plain JavaScript on a canvas: open a file, change a line, refresh the page.

- **Make a level.** Each one is an entry in [`js/levels.js`](js/levels.js), measured in 32-pixel tiles.
- **Change how he moves.** Speed, jump, gravity and health are at the top of [`js/config.js`](js/config.js).
- **Swap the music.** Replace a file in [`assets/audio`](assets/audio) and keep its name. How long each track plays before it repeats is set beside `music` and `bossMusic` in `js/levels.js`.
- **Redraw the pirates.** The sheets are in [`assets/sprites`](assets/sprites). Keep every frame in its place; the positions are in [`js/sprites.js`](js/sprites.js).

<details>
<summary><b>What every file does</b></summary>

```
index.html          the page; it loads the scripts in order
css/style.css       how the page is laid out
js/
  config.js         title, credit and the main numbers (speed, jump, gravity, health)
  sprites.js        which picture file holds each animation, and where
  sounds.js         which file holds each sound
  levels.js         the seven levels
  state.js          what the game keeps track of, and setting up a level
  audio.js          playing music and sounds
  input.js          keyboard, mouse and touch
  world.js          physics, traps, boats and weather
  hero.js           Captain Clown Nose
  enemies.js        the ordinary enemies
  bosses.js         the bosses
  game.js           one step of the game
  drawing.js        everything you see
  main.js           loads the pictures and runs the game
assets/
  sprites/          hero, enemies, bosses, traps, world, items, effects and interface
  audio/music/      the title music, and each level's music and boss music
  audio/effects/    sword, hero's death, crab's death and victory
docs/images/        the pictures on this page
```

</details>

<details>
<summary><b>Put it on your own site</b></summary>

Upload the whole folder to any web server and keep the files where they are. The game starts from `index.html`, works from a subfolder, and needs no database and no server-side code.

To run it from a local server instead of by double-click, use this inside the folder (it needs Python), then open http://localhost:8000:

```
python3 -m http.server
```

</details>

Found a bug, or built a level? Open an issue or send a pull request.

## 📜 Credits and license

Created by **Jeremy Stevens**.

The code is free software under the [GNU General Public License, version 3](LICENSE.txt). Play it, share it, change it.

The pirates were drawn by [Pixel Frog](https://pixelfrog-assets.itch.io), and the music and recorded sounds come from artists on [OpenGameArt](https://opengameart.org). They keep their own licenses, and every one of them is named in [CREDITS.md](CREDITS.md).

<div align="center">

**If you made it past the Captain, leave a ⭐ so the next crew can find the island.**

</div>
