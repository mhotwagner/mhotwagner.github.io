// Job pictures as small SVGs, used in the interface and on the floating beacons.
const wrap = (bg, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="${bg}" stroke="#1b2347" stroke-width="5"/>${s}</svg>`, K = w => `stroke="#1b2347" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, k = K(3);
export const ICONS = {
  ring: wrap('#4fc3d9', `<circle cx="32" cy="32" r="14" fill="none" stroke="#1b2347" stroke-width="11"/><circle cx="32" cy="32" r="14" fill="none" stroke="#ffc629" stroke-width="6"/>`),
  balloon: wrap('#ffe08a', `<path d="M32 42l-2 12" ${k} fill="none"/><ellipse cx="32" cy="27" rx="13" ry="15" fill="#ef4136" ${k}/><ellipse cx="27" cy="21" rx="3" ry="5" fill="#fff9"/>`),
  bot: wrap('#ffb3a8', `<path d="M32 16v-5M22 10h20" ${k}/><rect x="16" y="17" width="32" height="28" rx="11" fill="#ef4136" ${k}/><path d="M20 24l9 5M44 24l-9 5" ${k}/><circle cx="25" cy="31" r="4" fill="#fff"/><circle cx="39" cy="31" r="4" fill="#fff"/><path d="M25 40h14" ${k}/>`),
  egg: wrap('#a9e59b', `<path d="M32 12c8 0 14 12 14 22a14 14 0 0 1-28 0c0-10 6-22 14-22z" fill="#fffdf2" ${k}/><circle cx="27" cy="28" r="3.5" fill="#ff8ad0"/><circle cx="37" cy="35" r="4" fill="#4fc3d9"/><circle cx="28" cy="40" r="3" fill="#ffc629"/>`),
  zigzag: wrap('#ffa45c', `<path d="M23 50c12-6-8-12 6-19s-2-10 10-18" fill="none" stroke="#1b2347" stroke-width="13" stroke-linecap="round"/><path d="M23 50c12-6-8-12 6-19s-2-10 10-18" fill="none" stroke="#5fe0ff" stroke-width="7" stroke-linecap="round"/>`),
  volcano: wrap('#8fd3ff', `<path d="M12 48l13-24h14l13 24z" fill="#6b4a56" ${k}/><path d="M25 24h14l3 8-5-2-4 8-4-7-6 2z" fill="#ff7a1a"/><rect x="24" y="11" width="16" height="13" rx="3" fill="#e0ab70" ${k}/>`),
  battery: wrap('#c9b8ff', `<rect x="20" y="17" width="24" height="33" rx="5" fill="#4bd97f" ${k}/><rect x="27" y="11" width="10" height="6" fill="#fff" ${k}/><path d="M34 22l-8 12h6l-2 10 8-13h-6z" fill="#fff" ${K(2)}/>`),
  boss: wrap('#ffd23c', `<ellipse cx="32" cy="32" rx="22" ry="17" fill="#b3263a" ${k}/><path d="M16 21l13 7M48 21l-13 7" ${K(4)}/><circle cx="24" cy="30" r="4" fill="#fff"/><circle cx="40" cy="30" r="4" fill="#fff"/><path d="M20 38h24l-4 6-4-5-4 6-4-6-4 5z" fill="#fff" ${K(2)}/>`),
  moon: wrap('#2f2a68', `<circle cx="32" cy="32" r="16" fill="#fff3c9" ${k}/><circle cx="27" cy="27" r="4" fill="#d9cda3"/><circle cx="38" cy="36" r="5" fill="#d9cda3"/><circle cx="37" cy="24" r="2.4" fill="#d9cda3"/>`),
  brawl: wrap('#ff8ad0', `<path d="M32 10l5 12 12-5-5 12 12 5-12 5 4 12-12-5-4 10-5-11-12 5 5-12-12-4 12-6-5-12 12 5z" fill="#ffc629" ${k}/>`),
  home: wrap('#fff6e4', `<path d="M14 34l18-17 18 17v14H14z" fill="#ef4136" ${k}/><rect x="24" y="34" width="16" height="14" fill="#1b2347"/>`),
};
