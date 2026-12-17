export type KidVoiceRole = 'girl' | 'boy';

const FEMALE_VOICE_HINTS = [
  'amelie',
  'amélie',
  'denise',
  'hortense',
  'julie',
  'audrey',
  'celine',
  'céline',
  'eloise',
  'éloïse',
  'marie',
  'virginie',
  'claire',
  'lea',
  'léa',
  'samantha',
  'karen',
  'victoria',
  'zira',
  'female',
  'natural',
];

const MALE_VOICE_HINTS = [
  'thomas',
  'henri',
  'paul',
  'daniel',
  'alain',
  'antoine',
  'nicolas',
  'remy',
  'rémy',
  'pierre',
  'alex',
  'david',
  'mark',
  'male',
];

function pickVoice(
  lang: 'fr-FR' | 'en-US',
  role: KidVoiceRole
): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const prefix = lang.slice(0, 2).toLowerCase();
  const langVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(prefix)
  );
  const pool = langVoices.length > 0 ? langVoices : voices;

  const hints = role === 'girl' ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;
  const matched = pool.find((v) =>
    hints.some((h) => v.name.toLowerCase().includes(h))
  );
  if (matched) return matched;

  if (role === 'boy' && pool.length > 1) {
    return pool[1];
  }
  return pool[0];
}

export function speakKidVoice(
  text: string,
  enabled = true,
  lang: 'fr-FR' | 'en-US' = 'fr-FR',
  role: KidVoiceRole = 'girl'
) {
  if (
    !enabled ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    const chosenVoice = pickVoice(lang, role);
    if (chosenVoice) {
      utter.voice = chosenVoice;
    }
    // Young girl voice (higher gentle pitch) vs young boy voice (playful kid pitch)
    if (role === 'girl') {
      utter.pitch = 1.36;
      utter.rate = lang === 'en-US' ? 0.86 : 0.94;
    } else {
      utter.pitch = 1.16;
      utter.rate = lang === 'en-US' ? 0.88 : 0.96;
    }
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis restrictions
  }
}

export function speakDuoLessonPhrase(
  girlLine: string,
  boyLine: string,
  enabled = true
) {
  if (
    !enabled ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }
  try {
    window.speechSynthesis.cancel();

    const first = new SpeechSynthesisUtterance(girlLine);
    first.lang = 'fr-FR';
    const gVoice = pickVoice('fr-FR', 'girl');
    if (gVoice) first.voice = gVoice;
    first.pitch = 1.36;
    first.rate = 0.94;

    const second = new SpeechSynthesisUtterance(boyLine);
    second.lang = 'fr-FR';
    const bVoice = pickVoice('fr-FR', 'boy');
    if (bVoice) second.voice = bVoice;
    second.pitch = 1.16;
    second.rate = 0.96;

    window.speechSynthesis.speak(first);
    window.speechSynthesis.speak(second);
  } catch {
    // Ignore speech synthesis restrictions
  }
}

export function playHappyChime(isSuccess: boolean, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isSuccess
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 523.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

// Soft educational children's welcome melody ("Ah! vous dirai-je, maman" / A-B-C 1-2-3 gentle music box)
const WELCOME_MELODY_NOTES: { freq: number; beats: number; bass?: number }[] = [
  // C4 C4 G4 G4 A4 A4 G4 (Ah! vous dirai-je, maman)
  { freq: 523.25, beats: 1, bass: 261.63 },
  { freq: 523.25, beats: 1 },
  { freq: 783.99, beats: 1, bass: 329.63 },
  { freq: 783.99, beats: 1 },
  { freq: 880.0, beats: 1, bass: 349.23 },
  { freq: 880.0, beats: 1 },
  { freq: 783.99, beats: 2, bass: 261.63 },
  // F4 F4 E4 E4 D4 D4 C4
  { freq: 698.46, beats: 1, bass: 349.23 },
  { freq: 698.46, beats: 1 },
  { freq: 659.25, beats: 1, bass: 261.63 },
  { freq: 659.25, beats: 1 },
  { freq: 587.33, beats: 1, bass: 293.66 },
  { freq: 587.33, beats: 1 },
  { freq: 523.25, beats: 2, bass: 261.63 },
  // G4 G4 F4 F4 E4 E4 D4
  { freq: 783.99, beats: 1, bass: 392.0 },
  { freq: 783.99, beats: 1 },
  { freq: 698.46, beats: 1, bass: 349.23 },
  { freq: 698.46, beats: 1 },
  { freq: 659.25, beats: 1, bass: 329.63 },
  { freq: 659.25, beats: 1 },
  { freq: 587.33, beats: 2, bass: 293.66 },
  // G4 G4 F4 F4 E4 E4 D4 -> resolve C4
  { freq: 783.99, beats: 1, bass: 392.0 },
  { freq: 783.99, beats: 1 },
  { freq: 698.46, beats: 1, bass: 349.23 },
  { freq: 698.46, beats: 1 },
  { freq: 659.25, beats: 1, bass: 261.63 },
  { freq: 587.33, beats: 1 },
  { freq: 523.25, beats: 2, bass: 261.63 },
];

class GentleWelcomeMusicBox {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private playing = false;
  private stepIdx = 0;

  isPlaying() {
    return this.playing;
  }

  private scheduleNextNote() {
    if (!this.playing || !this.ctx) return;

    const note = WELCOME_MELODY_NOTES[this.stepIdx];
    const beatSec = 0.46;
    const durationSec = note.beats * beatSec;
    const now = this.ctx.currentTime;

    // Gentle music-box bell tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.freq, now);

    gain.gain.setValueAtTime(0.0006, now);
    gain.gain.exponentialRampToValueAtTime(0.024, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + durationSec * 0.92);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);

    // Soft warm harmonic shimmer (octave softer)
    const shimmer = this.ctx.createOscillator();
    const shimmerGain = this.ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(note.freq * 0.5, now);
    shimmerGain.gain.setValueAtTime(0.0004, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.009, now + 0.04);
    shimmerGain.gain.exponentialRampToValueAtTime(
      0.0004,
      now + durationSec * 0.85
    );
    shimmer.connect(shimmerGain);
    shimmerGain.connect(this.ctx.destination);
    shimmer.start(now);
    shimmer.stop(now + durationSec);

    // Soft marimba bass pulse on downbeats
    if (note.bass) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(note.bass, now);
      bassGain.gain.setValueAtTime(0.0006, now);
      bassGain.gain.exponentialRampToValueAtTime(0.014, now + 0.04);
      bassGain.gain.exponentialRampToValueAtTime(
        0.0006,
        now + beatSec * 1.8
      );
      bassOsc.connect(bassGain);
      bassGain.connect(this.ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + beatSec * 1.85);
    }

    this.stepIdx = (this.stepIdx + 1) % WELCOME_MELODY_NOTES.length;
    this.timerId = window.setTimeout(() => {
      this.scheduleNextNote();
    }, durationSec * 1000);
  }

  start(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return false;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => {
          if (this.playing && this.timerId === null) {
            this.scheduleNextNote();
          }
        });
      }
      if (this.playing) return true;
      this.playing = true;
      this.stepIdx = 0;
      if (this.ctx.state === 'running') {
        this.scheduleNextNote();
      }
      return true;
    } catch {
      this.playing = false;
      return false;
    }
  }

  stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}

export const welcomeMusicBox = new GentleWelcomeMusicBox();
