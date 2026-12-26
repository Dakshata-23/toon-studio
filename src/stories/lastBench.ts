import type { Actor, CameraMode, CharacterDef, Expression, Line, LineEffect, Motion, Pose, Project, Scene, SceneFx, TitleCard } from '../types';
import { uid } from '../store';
import { PRESETS } from '../sample';
import { HORROR_FX, NO_FX } from '../engine/fx';

type Key = 'riya' | 'aman' | 'kabir' | 'ramu' | 'ramuGhost' | 'meera' | 'rao';
type Extra = { sfx?: string; fx?: LineEffect };
// [speaker, text, expression, pose, motion?, pauseAfter?, extra?]
export type L<K extends string = Key> = [K, string, Expression, Pose, Motion?, number?, Extra?];

const preset = (name: string) => PRESETS.find((p) => p.name === name)!;
const UNIFORM = { shirt: '#e9edf2', lower: '#26324a' };

// Series cast shared by every episode
export function cast(): Record<Key, CharacterDef> {
  return {
    riya: { ...preset('Mia'), ...UNIFORM, name: 'रिया', accessory: 'none', id: uid(), voicePitch: 1.25 },
    aman: { ...preset('Leo'), ...UNIFORM, lower: '#4a4f5a', name: 'अमन', id: uid(), voicePitch: 1.0 },
    kabir: { ...preset('Kabir'), ...UNIFORM, lower: '#4a4f5a', name: 'कबीर', accessory: 'glasses', id: uid(), voicePitch: 1.1 },
    ramu: { ...preset('Grandpa Om'), name: 'रामू काका', shirt: '#6b5a45', lower: '#3a3328', id: uid(), voicePitch: 0.7 },
    // same man, revealed in the last scene
    ramuGhost: { ...preset('Grandpa Om'), name: 'रामू काका', skin: '#cfd8de', shirt: '#9aa3a8', lower: '#c8d0d6', id: uid(), voicePitch: 0.7, kind: 'ghost' },
    meera: {
      name: 'मीरा', skin: '#dde4ea', hair: '#08080c', hairStyle: 'long', shirt: '#eef2f6', lower: '#e4eaf0', lowerWear: 'skirt',
      accessory: 'none', voicePitch: 1.1, gender: 'female', kind: 'ghost', id: uid(),
    },
    rao: { ...preset('Ms. Rao'), name: 'राव मैडम', id: uid(), voicePitch: 1.05 },
  };
}

export const fx = (o: Partial<SceneFx>): SceneFx => ({ ...HORROR_FX, ...o });

export function scene<K extends string>(c: Record<K, CharacterDef>, name: string, photo: string, camera: CameraMode, look: SceneFx, ambience: string | undefined,
  place: [K, number, 1 | -1][], lines: L<K>[]): Scene {
  const actors: Partial<Record<K, Actor>> = {};
  for (const [k, x, facing] of place) actors[k] = { id: uid(), characterId: c[k].id, x, facing, scale: 0.92 };
  return {
    id: uid(), name, background: 'custom', imageUrl: `/backgrounds/${photo}.jpg`, camera, fx: look, ambience, ambienceVolume: 0.4,
    actors: Object.values(actors) as Actor[],
    lines: lines.map(([k, text, expression, pose, motion = 'none', pauseAfter = 0.4, extra = {}]): Line => ({
      id: uid(), actorId: actors[k]!.id, text, expression, pose, motion, voice: 'eleven', pauseAfter, sfx: extra.sfx, effect: extra.fx,
    })),
  };
}

// Title/end card scene; a narrator speaks from off screen
export function cardScene<K extends string>(c: Record<K, CharacterDef>, name: string, photo: string, look: SceneFx, ambience: string | undefined,
  card: TitleCard, o: { hold?: number; sfx?: string; narrator?: K; lines?: L<K>[] } = {}): Scene {
  const sc = scene(c, name, photo, 'wide', look, ambience, o.narrator ? [[o.narrator, 1.6, -1]] : [], o.lines ?? []);
  return { ...sc, card, holdSec: o.hold, startSfx: o.sfx };
}

export function lastBench(): Project {
  const c = cast();
  const scenes: Scene[] = [
    // cold open: the scariest moment first (same lines as later, so no extra voice credits)
    scene(c, 'झलक', 'library', 'speaker', fx({ darkness: 0.55, tint: 'sepia', fog: true }), 'ambience-horror.mp3',
      [['aman', 0.4, 1], ['meera', 0.78, -1]], [
        ['meera', '[whispers] तुमने मेरा नाम लिया।', 'neutral', 'idle', 'appear', 0.3, { sfx: 'jumpscare.mp3', fx: 'zoom' }],
        ['aman', '[shouting] भूत! भूत!', 'scared', 'afraid', 'jump', 0.6, { sfx: 'scream.mp3', fx: 'blackout' }],
      ]),
    cardScene(c, 'टाइटल', 'classroom', fx({ darkness: 0.5, tint: 'red', grain: true }), 'music-box.mp3',
      { style: 'title', kicker: 'एक हॉरर सीरीज़', title: 'आख़िरी बेंच', subtitle: 'एपिसोड 1 · मेरी बेंच से उठो' }, { hold: 5, sfx: 'thunder.mp3' }),
    scene(c, 'शाम के सात बजे', 'school-gate', 'wide', fx({ darkness: 0.3, fog: false, rain: true }), 'ambience-rain.mp3',
      [['riya', 0.3, 1], ['aman', 0.45, 1], ['kabir', 0.6, -1], ['ramu', 0.84, -1]], [
        ['aman', 'यार, मेरा फ़ोन क्लासरूम में ही रह गया। बस दो मिनट, जाकर ले आते हैं।', 'neutral', 'shrug'],
        ['kabir', '[nervous] अभी? अंधेरा हो गया है अमन, कल सुबह ले लेना।', 'sad', 'afraid'],
        ['riya', 'डरपोक! दो मिनट का काम है। चलो।', 'smirk', 'hips'],
        ['ramu', 'रुको बच्चों! सात बजे के बाद इस स्कूल में कोई नहीं जाता।', 'angry', 'point', 'none', 0.6, { sfx: 'thunder.mp3', fx: 'lightning' }],
        ['aman', 'काका, बस फ़ोन लेना है। तीसरी मंज़िल पर।', 'neutral', 'wave'],
        ['ramu', '[whispers] तीसरी मंज़िल... तो सुनो। उस कमरे की आख़िरी बेंच पर मत बैठना। चाहे कुछ भी हो जाए।', 'sad', 'idle', 'none', 0.9],
        ['kabir', 'क... क्यों काका? उस बेंच पर क्या है?', 'scared', 'afraid'],
        ['ramu', 'वो बेंच किसी और की है।', 'neutral', 'idle', 'none', 1.2, { sfx: 'school-bell.mp3' }],
        ['riya', 'ये घंटी किसने बजाई? स्कूल तो बंद है...', 'surprised', 'idle', 'none', 0.8],
      ]),
    scene(c, 'सुनसान गलियारा', 'hallway', 'wide', fx({ darkness: 0.45, flicker: true }), 'ambience-horror.mp3',
      [['riya', 0.3, 1], ['aman', 0.48, 1], ['kabir', 0.66, 1]], [
        ['aman', 'देखा? कुछ नहीं है। बस खाली गलियारा।', 'smirk', 'shrug', 'none', 0.4, { sfx: 'light-flicker.mp3' }],
        ['kabir', 'तो फिर लाइटें ऐसे क्यों कर रही हैं?', 'scared', 'afraid', 'none', 0.5, { fx: 'flicker' }],
        ['riya', '[whispers] श्श्श... सुनो।', 'surprised', 'idle', 'none', 1.6, { sfx: 'footsteps.mp3' }],
        ['kabir', 'कोई हमारे पीछे चल रहा है।', 'scared', 'afraid', 'shake', 0.5],
        ['aman', 'कौन है वहाँ? रामू काका, आप हो?', 'surprised', 'point', 'turn', 1.2],
        ['riya', 'कोई नहीं है... लेकिन क़दमों की आवाज़ अभी भी आ रही है।', 'scared', 'afraid', 'none', 0.6, { sfx: 'whisper.mp3' }],
        ['kabir', '[scared] और ये फुसफुसाहट... किसी ने मेरा नाम लिया।', 'scared', 'afraid', 'none', 0.6],
        ['aman', 'बस! जल्दी फ़ोन लेते हैं और निकलते हैं।', 'angry', 'point', 'none', 0.6],
      ]),
    scene(c, 'तीसरी मंज़िल का कमरा', 'classroom', 'speaker', fx({ darkness: 0.4, tint: 'green' }), 'ambience-wind.mp3',
      [['aman', 0.3, 1], ['riya', 0.52, 1], ['kabir', 0.72, -1]], [
        ['aman', 'ये रहा मेरा फ़ोन! आख़िरी बेंच पर। पर मैंने तो आगे रखा था...', 'surprised', 'point', 'none', 0.5, { sfx: 'door-creak.mp3' }],
        ['riya', 'दरवाज़ा अपने आप बंद हो गया।', 'scared', 'afraid', 'shake', 0.5],
        ['aman', 'हवा होगी। और देखो, मैं बैठ गया आख़िरी बेंच पर। कुछ हुआ? कुछ नहीं!', 'smirk', 'hips'],
        ['kabir', 'अमन, उठ जा वहाँ से! काका ने मना किया था!', 'scared', 'afraid', 'none', 1.2, { sfx: 'chalk.mp3' }],
        ['riya', '[gasps] बोर्ड पर... कोई लिख रहा है। अपने आप।', 'surprised', 'point', 'none', 0.6, { fx: 'zoom' }],
        ['kabir', '[whispers] मेरी... बेंच... से... उठो।', 'scared', 'afraid', 'none', 1.0, { sfx: 'girl-laugh.mp3' }],
        ['aman', 'ये हँसी... किसकी है?', 'scared', 'afraid', 'none', 0.4, { sfx: 'thunder.mp3', fx: 'lightning' }],
        ['riya', 'भागो!', 'scared', 'afraid', 'shake', 1.0, { fx: 'blackout' }],
      ]),
    scene(c, 'पुरानी लाइब्रेरी', 'library', 'speaker', fx({ darkness: 0.5, tint: 'sepia', fog: true }), 'ambience-horror.mp3',
      [['riya', 0.26, 1], ['kabir', 0.46, 1], ['aman', 0.64, -1], ['meera', 0.86, -1]], [
        ['kabir', 'हम कहाँ आ गए? ये तो पुरानी लाइब्रेरी है।', 'scared', 'afraid', 'none', 0.5, { sfx: 'book-fall.mp3' }],
        ['aman', 'किताबें... अपने आप गिर रही हैं।', 'surprised', 'afraid', 'shake'],
        ['riya', 'ये देखो। पुराना रजिस्टर। उन्नीस सौ अट्ठानवे, क्लास दस-बी।', 'neutral', 'think'],
        ['riya', 'मीरा शर्मा। आख़िरी बेंच। और उसके नाम के आगे लाल स्याही से लिखा है... लापता।', 'sad', 'think', 'none', 0.8, { sfx: 'heartbeat.mp3' }],
        ['kabir', 'लापता? मतलब वो कभी घर नहीं पहुँची?', 'scared', 'afraid', 'none', 1.4],
        ['meera', '[whispers] तुमने मेरा नाम लिया।', 'neutral', 'idle', 'appear', 0.3, { sfx: 'jumpscare.mp3', fx: 'zoom' }],
        ['aman', '[shouting] भूत! भूत!', 'scared', 'afraid', 'jump', 0.3, { sfx: 'scream.mp3' }],
        ['meera', 'बीस साल हो गए... किसी ने मेरा नाम नहीं लिया।', 'sad', 'idle', 'none', 0.8, { fx: 'flicker' }],
        ['riya', 'तुम... तुम मीरा हो?', 'scared', 'afraid', 'none', 0.6],
        ['meera', 'मेरी बेंच पर कौन बैठा था?', 'angry', 'point', 'vanish', 1.2, { sfx: 'thunder.mp3', fx: 'lightning' }],
      ]),
    scene(c, 'छुपने की जगह', 'science-lab', 'speaker', fx({ darkness: 0.6, tint: 'night', grain: true }), 'ambience-horror.mp3',
      [['kabir', 0.3, 1], ['riya', 0.5, 1], ['aman', 0.7, -1]], [
        ['kabir', '[whispers] यहाँ छुप जाओ। कोई आवाज़ मत करना।', 'scared', 'afraid', 'none', 1.5, { sfx: 'heartbeat.mp3' }],
        ['aman', '[whispers] वो मुझे ढूँढ रही है। मैं ही बैठा था उसकी बेंच पर।', 'scared', 'afraid', 'none', 1.0],
        ['riya', '[whispers] रुको। वो गुस्से में नहीं थी। वो उदास थी। उसने कहा किसी ने उसका नाम नहीं लिया।', 'sad', 'think', 'none', 0.6],
        ['kabir', '[whispers] तो?', 'scared', 'afraid'],
        ['riya', '[whispers] शायद वो बस चाहती है कि कोई उसे याद रखे।', 'neutral', 'think', 'none', 1.6, { sfx: 'footsteps.mp3' }],
        ['aman', '[whispers] वो आ रही है...', 'scared', 'afraid', 'shake', 1.2, { sfx: 'door-creak.mp3', fx: 'flicker' }],
        ['riya', 'नहीं। अब हम नहीं छुपेंगे। चलो, ऑडिटोरियम चलो। मुझे पता है क्या करना है।', 'angry', 'point', 'none', 0.8],
      ]),
    scene(c, 'ऑडिटोरियम', 'auditorium', 'speaker', fx({ darkness: 0.5, tint: 'red', fog: true, flicker: true }), 'music-box.mp3',
      [['riya', 0.22, 1], ['aman', 0.38, 1], ['kabir', 0.54, 1], ['meera', 0.8, -1]], [
        ['riya', 'मीरा! हम जानते हैं तुम यहाँ हो। हम तुमसे डरते नहीं।', 'neutral', 'wave', 'none', 1.4, { sfx: 'whisper.mp3' }],
        ['meera', 'सब डरते हैं। सब भाग जाते हैं।', 'sad', 'idle', 'appear', 0.6, { sfx: 'jumpscare.mp3', fx: 'zoom' }],
        ['aman', 'मीरा... मुझे माफ़ कर दो। मुझे नहीं पता था वो तुम्हारी बेंच है।', 'sad', 'afraid', 'none', 0.6],
        ['meera', 'उस रात मैं इम्तिहान की तैयारी कर रही थी। लाइट चली गई... और फिर कोई मुझे ढूँढने नहीं आया।', 'sad', 'idle', 'none', 1.0, { fx: 'flicker' }],
        ['kabir', 'हम ढूँढने आए हैं, मीरा।', 'sad', 'idle', 'none', 0.6],
        ['riya', 'कल सुबह प्रार्थना सभा में पूरा स्कूल तुम्हारा नाम लेगा। मीरा शर्मा। हम वादा करते हैं।', 'happy', 'point', 'none', 0.8],
        ['meera', '[softly] सच? कोई... याद रखेगा?', 'surprised', 'idle', 'none', 0.8],
        ['riya', 'हमेशा।', 'happy', 'idle', 'none', 1.0],
        ['meera', 'धन्यवाद... अब मैं घर जा सकती हूँ।', 'happy', 'idle', 'vanish', 1.5],
      ]),
    scene(c, 'अगली सुबह', 'school-gate', 'speaker', { ...NO_FX, vignette: 0.3 }, 'ambience-night.mp3',
      [['riya', 0.26, 1], ['aman', 0.42, 1], ['kabir', 0.58, 1], ['rao', 0.8, -1]], [
        ['rao', 'तुम तीनों रात को स्कूल में क्या कर रहे थे? चौकीदार ने तुम्हें अंदर कैसे जाने दिया?', 'angry', 'hips', 'enterRight'],
        ['aman', 'रामू काका ने तो रोका था, मैडम। हमने ही नहीं सुनी।', 'sad', 'shrug'],
        ['rao', 'रामू काका?', 'surprised', 'idle', 'none', 1.2],
        ['rao', 'बेटा... रामू काका को गुज़रे पाँच साल हो गए। वो इसी स्कूल में, इसी गेट पर... रात को चल बसे थे।', 'sad', 'idle', 'none', 1.0, { sfx: 'heartbeat.mp3', fx: 'zoom' }],
        ['kabir', 'तो... कल रात हमसे किसने बात की?', 'scared', 'afraid', 'none', 1.6, { sfx: 'school-bell.mp3' }],
      ]),
    scene(c, 'आख़िरी बेंच', 'classroom', 'wide', fx({ darkness: 0.55, tint: 'night', flicker: true }), 'ambience-horror.mp3',
      [['ramuGhost', 0.82, -1]], [
        ['ramuGhost', '[whispers] मैंने कहा था ना... वो बेंच किसी और की है।', 'neutral', 'idle', 'appear', 1.0, { sfx: 'chalk.mp3' }],
        ['ramuGhost', '[whispers] और अब... वो ख़ाली है।', 'smirk', 'point', 'vanish', 2.0, { sfx: 'girl-laugh.mp3', fx: 'blackout' }],
      ]),
    // end card: next-episode hook, then ~15 s left for YouTube end-screen buttons
    cardScene(c, 'अगला एपिसोड', 'library', fx({ darkness: 0.55, tint: 'night', grain: true }), 'music-box.mp3',
      { style: 'end', kicker: 'अगले एपिसोड में', title: 'रजिस्टर का फटा पन्ना', subtitle: '🔔 सब्सक्राइब करें' },
      { narrator: 'ramuGhost', lines: [['ramuGhost', '[whispers] मीरा अकेली नहीं थी। उस पन्ने पर... चार नाम और हैं।', 'neutral', 'idle', 'none', 15]] }),
  ];
  return {
    id: uid(), title: 'आख़िरी बेंच – एपिसोड 1: मेरी बेंच से उठो', subtitles: true, transitions: true, elevenModel: 'eleven_v3',
    characters: Object.values(c), scenes, updatedAt: Date.now(),
  };
}
