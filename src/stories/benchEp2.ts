import type { CharacterDef, Clue, Project, Scene } from '../types';
import { listProjects, uid } from '../store';
import { NO_FX } from '../engine/fx';
import { cardScene, cast, fx, scene } from './lastBench';

type K = 'riya' | 'aman' | 'kabir' | 'ramuGhost' | 'vicky';

function ep2Cast(): Record<K, CharacterDef> {
  const c = cast();
  return {
    riya: c.riya, aman: c.aman, kabir: c.kabir, ramuGhost: c.ramuGhost,
    vicky: {
      name: 'विक्की', gender: 'male', kind: 'ghost', size: 0.85, skin: '#d4dde3', hair: '#1d1a1a', hairStyle: 'spiky',
      shirt: '#dfe6ec', lower: '#8a94a0', lowerWear: 'shorts', accessory: 'none', voicePitch: 1.2, id: uid(),
    },
  };
}

// Episode 2: रजिस्टर का फटा पन्ना
// Students who vanished before Aman; from EP 3 on, viewers' names from the comments
export const REGISTER_NAMES: string[] = ['मीरा', 'विक्की', 'सोनू', 'पूजा'];
export const CONTEST_NOTE = 'अपना नाम कमेंट करो – अगले रजिस्टर में तुम्हारा नाम हो सकता है 👻\n7:07 इस एपिसोड में कहाँ छुपा था? कमेंट में बताओ ⏰';
const withClue = (sc: Scene, clue: Clue): Scene => ({ ...sc, clue });

export function benchEp2(): Project {
  const c = ep2Cast();
  const scenes: Scene[] = [
    // cold open from the ending (same lines, no extra credits)
    scene(c, 'झलक', 'school-gate', 'speaker', fx({ darkness: 0.55, tint: 'night', rain: true }), 'ambience-rain.mp3',
      [['riya', 0.35, 1], ['kabir', 0.62, -1]], [
        ['kabir', '[shouting] घंटी! सात बजकर सात मिनट! पीछे मत देखना!', 'scared', 'afraid', 'shake', 0.3, { sfx: 'school-bell.mp3' }],
        ['riya', '[shouting] अमन! अमन कहाँ है?', 'scared', 'afraid', 'shake', 0.6, { sfx: 'scream.mp3', fx: 'blackout' }],
      ]),
    cardScene(c, 'टाइटल', 'classroom', fx({ darkness: 0.5, tint: 'red', grain: true }), 'music-box.mp3',
      { style: 'title', kicker: 'एक हॉरर सीरीज़', title: 'आख़िरी बेंच', subtitle: 'एपिसोड 2 · रजिस्टर का फटा पन्ना' }, { hold: 5, sfx: 'thunder.mp3' }),
    cardScene(c, 'पिछली बार', 'library', fx({ darkness: 0.6, tint: 'sepia', grain: true }), 'ambience-horror.mp3',
      { style: 'end', kicker: 'पिछली बार', title: 'मीरा को आज़ादी मिली...' },
      { narrator: 'ramuGhost', lines: [['ramuGhost', '[whispers] पिछली बार... मीरा को आख़िरकार आज़ादी मिली। लेकिन मेरा राज़ खुल गया।', 'neutral', 'idle', 'none', 0.6]] }),
    scene(c, 'फटा पन्ना', 'classroom', 'speaker', { ...NO_FX, vignette: 0.35 }, undefined,
      [['riya', 0.3, 1], ['aman', 0.5, -1], ['kabir', 0.7, -1]], [
        ['kabir', 'तुम दोनों को कुछ दिखाना है। ये पन्ना आज सुबह मेरे बैग में था।', 'scared', 'think', 'none', 0.5, { sfx: 'book-fall.mp3' }],
        ['riya', 'ये तो उसी पुराने रजिस्टर का फटा हुआ पन्ना है।', 'surprised', 'point'],
        ['aman', 'इस पर पाँच नाम हैं। और सबसे ऊपर... मीरा शर्मा।', 'surprised', 'idle'],
        ['kabir', 'मीरा का नाम धुंधला हो गया है। जैसे अब वो आज़ाद है।', 'sad', 'idle', 'none', 0.6],
        ['riya', 'अगला नाम पढ़ो।', 'neutral', 'hips'],
        ['kabir', 'विक्की मल्होत्रा। दो हज़ार छह। लापता।', 'scared', 'afraid', 'none', 0.8, { sfx: 'heartbeat.mp3' }],
        ['riya', 'मतलब मीरा अकेली नहीं थी। इस स्कूल से और बच्चे भी ग़ायब हुए हैं।', 'sad', 'think'],
        ['aman', '[sighs] मुझे पता है तुम क्या सोच रही हो। आज रात फिर?', 'sad', 'shrug'],
        ['riya', 'आज रात फिर।', 'smirk', 'point', 'none', 0.8, { sfx: 'school-bell.mp3' }],
      ]),
    scene(c, 'रामू काका की चेतावनी', 'school-gate', 'wide', fx({ darkness: 0.35, rain: true, fog: false }), 'ambience-rain.mp3',
      [['riya', 0.28, 1], ['aman', 0.43, 1], ['kabir', 0.58, 1], ['ramuGhost', 0.82, -1]], [
        ['ramuGhost', '[whispers] मैंने कहा था ना, सात बजे के बाद यहाँ मत आना।', 'neutral', 'idle', 'appear', 0.6, { sfx: 'thunder.mp3', fx: 'lightning' }],
        ['kabir', '[scared] काका! आप... आप सच में...', 'scared', 'afraid', 'shake'],
        ['ramuGhost', 'हाँ बेटा। मैं भी इस स्कूल से कभी जा नहीं पाया।', 'sad', 'idle', 'none', 0.6],
        ['riya', 'काका, विक्की मल्होत्रा कौन था?', 'neutral', 'idle'],
        ['ramuGhost', 'एक हँसमुख लड़का। साइंस का दीवाना। एक बरसात की रात वो लैब में ही रह गया।', 'sad', 'think', 'none', 0.6],
        ['ramuGhost', 'एक बात याद रखना। जब घंटी सात बजकर सात मिनट पर बजे... कभी पीछे मत देखना।', 'angry', 'point', 'none', 0.8, { fx: 'zoom' }],
        ['aman', 'और अगर देख लिया तो?', 'smirk', 'shrug', 'none', 1.0],
        ['ramuGhost', 'तो तुम्हारा नाम भी उस पन्ने पर लिख जाएगा।', 'neutral', 'idle', 'vanish', 1.2, { sfx: 'whisper.mp3' }],
      ]),
    // hidden 7:07 clock for the viewers' clue hunt
    withClue(scene(c, 'गलियारे में कोई', 'hallway', 'wide', fx({ darkness: 0.45, flicker: true }), 'ambience-horror.mp3',
      [['riya', 0.26, 1], ['aman', 0.42, 1], ['kabir', 0.58, 1], ['vicky', 0.88, -1]], [
        ['aman', 'ये गलियारा हर रात लंबा क्यों लगता है?', 'neutral', 'idle', 'none', 0.5, { sfx: 'light-flicker.mp3', fx: 'flicker' }],
        ['vicky', '[whispers] कोई मेरे साथ खेलेगा?', 'happy', 'wave', 'appear', 0.4, { sfx: 'girl-laugh.mp3' }],
        ['kabir', '[shouting] वहाँ! गलियारे के आख़िर में एक लड़का!', 'scared', 'afraid', 'jump', 0.4],
        ['vicky', 'लैब में आओ। मुझे अपना प्रयोग पूरा करना है।', 'neutral', 'point', 'vanish', 1.2, { sfx: 'footsteps.mp3' }],
        ['riya', 'विक्की! वो विक्की था। चलो, लैब चलते हैं।', 'surprised', 'point', 'none', 0.6],
      ]), { kind: 'clock', x: 0.8, y: 0.2, size: 26 }),
    scene(c, 'अधूरा प्रयोग', 'science-lab', 'speaker', fx({ darkness: 0.5, tint: 'green', grain: true }), 'ambience-wind.mp3',
      [['vicky', 0.24, 1], ['riya', 0.5, -1], ['aman', 0.66, -1], ['kabir', 0.82, -1]], [
        ['vicky', 'तुम डरे नहीं? बाक़ी सब तो भाग जाते हैं।', 'surprised', 'idle', 'appear', 0.4],
        ['riya', 'हम मीरा से मिल चुके हैं। हम तुम्हारी मदद करने आए हैं, विक्की।', 'happy', 'idle'],
        ['vicky', 'उस रात तूफ़ान था। मैं अपना प्रयोग पूरा कर रहा था... और किसी ने बाहर से दरवाज़ा बंद कर दिया।', 'sad', 'think', 'none', 0.6, { sfx: 'door-creak.mp3' }],
        ['kabir', 'किसने?', 'scared', 'afraid'],
        ['vicky', 'मैंने बस उसकी लालटेन की रोशनी देखी। फिर घंटी बजी। सात बजकर सात मिनट पर।', 'scared', 'afraid', 'none', 0.8, { sfx: 'heartbeat.mp3', fx: 'zoom' }],
        ['vicky', 'और सबने कहा कि विक्की घर से भाग गया। मेरी माँ आज भी यही सोचती है।', 'sad', 'idle', 'none', 0.8],
        ['aman', 'हम तुम्हारी माँ को सच बताएँगे। वादा।', 'sad', 'idle'],
        ['vicky', 'सच? तो पहले मेरा प्रयोग पूरा करो। बस ये नीली बोतल, उस लाल बोतल में।', 'happy', 'point', 'none', 0.6],
        ['kabir', 'मिला दिया!', 'surprised', 'cheer', 'jump', 0.4, { sfx: 'thunder.mp3', fx: 'lightning' }],
        ['vicky', '[laughs] चमक गया! मैं जानता था, ये चमकेगा! धन्यवाद, दोस्तों।', 'happy', 'cheer', 'vanish', 1.2],
      ]),
    scene(c, 'लालटेन वाला', 'library', 'speaker', fx({ darkness: 0.5, tint: 'sepia', fog: true }), 'ambience-horror.mp3',
      [['riya', 0.3, 1], ['kabir', 0.5, 1], ['aman', 0.7, -1]], [
        ['riya', 'पुराने अख़बार। दो हज़ार छह। छात्र विक्की मल्होत्रा घर से भागा।', 'sad', 'think', 'none', 0.5, { sfx: 'book-fall.mp3' }],
        ['kabir', 'और ये उन्नीस सौ अट्ठानवे की फ़ोटो। स्कूल का वार्षिक समारोह।', 'neutral', 'point'],
        ['aman', 'रुको। दोनों फ़ोटो में पीछे... एक आदमी है। हाथ में लालटेन।', 'surprised', 'point', 'none', 0.6, { fx: 'zoom' }],
        ['riya', 'आठ साल का फ़र्क़... और वो आदमी बिल्कुल वैसा ही दिखता है।', 'scared', 'afraid', 'none', 0.6],
        ['kabir', '[whispers] जैसे वो कभी बूढ़ा ही नहीं हुआ।', 'scared', 'afraid', 'none', 1.0, { sfx: 'whisper.mp3', fx: 'flicker' }],
      ]),
    scene(c, 'सात बजकर सात मिनट', 'school-gate', 'speaker', fx({ darkness: 0.55, tint: 'night', rain: true }), 'ambience-rain.mp3',
      [['riya', 0.3, 1], ['aman', 0.5, 1], ['kabir', 0.7, -1]], [
        ['kabir', 'सात बजकर छह मिनट। चलो, जल्दी निकलो यहाँ से।', 'scared', 'afraid', 'none', 0.5, { sfx: 'footsteps.mp3' }],
        ['riya', 'किसी के क़दमों की आवाज़... हमारे पीछे।', 'scared', 'afraid', 'none', 0.8, { sfx: 'school-bell.mp3' }],
        ['kabir', '[shouting] घंटी! सात बजकर सात मिनट! पीछे मत देखना!', 'scared', 'afraid', 'shake', 0.4],
        ['aman', 'अरे, ये तो बस... एक लालटेन है...', 'surprised', 'idle', 'vanish', 0.3, { sfx: 'jumpscare.mp3', fx: 'blackout' }],
        ['riya', '[shouting] अमन! अमन कहाँ है?', 'scared', 'afraid', 'shake', 0.8, { sfx: 'scream.mp3', fx: 'lightning' }],
        ['kabir', '[whispers] रिया... उस पन्ने पर देखो। एक नया नाम लिखा जा रहा है...', 'scared', 'afraid', 'none', 2.0, { sfx: 'girl-laugh.mp3', fx: 'blackout' }],
      ]),
    // viewers' names from the comments, struck out; Aman's is the new one
    cardScene(c, 'रजिस्टर', 'hallway', fx({ darkness: 0.55, tint: 'night', grain: true }), 'ambience-horror.mp3',
      { style: 'register', title: 'उपस्थिति रजिस्टर', kicker: 'कक्षा 9-B', names: REGISTER_NAMES, newName: 'अमन' }, { hold: 7, sfx: 'whisper.mp3' }),
    cardScene(c, 'अगला एपिसोड', 'hallway', fx({ darkness: 0.55, tint: 'night', grain: true }), 'music-box.mp3',
      { style: 'end', kicker: 'अगले एपिसोड में', title: 'आईने वाला बाथरूम', subtitle: '🔔 सब्सक्राइब करें', note: CONTEST_NOTE },
      { narrator: 'ramuGhost', lines: [['ramuGhost', '[whispers] अमन ने पीछे देख लिया। अब उसे ढूँढना होगा... आईने के उस पार।', 'neutral', 'idle', 'none', 15]] }),
  ];
  return {
    id: uid(), title: 'आख़िरी बेंच – एपिसोड 2: रजिस्टर का फटा पन्ना', subtitles: true, transitions: true, elevenModel: 'eleven_v3',
    characters: Object.values(c), scenes, updatedAt: Date.now(),
  };
}

// Same ElevenLabs voice as in earlier episodes, matched by character name
export async function withSeriesVoices(p: Project): Promise<Project> {
  const earlier = (await listProjects()).filter((x) => x.title.startsWith('आख़िरी बेंच') && x.id !== p.id);
  for (const ch of p.characters) {
    const all = earlier.flatMap((x) => x.characters).filter((x) => x.name === ch.name && x.elevenVoiceId);
    const prev = all.find((x) => x.kind === ch.kind) ?? all[0];
    if (prev) ch.elevenVoiceId = prev.elevenVoiceId;
  }
  return p;
}
