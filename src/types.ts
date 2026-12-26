export type Expression = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'wink' | 'sleepy' | 'smirk' | 'scared';
export type Pose = 'idle' | 'wave' | 'hips' | 'point' | 'cheer' | 'think' | 'shrug' | 'cross' | 'afraid';
export type Motion = 'none' | 'enterLeft' | 'enterRight' | 'exitLeft' | 'exitRight' | 'jump' | 'shake' | 'turn' | 'appear' | 'vanish';
export type HairStyle = 'short' | 'long' | 'spiky' | 'bun' | 'curly' | 'bald';
export type LowerWear = 'pants' | 'shorts' | 'skirt';
export type Accessory = 'none' | 'glasses' | 'cap' | 'bow';
export type VoiceKind = 'eleven' | 'cartoon' | 'natural' | 'babble' | 'tts' | 'clip';
export type CharacterKind = 'human' | 'ghost';
export type LineEffect = 'none' | 'lightning' | 'blackout' | 'zoom' | 'flicker';
export type Tint = 'none' | 'night' | 'green' | 'red' | 'sepia';

export interface SceneFx {
  darkness: number; // 0..1
  tint: Tint;
  vignette: number; // 0..1
  flicker: boolean;
  fog: boolean;
  rain: boolean;
  grain: boolean;
}
export type Gender = 'male' | 'female';
export type ClipEffect = 'none' | 'cartoon' | 'high' | 'deep' | 'robot';
export type CameraMode = 'wide' | 'speaker';
export type BackgroundId = 'park' | 'room' | 'classroom' | 'street' | 'night' | 'beach' | 'office' | 'custom';

export interface CharacterDef {
  id: string;
  name: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  shirt: string;
  lower: string;
  lowerWear: LowerWear;
  accessory: Accessory;
  voicePitch: number;
  gender?: Gender;
  naturalVoice?: string;
  kind?: CharacterKind;
  elevenVoiceId?: string;
  items?: OutfitItem[];
  facialHair?: FacialHair;
  size?: number; // 1 = adult height; kids about 0.82
}

export type FacialHair = 'none' | 'mustache' | 'beard';

export interface Asset { id: string; kind: 'image' | 'outfit' | 'sound' | 'character'; name: string; createdAt: number }

// An uploaded picture worn by a character; x/y in character units (feet at 0,0; head centre about 0,-318)
export interface OutfitItem { id: string; assetId: string; part: 'body' | 'head'; x: number; y: number; scale: number; rot: number }

export interface Actor {
  id: string;
  characterId: string;
  x: number;
  facing: 1 | -1;
  scale: number;
}

export interface Line {
  id: string;
  actorId: string;
  text: string;
  expression: Expression;
  pose: Pose;
  motion: Motion;
  voice: VoiceKind;
  clipId?: string;
  clipEffect?: ClipEffect;
  sfx?: string; // file name in /sfx, played when the line starts
  effect?: LineEffect;
  pauseAfter: number;
}

export interface Scene {
  id: string;
  name: string;
  background: BackgroundId;
  customImageId?: string;
  imageUrl?: string; // bundled photo under /backgrounds, used when background is 'custom'
  camera: CameraMode;
  actors: Actor[];
  lines: Line[];
  fx?: SceneFx;
  ambience?: string; // looping file in /sfx
  ambienceVolume?: number;
  imageFit?: 'fill' | 'fit';
  card?: TitleCard;
  holdSec?: number; // length of a scene without lines
  startSfx?: string; // sound at the start of the scene
  clue?: Clue;
}

// Big on-screen text: episode titles, recaps, "next episode" and subscribe end cards
export interface TitleCard {
  style: 'title' | 'end' | 'register';
  title: string;
  kicker?: string;
  subtitle?: string;
  note?: string; // small extra lines on an end card, split by \n
  names?: string[]; // register page: names already written (struck out)
  newName?: string; // register page: the name being written now
}

// A small hidden prop for viewers to spot, placed on the background (0..1 of the frame)
export interface Clue { kind: 'clock'; x: number; y: number; size: number }

export interface Project {
  id: string;
  title: string;
  subtitles: boolean;
  transitions?: boolean; // fade through black between scenes
  elevenModel?: string;
  characters: CharacterDef[];
  scenes: Scene[];
  updatedAt: number;
}
