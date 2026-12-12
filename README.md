# ToonStudio

A browser-based cartoon video maker. Build a story scene by scene, give characters lines, expressions, poses and moves, and export it as a video with lip-synced voices.

## Features

- **Scenes**: 7 built-in cartoon backgrounds, 8 bundled school photos (Unsplash, see public/backgrounds/CREDITS.md) or your own image; reorder, duplicate, delete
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
- **Ready-made story**: "The Volcano Disaster" (about 5 minutes, 8 scenes, 6 characters) under My stories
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
    audio.ts        babble voice, lip-sync envelope, pitch shift, voice effects
    voices.ts       natural voices (generated in ttsWorker.ts), device voices
    timeline.ts     turns scenes/lines into timed segments
    render.ts       per-frame actor state, camera, subtitles
    player.ts       playback and video export (MediaRecorder)
  components/       React UI panels
  sample.ts         character templates and example story
  stories/          ready-made stories
  store.ts          IndexedDB persistence
  types.ts          data model
```

## Notes

- Export runs in real time; keep the tab visible while it records.
- Mic recording needs `localhost` or HTTPS.

## Horror kit and ElevenLabs voices

- **ElevenLabs voice** (line voice "ElevenLabs"): studio-quality speech in Hindi and many other languages. Copy `.env.example` to `.env.local`, paste your API key, and run `npm run dev`. The key stays on your machine: the browser talks to `/api/eleven`, and the dev server adds the key. Click **🎙 ElevenLabs voices** in the top bar to see the credit cost and generate. Lines are saved, so replaying and exporting cost nothing. With Eleven v3, tags like `[whispers]` or `[scared]` change how a line is delivered; subtitles hide them.
- **Ghost characters** (Cast → Type → Ghost): float, fade at the feet, hollow eyes, and an echoing voice.
- **Scene mood** (Scene tab): darkness, colour tint, vignette, flickering lights, fog, rain, film grain, and a looping background sound.
- **Per line**: a sound effect, plus a screen effect (lightning, flicker, sudden zoom, fade to black). Motions "Appear suddenly" and "Fade away".
- **Scene transitions**: fade through black between scenes.
- **Story**: *आख़िरी बेंच*, a 5-minute Hindi horror story set in a school at night (My stories → Hindi horror).
- Sound files: see `public/sfx/README.md`.

## Your own files (no code needed)

- **My files** tab: upload backgrounds, outfits/stickers and sounds; listen, preview and delete them. They stay in this browser and work in every story.
- **Backgrounds**: uploads appear under Scene → My uploads with a delete button. Choose *Fill frame* (crop) or *Show whole picture* (blurred border). Black or white bars baked into a picture are trimmed automatically.
- **Outfits**: Cast → Outfit. Upload a picture of clothes, a hat or a mask (the plain background can be removed automatically), then drag it onto the character, resize, rotate, and attach it to the body or the head. It moves with the character in every scene.
- **Sounds**: uploaded sounds appear under *My sounds* in every Sound effect and Background sound list.
- **⚙ Settings**: paste your own ElevenLabs API key; it is kept only in this browser. (`.env.local` still works as a fallback for development.)

## Characters

- **Character library** (Cast tab): 22 ready-made characters in Kids, Young adults, Elders, Jobs and Spooky.
- **Create your own**: start from Boy, Girl, Man, Woman, Grandpa or Grandma, then pick age, skin, hair, mustache or beard, clothes, extras and voice, or press 🎲 Surprise me. Save to **My characters** to reuse in any story.
- Exported videos download automatically, and the last export of each story stays under My stories → ⬇ Video.
