/** Local, continuous soundscape. All game sound effects share the same mute bus. */
export type SoundMood = 'archive' | 'intro' | 'explore' | 'choice' | 'death' | 'ending';
export class Soundscape {
  readonly context: AudioContext;
  private master: GainNode;
  private ambience: GainNode;
  private wind: GainNode;
  private windFilter: BiquadFilterNode;
  private drone: GainNode;
  private shimmer: GainNode;
  private hum: GainNode;
  private mood: SoundMood = 'archive';
  private scene = 0;
  private muted = true;
  private ducked = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private noise: AudioBuffer;
  private sources: (OscillatorNode | AudioBufferSourceNode)[] = [];
  private buffers = new Map<string, AudioBuffer>();

  constructor() {
    this.context = new AudioContext();
    const a = this.context;
    this.master = a.createGain();
    this.master.gain.value = 0;
    const limiter = a.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 12;
    limiter.ratio.value = 5;
    limiter.attack.value = .012;
    limiter.release.value = .4;
    this.master.connect(limiter).connect(a.destination);
    this.ambience = a.createGain();
    this.ambience.connect(this.master);
    this.drone = a.createGain();
    this.wind = a.createGain();
    this.shimmer = a.createGain();
    this.hum = a.createGain();
    for (const bed of [this.drone, this.wind, this.shimmer, this.hum]) {
      bed.gain.value = 0;
      bed.connect(this.ambience);
    }
    // An unresolved low fifth, slow beating and harmonics audible on phone speakers.
    this.tone(46.25, .67, this.drone);
    this.tone(46.43, .18, this.drone);
    this.tone(92.5, .22, this.drone);
    this.tone(138.59, .085, this.drone);
    this.tone(55, .09, this.drone);
    for (const hz of [184.997, 195.998, 277.18]) this.tone(hz, .23, this.shimmer);
    this.tone(100, .65, this.hum);
    this.tone(200.3, .13, this.hum);

    this.noise = a.createBuffer(1, a.sampleRate * 12, a.sampleRate);
    const data = this.noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = (brown + (Math.random() * 2 - 1) * .025) / 1.025;
      const edge = Math.min(1, i / 1200, (data.length - i - 1) / 1200);
      data[i] = brown * 3.8 * edge;
    }
    const air = a.createBufferSource();
    air.buffer = this.noise;
    air.loop = true;
    this.windFilter = a.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 360;
    this.windFilter.Q.value = .45;
    air.connect(this.windFilter).connect(this.wind);
    air.start();
    this.sources.push(air);
    const drift = a.createOscillator();
    const depth = a.createGain();
    drift.frequency.value = .047;
    depth.gain.value = 130;
    drift.connect(depth).connect(this.windFilter.frequency);
    drift.start();
    this.sources.push(drift);
    this.setMood('archive');
    this.scheduleDetail();
  }

  private tone(frequency: number, volume: number, bus: AudioNode) {
    const o = this.context.createOscillator();
    const gain = this.context.createGain();
    o.type = 'sine';
    o.frequency.value = frequency;
    gain.gain.value = volume;
    o.connect(gain).connect(bus);
    o.start();
    this.sources.push(o);
  }

  async speak(url: string, signal: AbortSignal, progress: (fraction: number) => void) {
    let buffer = this.buffers.get(url);
    if (!buffer) {
      const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
      if (!response.ok) throw new Error('Voice file unavailable');
      buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      if (signal.aborted) return;
      this.buffers.set(url, buffer);
      if (this.buffers.size > 24) this.buffers.delete(this.buffers.keys().next().value!);
    }
    if (signal.aborted) return;
    await new Promise<void>((resolve) => {
      const source = this.context.createBufferSource();
      const warmth = this.context.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 4700;
      source.buffer = buffer!;
      source.connect(warmth).connect(this.master);
      const started = this.context.currentTime;
      const timer = setInterval(() => progress(Math.min(1, (this.context.currentTime - started) / buffer!.duration)), 150);
      const finish = () => {
        clearInterval(timer);
        signal.removeEventListener('abort', abort);
        source.disconnect();
        warmth.disconnect();
        resolve();
      };
      const abort = () => { try { source.stop(); } catch {} finish(); };
      signal.addEventListener('abort', abort, { once: true });
      source.onended = finish;
      source.start();
    });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!muted) void this.context.resume().catch(() => {});
    this.master.gain.setTargetAtTime(muted ? 0 : .85, this.context.currentTime, .18);
  }

  setDucked(ducked: boolean) {
    this.ducked = ducked;
    this.ambience.gain.setTargetAtTime(ducked ? .22 : 1, this.context.currentTime, .7);
  }

  setMood(mood: SoundMood, scene = 0) {
    this.mood = mood;
    this.scene = scene;
    const t = this.context.currentTime;
    const pressure = {archive:.65,intro:.72,explore:.8,choice:1,death:1.08,ending:.43}[mood];
    this.drone.gain.setTargetAtTime(.13 * pressure, t, 2.2);
    this.wind.gain.setTargetAtTime((scene === 2 ? .12 : .075) * pressure, t, 2.8);
    this.shimmer.gain.setTargetAtTime((scene === 4 ? .028 : .012) * pressure, t, 2.5);
    this.hum.gain.setTargetAtTime((scene === 1 || scene === 3 ? .013 : .004) * pressure, t, 2.2);
    this.windFilter.frequency.setTargetAtTime([360,480,240,620,300,180][Math.min(5,scene)],t,3);
  }

  private scheduleDetail() {
    this.timer = setTimeout(() => {
      if (!this.muted && !this.ducked && !document.hidden && this.context.state === 'running' && this.mood !== 'ending') {
        // Soft distant knocks / shoe scuffs, sparse and always below narration.
        const t = this.context.currentTime;
        for (let i = 0; i < 2; i++) this.strike(112 + this.scene * 13, .035, t + i * .52, .35, (Math.random()-.5)*1.3);
      }
      this.scheduleDetail();
    }, 18000 + Math.random() * 17000);
  }

  private strike(frequency: number, volume: number, start: number, duration: number, pan = 0) {
    const a = this.context;
    const oscillator = a.createOscillator();
    const envelope = a.createGain();
    const position = a.createStereoPanner();
    position.pan.value = pan;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20,frequency * .55), start + duration);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + .018);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(envelope).connect(position).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + .02);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); position.disconnect(); };
  }

  play(kind: 'heart' | 'death' | 'safe') {
    if (this.muted || this.context.state === 'closed') return;
    void this.context.resume().catch(() => {});
    const t = this.context.currentTime;
    if (kind === 'heart') {
      this.strike(76,.16,t,.22);
      this.strike(61,.11,t+.27,.28);
    } else if (kind === 'death') {
      this.strike(84,.15,t,2.5);
      this.strike(117,.035,t+.2,2.8,-.4);
    } else this.strike(164.8,.04,t,.7);
  }

  suspend() { void this.context.suspend().catch(() => {}); }
  resume() { if (!this.muted) void this.context.resume().catch(() => {}); }
  close() {
    clearTimeout(this.timer);
    for (const source of this.sources) { try { source.stop(); } catch {} }
    void this.context.close().catch(() => {});
  }
}
