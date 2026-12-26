/**
 * 한국어 면접관 음성 읽기(네이티브 Capacitor TTS 우선 -> Web Speech 폴백) & 답변 녹음기
 */

let activeAudioPlaylist = null;
let speechToken = 0;
const activeRecorders = new Set();

function getNativeTtsPlugin() {
  const tts = typeof globalThis !== 'undefined' ? globalThis.Capacitor?.Plugins?.TextToSpeech : null;
  return tts && typeof tts.speak === 'function' ? tts : null;
}

function isWebSpeechSupported() {
  return Boolean(typeof globalThis !== 'undefined' && globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance);
}

export function isSpeechSupported() {
  return Boolean(getNativeTtsPlugin() || isWebSpeechSupported());
}

export function stopSpeaking() {
  speechToken += 1;
  const nativeTts = getNativeTtsPlugin();
  if (nativeTts && typeof nativeTts.stop === 'function') {
    try { Promise.resolve(nativeTts.stop()).catch(() => {}); } catch { /* ignore */ }
  }
  if (isWebSpeechSupported()) {
    try { globalThis.speechSynthesis.cancel(); } catch { /* ignore */ }
  }
}

function speakWithWebSpeech(text, safeRate, token, onEnd) {
  if (!isWebSpeechSupported()) {
    if (token === speechToken && typeof onEnd === 'function') onEnd();
    return { supported: false, mode: 'silent_caption' };
  }
  try {
    const utterance = new globalThis.SpeechSynthesisUtterance(String(text));
    utterance.lang = 'ko-KR';
    utterance.rate = safeRate;
    const voices = globalThis.speechSynthesis.getVoices?.() || [];
    const koVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ko'));
    if (koVoice) utterance.voice = koVoice;
    const finish = () => { if (token === speechToken && typeof onEnd === 'function') onEnd(); };
    utterance.onend = finish;
    utterance.onerror = finish;
    globalThis.speechSynthesis.speak(utterance);
    return { supported: true, mode: 'web_tts' };
  } catch {
    if (token === speechToken && typeof onEnd === 'function') onEnd();
    return { supported: false, mode: 'silent_caption' };
  }
}

export function speakKorean(text, rate = 1.0, onEnd = null) {
  if (!text) {
    if (typeof onEnd === 'function') onEnd();
    return { supported: isSpeechSupported(), mode: 'empty' };
  }
  const safeRate = Math.max(0.75, Math.min(1.4, Number(rate) || 1.0));
  stopSpeaking();
  const currentToken = speechToken;
  const nativeTts = getNativeTtsPlugin();
  if (nativeTts) {
    Promise.resolve(
      nativeTts.speak({ text: String(text), lang: 'ko-KR', rate: safeRate, pitch: 1.0, volume: 1.0, category: 'ambient' })
    )
      .then(() => { if (currentToken === speechToken && typeof onEnd === 'function') onEnd(); })
      .catch(() => { if (currentToken === speechToken) speakWithWebSpeech(text, safeRate, currentToken, onEnd); });
    return { supported: true, mode: 'native_tts' };
  }
  if (isWebSpeechSupported()) return speakWithWebSpeech(text, safeRate, currentToken, onEnd);
  if (typeof onEnd === 'function') onEnd();
  return {
    supported: false,
    mode: 'silent_caption',
    message: '현재 기기에서 음성 읽기(TTS)를 지원하지 않아 화면 자막 모드로 안내합니다.'
  };
}

export function revokeAudioUrl(url) {
  if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }
}

export function stopAllActiveRecorders() {
  for (const instance of Array.from(activeRecorders)) {
    try { instance.cleanup(); } catch { /* ignore */ }
  }
  activeRecorders.clear();
}

export async function createAnswerRecorder() {
  const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : null;
  const MediaRec = typeof globalThis !== 'undefined' ? globalThis.MediaRecorder : null;

  if (!mediaDevices?.getUserMedia || !MediaRec) {
    return {
      supported: false,
      reason: '현재 기기 환경에서 마이크 녹음을 지원하지 않아 타이머 단독 연습 모드로 동작합니다.'
    };
  }

  let stream = null;
  try {
    stream = await mediaDevices.getUserMedia({ audio: true });
  } catch {
    return {
      supported: false,
      reason: '마이크 권한이 허용되지 않아 타이머 단독 연습 모드로 전환합니다.'
    };
  }

  let recorder = null;
  let chunks = [];
  let currentUrl = null;
  let streamReleased = false;

  const stopHardwareStream = () => {
    if (streamReleased) return;
    streamReleased = true;
    activeRecorders.delete(instance);
    if (stream && typeof stream.getTracks === 'function') {
      stream.getTracks().forEach((track) => {
        try { track.stop(); } catch { /* ignore */ }
      });
    }
  };

  const instance = {
    supported: true,
    start() {
      chunks = [];
      if (currentUrl) {
        revokeAudioUrl(currentUrl);
        currentUrl = null;
      }
      recorder = new MediaRec(stream);
      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) chunks.push(evt.data);
      };
      recorder.start();
    },
    /**
     * 녹음을 종료하고 마이크 하드웨어 트랙만 즉시 끕니다.
     * 생성된 오디오 URL(currentUrl)은 다시듣기를 위해 유지되며, 문항 이동/세션 종료 시 해제됩니다.
     */
    stop() {
      return new Promise((resolve) => {
        if (!recorder || recorder.state === 'inactive') {
          stopHardwareStream();
          resolve(null);
          return;
        }
        recorder.onstop = () => {
          const mime = recorder?.mimeType || 'audio/webm';
          stopHardwareStream();
          recorder = null;
          const blob = new Blob(chunks, { type: mime });
          currentUrl = URL.createObjectURL(blob);
          resolve({ blob, url: currentUrl });
        };
        recorder.stop();
      });
    },
    cleanup() {
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.onstop = null;
          recorder.stop();
        } catch { /* ignore */ }
      }
      recorder = null;
      stopHardwareStream();
      if (currentUrl) {
        revokeAudioUrl(currentUrl);
        currentUrl = null;
      }
    }
  };

  activeRecorders.add(instance);
  return instance;
}

export function startAudioPlaylist(questions, { rate = 1.0, onTrackChange, onComplete, onUnsupported } = {}) {
  stopAudioPlaylist();
  if (!Array.isArray(questions) || questions.length === 0) return null;
  if (!isSpeechSupported()) {
    if (typeof onUnsupported === 'function') {
      onUnsupported('현재 기기에서 한국어 음성 읽기(TTS)를 지원하지 않습니다. 문항 카드의 모범답변 자막으로 학습해 주세요.');
    }
    return null;
  }
  let index = 0;
  let stopped = false;
  let nextTimer = null;
  const playNext = () => {
    if (stopped || index >= questions.length) {
      activeAudioPlaylist = null;
      if (!stopped && typeof onComplete === 'function') onComplete();
      return;
    }
    const q = questions[index];
    if (typeof onTrackChange === 'function') onTrackChange(index, q);
    speakKorean(`${index + 1}번 문제. ${q.question} ... 모범 답변입니다. ${q.modelAnswer}`, rate, () => {
      if (stopped) return;
      index += 1;
      nextTimer = setTimeout(playNext, 700);
    });
  };
  activeAudioPlaylist = {
    stop() {
      stopped = true;
      if (nextTimer) clearTimeout(nextTimer);
      stopSpeaking();
      activeAudioPlaylist = null;
    }
  };
  playNext();
  return activeAudioPlaylist;
}

export function stopAudioPlaylist() {
  if (activeAudioPlaylist) {
    activeAudioPlaylist.stop();
    activeAudioPlaylist = null;
  } else {
    stopSpeaking();
  }
}
