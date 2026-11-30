// Animált háttér a családi naptárakhoz: három kis figura kéz a kézben a havon.
// A kinézet a config.js FAMILY.figures listájából jön (balról jobbra).
(function () {
  const F = (window.KALENDAR_CONFIG || {}).FAMILY;
  if (!F || !F.figures) return;
  document.body.classList.add("family");

  const SKIN = "#ffd9c2", INK = "#3b2a22";
  const GAP = 96, X0 = 114, GROUND = 196;

  // Kar: a vállnál forog. A külső kar integet, a belsők a szomszéd kezét fogják.
  function arm(x, angle, o, waveDir) {
    return `<g transform="translate(${x},-64) rotate(${angle})">
      <g class="${waveDir ? "arm wave" : "arm"}" style="--dir:${waveDir || 0}">
        <rect x="-5" y="-2" width="10" height="32" rx="5" fill="${o.coat}"/>
        <circle cx="0" cy="33" r="6.5" fill="${o.mitten || o.hat}"/>
      </g></g>`;
  }

  function figure(o, i, n) {
    const s = o.kind === "dad" ? 1.1 : o.kind === "mom" ? 1.05 : 1;
    const long = o.kind === "girl", mid = o.kind === "mom";
    const left = i === 0 ? arm(-17, 25, o, 1) : arm(-17, 68, o, 0);
    const right = i === n - 1 ? arm(17, -25, o, -1) : arm(17, -68, o, 0);
    const backHair = long
      ? `<path d="M-31,-102 Q-38,-58 -22,-54 L22,-54 Q38,-58 31,-102 Z" fill="${o.hair}"/>`
      : mid ? `<path d="M-32,-102 Q-36,-74 -24,-70 L24,-70 Q36,-74 32,-102 Z" fill="${o.hair}"/>` : "";
    const sideHair = long || mid
      ? `<rect x="-32" y="-108" width="9" height="${long ? 34 : 26}" rx="4.5" fill="${o.hair}"/>
         <rect x="23" y="-108" width="9" height="${long ? 34 : 26}" rx="4.5" fill="${o.hair}"/>`
      : `<rect x="-31" y="-108" width="7" height="12" rx="3.5" fill="${o.hair}"/>
         <rect x="24" y="-108" width="7" height="12" rx="3.5" fill="${o.hair}"/>`;
    const beard = o.beard
      ? `<path d="M-25,-98 Q-24,-68 0,-66 Q24,-68 25,-98 Q14,-84 0,-85 Q-14,-84 -25,-98 Z" fill="${o.beard}"/>` : "";
    const glasses = o.glasses
      ? `<g fill="none" stroke="${INK}" stroke-width="1.8"><circle cx="-10" cy="-98" r="7.5"/><circle cx="10" cy="-98" r="7.5"/><path d="M-2.5,-98 h5"/></g>` : "";
    return `<g transform="translate(${X0 + i * GAP},${GROUND}) scale(${s})">
      <g class="fig" style="--i:${i}">
        <ellipse cx="0" cy="0" rx="26" ry="5" fill="rgba(0,0,0,.12)"/>
        ${backHair}
        <rect x="-12" y="-26" width="9" height="22" rx="3" fill="#3b3b4f"/>
        <rect x="3" y="-26" width="9" height="22" rx="3" fill="#3b3b4f"/>
        <ellipse cx="-8" cy="-4" rx="8.5" ry="5" fill="#6b4329"/>
        <ellipse cx="8" cy="-4" rx="8.5" ry="5" fill="#6b4329"/>
        ${left}${right}
        <path d="M-24,-24 Q-27,-60 -14,-72 L14,-72 Q27,-60 24,-24 Z" fill="${o.coat}"/>
        <rect x="-26" y="-29" width="52" height="8" rx="4" fill="#fff" opacity=".92"/>
        <circle cx="0" cy="-56" r="2.2" fill="#f6dc9c"/><circle cx="0" cy="-44" r="2.2" fill="#f6dc9c"/>
        <g transform="translate(9,-72)"><g class="scarf-end"><rect x="-4" y="0" width="9" height="22" rx="3" fill="${o.scarf}"/></g></g>
        <rect x="-17" y="-79" width="34" height="10" rx="5" fill="${o.scarf}"/>
        <g class="head" style="--i:${i}">
          <circle cx="0" cy="-100" r="30" fill="${SKIN}"/>
          ${sideHair}
          ${beard}
          <g class="eyes" style="--i:${i}">
            <ellipse cx="-10" cy="-98" rx="3.3" ry="4.2" fill="${INK}"/><ellipse cx="10" cy="-98" rx="3.3" ry="4.2" fill="${INK}"/>
            <circle cx="-9" cy="-99.5" r="1.1" fill="#fff"/><circle cx="11" cy="-99.5" r="1.1" fill="#fff"/>
          </g>
          ${glasses}
          <circle cx="-18" cy="-88" r="5" fill="#ff8fa3" opacity=".55"/><circle cx="18" cy="-88" r="5" fill="#ff8fa3" opacity=".55"/>
          <path d="M-6,-86 Q0,-80 6,-86" fill="none" stroke="${o.beard ? "#fff7ea" : INK}" stroke-width="2" stroke-linecap="round"/>
          <path d="M-32,-108 Q-31,-141 0,-143 Q31,-141 32,-108 Z" fill="${o.hat}"/>
          <rect x="-33.5" y="-115" width="67" height="12" rx="6" fill="${o.brim || "#fff"}"/>
          <circle class="pom" cx="0" cy="-146" r="8.5" fill="${o.pom || "#fff"}"/>
        </g>
      </g></g>`;
  }

  // kis fenyő balra, hóember jobbra
  const tree = `<g transform="translate(34,${GROUND})">
    <rect x="-4" y="-14" width="8" height="14" fill="#6b4329"/>
    <path d="M0,-92 L22,-52 H12 L28,-14 H-28 L-12,-52 H-22 Z" fill="#2e6a4f"/>
    <circle cx="-8" cy="-40" r="3" fill="#ff5d6c"/><circle cx="10" cy="-28" r="3" fill="#ffd166"/><circle cx="4" cy="-60" r="3" fill="#7cc6ff"/>
    <path class="star" d="M0,-104 l3.5,7 7.5,1 -5.5,5 1.5,7.5 -7,-3.5 -7,3.5 1.5,-7.5 -5.5,-5 7.5,-1 Z" fill="#ffd166"/></g>`;
  const x2 = X0 + (F.figures.length - 1) * GAP + 80;
  const snowman = `<g transform="translate(${x2},${GROUND})">
    <circle cx="0" cy="-18" r="18" fill="#fff"/><circle cx="0" cy="-48" r="13" fill="#fff"/>
    <circle cx="-4" cy="-51" r="1.8" fill="${INK}"/><circle cx="4" cy="-51" r="1.8" fill="${INK}"/>
    <path d="M0,-47 l9,2 -9,2 Z" fill="#f08a3c"/>
    <rect x="-10" y="-70" width="20" height="10" rx="2" fill="#3b3b4f"/><rect x="-14" y="-62" width="28" height="4" rx="2" fill="#3b3b4f"/>
    <rect x="-13" y="-38" width="26" height="5" rx="2.5" fill="#c9343f"/></g>`;

  const n = F.figures.length;
  const hearts = Array.from({ length: 5 }, (_, k) =>
    `<text class="float" x="${X0 + ((k * 1.7) % n) * GAP / 1.0}" y="${GROUND - 150}" style="--k:${k}">${k % 2 ? "❤️" : "✨"}</text>`).join("");
  const width = x2 + 40;

  const scene = document.createElement("div");
  scene.className = "family-scene";
  scene.setAttribute("aria-hidden", "true");
  scene.innerHTML = `<svg viewBox="0 0 ${width} 206" preserveAspectRatio="xMidYMax meet">
    ${tree}${snowman}
    <g class="crowd">${F.figures.map((o, i) => figure(o, i, n)).join("")}</g>
    ${hearts}</svg>`;
  document.querySelector(".hills").after(scene);
})();
