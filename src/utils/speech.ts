let activeUtterance: SpeechSynthesisUtterance | null = null;

const preferredChineseVoiceNames = [
  "xiaoxiao",
  "xiaoyi",
  "xiaobei",
  "xiaohan",
  "xiaomeng",
  "xiaorui",
  "xiaoshuang",
  "xiaoxuan",
  "xiaoyan",
  "xiaoyou",
  "xiaozhen",
  "yunxi",
  "yunjian",
  "yunxia",
  "siri female",
  "female",
  "xiaoxiao",
  "xiaoyi",
  "tingting",
  "ting-ting",
  "huihui",
  "hanhan",
  "meijia",
  "mei-jia",
  "sinji",
  "sin-ji",
  "google 普通话",
  "google 國語",
  "google 中文",
  "microsoft",
  "mandarin",
  "chinese",
];

export function isSpeechSynthesisSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function selectPreferredVoice(voices: SpeechSynthesisVoice[]) {
  const chineseVoices = voices.filter((voice) => {
    const lang = voice.lang.toLowerCase();
    return (
      lang.startsWith("zh-cn") ||
      lang.startsWith("zh-hans") ||
      lang.startsWith("cmn") ||
      lang.startsWith("zh")
    );
  });

  return (
    chineseVoices.find((voice) => {
      const name = voice.name.toLowerCase();
      const voiceUri = voice.voiceURI.toLowerCase();

      return preferredChineseVoiceNames.some((preferredName) =>
        name.includes(preferredName) || voiceUri.includes(preferredName),
      );
    }) ??
    chineseVoices.find((voice) => {
      const name = voice.name.toLowerCase();
      const voiceUri = voice.voiceURI.toLowerCase();

      return ["natural", "premium", "online", "neural"].some((keyword) =>
        name.includes(keyword) || voiceUri.includes(keyword),
      );
    }) ??
    voices.find((voice) => {
      const name = voice.name.toLowerCase();
      const voiceUri = voice.voiceURI.toLowerCase();

      return ["xiaoxiao", "xiaoyi", "tingting", "female", "samantha"].some(
        (preferredName) =>
          name.includes(preferredName) || voiceUri.includes(preferredName),
      );
    }) ??
    chineseVoices.find((voice) => {
      const name = voice.name.toLowerCase();

      return ["male", "男"].every((keyword) => !name.includes(keyword));
    }) ??
    chineseVoices.find((voice) => voice.default) ??
    chineseVoices[0] ??
    voices.find((voice) => {
      const name = voice.name.toLowerCase();

      return ["female", "samantha", "karen", "moira"].some((preferredName) =>
        name.includes(preferredName),
      );
    }) ??
    voices.find((voice) => voice.default) ??
    voices[0]
  );
}

function configureChineseUtterance(
  utterance: SpeechSynthesisUtterance,
  voice: SpeechSynthesisVoice | undefined,
) {
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = "zh-CN";
  }

  utterance.rate = 0.96;
  utterance.pitch = 1.08;
  utterance.volume = 1;
}

export function unlockSpeechSynthesis() {
  if (!isSpeechSynthesisSupported()) {
    return false;
  }

  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(".");
  utterance.volume = 0;
  utterance.lang = "zh-CN";
  utterance.rate = 0.96;
  utterance.pitch = 1.08;

  synth.speak(utterance);
  synth.resume();
  return true;
}

export function speakTextNow(text: string) {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    return false;
  }

  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const selectedVoice = selectPreferredVoice(voices);
  const utterance = new SpeechSynthesisUtterance(text);

  configureChineseUtterance(utterance, selectedVoice);

  window.setTimeout(() => {
    activeUtterance = utterance;
    synth.resume();
    synth.speak(utterance);
  }, 80);
  return true;
}

type SpeakWithEventsParams = {
  onEnd?: () => void;
  onError?: (message: string) => void;
  onStart?: () => void;
  text: string;
};

export function speakWithEvents({
  onEnd,
  onError,
  onStart,
  text,
}: SpeakWithEventsParams) {
  if (!isSpeechSynthesisSupported()) {
    onError?.("当前浏览器不支持语音朗读。");
    return false;
  }

  if (!text.trim()) {
    onError?.("没有可朗读的文本。");
    return false;
  }

  const synth = window.speechSynthesis;
  let startTimer: number | null = null;
  let hasSpoken = false;
  let hasQueued = false;

  const speak = () => {
    if (hasSpoken) {
      return;
    }

    hasSpoken = true;
    const voices = synth.getVoices();
    const selectedVoice = selectPreferredVoice(voices);
    const utterance = new SpeechSynthesisUtterance(text);

    configureChineseUtterance(utterance, selectedVoice);
    utterance.onstart = () => {
      onStart?.();
    };
    utterance.onend = () => {
      activeUtterance = null;
      onEnd?.();
    };
    utterance.onerror = (event) => {
      activeUtterance = null;
      onError?.(`语音朗读失败：${event.error}`);
    };

    activeUtterance = utterance;
    synth.resume();
    synth.speak(utterance);

    window.setTimeout(() => {
      if (synth.paused) {
        synth.resume();
      }
    }, 100);
  };

  const queueSpeak = () => {
    if (hasQueued) {
      return;
    }

    hasQueued = true;
    startTimer = window.setTimeout(speak, 120);
  };

  if (synth.getVoices().length > 0) {
    queueSpeak();
  } else {
    synth.addEventListener("voiceschanged", queueSpeak, { once: true });
    startTimer = window.setTimeout(queueSpeak, 300);
  }

  window.setTimeout(() => {
    if (startTimer !== null && hasSpoken) {
      window.clearTimeout(startTimer);
    }
  }, 500);

  return true;
}
