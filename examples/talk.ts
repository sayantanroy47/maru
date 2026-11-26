/**
 * Talking with the avatar: one way to supply the two things
 * `createConversation` asks for. Copy this file and change what does not fit.
 *
 *   import { createConversation } from 'maru-buddy/core';
 *   import { answerFromEndpoint, listenWithSpeechRecognition } from './talk';
 *
 *   const talk = createConversation(avatar, {
 *     listen: listenWithSpeechRecognition({ lang: 'en-GB' }),
 *     answer: answerFromEndpoint('/api/ask'),
 *     onError: (error, during) => console.warn(`talk failed while ${during}`, error),
 *   });
 *
 *   <Maru engine={avatar} conversation={talk} />     // adds "Talk" to its menu
 *   button.onclick = () => talk.toggle();            // or a button of your own
 *
 * Both halves are ordinary async functions, so either can be replaced on its
 * own: a recogniser running locally in a worker in place of the browser's, a
 * model in the same process in place of an endpoint.
 */
import type { AnswerIO, ConversationOptions, ListenIO } from '../src/core/talk';

// ── speech to words: the browser's own recogniser ──────────────────────────

/** The parts of the browser's speech recognition this file uses. Not every browser has it. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionMaker = new () => Recognition;

/** Whether this browser can recognise speech by itself. Check it before offering a microphone button. */
export function speechRecognitionAvailable(): boolean {
  return recognitionMaker() !== null;
}

function recognitionMaker(): RecognitionMaker | null {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as { SpeechRecognition?: RecognitionMaker; webkitSpeechRecognition?: RecognitionMaker };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

/**
 * A `listen` function on the browser's speech recognition. It reports the
 * words as they are recognised, and the loudness of the voice if the page is
 * allowed the microphone a second time for that (`level: false` skips it).
 */
export function listenWithSpeechRecognition(options: { lang?: string; level?: boolean } = {}): NonNullable<ConversationOptions['listen']> {
  return ({ signal, finish, heard, level }: ListenIO) =>
    new Promise<string>((resolve, reject) => {
      const Maker = recognitionMaker();
      if (!Maker) {
        reject(new Error('this browser has no speech recognition'));
        return;
      }
      const recognition = new Maker();
      recognition.lang = options.lang ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
      recognition.continuous = true;
      recognition.interimResults = true;

      let settled = '';
      let failure: Error | null = null;
      recognition.onresult = (event) => {
        let whole = '';
        let done = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const words = result?.[0]?.transcript ?? '';
          whole += words;
          if (result?.isFinal) done += words;
        }
        settled = done || whole;
        heard(whole);
      };
      recognition.onerror = (event) => {
        // Nobody spoke, or it was called off: neither is a failure.
        if (event.error !== 'no-speech' && event.error !== 'aborted') failure = new Error(`speech recognition: ${event.error}`);
      };

      const stopLevel = options.level === false ? null : watchLevel(level);
      const stop = (): void => recognition.stop();
      const abort = (): void => recognition.abort();
      finish.addEventListener('abort', stop, { once: true });
      signal.addEventListener('abort', abort, { once: true });
      recognition.onend = () => {
        finish.removeEventListener('abort', stop);
        signal.removeEventListener('abort', abort);
        stopLevel?.();
        if (failure) reject(failure);
        else resolve(settled);
      };
      try {
        recognition.start();
      } catch (error) {
        stopLevel?.();
        reject(error);
      }
    });
}

/**
 * Report how loud the microphone is, about thirty times a second. Returns the
 * way to stop. It asks for the microphone itself; if that is refused, or the
 * browser cannot measure sound, it simply reports nothing.
 */
function watchLevel(report: (level: number) => void): () => void {
  let stopped = false;
  let release: (() => void) | null = null;
  const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  const Context = typeof window !== 'undefined' ? window.AudioContext : undefined;
  if (!media || !Context) return () => undefined;
  media
    .getUserMedia({ audio: true })
    .then((stream) => {
      const context = new Context();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const timer = window.setInterval(() => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
        // The root mean square of speech sits well under 0.3: stretched, so an ordinary voice fills the range.
        report(Math.min(1, Math.sqrt(sum / samples.length) * 4));
      }, 33);
      release = () => {
        window.clearInterval(timer);
        for (const track of stream.getTracks()) track.stop();
        void context.close();
      };
      if (stopped) release();
    })
    .catch(() => undefined);
  return () => {
    stopped = true;
    release?.();
  };
}

// ── words to an answer: a model behind an endpoint of yours ────────────────

/**
 * An `answer` function that posts the question, with the exchanges before
 * it, to an endpoint of your own and shows the reply as it streams in. The
 * endpoint answers with plain text, sent in pieces or whole; put whatever
 * model you like behind it.
 *
 *   POST <url>   { "question": "…", "history": [{ "question": "…", "answer": "…" }] }
 *   200          text/plain, the answer
 */
export function answerFromEndpoint(url: string, init: { headers?: Record<string, string> } = {}): ConversationOptions['answer'] {
  return async (question: string, { signal, add, history }: AnswerIO) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...init.headers },
      body: JSON.stringify({ question, history }),
      signal,
    });
    if (!response.ok) throw new Error(`the endpoint answered ${response.status}`);
    const body = response.body;
    // No stream to read: take it whole.
    if (!body) return response.text();
    const reader = body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      add(decoder.decode(value, { stream: true }));
    }
    add(decoder.decode());
    return undefined;
  };
}
