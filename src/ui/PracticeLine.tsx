import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, AppState, View } from "react-native";
import Constants from "expo-constants";
import { useIsFocused } from "@react-navigation/native";
import { Mic, Square, Volume2 } from "lucide-react-native";
import type { ExpoSpeechRecognitionModule as RecognitionModule } from "expo-speech-recognition";
import { useVoice, VoiceFeedback } from "@/media/Player";
import { usePlayer } from "@/player/store";
import type { Language, Phrase, Segment, Word } from "@/story/schema";
import { createSpeechCoach, practiceSteps } from "@/story/speechMatch";
import { center, color, Hit, row, T } from "./kit";
import { useMotionPreference } from "./Motion";
import { PracticeReaction, type ReactionName } from "./PracticeReaction";
import { radius, space, surface } from "./theme";

// Expo Go and older builds may not contain the native module.
let speech: typeof RecognitionModule | null = null;
try {
  if (Constants.executionEnvironment !== "storeClient") {
    speech = (require("expo-speech-recognition") as typeof import("expo-speech-recognition")).ExpoSpeechRecognitionModule;
  }
} catch { /* Listening to the example and continuing still work. */ }

type Phase = "idle" | "permission" | "listening" | "processing" | "success" | "retry" | "unavailable";
const locales: Record<Language, string> = {
  ja: "ja-JP", en: "en-US", hi: "hi-IN", kn: "kn-IN", ko: "ko-KR",
  th: "th-TH", fr: "fr-FR", de: "de-DE", zh: "zh-CN",
};

function Microphone({ listening, disabled, onPress, status, reaction }: {
  listening: boolean; disabled: boolean; onPress: () => void; status: string; reaction: ReactionName;
}) {
  const reduced = useMotionPreference();
  const volume = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!listening || reduced || !speech) return;
    const sub = speech.addListener("volumechange", ({ value }) => {
      Animated.timing(volume, {
        toValue: Math.max(0, Math.min(1, value / 10)), duration: 90, useNativeDriver: true,
      }).start();
    });
    return () => { sub.remove(); volume.setValue(0); };
  }, [listening, volume, reduced]);
  const bars = [8, 14, 22, 12, 28, 18, 10].map((height, i) =>
    <Animated.View key={i} style={{ height, width: 4, borderRadius: 4, backgroundColor: color.accent,
      opacity: listening ? 1 : 0.4, transform: [{ scaleY: volume.interpolate({
        inputRange: [0, 1], outputRange: [listening ? 0.45 : 0.7, 1.35],
      }) }] }} />);
  return <View style={[row, { gap: space.xs }]}>
    <View style={[center, { width: 72, height: 76 }]}>
      {listening && <Animated.View style={{ position: "absolute", width: 72, height: 72, borderRadius: 36,
        backgroundColor: color.accent, opacity: 0.25,
        transform: [{ scale: volume.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }] }} />}
      <Hit label={listening ? "Finish speaking" : "Start speaking"} disabled={disabled}
        onPress={onPress} style={[center, { width: 62, height: 62, borderRadius: 31, backgroundColor: color.accent }]}>
        {listening ? <Square size={22} color={color.onPrimary} /> : <Mic size={26} color={color.onPrimary} />}
      </Hit>
    </View>
    <View style={{ alignItems: "center", flex: 1, gap: space.micro }}>
      <T accessibilityLiveRegion="polite" variant="secondary" style={{ textAlign: "center" }}>{status}</T>
      {listening && <View accessible={false} style={[row, { gap: 4 }]}>{bars}</View>}
    </View>
    <PracticeReaction name={reaction} />
  </View>;
}

export function PracticeLine({ line, language, vocabulary, segments, onContinue, showReading, showTranslation,
  preview, previewRate, videoFailed, suspended }: {
  line: Phrase; language: Language; vocabulary: Word[]; segments: Segment[]; onContinue: () => void;
  showReading: boolean; showTranslation: boolean;
  preview: (rate: number) => void; previewRate: number; videoFailed: boolean; suspended: boolean;
}) {
  // Whole lines use the reel. An isolated recording loads only on explicit tap.
  const voice = useVoice(line);
  const focused = useIsFocused();
  const level = usePlayer(p => p.profile.level);
  const coach = useMemo(() => createSpeechCoach(line, language, vocabulary, level), [line, language, vocabulary, level]);
  const steps = useMemo(() => practiceSteps(line, language, vocabulary, segments), [line, language, vocabulary, segments]);
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const step = stepIndex === null ? undefined : steps[stepIndex];
  const partVoice = useVoice(step?.phrase ?? line);
  const partCoach = useMemo(() => step && steps.length > 1
    ? createSpeechCoach(step.phrase, language, vocabulary, level) : null, [step, steps, language, vocabulary, level]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [reaction, setReaction] = useState<ReactionName>("ready");
  const [matchedWords, setMatchedWords] = useState(0);
  const [message, setMessage] = useState("");
  const completed = useRef(0);
  const attempts = useRef(0);
  const session = useRef(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const next = useRef(onContinue);
  next.current = onContinue;
  const reel = useRef(preview);
  reel.current = preview;

  function cancel() {
    generation.current++;
    clearTimeout(timer.current);
    if (session.current) {
      session.current = false;
      try { speech?.abort(); } catch { /* already stopped */ }
    }
  }

  function feedback(value: Phase, text = "", expression: ReactionName = "ready") {
    setPhase(value);
    setMessage(text);
    setReaction(expression);
    setMatchedWords(completed.current);
  }

  function retry(hint?: string, close = false, cue?: string) {
    attempts.current++;
    if (attempts.current >= 2) {
      const index = steps.findIndex(part => part.end > completed.current);
      setStepIndex(Math.max(0, index));
      feedback("retry", cue && showReading ? `Listen for “${cue}”, then repeat.` :
        steps.length > 1 ? "Say just this part." : "Listen slowly, then repeat.", "coaching");
      return;
    }
    const remaining = completed.current && showReading
      ? line.reading?.trim().split(/\s+/).slice(completed.current).join(" ") : "";
    if (hint && showReading) feedback("retry", `Almost there! Practice “${hint}” slowly.`, "encouraging");
    else if (remaining) feedback("retry", `Next: ${remaining}`, "encouraging");
    else if (close) feedback("retry", "Almost there! Try once more.", "encouraging");
    else feedback("retry", "I couldn’t catch that. Try listening at 0.75×.", "coaching");
  }

  useEffect(() => {
    function reset() {
      cancel();
      reel.current(0);
      voice.pause();
      partVoice.pause();
      feedback("idle");
    }
    if (!focused || suspended) {
      reset();
      return;
    }
    const state = AppState.addEventListener("change", value => {
      if (value === "background") reset();
    });
    const subscriptions = speech ? [
      speech.addListener("result", event => {
        if (!session.current) return;
        const alternatives = event.results.map(item => item.transcript);
        const result = coach(alternatives, completed.current);
        if (!event.isFinal) {
          setMatchedWords(result.matchedWords);
          return;
        }
        cancel();
        const part = partCoach?.(alternatives);
        // An isolated response advances one prompt, not the entire sentence.
        // Still accept a learner who repeats the full line or its remaining text.
        if (step && stepIndex !== null && part?.passed && (!result.passed || part.score > result.score)) {
          completed.current = step.end;
          if (stepIndex + 1 < steps.length) {
            setStepIndex(stepIndex + 1);
            feedback("retry", "Got it! Say the next part.", "encouraging");
            return;
          }
        } else {
          completed.current = result.matchedWords;
          if (!result.passed || (partCoach && step && result.matchedWords < step.end && result.score < 0.75)) {
            retry(result.hint, result.close, part?.cue ?? result.cue);
            return;
          }
        }
        if (step) feedback("success", "Great job!", "happy");
        else if (result.score >= 0.9) feedback("success", "Perfect!", "delighted");
        else if (result.score >= 0.75) feedback("success", "Great job!", "happy");
        else feedback("success", "Nice effort!", "encouraging");
        timer.current = setTimeout(() => next.current(), 1200);
      }),
      speech.addListener("error", event => {
        if (!session.current) return;
        session.current = false;
        clearTimeout(timer.current);
        if (event.error === "not-allowed")
          feedback("unavailable", "Microphone or speech access is off. Check your device settings.");
        else if (event.error === "network")
          feedback("unavailable", "Speech recognition needs a connection. Listen or continue.");
        else if (event.error === "language-not-supported" || event.error === "service-not-allowed")
          feedback("unavailable", language === "ja" ? "Check Japanese in your device’s speech settings, or continue."
            : "Speech recognition isn’t available for this language on this device.");
        else retry();
      }),
      speech.addListener("end", () => {
        if (!session.current) return;
        session.current = false;
        clearTimeout(timer.current);
        retry();
      }),
    ] : [];
    return () => {
      cancel();
      state.remove();
      subscriptions.forEach(subscription => subscription.remove());
    };
  }, [focused, suspended, coach, language, showReading, voice.pause, partVoice.pause, steps, step, stepIndex, partCoach]);

  async function start() {
    if (session.current || phase === "permission" || suspended || !focused) return;
    preview(0);
    voice.pause();
    partVoice.pause();
    const attempt = ++generation.current;
    feedback("permission");
    try {
      if (!speech || !locales[language] || !speech.isRecognitionAvailable()) {
        feedback("unavailable", "Speech recognition isn’t available here. You can listen or continue.");
        return;
      }
      const permission = await speech.requestPermissionsAsync();
      if (generation.current !== attempt) return;
      if (!permission.granted) {
        feedback("unavailable", "Microphone or speech access is off. Check your device settings.");
        return;
      }
      session.current = true;
      feedback("listening", "", "listening");
      timer.current = setTimeout(() => { cancel(); retry(); }, 20000);
      speech.start({
        lang: locales[language], interimResults: true, continuous: false, maxAlternatives: 5,
        contextualStrings: partCoach && step ? [step.phrase.text, line.text] : [line.text],
        volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
      });
    } catch {
      if (generation.current !== attempt) return;
      cancel();
      feedback("unavailable", "Couldn’t start listening. Try again or continue.");
    }
  }
  function finishSpeaking() {
    if (!session.current) return;
    setPhase("processing");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { cancel(); retry(); }, 4500);
    try { speech?.stop(); } catch { cancel(); retry(); }
  }
  function listenAgain(rate: number) {
    cancel();
    partVoice.pause();
    if (phase !== "retry" && phase !== "unavailable") feedback("idle");
    if (videoFailed) {
      preview(0);
      voice.replay(rate);
    } else preview(previewRate === rate ? 0 : rate);
  }
  const hearingPart = partVoice.loading || partVoice.playing;
  function listenToPart() {
    cancel();
    preview(0);
    voice.pause();
    if (hearingPart) partVoice.pause();
    else partVoice.replay(0.75);
  }
  function skip() {
    cancel();
    voice.pause();
    partVoice.pause();
    next.current();
  }
  const listening = phase === "listening";
  const unavailable = phase === "unavailable";
  const busy = listening || phase === "processing" || phase === "permission";
  const example = videoFailed ? voice.playing : !!previewRate;
  const status = listening ? "Listening…" : phase === "processing" ? "Checking…" :
    phase === "permission" ? "Waiting for permission…" : example ? "Listen to the line" :
    hearingPart ? "Listen to this part" : message || (step ? "Tap to repeat" : "Tap to speak");
  return <View style={[surface, { padding: space.sm, gap: space.xs }]}>
    <View style={{ gap: space.micro }}>
      <T variant="label" tint={color.accent}>YOUR TURN</T>
      <T variant="native">{line.text}</T>
      {showReading && !!line.reading && line.reading !== line.text &&
        <T variant="reading" tint={color.muted}>
          {line.reading.trim().split(/\s+/).map((word, i) =>
            <T key={i} variant="reading" tint={i < matchedWords ? color.green : step && i < step.end ? color.accent : color.muted}>{i ? " " : ""}{word}</T>)}
        </T>}
      {showTranslation && !step && <T variant="secondary">{line.translations?.en ?? line.meaning}</T>}
    </View>
    {videoFailed && <VoiceFeedback voice={voice} />}
    {phase === "success" ? <View accessible accessibilityLabel="Speech recognized. Continuing."
      accessibilityLiveRegion="polite" style={[row, center, {
        gap: space.sm, padding: space.sm, backgroundColor: "#163426", borderRadius: radius.control,
      }]}>
      <PracticeReaction name={reaction} celebrate />
      <View style={{ flexShrink: 1 }}>
        <T variant="section" tint={color.green}>{message}</T>
        <T variant="secondary" tint={color.muted}>Continuing…</T>
      </View>
    </View> : <>
      {step && stepIndex !== null && <View style={{ padding: space.xs, borderRadius: radius.control, backgroundColor: color.selected }}>
        <View style={[row, { gap: space.xs }]}>
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <T variant="label" tint={color.accent}>{steps.length > 1 ? `PART ${stepIndex + 1} OF ${steps.length}` : "GUIDED PRACTICE"}</T>
            {steps.length > 1 && <T variant="card">{step.phrase.text}</T>}
            {showReading && !!step.rhythm && <T variant="reading">{step.rhythm}</T>}
          </View>
          {partCoach && partVoice.available &&
            <Hit label={hearingPart ? "Stop part" : "Hear part slowly"} onPress={listenToPart} disabled={busy}
              style={[center, { paddingHorizontal: space.xs, backgroundColor: color.panel, borderRadius: radius.small }]}>
              <Volume2 size={18} color={color.accent} />
              <T variant="meta">{hearingPart ? "Stop" : "Hear part"}</T>
            </Hit>}
        </View>
        {partCoach && <VoiceFeedback voice={partVoice} />}
      </View>}
      <View style={[row, { gap: space.xs, flexWrap: "wrap", justifyContent: "space-between" }]}>
        {[1, 0.75].map(rate => {
          const active = previewRate === rate;
          const label = active ? "Stop" : rate === 1 ? "Listen" : "Slow · 0.75×";
          return <Hit key={rate} label={label} onPress={() => listenAgain(rate)}
            style={[row, center, { gap: space.micro, paddingHorizontal: space.xs, borderRadius: radius.control,
              backgroundColor: active ? color.selected : color.elevated }]}>
            {rate === 1 && <Volume2 size={18} color={color.accent} />}
            <T variant="button">{label}</T>
          </Hit>;
        })}
        <Hit label={unavailable ? "Continue" : "Skip"} onPress={skip} primary={unavailable}
          style={[center, { paddingHorizontal: space.xs, borderRadius: radius.control }]}>
          <T variant="button" tint={unavailable ? color.onPrimary : color.muted}>{unavailable ? "Continue" : "Skip"}</T>
        </Hit>
      </View>
      <Microphone listening={listening} status={status} reaction={example || hearingPart ? "listening" : reaction}
        disabled={phase === "processing" || phase === "permission"}
        onPress={listening ? finishSpeaking : () => { void start(); }} />
      <T variant="meta" tint={color.muted} style={{ textAlign: "center" }}>
        Your device’s speech service may process audio online.
      </T>
    </>}
  </View>;
}
