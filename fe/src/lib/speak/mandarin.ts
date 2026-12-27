import type { PhonemeGroup, PhonemePreset } from './types';

export const PHONEME_GROUPS: PhonemeGroup[] = [
  {
    id: 'vowels',
    label: 'Vowels',
    hint: 'Open mouth shapes, er, and the buzzing -i after zh/z'
  },
  {
    id: 'stops',
    label: 'Stops',
    hint: 'b · p · d · t · g · k — all voiceless; contrast NO puff vs. strong puff'
  },
  {
    id: 'retroflex',
    label: 'Curled Back',
    hint: 'zh · ch · sh · r — curl the tongue tip up behind the gum ridge'
  },
  {
    id: 'palatal',
    label: 'Tip Down',
    hint: 'j · q · x — keep the tip behind lower teeth, arch the middle up'
  },
  {
    id: 'alveolar',
    label: 'Behind Teeth',
    hint: 'z · c · s — flat tongue tip right behind your front teeth'
  },
  {
    id: 'nasals_other',
    label: 'Nasals, Glides & Core',
    hint: 'm · n · ng · l · f · h · y · w — nasal valve, side flow, friction, and glides'
  }
];

export const MANDARIN_PHONEMES: PhonemePreset[] = [
  // ── Vowels ────────────────────────────────────────────────────────────────
  {
    id: 'a',
    pinyin: 'a',
    ipa: '[a]',
    group: 'vowels',
    name: 'Open "ah"',
    tip: 'Drop your jaw wide open and let your tongue rest low and flat on the bottom of your mouth.',
    airCue: 'Smooth voiced air through the mouth; nasal passage closed.',
    compareWith: ['o', 'e'],
    examples: [
      { hanzi: '妈', pinyin: 'mā', meaning: 'mom' },
      { hanzi: '大', pinyin: 'dà', meaning: 'big' }
    ],
    pose: {
      jawOpen: 0.92,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.18,
      tongueTipY: 0.08,
      tongueBodyX: 0.48,
      tongueBodyY: 0.1,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'o',
    pinyin: 'o',
    ipa: '[o]',
    group: 'vowels',
    name: 'Rounded "aw/o"',
    tip: 'Pull the body of your tongue toward the back and round your lips into a clean circle.',
    airCue: 'Smooth voiced air; lips rounded.',
    compareWith: ['e', 'u'],
    examples: [
      { hanzi: '我', pinyin: 'wǒ', meaning: 'I / me' },
      { hanzi: '多', pinyin: 'duō', meaning: 'many' }
    ],
    pose: {
      jawOpen: 0.48,
      lipRounding: 0.78,
      lipClosure: 'open',
      tongueTipX: 0.35,
      tongueTipY: 0.18,
      tongueBodyX: 0.82,
      tongueBodyY: 0.56,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'e',
    pinyin: 'e',
    ipa: '[ɤ]',
    group: 'vowels',
    name: 'Unrounded back "uh"',
    tip: 'Keep your tongue pulled back like "o", but relax and slightly spread your lips — do NOT round them.',
    airCue: 'Smooth voiced air; lips stay relaxed, not rounded.',
    compareWith: ['o', 'a'],
    examples: [
      { hanzi: '喝', pinyin: 'hē', meaning: 'to drink' },
      { hanzi: '哥', pinyin: 'gē', meaning: 'older brother' }
    ],
    pose: {
      jawOpen: 0.44,
      lipRounding: -0.35,
      lipClosure: 'open',
      tongueTipX: 0.35,
      tongueTipY: 0.2,
      tongueBodyX: 0.8,
      tongueBodyY: 0.58,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'i',
    pinyin: 'i',
    ipa: '[i]',
    group: 'vowels',
    name: 'High smile "ee"',
    tip: 'Raise the front of your tongue high toward the roof of your mouth and stretch your lips into a gentle smile.',
    airCue: 'Smooth voiced air through a narrow high front gap.',
    compareWith: ['ü', 'u'],
    examples: [
      { hanzi: '一', pinyin: 'yī', meaning: 'one' },
      { hanzi: '你', pinyin: 'nǐ', meaning: 'you' }
    ],
    pose: {
      jawOpen: 0.16,
      lipRounding: -0.82,
      lipClosure: 'open',
      tongueTipX: 0.15,
      tongueTipY: 0.25,
      tongueBodyX: 0.14,
      tongueBodyY: 0.88,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'u',
    pinyin: 'u',
    ipa: '[u]',
    group: 'vowels',
    name: 'High rounded "oo"',
    tip: 'Arch the back of your tongue high near the soft palate and purse your lips into a tight small "O".',
    airCue: 'Smooth voiced air through tightly rounded lips.',
    compareWith: ['ü', 'o'],
    examples: [
      { hanzi: '五', pinyin: 'wǔ', meaning: 'five' },
      { hanzi: '书', pinyin: 'shū', meaning: 'book' }
    ],
    pose: {
      jawOpen: 0.18,
      lipRounding: 0.96,
      lipClosure: 'open',
      tongueTipX: 0.42,
      tongueTipY: 0.18,
      tongueBodyX: 0.88,
      tongueBodyY: 0.86,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'ü',
    pinyin: 'ü',
    ipa: '[y]',
    group: 'vowels',
    name: 'Rounded "ee" (ü)',
    tip: 'Say "ee" (i) so your tongue stays high in front, then purse your lips into a tight "oo" without moving your tongue.',
    airCue: 'Exact same tongue as "i" — only the front lip shape changes!',
    compareWith: ['i', 'u'],
    examples: [
      { hanzi: '鱼', pinyin: 'yú', meaning: 'fish' },
      { hanzi: '女', pinyin: 'nǚ', meaning: 'woman' }
    ],
    pose: {
      jawOpen: 0.16,
      lipRounding: 0.94,
      lipClosure: 'open',
      tongueTipX: 0.15,
      tongueTipY: 0.25,
      tongueBodyX: 0.14,
      tongueBodyY: 0.88,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'er',
    pinyin: 'er',
    ipa: '[ɚ]',
    group: 'vowels',
    name: 'Curled-back "er"',
    tip: 'Start with a relaxed mid-open mouth like "uh", then curl your tongue tip up and back into mid-air without touching the roof while voicing smoothly.',
    airCue: 'Smooth voiced r-colored vowel; tongue tip hovers curled back.',
    compareWith: ['r', 'e', 'retroflex_i'],
    examples: [
      { hanzi: '二', pinyin: 'èr', meaning: 'two' },
      { hanzi: '耳', pinyin: 'ěr', meaning: 'ear' }
    ],
    pose: {
      jawOpen: 0.42,
      lipRounding: 0.12,
      lipClosure: 'open',
      tongueTipX: 0.82,
      tongueTipY: 0.62,
      tongueBodyX: 0.56,
      tongueBodyY: 0.46,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'retroflex_i',
    pinyin: '-i (zh)',
    ipa: '[ʅ]',
    group: 'vowels',
    name: 'Buzzing "-i" after zh/ch/sh/r',
    tip: 'Never say "ee" after zh, ch, sh, or r! Keep your tongue tip curled back behind the gum ridge, relax it slightly off the roof, and turn on your voice.',
    airCue: 'Voiced syllabic hum with tongue curled back — NOT an "ee" smile.',
    compareWith: ['i', 'r', 'alveolar_i'],
    examples: [
      { hanzi: '是', pinyin: 'shì', meaning: 'to be' },
      { hanzi: '吃', pinyin: 'chī', meaning: 'to eat' }
    ],
    pose: {
      jawOpen: 0.28,
      lipRounding: 0.26,
      lipClosure: 'open',
      tongueTipX: 0.8,
      tongueTipY: 0.72,
      tongueBodyX: 0.6,
      tongueBodyY: 0.5,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'alveolar_i',
    pinyin: '-i (z)',
    ipa: '[ɿ]',
    group: 'vowels',
    name: 'Buzzing "-i" after z/c/s',
    tip: 'Never say "ee" after z, c, or s! Keep your tongue flat right behind your front teeth and let your throat vibrate smoothly in place.',
    airCue: 'Voiced syllabic hum behind the front teeth — NOT an "ee" smile.',
    compareWith: ['i', 's', 'retroflex_i'],
    examples: [
      { hanzi: '四', pinyin: 'sì', meaning: 'four' },
      { hanzi: '字', pinyin: 'zì', meaning: 'character' }
    ],
    pose: {
      jawOpen: 0.2,
      lipRounding: -0.32,
      lipClosure: 'open',
      tongueTipX: 0.16,
      tongueTipY: 0.72,
      tongueBodyX: 0.34,
      tongueBodyY: 0.42,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },

  // ── Stops (Unaspirated vs. Aspirated) ─────────────────────────────────────
  {
    id: 'b',
    pinyin: 'b',
    ipa: '[p]',
    group: 'stops',
    name: 'Lip stop "b" (no puff)',
    tip: 'Press both lips together cleanly and release with NO puff of air and NO throat vibration — softer and less voiced than English "b".',
    airCue: 'Voiceless bilabial stop; gentle release, no puff.',
    compareWith: ['p', 'm', 'd'],
    examples: [
      { hanzi: '爸', pinyin: 'bà', meaning: 'dad' },
      { hanzi: '白', pinyin: 'bái', meaning: 'white' }
    ],
    pose: {
      jawOpen: 0.04,
      lipRounding: 0.0,
      lipClosure: 'bilabial',
      tongueTipX: 0.22,
      tongueTipY: 0.18,
      tongueBodyX: 0.45,
      tongueBodyY: 0.3,
      velumOpen: false,
      voiced: false,
      airflow: 'stop'
    }
  },
  {
    id: 'p',
    pinyin: 'p',
    ipa: '[pʰ]',
    group: 'stops',
    name: 'Lip stop "p" (strong puff)',
    tip: 'Same sealed-lip closure as "b", but build brief air pressure behind your lips and release with a sharp, strong puff of air.',
    airCue: 'Voiceless bilabial stop + strong aspirated puff.',
    compareWith: ['b', 'm', 'f'],
    examples: [
      { hanzi: '怕', pinyin: 'pà', meaning: 'to fear' },
      { hanzi: '跑', pinyin: 'pǎo', meaning: 'to run' }
    ],
    pose: {
      jawOpen: 0.06,
      lipRounding: 0.0,
      lipClosure: 'bilabial',
      tongueTipX: 0.22,
      tongueTipY: 0.18,
      tongueBodyX: 0.45,
      tongueBodyY: 0.3,
      velumOpen: false,
      voiced: false,
      airflow: 'aspirated'
    }
  },
  {
    id: 'd',
    pinyin: 'd',
    ipa: '[t]',
    group: 'stops',
    name: 'Gum-ridge stop "d" (no puff)',
    tip: 'Press your tongue tip firmly against the gum ridge behind your top teeth and release cleanly with NO puff of air and quiet vocal cords.',
    airCue: 'Voiceless alveolar stop; crisp release, no puff.',
    compareWith: ['t', 'n', 'b'],
    examples: [
      { hanzi: '大', pinyin: 'dà', meaning: 'big' },
      { hanzi: '多', pinyin: 'duō', meaning: 'many' }
    ],
    pose: {
      jawOpen: 0.18,
      lipRounding: -0.1,
      lipClosure: 'open',
      tongueTipX: 0.38,
      tongueTipY: 0.98,
      tongueBodyX: 0.42,
      tongueBodyY: 0.44,
      velumOpen: false,
      voiced: false,
      airflow: 'stop'
    }
  },
  {
    id: 't',
    pinyin: 't',
    ipa: '[tʰ]',
    group: 'stops',
    name: 'Gum-ridge stop "t" (strong puff)',
    tip: 'Same tongue-tip seal against the gum ridge as "d", but pop it open with a crisp, strong puff of air.',
    airCue: 'Voiceless alveolar stop + strong aspirated burst.',
    compareWith: ['d', 'n', 'c'],
    examples: [
      { hanzi: '他', pinyin: 'tā', meaning: 'he / him' },
      { hanzi: '天', pinyin: 'tiān', meaning: 'sky / day' }
    ],
    pose: {
      jawOpen: 0.2,
      lipRounding: -0.1,
      lipClosure: 'open',
      tongueTipX: 0.38,
      tongueTipY: 0.98,
      tongueBodyX: 0.42,
      tongueBodyY: 0.44,
      velumOpen: false,
      voiced: false,
      airflow: 'aspirated'
    }
  },
  {
    id: 'g',
    pinyin: 'g',
    ipa: '[k]',
    group: 'stops',
    name: 'Back stop "g" (no puff)',
    tip: 'Keep your tongue tip low and press the BACK of your tongue up against the soft palate, then release cleanly with NO puff and quiet throat.',
    airCue: 'Voiceless velar stop at the soft palate; no puff.',
    compareWith: ['k', 'h', 'ng'],
    examples: [
      { hanzi: '哥', pinyin: 'gē', meaning: 'older brother' },
      { hanzi: '高', pinyin: 'gāo', meaning: 'tall / high' }
    ],
    pose: {
      jawOpen: 0.28,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.2,
      tongueTipY: 0.14,
      tongueBodyX: 0.9,
      tongueBodyY: 0.98,
      velumOpen: false,
      voiced: false,
      airflow: 'stop'
    }
  },
  {
    id: 'k',
    pinyin: 'k',
    ipa: '[kʰ]',
    group: 'stops',
    name: 'Back stop "k" (strong puff)',
    tip: 'Same back-of-tongue seal against the soft palate as "g", but release with a strong burst of breath.',
    airCue: 'Voiceless velar stop + strong aspirated puff.',
    compareWith: ['g', 'h', 'ng'],
    examples: [
      { hanzi: '看', pinyin: 'kàn', meaning: 'to look' },
      { hanzi: '口', pinyin: 'kǒu', meaning: 'mouth' }
    ],
    pose: {
      jawOpen: 0.3,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.2,
      tongueTipY: 0.14,
      tongueBodyX: 0.9,
      tongueBodyY: 0.98,
      velumOpen: false,
      voiced: false,
      airflow: 'aspirated'
    }
  },

  // ── Retroflex (Curled Back) ───────────────────────────────────────────────
  {
    id: 'zh',
    pinyin: 'zh',
    ipa: '[tʂ]',
    group: 'retroflex',
    name: 'Curled-back "j/dr" (no puff)',
    tip: 'Curl the tongue tip up and back to touch just behind the gum ridge, then release cleanly with NO puff of air.',
    airCue: 'Voiceless stop-release; gentle air, no strong puff.',
    compareWith: ['ch', 'z', 'j'],
    examples: [
      { hanzi: '中', pinyin: 'zhōng', meaning: 'middle / China' },
      { hanzi: '这', pinyin: 'zhè', meaning: 'this' }
    ],
    pose: {
      jawOpen: 0.24,
      lipRounding: 0.35,
      lipClosure: 'open',
      tongueTipX: 0.82,
      tongueTipY: 0.98,
      tongueBodyX: 0.62,
      tongueBodyY: 0.54,
      velumOpen: false,
      voiced: false,
      airflow: 'stop'
    }
  },
  {
    id: 'ch',
    pinyin: 'ch',
    ipa: '[tʂʰ]',
    group: 'retroflex',
    name: 'Curled-back "ch" (strong puff)',
    tip: 'Same curled-back tongue position as "zh", but release with a strong, crisp puff of air (hold a hand in front of your mouth to feel it).',
    airCue: 'Voiceless + strong aspirated burst of air.',
    compareWith: ['zh', 'c', 'q'],
    examples: [
      { hanzi: '吃', pinyin: 'chī', meaning: 'to eat' },
      { hanzi: '茶', pinyin: 'chá', meaning: 'tea' }
    ],
    pose: {
      jawOpen: 0.26,
      lipRounding: 0.38,
      lipClosure: 'open',
      tongueTipX: 0.82,
      tongueTipY: 0.98,
      tongueBodyX: 0.62,
      tongueBodyY: 0.54,
      velumOpen: false,
      voiced: false,
      airflow: 'aspirated'
    }
  },
  {
    id: 'sh',
    pinyin: 'sh',
    ipa: '[ʂ]',
    group: 'retroflex',
    name: 'Curled-back "sh"',
    tip: 'Curl your tongue tip up behind the gum ridge without quite touching the roof, and push steady air through the narrow gap.',
    airCue: 'Voiceless steady hissing friction through the curled-back gap.',
    compareWith: ['s', 'x', 'r'],
    examples: [
      { hanzi: '是', pinyin: 'shì', meaning: 'to be' },
      { hanzi: '水', pinyin: 'shuǐ', meaning: 'water' }
    ],
    pose: {
      jawOpen: 0.22,
      lipRounding: 0.34,
      lipClosure: 'open',
      tongueTipX: 0.82,
      tongueTipY: 0.84,
      tongueBodyX: 0.62,
      tongueBodyY: 0.52,
      velumOpen: false,
      voiced: false,
      airflow: 'turbulent'
    }
  },
  {
    id: 'r',
    pinyin: 'r',
    ipa: '[ʐ]',
    group: 'retroflex',
    name: 'Curled-back voiced "r"',
    tip: 'Hold the exact same curled-back tongue as "sh", keep a tiny gap so it never taps, and turn ON your voice in your throat.',
    airCue: 'Voiced (throat vibrates!) with gentle curled-back friction.',
    compareWith: ['sh', 'l'],
    examples: [
      { hanzi: '人', pinyin: 'rén', meaning: 'person' },
      { hanzi: '热', pinyin: 'rè', meaning: 'hot' }
    ],
    pose: {
      jawOpen: 0.24,
      lipRounding: 0.38,
      lipClosure: 'open',
      tongueTipX: 0.84,
      tongueTipY: 0.8,
      tongueBodyX: 0.64,
      tongueBodyY: 0.54,
      velumOpen: false,
      voiced: true,
      airflow: 'turbulent'
    }
  },

  // ── Palatal (Tip Down) ────────────────────────────────────────────────────
  {
    id: 'j',
    pinyin: 'j',
    ipa: '[tɕ]',
    group: 'palatal',
    name: 'Palatal "j" (no puff)',
    tip: 'Tuck your tongue tip DOWN behind your lower front teeth, press the front-middle of your tongue against the hard palate, and smile slightly.',
    airCue: 'Voiceless stop-release; tongue tip stays low, no strong puff.',
    compareWith: ['q', 'zh', 'z'],
    examples: [
      { hanzi: '家', pinyin: 'jiā', meaning: 'home / family' },
      { hanzi: '九', pinyin: 'jiǔ', meaning: 'nine' }
    ],
    pose: {
      jawOpen: 0.16,
      lipRounding: -0.68,
      lipClosure: 'open',
      tongueTipX: 0.1,
      tongueTipY: 0.12,
      tongueBodyX: 0.16,
      tongueBodyY: 0.98,
      velumOpen: false,
      voiced: false,
      airflow: 'stop'
    }
  },
  {
    id: 'q',
    pinyin: 'q',
    ipa: '[tɕʰ]',
    group: 'palatal',
    name: 'Palatal "ch" (strong puff)',
    tip: 'Same tip-down, smiling shape as "j", but release with a sharp, strong puff of air across the hard palate.',
    airCue: 'Voiceless + strong aspirated burst of air.',
    compareWith: ['j', 'ch', 'c'],
    examples: [
      { hanzi: '七', pinyin: 'qī', meaning: 'seven' },
      { hanzi: '去', pinyin: 'qù', meaning: 'to go' }
    ],
    pose: {
      jawOpen: 0.18,
      lipRounding: -0.66,
      lipClosure: 'open',
      tongueTipX: 0.1,
      tongueTipY: 0.12,
      tongueBodyX: 0.16,
      tongueBodyY: 0.98,
      velumOpen: false,
      voiced: false,
      airflow: 'aspirated'
    }
  },
  {
    id: 'x',
    pinyin: 'x',
    ipa: '[ɕ]',
    group: 'palatal',
    name: 'Palatal "sh/s"',
    tip: 'Keep the tongue tip resting behind your lower teeth, arch the middle close to the hard palate, smile slightly, and hiss softly.',
    airCue: 'Voiceless soft bright friction; tongue tip never curls up.',
    compareWith: ['sh', 's', 'i'],
    examples: [
      { hanzi: '谢谢', pinyin: 'xièxie', meaning: 'thank you' },
      { hanzi: '小', pinyin: 'xiǎo', meaning: 'small' }
    ],
    pose: {
      jawOpen: 0.16,
      lipRounding: -0.72,
      lipClosure: 'open',
      tongueTipX: 0.1,
      tongueTipY: 0.12,
      tongueBodyX: 0.16,
      tongueBodyY: 0.87,
      velumOpen: false,
      voiced: false,
      airflow: 'turbulent'
    }
  },

  // ── Alveolar / Dental (Behind Teeth) ──────────────────────────────────────
  {
    id: 'z',
    pinyin: 'z',
    ipa: '[ts]',
    group: 'alveolar',
    name: 'Flat "dz/ts" (no puff)',
    tip: 'Keep your tongue flat and tap the tip right behind your upper front teeth, then release smoothly with NO puff of air (like the "ds" in "beds").',
    airCue: 'Voiceless stop-release right behind the teeth; no puff.',
    compareWith: ['c', 'zh', 'j'],
    examples: [
      { hanzi: '早', pinyin: 'zǎo', meaning: 'early / morning' },
      { hanzi: '再见', pinyin: 'zàijiàn', meaning: 'goodbye' }
    ],
    pose: {
      jawOpen: 0.14,
      lipRounding: -0.35,
      lipClosure: 'open',
      tongueTipX: 0.14,
      tongueTipY: 0.98,
      tongueBodyX: 0.34,
      tongueBodyY: 0.42,
      velumOpen: false,
      voiced: false,
      airflow: 'stop'
    }
  },
  {
    id: 'c',
    pinyin: 'c',
    ipa: '[tsʰ]',
    group: 'alveolar',
    name: 'Flat "ts" (strong puff)',
    tip: 'Same flat tongue tip behind your front teeth as "z", but release with a sharp puff of air (like the "ts" in "cats").',
    airCue: 'Voiceless + crisp aspirated burst right behind the teeth.',
    compareWith: ['z', 'ch', 'q'],
    examples: [
      { hanzi: '菜', pinyin: 'cài', meaning: 'dish / vegetable' },
      { hanzi: '从', pinyin: 'cóng', meaning: 'from' }
    ],
    pose: {
      jawOpen: 0.16,
      lipRounding: -0.32,
      lipClosure: 'open',
      tongueTipX: 0.14,
      tongueTipY: 0.98,
      tongueBodyX: 0.34,
      tongueBodyY: 0.42,
      velumOpen: false,
      voiced: false,
      airflow: 'aspirated'
    }
  },
  {
    id: 's',
    pinyin: 's',
    ipa: '[s]',
    group: 'alveolar',
    name: 'Flat "s"',
    tip: 'Bring the flat tongue tip close behind your front teeth leaving a tiny groove, and hiss crisp air straight forward.',
    airCue: 'Voiceless crisp hissing stream straight through front teeth.',
    compareWith: ['sh', 'x', 'z'],
    examples: [
      { hanzi: '三', pinyin: 'sān', meaning: 'three' },
      { hanzi: '四', pinyin: 'sì', meaning: 'four' }
    ],
    pose: {
      jawOpen: 0.14,
      lipRounding: -0.4,
      lipClosure: 'open',
      tongueTipX: 0.14,
      tongueTipY: 0.84,
      tongueBodyX: 0.34,
      tongueBodyY: 0.4,
      velumOpen: false,
      voiced: false,
      airflow: 'turbulent'
    }
  },

  // ── Nasals & Core Consonants ──────────────────────────────────────────────
  {
    id: 'm',
    pinyin: 'm',
    ipa: '[m]',
    group: 'nasals_other',
    name: 'Lip nasal "m"',
    tip: 'Close both lips gently together so mouth air is sealed, drop your soft palate, and hum out through your nose.',
    airCue: 'Voiced nasal flow — lips closed, air exits through your nose.',
    compareWith: ['n', 'ng', 'f'],
    examples: [
      { hanzi: '猫', pinyin: 'māo', meaning: 'cat' },
      { hanzi: '门', pinyin: 'mén', meaning: 'door' }
    ],
    pose: {
      jawOpen: 0.04,
      lipRounding: 0.0,
      lipClosure: 'bilabial',
      tongueTipX: 0.22,
      tongueTipY: 0.2,
      tongueBodyX: 0.46,
      tongueBodyY: 0.36,
      velumOpen: true,
      voiced: true,
      airflow: 'nasal'
    }
  },
  {
    id: 'n',
    pinyin: 'n / -n',
    ipa: '[n]',
    group: 'nasals_other',
    name: 'Front nasal "n"',
    tip: 'Press your tongue tip firmly against the gum ridge behind your top teeth, drop the soft palate, and let voiced air flow out your nose.',
    airCue: 'Voiced nasal flow — sealed at the FRONT (gum ridge).',
    compareWith: ['ng', 'l', 'm'],
    examples: [
      { hanzi: '南', pinyin: 'nán', meaning: 'south' },
      { hanzi: '看', pinyin: 'kàn', meaning: 'to look' }
    ],
    pose: {
      jawOpen: 0.22,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.42,
      tongueTipY: 0.98,
      tongueBodyX: 0.44,
      tongueBodyY: 0.42,
      velumOpen: true,
      voiced: true,
      airflow: 'nasal'
    }
  },
  {
    id: 'ng',
    pinyin: '-ng',
    ipa: '[ŋ]',
    group: 'nasals_other',
    name: 'Back nasal "-ng"',
    tip: 'Keep your tongue tip DOWN and relaxed; raise the BACK of your tongue to meet the lowered soft palate so air resonates out your nose.',
    airCue: 'Voiced nasal flow — sealed at the BACK (soft palate).',
    compareWith: ['n', 'h'],
    examples: [
      { hanzi: '忙', pinyin: 'máng', meaning: 'busy' },
      { hanzi: '风', pinyin: 'fēng', meaning: 'wind' }
    ],
    pose: {
      jawOpen: 0.34,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.18,
      tongueTipY: 0.12,
      tongueBodyX: 0.92,
      tongueBodyY: 0.98,
      velumOpen: true,
      voiced: true,
      airflow: 'nasal'
    }
  },
  {
    id: 'l',
    pinyin: 'l',
    ipa: '[l]',
    group: 'nasals_other',
    name: 'Side-flow "l"',
    tip: 'Touch your tongue tip lightly to the gum ridge while keeping the sides of your tongue lowered so voiced air escapes around both sides.',
    airCue: 'Voiced oral flow around the sides of the tongue; nose closed.',
    compareWith: ['r', 'n'],
    examples: [
      { hanzi: '来', pinyin: 'lái', meaning: 'to come' },
      { hanzi: '冷', pinyin: 'lěng', meaning: 'cold' }
    ],
    pose: {
      jawOpen: 0.26,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.44,
      tongueTipY: 0.98,
      tongueBodyX: 0.48,
      tongueBodyY: 0.38,
      velumOpen: false,
      voiced: true,
      airflow: 'lateral'
    }
  },
  {
    id: 'f',
    pinyin: 'f',
    ipa: '[f]',
    group: 'nasals_other',
    name: 'Teeth-on-lip "f"',
    tip: 'Rest your upper front teeth lightly on your lower lip and blow steady voiceless air through the narrow contact.',
    airCue: 'Voiceless friction right between upper teeth and lower lip.',
    compareWith: ['m', 'h'],
    examples: [
      { hanzi: '饭', pinyin: 'fàn', meaning: 'meal / rice' },
      { hanzi: '飞', pinyin: 'fēi', meaning: 'to fly' }
    ],
    pose: {
      jawOpen: 0.1,
      lipRounding: 0.0,
      lipClosure: 'labiodental',
      tongueTipX: 0.28,
      tongueTipY: 0.2,
      tongueBodyX: 0.48,
      tongueBodyY: 0.34,
      velumOpen: false,
      voiced: false,
      airflow: 'turbulent'
    }
  },
  {
    id: 'h',
    pinyin: 'h',
    ipa: '[x]',
    group: 'nasals_other',
    name: 'Back-friction "h"',
    tip: 'Raise the back of your tongue close to the soft palate (leaving a small gap) and exhale voiceless air — slightly raspier than English "h".',
    airCue: 'Voiceless friction at the back of the mouth near the soft palate.',
    compareWith: ['ng', 'e'],
    examples: [
      { hanzi: '好', pinyin: 'hǎo', meaning: 'good' },
      { hanzi: '喝', pinyin: 'hē', meaning: 'to drink' }
    ],
    pose: {
      jawOpen: 0.38,
      lipRounding: 0.0,
      lipClosure: 'open',
      tongueTipX: 0.22,
      tongueTipY: 0.14,
      tongueBodyX: 0.9,
      tongueBodyY: 0.84,
      velumOpen: false,
      voiced: false,
      airflow: 'turbulent'
    }
  },
  {
    id: 'y',
    pinyin: 'y',
    ipa: '[j]',
    group: 'nasals_other',
    name: 'Front glide "y"',
    tip: 'Arch the front of your tongue high toward the hard palate like "i" and glide smoothly into the following vowel (before "u", round your lips like "ü").',
    airCue: 'Smooth voiced glide from a high front tongue position.',
    compareWith: ['i', 'ü', 'w'],
    examples: [
      { hanzi: '牙', pinyin: 'yá', meaning: 'tooth' },
      { hanzi: '有', pinyin: 'yǒu', meaning: 'to have' }
    ],
    pose: {
      jawOpen: 0.14,
      lipRounding: -0.78,
      lipClosure: 'open',
      tongueTipX: 0.15,
      tongueTipY: 0.25,
      tongueBodyX: 0.14,
      tongueBodyY: 0.9,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  },
  {
    id: 'w',
    pinyin: 'w',
    ipa: '[w]',
    group: 'nasals_other',
    name: 'Rounded glide "w"',
    tip: 'Start with tight rounded lips and a high back tongue like "u", then smoothly open and glide into the following vowel.',
    airCue: 'Smooth voiced glide from tightly rounded lips.',
    compareWith: ['u', 'o', 'y'],
    examples: [
      { hanzi: '我', pinyin: 'wǒ', meaning: 'I / me' },
      { hanzi: '问', pinyin: 'wèn', meaning: 'to ask' }
    ],
    pose: {
      jawOpen: 0.16,
      lipRounding: 0.95,
      lipClosure: 'open',
      tongueTipX: 0.42,
      tongueTipY: 0.18,
      tongueBodyX: 0.88,
      tongueBodyY: 0.86,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    }
  }
];

export const DEFAULT_PHONEME_ID = 'zh';

export function findPhoneme(id: string): PhonemePreset {
  return MANDARIN_PHONEMES.find((p) => p.id === id) ?? MANDARIN_PHONEMES[0];
}
