import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, AppState, View } from "react-native";
import Constants from "expo-constants";
import { useIsFocused } from "@react-navigation/native";
import { Check, Headphones, Mic, Square, Volume2 } from "lucide-react-native";
import type { ExpoSpeechRecognitionModule as RecognitionModule } from "expo-speech-recognition";
import { useVoice, VoiceFeedback } from "@/media/Player";
import type { Language, Phrase, Word } from "@/story/schema";
import { glossary } from "@/content/pack";
import { speechMatches } from "@/story/speechMatch";
import { speechReading } from "@/story/speechReading";
import { Button, center, color, Hit, row, T } from "./kit";
import { useMotionPreference } from "./Motion";
import { radius, space, surface } from "./theme";

type Speech = typeof RecognitionModule;
// Expo Go does not contain this native module. The rest of the player must
// remain usable there and on devices without a recognition service.
let speech: Speech | null = null;
try {
  if (Constants.executionEnvironment !== "storeClient") {
    speech = (require("expo-speech-recognition") as { ExpoSpeechRecognitionModule: Speech }).ExpoSpeechRecognitionModule;
  }
} catch { /* Development clients may not have the native module yet. */ }

type Phase = "idle" | "permission" | "listening" | "processing" | "success" | "retry" | "unavailable";
const locales: Partial<Record<Language, string>> = {
  ja: "ja-JP", en: "en-US", hi: "hi-IN", kn: "kn-IN", ko: "ko-KR",
  th: "th-TH", fr: "fr-FR", de: "de-DE", zh: "zh-CN",
};

function Waveform({ listening }: { listening: boolean }) {
  const reduced = useMotionPreference();
  const opacity = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (!listening || reduced) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.45, duration: 400, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [listening, opacity, reduced]);
  return <Animated.View accessible={false} style={[row, { gap: 4, height: 32, opacity: listening && !reduced ? opacity : 0.55 }]}>
    {[8, 15, 24, 30, 19, 27, 14, 8].map((height, index) =>
      <View key={index} style={{ width: 5, height, borderRadius: 4, backgroundColor: color.accent }} />)}
  </Animated.View>;
}

export function PracticeLine({ line, language, vocabulary, onContinue, showReading, showTranslation }: {
  line: Phrase; language: Language; vocabulary: Word[]; onContinue: () => void;
  showReading: boolean; showTranslation: boolean;
}) {
  const voice = useVoice(line);
  const focused = useIsFocused();
  const [phase, setPhase] = useState<Phase>("idle");
  const [recognized, setRecognized] = useState("");
  const [message, setMessage] = useState("");
  const heardReading = useMemo(
    () => language === "ja" && recognized
      ? speechReading(recognized, [...vocabulary, ...[...glossary.values()].filter((word) => word.language === "ja")])
      : undefined,
    [language, recognized, vocabulary],
  );
  const current = useRef<Phase>("idle");
  const alive = useRef(true);
  const session = useRef(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const next = useRef(onContinue);
  next.current = onContinue;
  function show(value: Phase) {
    current.current = value;
    if (alive.current) setPhase(value);
  }
  function cancel() {
    generation.current++;
    const wasActive = session.current;
    session.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (watchdog.current) clearTimeout(watchdog.current);
    watchdog.current = null;
    if (wasActive) {
      try { speech?.abort(); } catch { /* recognizer already stopped */ }
    }
  }

  useEffect(() => {
    if (!focused) {
      cancel();
      show("idle");
      setMessage("");
    }
  }, [focused]);

  useEffect(() => {
    alive.current = true;
    if (!speech) return () => { alive.current = false; cancel(); };
    const subscriptions = [
      speech.addListener("result", (event) => {
        if (!session.current || !event.isFinal) return;
        session.current = false;
        if (watchdog.current) clearTimeout(watchdog.current);
        watchdog.current = null;
        try { speech?.abort(); } catch { /* final result already stopped recognition */ }
        const alternatives = event.results.map((item) => item.transcript).filter(Boolean);
        const matched = alternatives.find((item) => speechMatches(line.text, item));
        setRecognized(matched ?? alternatives[0] ?? "");
        if (matched) {
          show("success");
          timer.current = setTimeout(() => { if (alive.current && current.current === "success") next.current(); }, 1200);
        } else {
          setMessage("We didn’t catch that. Try again.");
          show("retry");
        }
      }),
      speech.addListener("error", (event) => {
        if (!session.current) return;
        session.current = false;
        if (watchdog.current) clearTimeout(watchdog.current);
        watchdog.current = null;
        if (event.error === "not-allowed") setMessage("Microphone or speech access is off. Check your device settings.");
        else if (event.error === "network") setMessage("Speech recognition needs a connection. Try again or skip.");
        else if (event.error === "language-not-supported" || event.error === "service-not-allowed")
          setMessage("Speech recognition isn’t available for this language on this device.");
        else setMessage("We didn’t catch that. Try again.");
        show("retry");
      }),
      speech.addListener("end", () => {
        if (!session.current) return;
        session.current = false;
        if (watchdog.current) clearTimeout(watchdog.current);
        watchdog.current = null;
        setMessage("We didn’t catch that. Try again.");
        show("retry");
      }),
    ];
    const state = AppState.addEventListener("change", (value) => {
      if (value === "background") {
        cancel();
        show("idle");
        setMessage("");
      }
    });
    return () => {
      alive.current = false;
      cancel();
      state.remove();
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [line.text]);

  async function start() {
    if (!speech || !locales[language]) {
      setMessage("Speech recognition isn’t available here. You can listen or skip.");
      show("unavailable");
      return;
    }
    const attempt = ++generation.current;
    setRecognized("");
    setMessage("");
    voice.pause();
    show("permission");
    try {
      if (!speech.isRecognitionAvailable()) {
        setMessage("Speech recognition isn’t available on this device. You can listen or skip.");
        show("unavailable");
        return;
      }
      const permission = await speech.requestPermissionsAsync();
      if (!alive.current || generation.current !== attempt) return;
      if (!permission.granted) {
        setMessage("Microphone or speech access is off. Check your device settings.");
        show("retry");
        return;
      }
      session.current = true;
      show("listening");
      speech.start({ lang: locales[language], interimResults: false, continuous: false, maxAlternatives: 3 });
      if (session.current) {
        watchdog.current = setTimeout(() => {
          if (!session.current) return;
          cancel();
          setMessage("Listening timed out. Try again or skip.");
          show("retry");
        }, 20000);
      }
    } catch {
      if (!alive.current || generation.current !== attempt) return;
      session.current = false;
      setMessage("Couldn’t start listening. Try again or skip.");
      show("retry");
    }
  }
  function finishSpeaking() {
    if (!session.current) return;
    show("processing");
    try { speech?.stop(); } catch {
      session.current = false;
      setMessage("We didn’t catch that. Try again.");
      show("retry");
    }
  }
  function listenAgain() {
    cancel();
    show("idle");
    setMessage("");
    voice.replay();
  }
  function skip() {
    cancel();
    voice.pause();
    next.current();
  }
  return <View style={[surface, { padding: space.md, gap: space.sm }]}>
    <T variant="label" tint={color.accent}>YOUR TURN</T>
    <View style={[row, { alignItems: "flex-start", gap: space.xs }]}>
      <View style={{ flex: 1, gap: space.micro }}>
        <T variant="native">{line.text}</T>
        {showReading && !!line.reading && line.reading !== line.text &&
          <T variant="reading" tint={color.muted}>{line.reading}</T>}
        {showTranslation && <T variant="secondary">{line.translations?.en ?? line.meaning}</T>}
      </View>
      {voice.available && <Hit label="Hear original line" onPress={listenAgain} style={center}>
        <Volume2 size={20} color={color.accent} />
      </Hit>}
    </View>
    <VoiceFeedback voice={voice} />
    {phase === "success" ? <View accessible accessibilityLabel="Speech recognized. Continuing."
      accessibilityLiveRegion="polite" style={[row, {
      gap: space.sm, padding: space.sm, backgroundColor: "#163426", borderRadius: radius.control,
    }]}>
      <Check size={24} color={color.green} />
      <T tint={color.green} style={{ flex: 1 }}>{recognized}</T>
    </View> : <View style={{ alignItems: "center", gap: space.xs }}>
      <T accessibilityLiveRegion="polite" tint={phase === "retry" || phase === "unavailable" ? color.warning : color.text}
        style={{ textAlign: "center" }}>
        {message || (phase === "listening" ? "Listening…" : phase === "processing" ? "Checking…" :
          phase === "permission" ? "Waiting for permission…" : "Tap to speak")}
      </T>
      {!!recognized && phase === "retry" && <View style={{ alignItems: "center" }}>
        <T tint={color.muted} size={13} style={{ textAlign: "center" }}>
          Heard: {language === "ja" ? (heardReading?.reading || "…") : recognized}
        </T>
      </View>}
      <Waveform listening={phase === "listening"} />
      <Hit label={phase === "listening" ? "Finish speaking" : "Start speaking"}
        disabled={phase === "processing" || phase === "permission"}
        onPress={phase === "listening" ? finishSpeaking : () => { void start(); }}
        style={[center, { width: 64, height: 64, borderRadius: 32, backgroundColor: color.accent }]}>
        {phase === "listening" ? <Square size={23} color={color.onPrimary} /> : <Mic size={26} color={color.onPrimary} />}
      </Hit>
      <T size={12} tint={color.muted} style={{ textAlign: "center" }}>
        Your device’s speech service may process audio online.
      </T>
    </View>}
    <View style={[row, { justifyContent: "space-between", gap: space.xs, flexWrap: "wrap" }]}>
      <Button text="Listen again" icon={Headphones} secondary onPress={listenAgain} />
      <Button text="Skip" secondary onPress={skip} />
    </View>
  </View>;
}
