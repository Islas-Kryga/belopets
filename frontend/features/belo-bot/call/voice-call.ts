import { api } from '@/core/api'
import { USE_MOCK } from '@/core/config'

export type CallStatus = 'conectando' | 'escuchando' | 'pensando' | 'hablando' | 'listo'
/** live: WebSocket with silence detection · ptt: hold to talk (recorded) · text: typed. Each one falls back to the next. */
export type CallMode = 'live' | 'ptt' | 'text'

export interface CallView {
  status: CallStatus
  mode: CallMode
  /** What the person said (live subtitles: replaced, never appended). */
  caption: string
  /** Pupi's last answer. */
  reply: string
  notice: string
  /** Earlier exchanges of this call, oldest first (the current one is caption + reply). */
  history: { you: string; pupi: string }[]
}

/** PCM16 LE mono 16 kHz in 100 ms frames (1600 samples = 3200 bytes) + the frame's volume for the VAD. */
const WORKLET = `
class Pcm16 extends AudioWorkletProcessor {
  constructor() { super(); this.ratio = sampleRate / 16000; this.pos = 0; this.acc = 0; this.cnt = 0; this.reset() }
  reset() { this.buf = new Int16Array(1600); this.n = 0; this.sum = 0 }
  process(inputs) {
    const ch = inputs[0][0]
    if (!ch) return true
    for (let i = 0; i < ch.length; i++) {
      this.acc += ch[i]; this.cnt++; this.pos++
      if (this.pos < this.ratio) continue
      this.pos -= this.ratio
      const v = Math.max(-1, Math.min(1, this.acc / this.cnt)); this.acc = 0; this.cnt = 0
      this.buf[this.n++] = v < 0 ? v * 0x8000 : v * 0x7fff; this.sum += v * v
      if (this.n === 1600) { this.port.postMessage({ pcm: this.buf.buffer, rms: Math.sqrt(this.sum / 1600) }, [this.buf.buffer]); this.reset() }
    }
    return true
  }
}
registerProcessor('pcm16', Pcm16)`

// ponytail: fixed volume thresholds, no adaptive VAD; tune here if the room is noisy.
const SPEECH_RMS = 0.015
const BARGE_IN_RMS = 0.06 // higher: the bot's own voice must not cut itself
const SILENCE_FRAMES = 8 // 8 × 100 ms = end of turn

/**
 * One call with Belo Bot. The voice only talks: it never approves. If Buildsol fails at any
 * point the call keeps going (live → hold to talk → text), so the demo never breaks on voice.
 */
export class VoiceCall {
  private view: CallView = { status: 'conectando', mode: 'live', caption: '', reply: '', notice: '', history: [] }
  /** What the person said in the exchange now on screen. */
  private said = ''
  private readonly sessionId = crypto.randomUUID()
  private stream?: MediaStream
  private ctx?: AudioContext
  private ws?: WebSocket
  private streaming = false
  private heard = false
  private quiet = 0
  private loud = 0
  private audio?: HTMLAudioElement
  private speaking?: AbortController
  private recorder?: MediaRecorder
  private ended = false

  constructor(
    private readonly onChange: (view: CallView) => void,
    /** Local answer (in-browser Belo Bot) when the backend can't answer. */
    private readonly fallback: (text: string) => string,
  ) {}

  private set(patch: Partial<CallView>) {
    if (this.ended) return
    this.view = { ...this.view, ...patch }
    this.onChange(this.view)
  }

  async start() {
    if (USE_MOCK) return this.set({ mode: 'text', status: 'listo', notice: 'Modo demo sin backend: escríbeme y te respondo por texto.' })
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (e) {
      const denied = e instanceof DOMException && e.name === 'NotAllowedError'
      return this.set({
        mode: 'text',
        status: 'listo',
        notice: denied
          ? 'No tengo permiso para usar tu micrófono. Actívalo desde el candado de la barra de direcciones, o escríbeme abajo.'
          : 'No encontré un micrófono. Escríbeme abajo.',
      })
    }
    if (this.ended) return this.stopMic()
    try {
      this.ctx = new AudioContext()
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))
      await this.ctx.audioWorklet.addModule(url)
      URL.revokeObjectURL(url)
      const node = new AudioWorkletNode(this.ctx, 'pcm16')
      node.port.onmessage = (e) => this.onFrame(e.data)
      const mute = this.ctx.createGain()
      mute.gain.value = 0
      this.ctx.createMediaStreamSource(this.stream).connect(node).connect(mute).connect(this.ctx.destination)
    } catch {
      this.view.mode = 'ptt' // no AudioWorklet: hold to talk still works with MediaRecorder
    }
    this.listen()
  }

  private async listen() {
    if (this.ended) return
    this.heard = false
    this.quiet = 0
    if (this.view.mode !== 'live') return this.set({ status: 'listo' })
    this.set({ status: 'escuchando', caption: '' })
    let ready = false
    try {
      const session = await api.voiceSession()
      if (this.ended || this.view.status !== 'escuchando') return
      const ws = new WebSocket(session.url)
      ws.binaryType = 'arraybuffer'
      this.ws = ws
      ws.onopen = () => ws.send(JSON.stringify({ type: 'start', token: session.token }))
      ws.onmessage = (e) => {
        if (this.ws !== ws) return
        const ev = JSON.parse(String(e.data))
        if (ev.type === 'ready') {
          ready = true
          this.streaming = true
        } else if (ev.type === 'transcript') this.set({ caption: ev.text ?? '' })
        else if (ev.type === 'completed') {
          this.closeWs()
          this.handle(ev.text ?? '')
        } else if (ev.type === 'error') {
          this.closeWs()
          if (ev.error?.code === 'no_speech') this.handle('')
          else this.liveFailed()
        }
      }
      ws.onerror = ws.onclose = () => {
        if (this.ws !== ws) return
        this.closeWs()
        if (ready) this.listen() // session ran out (max_seconds): open another one
        else this.liveFailed()
      }
    } catch {
      this.liveFailed()
    }
  }

  private liveFailed() {
    this.closeWs()
    this.set({ mode: 'ptt', status: 'listo', notice: 'La voz en vivo no respondió. Mantén presionado el botón para hablar.' })
  }

  private onFrame({ pcm, rms }: { pcm: ArrayBuffer; rms: number }) {
    if (this.view.status === 'hablando') {
      // Barge-in: the person talks over Belo Bot → cut its audio and listen.
      this.loud = rms > BARGE_IN_RMS ? this.loud + 1 : 0
      if (this.loud >= 2) {
        this.cutSpeech()
        this.listen()
      }
      return
    }
    if (this.view.status !== 'escuchando' || !this.streaming || this.ws?.readyState !== WebSocket.OPEN) return
    this.ws.send(pcm)
    if (rms > SPEECH_RMS) {
      this.heard = true
      this.quiet = 0
    } else if (this.heard && ++this.quiet >= SILENCE_FRAMES) {
      this.ws.send('{"type":"stop"}')
      this.streaming = false
      this.set({ status: 'pensando' })
    }
  }

  /** The exchange on screen goes up to the history (last 3) before a new one starts. */
  private turnPage(you: string) {
    const history = this.view.reply ? [...this.view.history, { you: this.said, pupi: this.view.reply }].slice(-3) : this.view.history
    this.said = you
    return { history, reply: '' }
  }

  private async handle(text: string) {
    this.set({ status: 'pensando', caption: text, ...this.turnPage(text) })
    let reply: string
    try {
      reply = (await api.voiceTurn({ text, sessionId: this.sessionId })).replyText
    } catch {
      reply = this.fallback(text)
    }
    this.set({ reply })
    await this.speak(reply)
  }

  /** The person tapped Aprobar on screen: Belo Bot confirms out loud with the balance afterwards. */
  async confirmApproval(proposalId: string) {
    if (this.ended || USE_MOCK) return
    this.cutSpeech()
    this.closeWs()
    this.set({ status: 'pensando', caption: 'Toqué Aprobar', ...this.turnPage('Toqué Aprobar') })
    try {
      const { replyText } = await api.voiceTurn({ text: '', approvedProposalId: proposalId, sessionId: this.sessionId })
      this.set({ reply: replyText })
      await this.speak(replyText)
    } catch {
      this.listen()
    }
  }

  private async speak(text: string) {
    this.closeWs()
    if (this.ended) return
    if (USE_MOCK) return this.set({ status: 'listo' }) // no voice without backend; typed turns still get Belo Bot's voice
    const ctrl = new AbortController()
    this.speaking = ctrl
    this.set({ status: 'hablando' })
    try {
      await this.play(await api.voiceSpeak(text, ctrl.signal), ctrl.signal)
    } catch {
      if (ctrl.signal.aborted) return
      this.set({ notice: 'No pude generar la voz; te dejo la respuesta escrita.' })
    }
    if (this.speaking !== ctrl) return
    this.speaking = undefined
    this.listen()
  }

  /** Plays audio/mpeg as it arrives (MediaSource); without MediaSource, once it is complete. */
  private async play(res: Response, signal: AbortSignal) {
    const audio = new Audio()
    this.audio = audio
    let finish!: () => void
    const done = new Promise<void>((r) => (finish = r))
    audio.onended = audio.onerror = () => finish()
    signal.addEventListener('abort', () => finish())
    const start = () => audio.play().catch(() => finish())

    if (res.body && typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported('audio/mpeg')) {
      const ms = new MediaSource()
      audio.src = URL.createObjectURL(ms)
      await new Promise((r) => ms.addEventListener('sourceopen', r, { once: true }))
      const sb = ms.addSourceBuffer('audio/mpeg')
      const reader = res.body.getReader()
      for (let first = true; ; first = false) {
        const { done: end, value } = await reader.read()
        if (end) break
        sb.appendBuffer(value)
        await new Promise((r) => sb.addEventListener('updateend', r, { once: true }))
        if (first) start()
      }
      if (ms.readyState === 'open') ms.endOfStream()
    } else {
      audio.src = URL.createObjectURL(await res.blob())
      start()
    }
    await done
    URL.revokeObjectURL(audio.src)
  }

  private cutSpeech() {
    this.speaking?.abort()
    this.speaking = undefined
    this.audio?.pause()
    this.audio = undefined
    this.loud = 0
  }

  private closeWs() {
    const ws = this.ws
    this.ws = undefined
    this.streaming = false
    try {
      ws?.close()
    } catch {}
  }

  // Hold to talk (Plan B): record WebM, send it whole to /voice/transcribe.
  pressStart() {
    if (!this.stream || this.view.mode !== 'ptt' || this.recorder) return
    this.cutSpeech()
    const chunks: Blob[] = []
    const rec = new MediaRecorder(this.stream)
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = async () => {
      this.recorder = undefined
      if (this.ended) return
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
      if (blob.size < 1000) return this.handle('')
      this.set({ status: 'pensando' })
      try {
        const { text } = await api.voiceTranscribe(blob, crypto.randomUUID())
        await this.handle(text)
      } catch {
        this.set({ mode: 'text', status: 'listo', notice: 'No pude escucharte. Sigamos por texto.' })
      }
    }
    this.recorder = rec
    rec.start()
    this.set({ status: 'escuchando', caption: '' })
  }

  pressEnd() {
    if (this.recorder?.state === 'recording') this.recorder.stop()
  }

  typeText(text: string) {
    if (!text.trim()) return
    this.cutSpeech()
    this.closeWs()
    this.handle(text.trim())
  }

  hangUp() {
    this.cutSpeech()
    this.closeWs()
    if (this.recorder?.state === 'recording') this.recorder.stop()
    this.ended = true
    this.stopMic()
  }

  private stopMic() {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.ctx?.close().catch(() => {})
  }
}
