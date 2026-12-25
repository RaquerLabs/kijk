import { SPEECH_LOCALES } from './constants';

export function speakLessonWord(word: string, languageCode?: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    const locale = SPEECH_LOCALES[languageCode ?? ''] ?? 'en-US';
    const langPrefix = locale.split('-')[0].toLowerCase();
    utterance.lang = locale;
    utterance.rate = 0.85;

    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const matchingVoice = voices.find((voice) => voice.lang?.toLowerCase().startsWith(langPrefix));
    if (matchingVoice) utterance.voice = matchingVoice;

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
