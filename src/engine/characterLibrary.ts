import type { CharacterDef } from '../types';

export type CharacterTemplate = Omit<CharacterDef, 'id'>;

const KID = 0.8, TEEN = 0.9;
const F = 'female' as const, M = 'male' as const;

// Ready-made cast shown in Cast → Character library
export const LIBRARY: { group: string; chars: CharacterTemplate[] }[] = [
  { group: 'Kids', chars: [
    { name: 'Aarav', gender: M, size: KID, skin: '#c98e62', hair: '#1d1a1a', hairStyle: 'spiky', shirt: '#3bb273', lower: '#2c3e66', lowerWear: 'shorts', accessory: 'none', voicePitch: 1.3 },
    { name: 'Diya', gender: F, size: KID, skin: '#e8b48d', hair: '#2a1a12', hairStyle: 'long', shirt: '#ff7a59', lower: '#3f5bd9', lowerWear: 'skirt', accessory: 'bow', voicePitch: 1.5 },
    { name: 'Rohan', gender: M, size: KID, skin: '#f0c19c', hair: '#5a3825', hairStyle: 'short', shirt: '#4a90e2', lower: '#333a48', lowerWear: 'shorts', accessory: 'cap', voicePitch: 1.3 },
    { name: 'Anaya', gender: F, size: KID, skin: '#8d5a3b', hair: '#1f1410', hairStyle: 'curly', shirt: '#ffc93c', lower: '#2b7a78', lowerWear: 'skirt', accessory: 'none', voicePitch: 1.5 },
    { name: 'Ishaan', gender: M, size: KID, skin: '#d9a07a', hair: '#1d1a1a', hairStyle: 'short', shirt: '#9b59b6', lower: '#2c3e66', lowerWear: 'pants', accessory: 'glasses', voicePitch: 1.25 },
    { name: 'Meher', gender: F, size: KID, skin: '#f5c9a6', hair: '#3b2416', hairStyle: 'bun', shirt: '#2ecc71', lower: '#8e44ad', lowerWear: 'skirt', accessory: 'none', voicePitch: 1.55 },
  ] },
  { group: 'Young adults', chars: [
    { name: 'Rahul', gender: M, skin: '#c98e62', hair: '#1d1a1a', hairStyle: 'short', shirt: '#34495e', lower: '#1f2a44', lowerWear: 'pants', accessory: 'none', facialHair: 'mustache', voicePitch: 0.95 },
    { name: 'Priya', gender: F, skin: '#e8b48d', hair: '#1f1410', hairStyle: 'long', shirt: '#e05a8a', lower: '#2c3e66', lowerWear: 'pants', accessory: 'none', voicePitch: 1.2 },
    { name: 'Vikram', gender: M, skin: '#a86b45', hair: '#1d1a1a', hairStyle: 'short', shirt: '#7f8c8d', lower: '#2b2b33', lowerWear: 'pants', accessory: 'none', facialHair: 'beard', voicePitch: 0.85 },
    { name: 'Neha', gender: F, skin: '#d9a07a', hair: '#2a1a12', hairStyle: 'bun', shirt: '#16a085', lower: '#4b3b6b', lowerWear: 'skirt', accessory: 'glasses', voicePitch: 1.15 },
    { name: 'Arjun', gender: M, size: TEEN, skin: '#f0c19c', hair: '#3b2416', hairStyle: 'spiky', shirt: '#e67e22', lower: '#2c3e66', lowerWear: 'pants', accessory: 'none', voicePitch: 1.05 },
    { name: 'Sara', gender: F, size: TEEN, skin: '#8d5a3b', hair: '#1f1410', hairStyle: 'curly', shirt: '#f1c40f', lower: '#2b7a78', lowerWear: 'shorts', accessory: 'none', voicePitch: 1.25 },
  ] },
  { group: 'Elders', chars: [
    { name: 'Dadaji', gender: M, skin: '#e8b48d', hair: '#e6e6e6', hairStyle: 'bald', shirt: '#f2efe6', lower: '#c9c2b0', lowerWear: 'pants', accessory: 'glasses', facialHair: 'mustache', voicePitch: 0.7 },
    { name: 'Dadiji', gender: F, skin: '#d9a07a', hair: '#dcdcdc', hairStyle: 'bun', shirt: '#c0392b', lower: '#8e2b22', lowerWear: 'skirt', accessory: 'glasses', voicePitch: 0.95 },
    { name: 'Sharma Uncle', gender: M, skin: '#f0c19c', hair: '#8a8a8a', hairStyle: 'bald', shirt: '#2980b9', lower: '#3a3328', lowerWear: 'pants', accessory: 'none', facialHair: 'beard', voicePitch: 0.75 },
    { name: 'Aunty ji', gender: F, skin: '#c98e62', hair: '#2a1a12', hairStyle: 'bun', shirt: '#8e44ad', lower: '#5b2c6f', lowerWear: 'skirt', accessory: 'none', voicePitch: 1.05 },
  ] },
  { group: 'Jobs', chars: [
    { name: 'Teacher', gender: F, skin: '#d9a07a', hair: '#1f1410', hairStyle: 'bun', shirt: '#e05a8a', lower: '#4b3b6b', lowerWear: 'skirt', accessory: 'glasses', voicePitch: 1.1 },
    { name: 'Doctor', gender: M, skin: '#c98e62', hair: '#1d1a1a', hairStyle: 'short', shirt: '#f4f6f8', lower: '#5d7a99', lowerWear: 'pants', accessory: 'glasses', voicePitch: 0.95 },
    { name: 'Police', gender: M, skin: '#a86b45', hair: '#1d1a1a', hairStyle: 'short', shirt: '#b8a07a', lower: '#8c7553', lowerWear: 'pants', accessory: 'cap', facialHair: 'mustache', voicePitch: 0.8 },
    { name: 'Shopkeeper', gender: M, skin: '#e8b48d', hair: '#2a1a12', hairStyle: 'short', shirt: '#f39c12', lower: '#f2efe6', lowerWear: 'pants', accessory: 'none', facialHair: 'beard', voicePitch: 0.9 },
  ] },
  { group: 'Spooky', chars: [
    { name: 'Ghost girl', gender: F, kind: 'ghost', skin: '#dde4ea', hair: '#08080c', hairStyle: 'long', shirt: '#eef2f6', lower: '#e4eaf0', lowerWear: 'skirt', accessory: 'none', voicePitch: 1.1 },
    { name: 'Ghost man', gender: M, kind: 'ghost', skin: '#cfd8de', hair: '#9aa3a8', hairStyle: 'bald', shirt: '#9aa3a8', lower: '#c8d0d6', lowerWear: 'pants', accessory: 'none', facialHair: 'beard', voicePitch: 0.7 },
  ] },
];

// Starting points for "Create your own"
export const BASES: { label: string; emoji: string; t: CharacterTemplate }[] = [
  { label: 'Boy', emoji: '👦', t: LIBRARY[0].chars[0] },
  { label: 'Girl', emoji: '👧', t: LIBRARY[0].chars[1] },
  { label: 'Man', emoji: '👨', t: LIBRARY[1].chars[0] },
  { label: 'Woman', emoji: '👩', t: LIBRARY[1].chars[1] },
  { label: 'Grandpa', emoji: '👴', t: LIBRARY[2].chars[0] },
  { label: 'Grandma', emoji: '👵', t: LIBRARY[2].chars[1] },
];

export const SKINS = ['#fde0c5', '#f5c9a6', '#f0c19c', '#e8b48d', '#d9a07a', '#c98e62', '#a86b45', '#8d5a3b', '#6b4128'];
export const HAIR_COLOURS = ['#1d1a1a', '#2a1a12', '#5a3825', '#8b5a2b', '#c48a3f', '#e8c170', '#dcdcdc', '#c0392b', '#2c3e8f'];
export const CLOTH_COLOURS = ['#e74c3c', '#ff7a59', '#f1c40f', '#2ecc71', '#16a085', '#3498db', '#3f5bd9', '#9b59b6', '#e05a8a', '#34495e', '#f4f6f8', '#1f2a44'];
