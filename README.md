# Beautiful Bastards Timer

A fast, no-nonsense interval timer for HIIT, Tabata, EMOM, and stretch sessions. One file, no accounts, no ads, works offline. Built to live on your phone's home screen.

**Live app:** https://kevinshields31.github.io/beautiful-bastards-timer/

## Features

- **Presets** for Tabata, HIIT 40/20, EMOM, and Stretch, plus full custom control
- **Prepare, work, rest, rounds, sets, set-rest, and cooldown** all configurable
- **Big, glanceable run screen** with a color-coded progress ring per phase
- **Audio cues** including 3-2-1 countdown ticks and a start tone per interval
- **Screen stays awake** during a workout (Wake Lock where supported)
- **Skip, rewind, and pause** mid-session
- **Keyboard shortcuts** on desktop: Space to play/pause, arrows to skip, R to restart
- **Installs to your home screen** and runs full-screen like a native app

## Use it on your phone

1. Open the live link above in your browser
2. iOS Safari: tap Share, then **Add to Home Screen**
3. Android Chrome: tap the menu, then **Install app** / **Add to Home Screen**

It then launches full-screen and works without a connection.

## Run it locally

It is a single HTML file. Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Tech

Plain HTML, CSS, and JavaScript. No build step, no dependencies, no framework. The timing engine runs off `performance.now()` for drift-free intervals, audio uses the Web Audio API, and the manifest makes it installable as a PWA.

## License

[MIT](LICENSE) -- Kevin Shields
