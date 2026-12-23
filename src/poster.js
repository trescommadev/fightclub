/* ---------- Fight poster ---------- */
const PALETTES = ["ember", "crimson", "steel"];
const palette = r => PALETTES[ROSTER.indexOf(r) % 3];
function poster(r, small){
  const n = r.name.toUpperCase();
  const fit = small ? Math.min(42, 210 / n.length) : Math.min(110, 470 / n.length);
  const rnd = i => (hash(r.id + i) % 1000) / 1000;
  const streaks = small ? "" : [0,1,2,3,4,5,6].map(i =>
    `<i style="left:${Math.round(rnd(i)*90)}%;top:${Math.round(30 + rnd(i+9)*55)}%;width:${Math.round(30 + rnd(i+20)*90)}px"></i>`).join("");
  return `<div class="poster pal-${palette(r)}${small ? " small" : ""}" style="--nsize:${fit}px">
    <div class="stars"></div><div class="streaks">${streaks}</div>
    <img class="ph" src="${src(r.img)}" alt="${r.name}" draggable="false">
    <div class="lines"></div><div class="vignette"></div>
    <div class="neon">${n}</div><div class="sig">${r.nick}</div>
  </div>`;
}

