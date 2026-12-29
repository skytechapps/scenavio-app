// Artwork traced from the Scenavio / Vio identity sheet. The same geometry
// drives the animated character and the high-resolution launcher artwork.
export type Pose = "ready" | "listening" | "thinking" | "encouraging" | "happy" | "delighted" | "icon" | "mark";

const ink = "#211a25";
const coral = "#ff7977";
const cream = "#fff0db";
const body = "M1 54C-6 28 32 0 76 1C124 1 146 28 192 57C251 89 352 133 340 201C328 266 188 354 94 337C68 350 23 383 30 349L43 301C-5 227 10 132 60 96C28 81 4 75 1 54Z";
const fold = "M1 54C0 48 3 44 9 43C42 33 77 43 94 69Q75 82 60 96C28 81 4 75 1 54Z";
const shine = "M226 95Q258 111 277 128";
const smile = "M179 240C190 253 214 253 221 234";
const star = "M0-34Q6-5 33 0Q6 5 0 34Q-6 5-33 0Q-6-5 0-34";
const eyes = [146, 238];

function face(pose: Pose, blink: boolean) {
  const thinking = pose === "thinking";
  const joy = pose === "delighted";
  const laughing = pose === "happy";
  const excited = joy || laughing || (pose === "icon" && !blink) || pose === "mark";
  const gaze = eyes.map((x, i) => {
    const y = i ? 184 : 199;
    const shut = laughing || (pose === "encouraging" && i === 1);
    return `<g transform="translate(${x} ${y}) rotate(-7)">
      ${shut || blink
        ? `<path d="${shut ? "M-23 6C-18-22 16-22 23 3" : "M-17 3Q0 13 17 3"}" fill="none" stroke="${ink}" stroke-width="${shut ? 13 : 9}" stroke-linecap="round"/>`
        : `<rect x="-17.5" y="-34" width="35" height="68" rx="17.5" fill="${ink}"/>
          ${joy ? `<path fill="${cream}" transform="scale(.43 .55)" d="${star}"/>` :
            `<circle cx="-5" cy="-16" r="6" fill="#fff5e6"/>`}`}
      ${thinking ? `<path d="${i ? "M-22-54Q-1-73 21-50" : "M-22-51Q-8-61 15-60"}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>` : ""}
    </g>`;
  }).join("");
  return `${gaze}
    ${joy ? `<g fill="#e55358" opacity=".58"><ellipse cx="111" cy="236" rx="21" ry="11"/><ellipse cx="277" cy="211" rx="21" ry="11"/></g>` : ""}
    ${excited ? `<g transform="translate(199 244) rotate(-7)">
      <path d="M-29-8Q-30-14-21-13Q1-10 23-14Q32-16 30-6C26 38-26 36-29-8Z" fill="${ink}"/>
      <path d="M-17 10Q-3-1 16 10Q1 27-17 10Z" fill="#fc7273"/>
    </g>` : `<path d="${thinking ? "M184 241Q196 230 213 232" : smile}" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`}`;
}

const wave = `<path fill="${coral}" stroke="${ink}" stroke-width="4"
  d="M296 245Q335 238 359 206C371 193 348 166 363 165Q371 163 379 178L394 157Q407 143 404 162L398 176L412 164Q429 153 421 172L412 184Q431 172 429 186Q425 200 389 220Q346 269 296 261Z"/>
  <path d="M379 178Q390 187 384 198" stroke="#b8434b" stroke-width="5" fill="none"/>`;
const looseArm = `<path d="M48 244Q10 261-6 297Q-25 316-25 331Q-24 342-15 329Q-23 351-8 346Q0 356 8 334Q19 348 24 334Q27 325 24 312Q35 289 60 277"
  fill="${coral}" stroke="${ink}" stroke-width="5"/><path d="M-15 330L-9 322M-8 346L0 327" stroke="#b8434b" stroke-width="4"/>`;
const cheek = `<path d="M58 289C71 336 112 337 130 296Q146 259 131 241Q122 234 119 216Q115 203 105 210Q95 196 87 211Q76 206 75 227Q69 241 93 264L83 279"
  fill="${coral}" stroke="${ink}" stroke-width="5"/><path d="M87 211Q87 226 94 236M105 210L108 231M75 227Q77 238 83 243" stroke="#a33a44" stroke-width="4"/>`;
const otherCheek = `<path d="M257 271Q305 326 328 297Q344 278 319 244Q336 226 334 202Q334 189 325 190Q320 174 311 184Q303 180 298 195Q293 212 285 219Q269 233 281 256Z"
  fill="${coral}" stroke="${ink}" stroke-width="5"/><path d="M280 253L288 273M311 184L310 212M325 190L322 213" stroke="#a33a44" stroke-width="4"/>`;
const listen = `<path d="M51 291Q-30 311-13 230Q-27 210-16 170Q-12 155 0 163Q10 143 19 158Q31 150 33 163L27 196Q45 182 50 196Q53 203 39 215Q35 235 19 241L19 258Q32 263 44 254"
  fill="${coral}" stroke="${ink}" stroke-width="5"/><path d="M0 163L-3 190M19 158L14 188M-2 200Q6 205 8 220" stroke="#a33a44" stroke-width="5"/>`;
const chin = `<path d="M312 273Q327 319 301 325Q284 328 255 307Q239 305 223 294Q212 286 219 280Q207 273 217 267Q207 259 218 255L197 247Q184 241 191 231Q196 225 208 232L250 248Q248 223 259 225Q267 225 271 247Q278 258 286 265L295 238"
  fill="${coral}" stroke="${ink}" stroke-width="5"/><path d="M218 255L237 264M217 267L231 274M219 280L229 285" stroke="#a33a44" stroke-width="4"/>`;
const thumbs = `<path d="M34 268Q43 317 102 309Q154 320 150 296Q158 287 155 277Q161 257 131 260Q139 233 124 232Q115 230 113 248Q109 277 88 271Q71 267 66 246" fill="${coral}" stroke="${ink}" stroke-width="6"/>
  <path d="M297 246L342 242Q355 230 358 208Q358 191 370 196Q382 201 378 222Q406 217 399 237Q405 248 399 255Q400 276 371 269Q338 285 283 271Z" fill="${coral}" stroke="${ink}" stroke-width="5"/>
  <path d="M378 222Q357 229 371 239Q359 249 371 254Q363 261 371 269M371 239L390 238M371 254L390 254" stroke="${ink}" stroke-width="4"/>`;
const clap = `<path d="M284 287Q341 341 359 262Q389 245 398 221Q401 210 389 216Q403 191 389 194Q387 181 373 196Q368 184 348 209Q331 179 327 216L299 254Z" fill="${coral}" stroke="${ink}" stroke-width="5"/>
  <path d="M348 209L352 226M373 196L361 213M389 194L369 221M389 216L378 228" stroke="#a33a44" stroke-width="4"/>
  <path d="M172 307Q241 346 303 276L331 227Q341 208 327 206Q325 188 313 196Q302 187 292 203L281 222Q277 201 266 211Q259 219 263 251Q235 285 188 268" fill="${coral}" stroke="${ink}" stroke-width="6"/>
  <path d="M313 196L297 228M327 206L311 234" stroke="#a33a44" stroke-width="4"/>`;

const details: Record<Pose, string> = {
  ready: wave,
  mark: wave,
  icon: "",
  listening: `<path transform="translate(-13 0)" d="M-21 163Q-44 192-25 222M-42 143Q-78 192-45 243M-64 125Q-113 193-65 263" stroke="#ffc7bb" fill="none" stroke-width="9"/>`,
  thinking: `<g fill="#ffdfd0"><circle cx="326" cy="82" r="8"/><circle cx="357" cy="82" r="9"/><circle cx="390" cy="82" r="10"/></g>`,
  encouraging: "",
  happy: `<g transform="translate(18 22)">${clap}</g>`,
  delighted: `<path d="${star}" transform="translate(308 36) scale(1.15)" fill="#ffce61"/>
    <path d="${star}" transform="translate(349 93) scale(.65)" fill="#ffe09a"/>`,
};

export function vioArt(pose: Pose, blink = false, id = "vio") {
  const left = pose === "listening" ? 141 : pose === "icon" ? 98 : pose === "delighted" ? 93 : 76;
  const origin = `translate(${left} 46)`;
  const arms = {
    ready: looseArm,
    mark: cheek,
    icon: cheek + otherCheek,
    listening: listen,
    thinking: `<g transform="translate(-10 23)">${chin}</g>`,
    encouraging: thumbs,
    happy: `<path d="M358 152L375 120M379 169L412 146M395 190L429 191" stroke="#ffd1bc" stroke-width="8"/>`,
    delighted: "",
  };
  const base = `<defs><linearGradient id="${id}" x1="10%" y1="10%" x2="84%" y2="90%">
    <stop offset="0" stop-color="#ff7976"/><stop offset=".58" stop-color="#ff706e"/><stop offset="1" stop-color="#ff8980"/>
    </linearGradient></defs>
    <g transform="${origin}" stroke-linecap="round" stroke-linejoin="round" fill="none">
      ${pose === "delighted" ? wave + `<g transform="translate(347 -5) scale(-1 1)">${wave}</g>` : ""}
      <path d="${body}" fill="url(#${id})"/>
      <path d="${fold}" fill="#d64f50"/>
      <path d="M94 337C188 354 328 266 340 201Q303 270 184 321Q137 339 94 337Z" fill="#de5151"/>
      <path d="${shine}" stroke="#ffe0ca" stroke-width="11"/>
      ${face(pose, blink)}${arms[pose]}
    </g>`;
  const detail = details[pose] && `<g transform="${origin}" fill="none" stroke-linecap="round" stroke-linejoin="round">${details[pose]}</g>`;
  return { base, detail, behind: pose === "ready" || pose === "mark" };
}

// Cut-out facial features keep Android's single-colour themed icons legible.
export const monochrome = `<g transform="translate(98 46)">
  <path d="${body}" fill="white"/>
  <path d="${fold}" fill="black"/>
  ${eyes.map((x, i) => `<rect x="${x - 18}" y="${i ? 150 : 165}" width="36" height="68" rx="18"/>`).join("")}
  <path d="${smile}" fill="none" stroke="black" stroke-width="12" stroke-linecap="round"/>
</g>`;

export const vioSVG = (content: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 456">${content}</svg>`;

// Cream wordmark, drawn to keep the rounded letterforms independent of fonts.
export const wordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 852 156">
  <g fill="${cream}" fill-rule="evenodd">
    <path d="M3 119L25 105C37 124 68 129 80 117C94 98 68 93 48 88C21 82 6 68 6 47C6-7 87-13 113 27L94 45C78 24 38 23 36 43C34 60 57 60 80 68C130 83 124 146 69 152C38 156 14 143 3 119Z"/>
    <path d="M221 68L201 84A29 29 0 1 0 201 115L221 130C191 174 122 151 122 99C122 45 190 22 221 68Z"/>
    <path d="M334 108H255C261 130 296 135 311 118L330 134C300 168 227 154 227 98C227 28 336 22 335 99ZM255 88H307C301 61 262 61 255 88Z"/>
    <path d="M349 48H376V60C395 38 447 39 447 88V149H418V94C418 63 377 63 377 96V149H349Z"/>
    <path d="M542 48H570V149H542V139C514 168 459 149 459 98C459 47 512 27 542 58ZM487 98A28 29 0 1 0 543 98A28 29 0 1 0 487 98Z"/>
    <path d="M579 48H610L633 115L656 48H686L647 149H618Z"/>
    <rect x="696" y="48" width="29" height="101" rx="2"/><circle cx="710" cy="19" r="16"/>
    <path d="M739 99A56 54 0 1 1 851 99A56 54 0 1 1 739 99ZM767 99A28 29 0 1 0 823 99A28 29 0 1 0 767 99Z"/>
  </g>
</svg>`;
