import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Animated, AppState, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import Constants from "expo-constants";
import { useIsFocused } from "@react-navigation/native";
import { Mic, Square, Volume2 } from "lucide-react-native";
import type { ExpoSpeechRecognitionModule as RecognitionModule } from "expo-speech-recognition";
import { useVoice, VoiceFeedback } from "@/media/Player";
import { usePlayer } from "@/player/store";
import type { Language, Phrase, Segment, Word } from "@/story/schema";
import { createSpeechCoach, practiceSteps } from "@/story/speechMatch";
import { center, color, fill, Hit, row, T, useLayout } from "./kit";
import { useMotionPreference } from "./Motion";
import { Vio, type ReactionName } from "./Vio";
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

function SoundWave({ volume, reverse }: { volume: Animated.Value; reverse?: boolean }) {
  return <View style={[row, { gap: 4, flexDirection: reverse ? "row-reverse" : "row" }]}>
    {[12, 24, 42, 28, 50, 32, 16].map((height, i) =>
      <Animated.View key={i} style={{ height, width: 4, borderRadius: 2, backgroundColor: color.accent,
        opacity: 1 - i * .1, transform: [{ scaleY: volume.interpolate({
          inputRange: [0, .5, 1], outputRange: [.32, i % 2 ? .9 : .6, 1.1],
        }) }] }} />)}
  </View>;
}

function Microphone({ phase, onPress, status, reaction, compact }: {
  phase: Phase; onPress: () => void; status: string; reaction: ReactionName; compact: boolean;
}) {
  const listening = phase === "listening";
  const waiting = phase === "processing" || phase === "permission";
  const success = phase === "success";
  const reduced = useMotionPreference();
  const volume = useRef(new Animated.Value(0)).current;
  const glow = `glow${useId().replace(/\W/g, "")}`;
  const [size, setSize] = useState(152);
  const badge = compact ? 36 : 44;
  useEffect(() => {
    if (!listening || reduced || !speech) return;
    const sub = speech.addListener("volumechange", ({ value }) => {
      Animated.timing(volume, {
        toValue: Math.max(0, Math.min(1, value / 10)), duration: 90, useNativeDriver: true, isInteraction: false,
      }).start();
    });
    return () => { sub.remove(); volume.setValue(0); };
  }, [listening, volume, reduced]);
  // Size the artwork from the space left after the dialogue and controls.
  // Its absolute layer can't push the prompt down as Vio changes pose.
  const character = <View pointerEvents="none" style={{ flexGrow: 1, minHeight: compact ? 98 : 118, maxHeight: 168 }}
    onLayout={({ nativeEvent: { layout } }) => {
      // The badge overlaps the lower edge of Vio's transparent SVG canvas.
      setSize(Math.round(Math.min(190, (layout.height - badge) / .65, Math.max(96, layout.width - 112))));
    }}>
    <View style={[fill, center]}>
      <View style={[row, center, { position: "absolute", top: success || waiting ? undefined : 0 }]}>
        <Animated.View style={{ position: "absolute", opacity: listening ? .52 : .34,
          transform: [{ scale: volume.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }] }}>
          <Svg width={size * 1.15} height={size} viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs>
              <RadialGradient id={glow}>
                <Stop offset="0" stopColor={color.accent} />
                <Stop offset="1" stopColor={color.accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={50} r={50} fill={`url(#${glow})`} />
          </Svg>
        </Animated.View>
        {listening && <SoundWave volume={volume} reverse />}
        <Vio name={reaction} size={size} celebrate={success} />
        {listening && <SoundWave volume={volume} />}
      </View>
      {!success && !waiting && <View style={[center, { position: "absolute", bottom: 0, width: badge, height: badge,
        borderRadius: badge / 2, borderWidth: 3, borderColor: color.panel, backgroundColor: color.accent }]}>
        {listening ? <Square size={16} fill={color.onPrimary} color={color.onPrimary} /> :
          <Mic size={compact ? 18 : 22} color={color.onPrimary} />}
      </View>}
    </View>
  </View>;
  const style = { flexGrow: 1, justifyContent: "center", gap: space.micro } as const;
  const prompt = <T variant={success ? "section" : "button"} tint={success ? color.green : listening ? color.accent : color.text}
    style={{ textAlign: "center" }} accessibilityLiveRegion="polite">{status}</T>;
  if (success || waiting) return <View style={style} accessible accessibilityLiveRegion="polite"
    accessibilityLabel={success ? "Speech recognized. Continuing." : status}>
    {character}
    {prompt}
    {success && <T variant="secondary" tint={color.muted} style={{ textAlign: "center" }}>Continuing…</T>}
  </View>;
  return <Hit label={listening ? "Finish speaking" : "Start speaking"} onPress={onPress} style={style}>
    {character}
    {prompt}
  </Hit>;
}

export function PracticeLine({ line, language, vocabulary, segments, onContinue, showReading, showTranslation,
  preview, previewRate, videoFailed, suspended }: {
  line: Phrase; language: Language; vocabulary: Word[]; segments: Segment[]; onContinue: () => void;
  showReading: boolean; showTranslation: boolean;
  preview: (rate: number) => void; previewRate: number; videoFailed: boolean; suspended: boolean;
}) {
  // Whole lines use the reel. An isolated recording loads only on explicit tap.
  const voice = useVoice(line);
  const { height } = useLayout();
  const compact = height < 770;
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
  const asking = useRef(false);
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
        steps.length > 1 ? "Say just this part." : "Listen slowly, then repeat.", "encouraging");
      return;
    }
    const remaining = completed.current && showReading
      ? line.reading?.trim().split(/\s+/).slice(completed.current).join(" ") : "";
    if (hint && showReading) feedback("retry", `Almost there! Practice “${hint}” slowly.`, "encouraging");
    else if (remaining) feedback("retry", `Next: ${remaining}`, "encouraging");
    else if (close) feedback("retry", "Almost there! Try once more.", "encouraging");
    else feedback("retry", "I couldn’t catch that. Try listening at 0.75×.", "encouraging");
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
      // Android pauses the app while its permission dialog is open. Keep the
      // pending start() alive so granting access begins listening on return.
      if (value === "background" && !asking.current) reset();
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
      // Check first: requesting an already-granted permission still opens a
      // system activity on some Android builds and would interrupt listening.
      let permission = await speech.getPermissionsAsync();
      if (generation.current !== attempt) return;
      if (!permission.granted) {
        asking.current = true;
        try {
          permission = await speech.requestPermissionsAsync();
        } finally {
          asking.current = false;
        }
        if (generation.current !== attempt) return;
      }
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
  return <View style={[surface, { paddingHorizontal: space.sm, paddingVertical: compact ? space.micro : space.sm,
    gap: compact ? space.micro : space.xs, flexGrow: 1 }]}>
    <View style={{ gap: compact ? 0 : space.micro }}>
      <View style={height < 680 ? [row, { flexWrap: "wrap", columnGap: space.xs }] : { gap: compact ? 0 : space.micro }}>
        <T variant="label" tint={color.accent}>YOUR TURN</T>
        <T variant="native">{line.text}</T>
      </View>
      {showReading && !!line.reading && line.reading !== line.text &&
        <T variant="reading" tint={color.muted}>
          {line.reading.trim().split(/\s+/).map((word, i) =>
            <T key={i} variant="reading" tint={i < matchedWords ? color.green : step && i < step.end ? color.accent : color.muted}>{i ? " " : ""}{word}</T>)}
        </T>}
      {showTranslation && !step && <T variant="secondary">{line.translations?.en ?? line.meaning}</T>}
    </View>
    {videoFailed && <VoiceFeedback voice={voice} />}
    {phase !== "success" && <>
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
    </>}
    <Microphone phase={phase} status={status} compact={compact}
      reaction={phase === "processing" ? "thinking" : example || hearingPart ? "listening" : reaction}
      onPress={listening ? finishSpeaking : () => { void start(); }} />
    {phase !== "success" && <T variant="meta" tint={color.muted} style={{ textAlign: "center" }}>
      {compact ? "Your device may process speech online." : "Your device’s speech service may process audio online."}
    </T>}
  </View>;
}
