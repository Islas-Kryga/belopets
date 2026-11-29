import { api } from '@/core/api'
import { USE_MOCK } from '@/core/config'

export type CallStatus = 'conectando' | 'escuchando' | 'pensando' | 'hablando' | 'listo'
/** live: WebSocket with silence detection · ptt: tap to talk (recorded) · text: typed. */
export type CallMode = 'live' | 'ptt' | 'text'

export interface CallView {
  status: CallStatus
  mode: CallMode
  /** What the person said (live subtitles: replaced, never appended). */
  caption: string
  /** Pulpi's last answer. */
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
const BARGE_IN_RMS = 0.08 // higher: the bot's own voice must not cut itself
const SILENCE_FRAMES = 12 // 12 × 100 ms of quiet = end of turn (short pauses mid-sentence don't cut you)
const MAX_LIVE_RETRIES = 2
/** Empty listens in a row before the call waits for a tap instead of reopening the mic. */
const MAX_IDLE_LISTENS = 2

/**
 * Phones only let a page play sound or run an AudioContext if it started inside a tap.
 * The call opens from a tap, so `primeCallAudio()` runs there and these two stay unlocked
 * for every later reply. One per page, never closed.
 */
let shared: { ctx: AudioContext; player: HTMLAudioElement; worklet?: Promise<void> } | null = null
const audioShared = () => (shared ??= { ctx: new AudioContext(), player: new Audio() })

/** Call synchronously inside the tap that opens the call. */
export function primeCallAudio() {
  if (USE_MOCK || typeof window === 'undefined') return
  try {
    const { ctx, player } = audioShared()
    ctx.resume().catch(() => {})
    player.src = URL.createObjectURL(silentWav())
    player.play().catch(() => {})
  } catch {}
}

/** 0.1 s of silence: enough to unlock an <audio> element on iOS. */
function silentWav() {
  const n = 800
  const v = new DataView(new ArrayBuffer(44 + n))
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + n, true)
  str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true)
  v.setUint32(28, 8000, true)
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)
  str(36, 'data')
  v.setUint32(40, n, true)
  for (let i = 44; i < 44 + n; i++) v.setUint8(i, 128)
  return new Blob([v.buffer], { type: 'audio/wav' })
}

/**
 * One call with Pulpi. The voice only talks: it never approves. Live voice retries before
 * falling back to tap-to-talk; typing is always there but never replaces the call.
 * Only one turn is alive at a time: a newer turn silences and discards the older one.
 */
export class VoiceCall {
  private view: CallView = { status: 'conectando', mode: 'live', caption: '', reply: '', notice: '', history: [] }
  /** What the person said in the exchange now on screen. */
  private said = ''
  private readonly sessionId = crypto.randomUUID()
  private stream?: MediaStream
  private source?: MediaStreamAudioSourceNode
  private node?: AudioWorkletNode
  private ws?: WebSocket
  private streaming = false
  private heard = false
  private voiced = 0
  private quiet = 0
  private loud = 0
  private speaking?: AbortController
  private recorder?: MediaRecorder
  private ended = false
  /** Bumped by every new turn: replies of older turns are dropped. */
  private turn = 0
  /** Bumped by every listen: only the newest one may open a socket. */
  private listenId = 0
  private liveFails = 0
  private idle = 0
  /** Phone speakers leak Pulpi's voice into the mic: there, interrupting is a tap, not your voice. */
  private readonly bargeIn = typeof window !== 'undefined' && !window.matchMedia('(pointer: coarse)').matches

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
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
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
      const s = audioShared()
      await s.ctx.resume().catch(() => {})
      s.worklet ??= (async () => {
        const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))
        await s.ctx.audioWorklet.addModule(url)
        URL.revokeObjectURL(url)
      })()
      await s.worklet
      if (this.ended) return this.stopMic()
      this.node = new AudioWorkletNode(s.ctx, 'pcm16')
      this.node.port.onmessage = (e) => this.onFrame(e.data)
      const mute = s.ctx.createGain()
      mute.gain.value = 0
      this.source = s.ctx.createMediaStreamSource(this.stream)
      this.source.connect(this.node).connect(mute).connect(s.ctx.destination)
      if (s.ctx.state !== 'running') this.set({ notice: 'Toca la pantalla para activar el micrófono.' })
    } catch {
      this.view.mode = 'ptt' // no AudioWorklet: tap to talk still works with MediaRecorder
    }
    this.listen()
  }

  /** Any tap on the call screen: phones may need it to wake the audio up. */
  wake() {
    if (!shared || shared.ctx.state === 'running') return
    shared.ctx
      .resume()
      .then(() => this.view.notice.startsWith('Toca la pantalla') && this.set({ notice: '' }))
      .catch(() => {})
  }

  /** Tap on Pulpi: interrupt it, finish your turn, or start talking again. */
  tapPupi() {
    this.wake()
    const { status, mode } = this.view
    if (status === 'hablando') return this.interrupt()
    if (status === 'escuchando' && this.heard) return this.endTurn()
    if (status === 'listo' && mode === 'live') {
      this.idle = 0
      this.listen()
    }
  }

  private interrupt() {
    this.turn++
    this.cutSpeech()
    this.idle = 0
    this.listen()
  }

  private async listen() {
    if (this.ended) return
    const id = ++this.listenId
    this.closeWs()
    this.heard = false
    this.voiced = 0
    this.quiet = 0
    if (this.view.mode !== 'live') return this.set({ status: 'listo' })
    this.set({ status: 'escuchando', caption: '' })
    let ready = false
    try {
      const session = await api.voiceSession()
      if (this.ended || id !== this.listenId || this.view.status !== 'escuchando') return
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
          this.liveFails = 0
          if (this.view.notice.startsWith('Reconectando')) this.set({ notice: '' })
        } else if (ev.type === 'transcript') this.set({ caption: ev.text ?? '' })
        else if (ev.type === 'completed') {
          this.closeWs()
          this.heardSomething(String(ev.text ?? '').trim())
        } else if (ev.type === 'error') {
          this.closeWs()
          if (ev.error?.code === 'no_speech') this.heardSomething('')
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
      if (id === this.listenId) this.liveFailed()
    }
  }

  /** A finished listen. Silence is not a question: Pulpi doesn't answer it, it keeps listening. */
  private heardSomething(text: string) {
    if (text) {
      this.idle = 0
      return this.handle(text)
    }
    const spoke = this.heard
    if (!spoke && ++this.idle >= MAX_IDLE_LISTENS) return this.set({ status: 'listo', caption: '', notice: 'Sigo aquí. Toca a Pulpi cuando quieras hablar.' })
    if (spoke) this.set({ notice: 'No alcancé a entenderte. ¿Me lo repites?' })
    this.listen()
  }

  private liveFailed() {
    this.closeWs()
    if (this.ended) return
    if (++this.liveFails <= MAX_LIVE_RETRIES) {
      this.set({ status: 'conectando', notice: 'Reconectando la voz…' })
      setTimeout(() => this.listen(), 700 * this.liveFails)
      return
    }
    this.set({ mode: 'ptt', status: 'listo', notice: 'La voz en vivo no está respondiendo. Toca el botón para hablar y tócalo de nuevo para enviar.' })
  }

  private endTurn() {
    if (!this.streaming || this.ws?.readyState !== WebSocket.OPEN) return
    this.ws.send('{"type":"stop"}')
    this.streaming = false
    this.set({ status: 'pensando' })
  }

  private onFrame({ pcm, rms }: { pcm: ArrayBuffer; rms: number }) {
    if (this.view.status === 'hablando') {
      // Barge-in (desktop only): the person talks over Pulpi → cut its audio and listen.
      if (!this.bargeIn) return
      this.loud = rms > BARGE_IN_RMS ? this.loud + 1 : 0
      if (this.loud >= 3) this.interrupt()
      return
    }
    if (this.view.status !== 'escuchando' || !this.streaming || this.ws?.readyState !== WebSocket.OPEN) return
    this.ws.send(pcm)
    if (rms > SPEECH_RMS) {
      this.quiet = 0
      if (++this.voiced >= 2) this.heard = true // a single click or bump is not speech
    } else if (this.heard && ++this.quiet >= SILENCE_FRAMES) this.endTurn()
  }

  /** The exchange on screen goes up to the history (last 6) before a new one starts. */
  private turnPage(you: string) {
    const history = this.view.reply ? [...this.view.history, { you: this.said, pupi: this.view.reply }].slice(-6) : this.view.history
    this.said = you
    return { history, reply: '' }
  }

  /** What Pulpi needs to follow the thread, even if the server forgot it. */
  private thread() {
    return this.view.history.filter((h) => h.pupi).map((h) => ({ persona: h.you, pupi: h.pupi }))
  }

  private async handle(text: string) {
    const turn = ++this.turn
    this.cutSpeech()
    this.closeWs()
    this.set({ status: 'pensando', caption: text, notice: '', ...this.turnPage(text) })
    let reply: string
    try {
      reply = (await api.voiceTurn({ text, sessionId: this.sessionId, history: this.thread() })).replyText
    } catch {
      reply = this.fallback(text)
    }
    if (turn !== this.turn || this.ended) return // a newer turn already took over
    this.set({ reply })
    await this.speak(reply, turn)
  }

  /** The person tapped Aprobar on screen: Pulpi confirms out loud with the balance afterwards. */
  async confirmApproval(proposalId: string) {
    if (this.ended || USE_MOCK) return
    const turn = ++this.turn
    this.cutSpeech()
    this.closeWs()
    this.set({ status: 'pensando', caption: 'Toqué Aprobar', ...this.turnPage('Toqué Aprobar') })
    try {
      const { replyText } = await api.voiceTurn({ text: '', approvedProposalId: proposalId, sessionId: this.sessionId })
      if (turn !== this.turn) return
      this.set({ reply: replyText })
      await this.speak(replyText, turn)
    } catch {
      if (turn === this.turn) this.listen()
    }
  }

  private async speak(text: string, turn: number) {
    this.cutSpeech()
    if (this.ended) return
    if (USE_MOCK) return this.set({ status: 'listo' }) // no voice without backend
    const ctrl = new AbortController()
    this.speaking = ctrl
    this.set({ status: 'hablando' })
    try {
      await this.play(await api.voiceSpeak(text, ctrl.signal), ctrl.signal)
    } catch {
      if (ctrl.signal.aborted) return
      this.set({ notice: 'No pude generar la voz; te dejo la respuesta escrita.' })
    }
    if (this.speaking !== ctrl || turn !== this.turn) return
    this.speaking = undefined
    // Let the speaker's tail die out so the mic doesn't hear Pulpi's last word as yours.
    await new Promise((r) => setTimeout(r, 350))
    if (turn === this.turn && !this.ended) this.listen()
  }

  /** Plays audio/mpeg on the unlocked player, as it arrives (MediaSource) or once complete. */
  private async play(res: Response, signal: AbortSignal) {
    const audio = audioShared().player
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
      for (let first = true; !signal.aborted; first = false) {
        const { done: end, value } = await reader.read()
        if (end) break
        sb.appendBuffer(value)
        await new Promise((r) => sb.addEventListener('updateend', r, { once: true }))
        if (first) start()
      }
      if (ms.readyState === 'open' && !signal.aborted) ms.endOfStream()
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
    shared?.player.pause()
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

  // Tap to talk (Plan B): record, send it whole to /voice/transcribe.
  pressStart() {
    if (!this.stream || this.view.mode !== 'ptt' || this.recorder) return
    this.wake()
    this.turn++
    this.cutSpeech()
    const chunks: Blob[] = []
    const rec = new MediaRecorder(this.stream)
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = async () => {
      this.recorder = undefined
      if (this.ended) return
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
      if (blob.size < 1000) return this.set({ status: 'listo', notice: 'Toca para hablar y toca de nuevo al terminar.' })
      this.set({ status: 'pensando' })
      try {
        const { text } = await api.voiceTranscribe(blob, crypto.randomUUID())
        if (text.trim()) await this.handle(text.trim())
        else this.set({ status: 'listo', notice: 'No alcancé a entenderte. Inténtalo otra vez.' })
      } catch {
        this.set({ status: 'listo', notice: 'No pude escucharte esta vez. Inténtalo de nuevo o escríbeme.' })
      }
    }
    this.recorder = rec
    rec.start()
    this.set({ status: 'escuchando', caption: '', notice: '' })
  }

  pressEnd() {
    if (this.recorder?.state === 'recording') this.recorder.stop()
  }

  typeText(text: string) {
    if (!text.trim()) return
    this.handle(text.trim())
  }

  hangUp() {
    this.turn++
    this.cutSpeech()
    this.closeWs()
    if (this.recorder?.state === 'recording') this.recorder.stop()
    this.ended = true
    this.stopMic()
  }

  private stopMic() {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.source?.disconnect()
    this.node?.disconnect()
  }
}
