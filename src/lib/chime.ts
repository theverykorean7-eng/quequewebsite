interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    audioCtx = new AudioCtx();
  }

  return audioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  peakGain: number
): void {
  const primaryOsc = ctx.createOscillator();
  const harmonicOsc = ctx.createOscillator();
  const primaryGain = ctx.createGain();
  const harmonicGain = ctx.createGain();

  primaryOsc.type = 'sine';
  primaryOsc.frequency.setValueAtTime(frequency, startTime);

  harmonicOsc.type = 'triangle';
  harmonicOsc.frequency.setValueAtTime(frequency * 2, startTime);

  primaryGain.gain.setValueAtTime(0.0001, startTime);
  primaryGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
  primaryGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  harmonicGain.gain.setValueAtTime(0.0001, startTime);
  harmonicGain.gain.linearRampToValueAtTime(peakGain * 0.18, startTime + 0.015);
  harmonicGain.gain.exponentialRampToValueAtTime(
    0.0001,
    startTime + duration * 0.75
  );

  primaryOsc.connect(primaryGain);
  harmonicOsc.connect(harmonicGain);
  primaryGain.connect(ctx.destination);
  harmonicGain.connect(ctx.destination);

  primaryOsc.start(startTime);
  harmonicOsc.start(startTime);
  primaryOsc.stop(startTime + duration + 0.02);
  harmonicOsc.stop(startTime + duration + 0.02);
}

/**
 * Plays a pleasant two-tone "ding-dong" doorbell chime using Web Audio API.
 */
export function playDoorbellChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  // Two-tone doorbell chime: E5 -> C5
  scheduleTone(ctx, 659.25, now + 0.02, 0.65, 0.24);
  scheduleTone(ctx, 523.25, now + 0.3, 0.95, 0.26);
}

/**
 * Unlocks/resumes the AudioContext inside a user gesture and plays a confirmation chime.
 */
export async function enableDoorbellSound(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    playDoorbellChime();
    return ctx.state === 'running';
  } catch {
    return false;
  }
}
