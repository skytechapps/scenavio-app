import { Linking, View } from "react-native";
import { Page, Section } from "@/ui/Shell";
import { Button, T, color, panel } from "@/ui/kit";
import { space } from "@/ui/theme";

const MODEL_LINKS = [
  { label: "Kokoro-82M", url: "https://huggingface.co/hexgrad/Kokoro-82M" },
  { label: "Kokoro ONNX", url: "https://github.com/thewh1teagle/kokoro-onnx" },
  { label: "PyThaiNLP Thai TTS ONNX", url: "https://huggingface.co/pythainlp/thaitts-onnx" },
] as const;

const LICENSE_LINKS = [
  {
    label: "expo-speech-recognition license (MIT)",
    url: "https://skytechapps.github.io/scenavio-app/licenses/expo-speech-recognition.txt",
  },
  {
    label: "WanaKana license (MIT)",
    url: "https://skytechapps.github.io/scenavio-app/licenses/wanakana.txt",
  },
] as const;

export default function Licences() {
  return (
    <Page narrow detail={{ title: "Licences & acknowledgments", back: "/profile", backLabel: "Back from licences" }}>
      <View style={[panel, { gap: space.sm }]}>
        <T variant="card">Open-source models and tools</T>
        <T variant="secondary" tint={color.muted}>
          Scenavio uses pre-generated synthetic voices and learning content. Speech in lessons is created ahead of time
          using open-source models and tools, including Kokoro-82M, Kokoro ONNX, Misaki Japanese text normalization, and
          PyThaiNLP Thai TTS ONNX. These models are used in content production; they do not run in the Scenavio player,
          and their model weights are not shipped with the App.
        </T>
        <View style={{ gap: space.xs }}>
          {MODEL_LINKS.map((link) => (
            <Button key={link.label} secondary text={link.label} onPress={() => void Linking.openURL(link.url)} />
          ))}
        </View>
      </View>

      <Section title="Speaking practice and reading licenses">
        <T variant="secondary" tint={color.muted}>
          Speaking practice uses expo-speech-recognition (MIT), and Japanese kana-to-rōmaji conversion uses WanaKana
          (MIT).
        </T>
        <View style={{ gap: space.xs }}>
          {LICENSE_LINKS.map((link) => (
            <Button key={link.label} secondary text={link.label} onPress={() => void Linking.openURL(link.url)} />
          ))}
        </View>
      </Section>

      <Section title="Thank you">
        <T>
          We gratefully acknowledge the open-source model creators, researchers, and communities whose work supports
          Scenavio’s speech and learning content. Thank you to the Kokoro, Kokoro ONNX, Misaki, PyThaiNLP, and broader
          open-source communities for making accessible language technology possible.
        </T>
      </Section>
    </Page>
  );
}
