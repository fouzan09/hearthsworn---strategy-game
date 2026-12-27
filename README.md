# Hearthsworn

A 3D medieval war game for iPhone and iPad. Raise an army from one ember, beat the hero of every town, call them to war beside you, and ride with a queen.

![A battle](appstore/screenshots/iphone-6.3/2-charge.png)

All models, textures, music and sound are made by the game's own code.

## Play it in a browser
You need [Node.js](https://nodejs.org) 22 or newer.
```
npm install
npm run dev
```

## Put it on the App Store
Every step is in [UPLOAD-TO-APP-STORE.md](UPLOAD-TO-APP-STORE.md). The store text and screenshots are in `appstore/`.

No Mac? **Actions > iOS > Run workflow** builds it on GitHub's Mac.

## Where things are
| Folder | What is in it |
|---|---|
| `src/game` | battles, map, story, shop, troops, prices |
| `src/chars` | characters and how they move |
| `src/gfx` | light, water, weather, effects |
| `src/ui` | menus and buttons |
| `ios` | the Xcode project |

Third-party software is listed in [THIRD_PARTY.md](THIRD_PARTY.md).
