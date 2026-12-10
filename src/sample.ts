import type { Actor, CharacterDef, Line, Project, Scene } from './types';
import { uid } from './store';

export const PRESETS: Omit<CharacterDef, 'id'>[] = [
  { name: 'Mia', skin: '#f5c9a6', hair: '#3b2416', hairStyle: 'long', shirt: '#ff7a59', lower: '#3f5bd9', lowerWear: 'skirt', accessory: 'bow', voicePitch: 1.35, gender: 'female' },
  { name: 'Leo', skin: '#c98e62', hair: '#1d1a1a', hairStyle: 'spiky', shirt: '#3bb273', lower: '#2c3e66', lowerWear: 'pants', accessory: 'none', voicePitch: 0.95, gender: 'male', naturalVoice: 'en_US-ryan-medium' },
  { name: 'Grandpa Om', skin: '#e8b48d', hair: '#d9d9d9', hairStyle: 'bald', shirt: '#8a6fd1', lower: '#5b4a3a', lowerWear: 'pants', accessory: 'glasses', voicePitch: 0.7, gender: 'male', naturalVoice: 'en_GB-alan-medium' },
  { name: 'Zara', skin: '#8d5a3b', hair: '#2a1a12', hairStyle: 'curly', shirt: '#ffc93c', lower: '#2b7a78', lowerWear: 'shorts', accessory: 'none', voicePitch: 1.2, gender: 'female', naturalVoice: 'en_US-amy-medium' },
  { name: 'Kabir', skin: '#f0c19c', hair: '#5a3825', hairStyle: 'short', shirt: '#4a90e2', lower: '#333a48', lowerWear: 'pants', accessory: 'cap', voicePitch: 1.05, gender: 'male', naturalVoice: 'en_US-joe-medium' },
  { name: 'Ms. Rao', skin: '#d9a07a', hair: '#1f1410', hairStyle: 'bun', shirt: '#e05a8a', lower: '#4b3b6b', lowerWear: 'skirt', accessory: 'glasses', voicePitch: 1.15, gender: 'female', naturalVoice: 'en_GB-jenny_dioco-medium' },
];

export const newCharacter = (preset = PRESETS[0]): CharacterDef => ({ ...preset, id: uid() });

export const newActor = (characterId: string, x: number, facing: 1 | -1 = 1): Actor => ({ id: uid(), characterId, x, facing, scale: 1 });

export const newLine = (actorId: string, text = ''): Line => ({
  id: uid(), actorId, text, expression: 'neutral', pose: 'idle', motion: 'none', voice: 'cartoon', pauseAfter: 0.35,
});

export const newScene = (n: number, actors: Actor[] = []): Scene => ({
  id: uid(), name: `Scene ${n}`, background: 'park', camera: 'wide', actors, lines: [],
});

export function emptyProject(): Project {
  return { id: uid(), title: 'Untitled story', subtitles: true, characters: [], scenes: [newScene(1)], updatedAt: Date.now() };
}

export function sampleProject(): Project {
  const mia = newCharacter(PRESETS[0]);
  const leo = newCharacter(PRESETS[1]);
  const a1 = newActor(mia.id, 0.32, 1);
  const a2 = newActor(leo.id, 0.68, -1);
  const s1 = newScene(1, [a1, a2]);
  s1.name = 'In the park';
  const l = (actor: Actor, text: string, extra: Partial<Line> = {}): Line => ({ ...newLine(actor.id, text), ...extra });
  s1.lines = [
    l(a1, 'Hi Leo! Guess what I found today?', { expression: 'happy', pose: 'wave' }),
    l(a2, 'Hmm... a lost puppy?', { expression: 'neutral', pose: 'think' }),
    l(a1, 'No! A treasure map!', { expression: 'surprised', pose: 'cheer', motion: 'jump' }),
    l(a2, 'No way! Let us go find it!', { expression: 'happy', pose: 'point' }),
  ];
  const a3 = newActor(mia.id, 0.3, 1);
  const a4 = newActor(leo.id, 0.62, -1);
  const s2 = newScene(2, [a3, a4]);
  s2.name = 'Back home';
  s2.background = 'room';
  s2.camera = 'speaker';
  s2.lines = [
    l(a3, 'The map says the treasure is under this sofa.', { expression: 'smirk', pose: 'point', motion: 'enterLeft' }),
    l(a4, 'Wait... this is my house!', { expression: 'angry', pose: 'hips', motion: 'enterRight' }),
    l(a3, 'Oops.', { expression: 'wink', pose: 'shrug' }),
  ];
  return { id: uid(), title: 'The Treasure Map', subtitles: true, characters: [mia, leo], scenes: [s1, s2], updatedAt: Date.now() };
}
