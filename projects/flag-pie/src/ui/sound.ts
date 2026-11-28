export type Cue = "correct" | "wrong" | "reveal";

const NOTES: Record<Cue, { type: OscillatorType; tones: number[] }> = {
  correct: { type: "sine", tones: [660, 990] },
  wrong: { type: "square", tones: [180, 140] },
  reveal: { type: "triangle", tones: [440, 550] },
};

let context: AudioContext | undefined;

/** Browsers only allow audio after a user gesture, so call this from one. */
export function unlockAudio(): void {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    // No audio on this device.
  }
}

export function play(cue: Cue): void {
  if (!context || context.state !== "running") return;
  const { type, tones } = NOTES[cue];
  tones.forEach((frequency, i) => {
    const start = context!.currentTime + i * 0.11;
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(type === "square" ? 0.05 : 0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    oscillator.connect(gain).connect(context!.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
  });
}
