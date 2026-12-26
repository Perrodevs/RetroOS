# RetroOS

A retro desktop that runs in your browser. The windows, the icons, the lighthouse and even the startup sound are made with code: one HTML file, no images, no audio files, no libraries.

### [Turn it on](https://perrodevs.github.io/RetroOS/)

[![RetroOS at sunset, with RetroCode running a fireworks program and RetroMusic playing a song](RetroOS.png)](https://perrodevs.github.io/RetroOS/)

## What’s inside

- **RetroCode**: a small code editor that runs JavaScript and HTML, with a console and a preview.
- **RetroMusic**: three original songs played by a synthesizer. You can add your own audio files too.
- **Minesweeper**: three sizes, and the first click is always safe.
- **Pixel Paint, Notes, Calculator** and **Orbit**, a tiny arcade game.
- **Terminal**: type `help`. It can run the programs you write in RetroCode.
- **RetroHub**: my GitHub profile and all my public projects, live. Read a README, look through the files, or open a project in its own window.
- **Mochi**: a black cat who lives on the taskbar. You can pet him.

The wallpaper is alive: the lighthouse turns, the water glitters, and sunset becomes night at 7 pm.

## Use it offline

Download [index.html](https://github.com/Perrodevs/RetroOS/raw/refs/heads/main/index.html) and open it. That single file is the whole system. Only RetroHub and the projects need a connection.

Your files stay in your browser. If you clear its data they’re gone, so use **Download** for anything you want to keep.

## Shortcuts

| Keys | What they do |
| --- | --- |
| Ctrl or ⌘ + Enter | Run the program in RetroCode |
| Ctrl or ⌘ + S | Save in RetroCode, Notes and Pixel Paint |
| ↑ and ↓ | Previous commands in the Terminal |
| F | Flag a square in Minesweeper |

You can also link straight to an app: [`/#code`](https://perrodevs.github.io/RetroOS/#code), [`/#mines`](https://perrodevs.github.io/RetroOS/#mines), [`/#music`](https://perrodevs.github.io/RetroOS/#music), [`/#hub`](https://perrodevs.github.io/RetroOS/#hub).

## Make it yours

Change `USER` in `src/js/apps/hub/github.js` to your GitHub name and RetroHub shows your projects. The desktop shortcuts are in `src/js/apps/projects.js`.

## How it’s built

```
index.html            the finished system, built from src/
src/
  index.html          the page
  styles/             one stylesheet per part
  js/
    main.js           turns everything on
    system/           windows, taskbar, startup, sound, music, files, Mochi
    art/              wallpaper, icons and banner, drawn with rectangles
    apps/             one file per app
      code/           RetroCode: editor, colors and program runner
      hub/            RetroHub: reads GitHub and shows it
scripts/build.js      joins src/ into index.html
test/                 checks for the games, songs, files and editor
```

To change something, edit `src/` and build again. You need Node 20 or newer.

```
npm install
npm run build
npm test
```

### How RetroCode runs programs

Your JavaScript runs in a worker inside a sandboxed frame. It can’t read RetroOS or its files, an endless loop won’t freeze the desktop, and Stop throws the whole thing away. Don’t paste code you don’t trust: it can still use the network.

## License

[MIT](LICENSE). Made by [poshoDEV](https://github.com/Perrodevs) with Claude.
