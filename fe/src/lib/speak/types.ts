export type LipClosure = 'open' | 'bilabial' | 'labiodental';

export type AirflowMode = 'smooth' | 'turbulent' | 'stop' | 'aspirated' | 'nasal' | 'lateral';

export interface ArticulationPose {
  /** 0 = closed jaw, 1 = wide open jaw */
  jawOpen: number;
  /** -1 = wide smile/spread, 0 = neutral, 1 = tight rounded O */
  lipRounding: number;
  /** How the lips meet or stay open */
  lipClosure: LipClosure;
  /** 0 = forward behind teeth, 0.5 = gum ridge, 1 = curled back (retroflex) */
  tongueTipX: number;
  /** 0 = resting low behind bottom teeth, 1 = raised to touch roof/ridge */
  tongueTipY: number;
  /** 0 = front (under hard palate), 1 = back (under soft palate) */
  tongueBodyX: number;
  /** 0 = low/flat, 1 = arched high toward roof of mouth */
  tongueBodyY: number;
  /** true = soft palate lowers so air escapes through the nose */
  velumOpen: boolean;
  /** true = vocal folds vibrate in the throat */
  voiced: boolean;
  /** Visual pattern of the air stream */
  airflow: AirflowMode;
}

export interface PhonemeExample {
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export type PhonemeGroupId =
  'vowels' | 'stops' | 'retroflex' | 'palatal' | 'alveolar' | 'nasals_other';

export interface PhonemeGroup {
  id: PhonemeGroupId;
  label: string;
  hint: string;
}

export interface PhonemePreset {
  id: string;
  pinyin: string;
  ipa: string;
  group: PhonemeGroupId;
  name: string;
  tip: string;
  /** Plain-English summary of airflow & throat state */
  airCue: string;
  /** IDs of related phonemes that form helpful minimal-pair contrasts */
  compareWith: string[];
  examples: PhonemeExample[];
  pose: ArticulationPose;
}
