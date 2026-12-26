import type { Episode } from "@/story/schema";
import { T, color } from "@/ui/kit";

export function Offline(_: { ep: Episode }) {
  return (
    <T tint={color.green} size={13}>
      Included on this device · plays offline
    </T>
  );
}
