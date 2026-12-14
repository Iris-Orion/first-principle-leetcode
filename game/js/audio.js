export function createAudio() {
  let ctx = null;
  let muted = false;
  const ensure = () => {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  };
  const tone = (freq, dur, type, gain) => {
    if (muted) return;
    const ac = ensure();
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  };
  return {
    setMuted(value) {
      muted = value;
    },
    knock() {
      tone(180, 0.08, "triangle", 0.03);
    },
    blot() {
      tone(90, 0.16, "sine", 0.04);
    },
    seal() {
      tone(140, 0.22, "triangle", 0.05);
      setTimeout(() => tone(220, 0.18, "sine", 0.03), 90);
    },
    lamp() {
      tone(520, 0.12, "sine", 0.02);
    },
  };
}
