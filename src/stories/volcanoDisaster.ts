import type { Actor, CameraMode, CharacterDef, Expression, Line, Motion, Pose, Project, Scene } from '../types';
import { uid } from '../store';
import { PRESETS } from '../sample';

type Key = 'kabir' | 'leo' | 'zara' | 'mia' | 'rao' | 'verma';
// [speaker, text, expression, pose, motion?, pauseAfter?]
type L = [Key, string, Expression, Pose, Motion?, number?];

const preset = (name: string) => PRESETS.find((p) => p.name === name)!;

function cast(): Record<Key, CharacterDef> {
  return {
    kabir: { ...preset('Kabir'), id: uid(), naturalVoice: 'en_US-joe-medium', voicePitch: 1.05 },
    leo: { ...preset('Leo'), id: uid(), naturalVoice: 'en_US-ryan-medium', voicePitch: 1.0 },
    zara: { ...preset('Zara'), id: uid(), naturalVoice: 'en_US-amy-medium', voicePitch: 1.2 },
    mia: { ...preset('Mia'), id: uid(), naturalVoice: 'en_US-hfc_female-medium', voicePitch: 1.35 },
    rao: { ...preset('Ms. Rao'), id: uid(), naturalVoice: 'en_GB-jenny_dioco-medium', voicePitch: 1.05 },
    verma: { ...preset('Grandpa Om'), name: 'Principal Verma', shirt: '#33415c', lower: '#2b2b33', id: uid(), naturalVoice: 'en_GB-alan-medium', voicePitch: 0.75 },
  };
}

function scene(c: Record<Key, CharacterDef>, name: string, photo: string, camera: CameraMode,
  place: [Key, number, 1 | -1][], lines: L[]): Scene {
  const actors: Partial<Record<Key, Actor>> = {};
  for (const [k, x, facing] of place) actors[k] = { id: uid(), characterId: c[k].id, x, facing, scale: 0.92 };
  return {
    id: uid(), name, background: 'custom', imageUrl: `/backgrounds/${photo}.jpg`, camera,
    actors: Object.values(actors) as Actor[],
    lines: lines.map(([k, text, expression, pose, motion = 'none', pauseAfter = 0.35]): Line => ({
      id: uid(), actorId: actors[k]!.id, text, expression, pose, motion, voice: 'cartoon', pauseAfter,
    })),
  };
}

export function volcanoDisaster(): Project {
  const c = cast();
  const scenes: Scene[] = [
    scene(c, 'Late again', 'school-gate', 'wide', [['kabir', 0.35, 1], ['leo', 0.66, -1]], [
      ['kabir', 'Good morning, Leo! Are you ready for the science fair today?', 'happy', 'wave', 'enterLeft'],
      ['leo', 'Science fair? That is next week, right?', 'neutral', 'idle', 'enterRight'],
      ['kabir', 'Next week? Leo, it is today! At three o clock!', 'surprised', 'shrug'],
      ['leo', 'Today?! I have not even started my project!', 'surprised', 'cheer', 'shake', 0.6],
      ['kabir', 'Oh no. What were you doing the whole month?', 'sad', 'think'],
      ['leo', 'Practising my video game. I reached level ninety nine!', 'smirk', 'shrug'],
      ['kabir', 'Level ninety nine will not impress Principal Verma.', 'angry', 'hips'],
      ['leo', 'What do I do? He will give me detention for a hundred years!', 'sad', 'think'],
      ['kabir', 'Relax. We still have six hours. We can build something amazing.', 'happy', 'point'],
      ['leo', 'You are the best friend ever! So, what should we build?', 'happy', 'cheer', 'jump'],
      ['kabir', 'Something big. Something loud. Something... explosive.', 'smirk', 'think', 'none', 0.6],
      ['leo', 'Explosive? I like it already!', 'surprised', 'idle', 'none', 0.8],
    ]),
    scene(c, 'Top secret', 'classroom', 'speaker', [['rao', 0.5, 1], ['zara', 0.22, 1], ['kabir', 0.76, -1], ['leo', 0.9, -1]], [
      ['rao', 'Good morning, class! Today is our big science fair.', 'happy', 'wave'],
      ['rao', 'Principal Verma will judge every project at three o clock sharp.', 'neutral', 'point'],
      ['zara', 'I made a solar powered fan! It took me three whole weeks.', 'happy', 'cheer'],
      ['rao', 'Wonderful, Zara. And what about you, Leo?', 'happy', 'idle'],
      ['leo', 'Mine is... um... top secret, Ms. Rao.', 'surprised', 'shrug', 'none', 0.6],
      ['rao', 'Top secret? Or not started yet?', 'smirk', 'cross'],
      ['leo', 'Top secret. Definitely top secret.', 'wink', 'point'],
      ['kabir', 'Very top secret. Even Leo does not know what it is.', 'smirk', 'idle'],
      ['rao', 'Hmm. I will be watching you two.', 'neutral', 'hips', 'none', 0.8],
    ]),
    scene(c, 'The big idea', 'hallway', 'wide', [['kabir', 0.3, 1], ['leo', 0.52, -1], ['zara', 0.78, -1]], [
      ['leo', 'That was close. Now what? We need an idea, and fast.', 'sad', 'think'],
      ['kabir', 'A volcano! Baking soda and vinegar. It foams and bubbles!', 'happy', 'point'],
      ['leo', 'A volcano! Principal Verma will love it!', 'happy', 'cheer'],
      ['zara', 'A volcano? Every kid in the world makes a volcano, Leo.', 'smirk', 'hips', 'enterRight'],
      ['leo', 'Then we will make the biggest volcano ever made!', 'happy', 'shrug'],
      ['zara', 'How big are we talking?', 'surprised', 'idle'],
      ['kabir', 'Big enough to be on the news.', 'smirk', 'wave'],
      ['zara', 'Fine. I will help. But only because I want to see this disaster.', 'wink', 'point'],
      ['leo', 'Team Volcano is ready!', 'happy', 'cheer', 'jump', 0.8],
    ]),
    scene(c, 'Shopping for science', 'canteen', 'speaker', [['mia', 0.24, 1], ['kabir', 0.5, -1], ['leo', 0.68, -1], ['zara', 0.86, -1]], [
      ['mia', 'Hi guys! Lunch is not ready yet. Come back at noon.', 'happy', 'wave'],
      ['kabir', 'We do not need lunch, Mia. We need vinegar. Lots of vinegar.', 'happy', 'point'],
      ['mia', 'Vinegar? Are you making the sourest salad in the world?', 'surprised', 'idle'],
      ['leo', 'No. We are making a volcano. For science!', 'smirk', 'hips'],
      ['mia', 'Ooh! I have ten bottles. And red food colour for the lava.', 'happy', 'think'],
      ['zara', 'And baking soda? A volcano needs baking soda.', 'neutral', 'cross'],
      ['mia', 'We have a giant bag. The cook uses it for fluffy pancakes.', 'wink', 'shrug'],
      ['leo', 'Perfect! We will take the whole bag!', 'happy', 'cheer'],
      ['zara', 'The whole bag? Leo, that is way too much!', 'surprised', 'idle', 'shake'],
      ['leo', 'There is no such thing as too much science.', 'smirk', 'wave', 'none', 0.8],
    ]),
    scene(c, 'Research', 'library', 'speaker', [['zara', 0.28, 1], ['kabir', 0.52, -1], ['leo', 0.76, -1]], [
      ['zara', 'This book says two spoons of baking soda make a nice small eruption.', 'neutral', 'point'],
      ['leo', 'Two spoons? That is for tiny volcanoes. We have a whole bag!', 'surprised', 'idle'],
      ['kabir', 'Shh! Leo, this is a library. Use your inside voice.', 'sad', 'think'],
      ['leo', 'Okay. Whispering now. Two spoons is boring.', 'sleepy', 'shrug'],
      ['zara', 'Boring is safe. Safe is good. Please remember that.', 'angry', 'hips'],
      ['kabir', 'Let us do a test run on the playground first.', 'happy', 'point'],
      ['leo', 'Yes! Test run! Science time!', 'happy', 'cheer', 'jump', 0.8],
    ]),
    scene(c, 'Test run', 'playground', 'wide', [['kabir', 0.24, 1], ['leo', 0.42, 1], ['zara', 0.6, -1], ['verma', 0.84, -1]], [
      ['kabir', 'Okay. Three spoons of baking soda. One cup of vinegar. Ready?', 'neutral', 'point'],
      ['leo', 'Ready! Three, two, one... pour!', 'happy', 'cheer', 'none', 0.8],
      ['zara', 'Nothing is happening. It is just fizzing a little.', 'neutral', 'cross'],
      ['leo', 'That is it? That is the whole eruption? My burp is bigger than that.', 'sad', 'shrug'],
      ['verma', 'What is going on here? Why are you three not in class?', 'angry', 'hips', 'enterRight'],
      ['kabir', 'Principal Verma! We were just... testing gravity!', 'surprised', 'idle', 'shake'],
      ['verma', 'Testing gravity? With vinegar?', 'smirk', 'cross', 'none', 0.6],
      ['zara', 'It is for the science fair, sir. Very educational.', 'happy', 'wave'],
      ['verma', 'I expect something spectacular at three o clock. Do not disappoint me.', 'neutral', 'point'],
      ['verma', 'And clean up this mess!', 'angry', 'idle', 'exitRight'],
      ['leo', 'He wants spectacular? I will give him spectacular. More baking soda!', 'smirk', 'think', 'none', 0.8],
    ]),
    scene(c, 'The secret ingredient', 'science-lab', 'speaker', [['kabir', 0.3, 1], ['leo', 0.55, -1], ['zara', 0.8, -1]], [
      ['kabir', 'The volcano looks great. The paint is still a little wet.', 'neutral', 'point'],
      ['leo', 'Now for the secret ingredient. The whole bag of baking soda!', 'happy', 'cheer'],
      ['zara', 'Leo, no! The book said two spoons!', 'angry', 'idle', 'shake'],
      ['leo', 'Books do not know everything, Zara.', 'wink', 'shrug'],
      ['kabir', 'Is it supposed to be making that rumbling sound?', 'surprised', 'idle', 'none', 0.6],
      ['zara', 'It is rumbling because Leo put in enough powder for fifty volcanoes!', 'surprised', 'cross'],
      ['leo', 'Relax. It is under control. Totally under control.', 'smirk', 'wave', 'none', 0.8],
    ]),
    scene(c, 'The science fair', 'auditorium', 'speaker', [['rao', 0.14, 1], ['verma', 0.32, 1], ['leo', 0.58, -1], ['kabir', 0.74, -1], ['zara', 0.9, -1]], [
      ['rao', 'And now, our last project. Leo, Kabir and Zara!', 'happy', 'wave'],
      ['verma', 'Let us see this top secret project. Impress me.', 'neutral', 'cross'],
      ['leo', 'Ladies and gentlemen, behold... the Mega Volcano!', 'happy', 'point', 'none', 0.6],
      ['kabir', 'Just add a little vinegar... and stand back.', 'neutral', 'idle'],
      ['zara', 'A little, Leo! Not the whole bottle!', 'surprised', 'shrug', 'shake'],
      ['verma', 'Whoa! Pink foam everywhere! My shoes! My tie! My glasses!', 'surprised', 'cheer', 'jump'],
      ['rao', 'Everybody stay calm! It is only baking soda!', 'surprised', 'cheer'],
      ['leo', 'I think we used a tiny bit too much.', 'sad', 'shrug', 'none', 0.6],
      ['verma', 'Leo...', 'angry', 'hips', 'none', 1.2],
      ['verma', 'That was the most spectacular thing I have seen in thirty years!', 'happy', 'cheer', 'jump'],
      ['kabir', 'Wait. You are not angry?', 'surprised', 'idle'],
      ['verma', 'I am covered in foam. But you win the prize for Most Explosive Project!', 'happy', 'point'],
      ['zara', 'We won? We actually won!', 'happy', 'cheer', 'jump'],
      ['rao', 'And next year, Leo, please start your project before the very last day.', 'smirk', 'cross'],
      ['leo', 'Next year? Of course. I will start on the morning of the fair!', 'wink', 'wave', 'none', 0.6],
      ['zara', 'Leo!', 'angry', 'hips', 'none', 1.5],
    ]),
  ];
  return {
    id: uid(), title: 'The Volcano Disaster', subtitles: true,
    characters: Object.values(c), scenes, updatedAt: Date.now(),
  };
}
