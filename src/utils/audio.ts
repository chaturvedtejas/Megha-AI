/**
 * Audio Engine for Megha AI Assistant
 * - Captures mic audio at 16kHz 16-bit PCM for Gemini Live API input
 * - Plays back 24kHz 16-bit PCM model audio output with gapless scheduling
 * - Provides audio volume analysis (0.0 to 1.0) for visualizer
 * - Instant interruption handling to cancel current playback
 */

export class AudioEngine {
  private inputAudioCtx: AudioContext | null = null;
  private outputAudioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;

  private nextStartTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  
  private onAudioDataCallback: ((base64Pcm: string) => void) | null = null;
  private onVolumeCallback: ((inputVol: number, outputVol: number) => void) | null = null;

  private isRecording: boolean = false;
  private isMuted: boolean = false;

  private currentOutputVolume: number = 0;
  private currentInputVolume: number = 0;
  private volumeAnimFrame: number | null = null;

  constructor() {
    this.startVolumeMonitoring();
  }

  public setOnAudioData(callback: (base64Pcm: string) => void) {
    this.onAudioDataCallback = callback;
  }

  public setOnVolume(callback: (inputVol: number, outputVol: number) => void) {
    this.onVolumeCallback = callback;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  /**
   * Start microphone recording
   */
  public async startRecording(): Promise<boolean> {
    try {
      if (this.isRecording) return true;

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: { ideal: 16000 },
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Initialize 16kHz input context for microphone
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.inputAudioCtx = new AudioCtx({ sampleRate: 16000 });
      if (this.inputAudioCtx.state === 'suspended') {
        await this.inputAudioCtx.resume();
      }

      this.micSource = this.inputAudioCtx.createMediaStreamSource(this.mediaStream);
      
      // Buffer size 4096 gives ~256ms chunk at 16kHz
      this.scriptProcessor = this.inputAudioCtx.createScriptProcessor(4096, 1, 1);

      this.micSource.connect(this.scriptProcessor);
      this.scriptProcessor.connect(this.inputAudioCtx.destination);

      this.scriptProcessor.onaudioprocess = (event: AudioProcessingEvent) => {
        if (!this.isRecording || this.isMuted) {
          this.currentInputVolume = 0;
          return;
        }

        const inputBuffer = event.inputBuffer;
        const channelData = inputBuffer.getChannelData(0);

        // Calculate RMS input volume
        let sum = 0;
        for (let i = 0; i < channelData.length; i++) {
          sum += channelData[i] * channelData[i];
        }
        const rms = Math.sqrt(sum / channelData.length);
        this.currentInputVolume = Math.min(1, rms * 5);

        // Convert Float32Array to 16-bit PCM Int16 ArrayBuffer
        const pcm16Buffer = this.floatTo16BitPCM(channelData);
        const base64 = this.arrayBufferToBase64(pcm16Buffer);

        if (this.onAudioDataCallback && base64) {
          this.onAudioDataCallback(base64);
        }
      };

      this.isRecording = true;
      return true;
    } catch (err) {
      console.error('[AudioEngine] Error starting mic recording:', err);
      return false;
    }
  }

  /**
   * Stop microphone recording
   */
  public stopRecording() {
    this.isRecording = false;
    this.currentInputVolume = 0;

    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor.onaudioprocess = null;
      this.scriptProcessor = null;
    }

    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.inputAudioCtx) {
      this.inputAudioCtx.close();
      this.inputAudioCtx = null;
    }
  }

  /**
   * Ensure 24kHz output audio context is ready
   */
  private async ensureOutputContext(): Promise<AudioContext> {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!this.outputAudioCtx || this.outputAudioCtx.state === 'closed') {
      this.outputAudioCtx = new AudioCtx({ sampleRate: 24000 });
      this.nextStartTime = 0;
    }

    if (this.outputAudioCtx.state === 'suspended') {
      await this.outputAudioCtx.resume();
    }

    return this.outputAudioCtx;
  }

  /**
   * Play base64 encoded 24kHz PCM 16-bit audio chunk from Gemini Live
   */
  public async playAudioChunk(base64Pcm: string): Promise<void> {
    try {
      const ctx = await this.ensureOutputContext();
      const pcmData = this.base64ToArrayBuffer(base64Pcm);
      const int16Array = new Int16Array(pcmData);

      if (int16Array.length === 0) return;

      // Convert Int16 [-32768, 32767] to Float32 [-1.0, 1.0]
      const float32Samples = new Float32Array(int16Array.length);
      let sum = 0;
      for (let i = 0; i < int16Array.length; i++) {
        const sample = int16Array[i] / 32768.0;
        float32Samples[i] = sample;
        sum += sample * sample;
      }

      // Estimate output volume
      const rms = Math.sqrt(sum / int16Array.length);
      this.currentOutputVolume = Math.min(1, rms * 4);

      // Create AudioBuffer at 24000 Hz
      const audioBuffer = ctx.createBuffer(1, float32Samples.length, 24000);
      audioBuffer.getChannelData(0).set(float32Samples);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const currentTime = ctx.currentTime;
      if (this.nextStartTime < currentTime) {
        this.nextStartTime = currentTime;
      }

      source.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;

      this.activeSources.push(source);

      source.onended = () => {
        const index = this.activeSources.indexOf(source);
        if (index > -1) {
          this.activeSources.splice(index, 1);
        }
        if (this.activeSources.length === 0) {
          this.currentOutputVolume = 0;
        }
      };
    } catch (err) {
      console.error('[AudioEngine] Error playing audio chunk:', err);
    }
  }

  /**
   * Stop current playback immediately on user interruption
   */
  public interruptPlayback() {
    this.activeSources.forEach((source) => {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {
        // Source might already have finished
      }
    });
    this.activeSources = [];
    this.nextStartTime = 0;
    this.currentOutputVolume = 0;
  }

  /**
   * Monitor input and output volumes for visualizer
   */
  private startVolumeMonitoring() {
    const tick = () => {
      if (this.onVolumeCallback) {
        this.onVolumeCallback(this.currentInputVolume, this.currentOutputVolume);
      }
      // Decay volume smoothly
      this.currentOutputVolume *= 0.85;
      if (this.currentOutputVolume < 0.01) this.currentOutputVolume = 0;

      this.volumeAnimFrame = requestAnimationFrame(tick);
    };
    tick();
  }

  public dispose() {
    this.stopRecording();
    this.interruptPlayback();
    if (this.volumeAnimFrame) {
      cancelAnimationFrame(this.volumeAnimFrame);
    }
    if (this.outputAudioCtx) {
      this.outputAudioCtx.close();
      this.outputAudioCtx = null;
    }
  }

  // --- Helper Conversion Methods ---

  private floatTo16BitPCM(float32Array: Float32Array): ArrayBuffer {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    let offset = 0;
    for (let i = 0; i < float32Array.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true); // little-endian
    }
    return buffer;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
