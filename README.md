# Wubwood

A bass music jam app that runs in your browser. Hit pads, twist knobs, stack loops and record the result while a swamp creature watches.

**[Play it in your browser](https://rivercamacho.github.io/wubwood/)** (use Google Chrome if you have a MIDI controller)

[![Wubwood playing a beat: two sets of glowing pads around a creature's eye, with knobs, a drum grid, loop layers and piano keys](docs/screenshot.jpg)](https://rivercamacho.github.io/wubwood/)

Every sound is made live in code. There are no samples, no installs and no accounts, and it works offline.

## What's inside

- **160 sounds in 10 packs:** drums, wobbles, growls, deep subs, psytrance and tech house basslines, handpans, flutes, and strange swamp noises
- **8 starter beats**, from half-time wobble to psytrance
- **Two sets of 16 pads**, so two people can share one keyboard
- **8 knobs** that reshape sounds while they play
- **5 loop layers** and a 16-step drum grid
- **Mutate:** turn any sound into a new one, then keep it in your own pack and share the pack as a file
- **Song builder:** save grooves as sections, line them up, set repeats and play the whole song
- **Note shapes:** a Lissajous figure draws the notes you play. Notes that fit well make simple shapes
- **Circle of fifths:** pick a key by ear and see which keys are easy to move to
- **MIDI:** plug in keys, pads and sliders. Sliders claim a knob the first time you move them
- **Teach me:** a nine-step lesson that goes from silence to a recorded drop
- **Lesson mode:** flip the switch for seven short music theory lessons you can hear and try
- **Track recording** to a WAV file

## Run it on your own computer

You need Google Chrome for MIDI.

**On a Mac:** download this project (Code > Download ZIP), unzip it, and double-click `Start Wubwood.command`. macOS may block it the first time because it came from the internet. If so, use the option below.

**On anything with Python 3:** open a terminal in this folder and run:

```
python3 serve.py
```

Then open http://localhost:4747 in Chrome.

## Controls

| Keys | What they do |
| --- | --- |
| `Z X C V` / `A S D F` / `Q W E R` / `1 2 3 4` | Left pads, bottom row to top |
| `M , . /` / `J K L ;` / `U I O P` / `7 8 9 0` | Right pads, bottom row to top |
| `Space` | Play or stop |
| `Esc` | Hush: stop stuck notes |

Wired headphones or speakers are best. Bluetooth adds a delay you'll feel on the pads.

## How it's built

Plain HTML, CSS and JavaScript with no libraries and no build step.

| File | Job |
| --- | --- |
| `engine.js` | Synthesizes every sound with Web Audio |
| `packs-*.js`, `starters.js` | Sound recipes and starter beats |
| `core.js` | Timing, loops, MIDI and recording |
| `visuals.js` | The swamp (WebGL) and the eye |
| `ui.js`, `lesson.js` | Controls and the guided lesson |
| `song.js` | The song builder |
| `lissajous.js` | The note shapes |
| `circle.js` | The circle of fifths key picker |
| `theory.js` | Lesson mode |

Artist names in the pack descriptions only describe the style. The sounds are original, and no artist is affiliated with this project.
