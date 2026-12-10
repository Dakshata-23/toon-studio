# ToonStudio

A browser-based cartoon video maker. Build a story scene by scene, give characters lines, expressions, poses and moves, and export it as a video with lip-synced voices.

## Features

- **Scenes**: 7 built-in backgrounds or your own image; reorder, duplicate, delete
- **Characters**: 6 templates, editable colours, hair, clothes, accessories and voice pitch
- **Dialogue**: per line choose speaker, expression (8), pose (8), motion (walk in/out, jump, shake, turn) and pause
- **Voices**
  - *Real voice*: natural male/female English voices that run in the browser (Piper models via `@diffusionstudio/vits-web`); each voice downloads once (~60 MB), then works offline; included in export
  - *Device voice*: voices installed on the device, picked by the character's gender (Hindi works if a Hindi voice is installed); preview only, export uses gibberish sounds
  - *Cartoon*: the character's voice speaking the words, pitch-shifted to sound cartoonish (speed unchanged); pitch per character; included in export
  - *Gibberish*: generated babble sounds instead of words
  - *My voice*: record from the mic or upload an audio file; silence at the start/end is trimmed; voice effects: Cartoon (character pitch), High, Deep, Robot or Original; works for any language and is included in export
- **Playback**: play / pause / resume from the same point, stop, scrub; Space toggles play/pause
- **Lip-sync**: mouth follows the loudness of the voice audio
- **Camera**: wide shot or automatic close-up on the speaker
- **Subtitles**: optional speaker-name captions
- **Export**: records the full story to MP4 (or WebM, depending on the browser) at 1280×720
- **Auto-save**: projects, recordings and images are stored in the browser (IndexedDB)

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173.

```bash
npm run build     # production build in dist/
npm run preview   # serve the build
```

## Project structure

```
src/
  engine/
    character.ts    character drawing, expressions, arm poses
    backgrounds.ts  procedural backgrounds + custom images
    audio.ts        babble voice, lip-sync envelope, clip decoding, TTS
    timeline.ts     turns scenes/lines into timed segments
    render.ts       per-frame actor state, camera, subtitles
    player.ts       playback and video export (MediaRecorder)
  components/       React UI panels
  sample.ts         character templates and example story
  store.ts          IndexedDB persistence
  types.ts          data model
```

## Notes

- Export runs in real time; keep the tab visible while it records.
- Mic recording needs `localhost` or HTTPS.
