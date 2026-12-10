export type Expression = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'wink' | 'sleepy' | 'smirk';
export type Pose = 'idle' | 'wave' | 'hips' | 'point' | 'cheer' | 'think' | 'shrug' | 'cross';
export type Motion = 'none' | 'enterLeft' | 'enterRight' | 'exitLeft' | 'exitRight' | 'jump' | 'shake' | 'turn';
export type HairStyle = 'short' | 'long' | 'spiky' | 'bun' | 'curly' | 'bald';
export type LowerWear = 'pants' | 'shorts' | 'skirt';
export type Accessory = 'none' | 'glasses' | 'cap' | 'bow';
export type VoiceKind = 'cartoon' | 'natural' | 'babble' | 'tts' | 'clip';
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
}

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
  pauseAfter: number;
}

export interface Scene {
  id: string;
  name: string;
  background: BackgroundId;
  customImageId?: string;
  camera: CameraMode;
  actors: Actor[];
  lines: Line[];
}

export interface Project {
  id: string;
  title: string;
  subtitles: boolean;
  characters: CharacterDef[];
  scenes: Scene[];
  updatedAt: number;
}
