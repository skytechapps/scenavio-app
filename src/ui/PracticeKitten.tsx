import { useEffect, useState } from "react";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useMotionPreference } from "./Motion";

export type Expression = "ready" | "listening" | "encouraging" | "coaching" | "happy" | "delighted";

const ink = "#351f32";
const edge = "#fff1d9";
const head = "M-84-20L-82-84Q-81-99-66-91L-27-63Q0-69 30-61L68-89Q82-99 84-80L84-16C116 61 63 91 0 91C-74 91-113 53-84-20Z";
const band = "M-103 2C-104-142 99-139 103 0L88 11C83-109-85-112-88 12Z";
const paw = "M-20 22Q-30 11-28-9Q-26-25-16-21Q-10-34 2-26Q14-30 20-15Q38 3 19 23Q3 36-20 22Z";
const sparkle = "M0-18Q3-3 14 0Q3 3 0 18Q-3 3-14 0Q-3-3 0-18";

function Paw({ x, y, tilt }: { x: number; y: number; tilt: number }) {
  return <G transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <Path d={paw} fill="url(#cream)" stroke={edge} strokeWidth={12} />
    <Path d={paw} fill="url(#cream)" />
    <Path d="M-16-20L-12-9M2-25L6-14" strokeWidth={4} />
  </G>;
}

function Eye({ x, closed, star }: { x: number; closed: boolean; star: boolean }) {
  if (closed) return <Path transform={`translate(${x} 12)`} d="M-15 2Q0-20 15 2" strokeWidth={8} />;
  return <G transform={`translate(${x} 8)`} stroke="none">
    <Ellipse rx={star ? 19 : 15} ry={star ? 23 : 20} fill={ink} />
    <Path d="M-11 7Q0 16 11 7Q8 17 0 17Q-8 17-11 7" fill="#93545b" />
    {star ? <Path d={sparkle} fill="#ffe278" /> : <>
      <Circle cx={-5} cy={-8} r={6} fill="#fffef3" />
      <Circle cx={6} cy={3} r={3} fill="white" />
    </>}
  </G>;
}

export function PracticeKitten({ expression, size }: { expression: Expression; size: number }) {
  const listening = expression === "listening";
  const wink = expression === "encouraging";
  const coaching = expression === "coaching";
  const happy = expression === "happy";
  const star = expression === "delighted";
  const reduced = useMotionPreference();
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduced || happy || star || wink) return;
    let reopen: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setBlink(true);
      reopen = setTimeout(() => setBlink(false), 130);
    }, 3800);
    return () => { clearInterval(interval); clearTimeout(reopen); setBlink(false); };
  }, [reduced, happy, star, wink]);

  return <Svg width={size} height={size} viewBox="-153 -153 306 306" accessible={false}>
    <Defs>
      <LinearGradient id="cream" x2="20%" y2="100%">
        <Stop offset="0" stopColor="#fffdf1" /><Stop offset=".62" stopColor="#fff1ce" /><Stop offset="1" stopColor="#ffcb9d" />
      </LinearGradient>
      <LinearGradient id="coral" x2="30%" y2="100%">
        <Stop offset="0" stopColor="#ffb593" /><Stop offset=".42" stopColor="#ff7774" /><Stop offset="1" stopColor="#e93e5a" />
      </LinearGradient>
      <LinearGradient id="navy" x2="30%" y2="100%">
        <Stop offset="0" stopColor="#656387" /><Stop offset="1" stopColor="#252039" />
      </LinearGradient>
    </Defs>
    <G transform={`rotate(${listening ? -9 : wink ? 7 : -3})`} fill="none" stroke={ink} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
      <G stroke={edge} strokeWidth={14}>
        <Path d={band} /><Path d={head} />
        <Rect x={-116} y={-13} width={38} height={75} rx={18} />
        <Rect x={67} y={-14} width={52} height={76} rx={21} />
      </G>
      <Path d={band} fill="url(#coral)" />
      <Path d="M-52-84Q-16-105 23-95" stroke="#ffddbf" strokeWidth={4} />
      <Rect x={-116} y={-13} width={38} height={75} rx={18} fill="url(#navy)" />
      <Path d={head} fill="url(#cream)" />
      <G stroke="none">
        <Path d="M-81-22L-79-83Q-78-96-66-87L-28-60Q-24-26-53-19Z" fill="#ff8441" />
        <Path d="M30-58L69-86Q79-94 81-79L81-13Q29-7 30-58" fill="url(#navy)" />
        <Path d="M-68-37L-68-70L-44-51M47-49L68-69L69-34" fill="#ff968a" />
        <Path d="M-85 43Q-63 93 30 85Q68 80 82 48Q7 88-85 43" fill="#e8a583" opacity={0.45} />
        <Ellipse cx={-61} cy={35} rx={16} ry={9} fill="#ff8c84" />
        <Ellipse cx={48} cy={35} rx={16} ry={9} fill="#ff8c84" />
      </G>
      <Path d="M-70 29L-94 22M-73 39L-97 42" strokeWidth={4} />
      <Path d={coaching ? "M-64-15Q-50-12-40-22M23-22Q33-12 46-15" : "M-67-10Q-55-20-44-16M23-21Q37-27 48-19"} strokeWidth={4} />
      <Eye x={-44} closed={blink || happy} star={star} />
      <Eye x={28} closed={blink || happy || wink} star={star} />
      <Path d="M-15 22Q-8 18-1 22Q-8 31-15 22" fill="#9f4c59" strokeWidth={3} />
      {coaching ? <Ellipse cx={-8} cy={44} rx={11} ry={13} fill="#a54452" strokeWidth={4} /> :
        listening || expression === "ready" ? <Path d="M-8 27V31Q-15 46-26 34M-8 31Q1 46 12 34" strokeWidth={5} /> :
        <G transform={`translate(-8 39) scale(${wink ? 0.82 : 1.12})`}>
          <Path d="M-22-7Q0-3 22-7Q19 20 0 20Q-19 20-22-7Z" fill="#61233b" />
          <Path d="M-13 10Q0-1 13 10Q0 25-13 10" fill="#ff888c" stroke="none" />
        </G>}
      <Rect x={66} y={-14} width={48} height={76} rx={22} fill="url(#navy)" />
      <Rect x={80} y={-8} width={39} height={65} rx={18} fill="url(#coral)" strokeWidth={4} />
      <Path d="M90 19V29M100 11V37M110 16V32" stroke="#fff3d7" />
      {(happy || star) && <Paw x={-76} y={69} tilt={-30} />}
      <Paw x={coaching ? 41 : 68} y={listening ? 66 : coaching ? 81 : 76} tilt={coaching ? -20 : 25} />
    </G>
    {listening && <Path d="M103-66Q124-54 125-35M116-83Q145-68 146-41" fill="none" stroke="#ff8f89" strokeWidth={7} strokeLinecap="round" />}
    {(happy || star || wink) && <Path d={sparkle} transform="translate(-124 -48)" fill="#ffe082" />}
    {star && <Path d={sparkle} transform="translate(114 -69) scale(1.4)" fill="#ffe082" />}
  </Svg>;
}
