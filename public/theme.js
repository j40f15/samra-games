// ألوان سمرة: كل لاعب يختار لونه، ويتحفظ في جواله بس
const THEME_KEYS = ['bg', 'sand2', 'ink', 'mute', 'wine', 'wine2', 'clay', 'ochre', 'cream', 'panel', 'panel2', 'line'];
const THEMES = {
  samra:    { name: 'سمرة',      c: '#efe3cc #e6d5b5 #2e2a26 #7d6a55 #7a2a1e #5a1c13 #c8743c #e0a95c #fbf5ea #f8f0e0 #f3e7d1 #d9c3a0' },
  nakhl:    { name: 'نخيل',      c: '#e9e6d3 #dcd8bf #26302a #66705f #2f5d3a #1c3b24 #8a9a4a #d4b25a #fafaf0 #f5f3e6 #ece9d6 #cfc9a8' },
  bahr:     { name: 'بحر',       c: '#e4ebec #d3dfe1 #1f2d36 #5d6f78 #1f4e6e #12324a #3f8a9a #e0b860 #f7fafa #f2f6f6 #e8eff0 #c4d3d7' },
  ward:     { name: 'ورد طايفي', c: '#f3e3e3 #e9d2d4 #33232a #7f6169 #9a2f5a #641d3a #d0708a #e8b07a #fdf6f6 #faf0f0 #f4e4e6 #e1c3c8' },
  qahwa:    { name: 'قهوة',      c: '#e8ddd0 #dacbb8 #2b211b #766455 #5a3a24 #3a2414 #a0703f #d6a65e #faf5ee #f5ede2 #ede2d3 #d2bfa6' },
  khuzama:  { name: 'خزامى',     c: '#e9e4ef #dbd3e4 #2a2433 #6d6479 #5b3d7a #3b2552 #9c7bb8 #e2b35e #faf8fc #f5f2f8 #ece7f2 #cdc3da' },
};

function themeVars(id) {
  const vals = (THEMES[id] || THEMES.samra).c.split(' ');
  return Object.fromEntries(THEME_KEYS.map((k, i) => [k, vals[i]]));
}

const svgUrl = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

function applyTheme(id) {
  if (!THEMES[id]) id = 'samra';
  const v = themeVars(id);
  const root = document.documentElement;
  for (const k of THEME_KEYS) root.style.setProperty('--' + k, v[k]);
  // شريط السدو ونقشة الخلفية بألوان الثيم
  root.style.setProperty('--sadu', svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='12'><rect width='24' height='12' fill='${v.wine}'/><path d='M0 0 L6 6 L0 12 Z M24 0 L18 6 L24 12 Z' fill='${v.ochre}'/><path d='M12 2 L16 6 L12 10 L8 6 Z' fill='${v.cream}'/></svg>`));
  root.style.setProperty('--pattern', svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><g fill='none' stroke='${v.wine}' stroke-width='1.2'><path d='M24 4 L44 24 L24 44 L4 24 Z'/><path d='M24 14 L34 24 L24 34 L14 24 Z'/></g><circle cx='24' cy='24' r='2' fill='${v.wine}'/></svg>`));
  root.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = v.bg;
  try { localStorage.setItem('samra-theme', id); } catch (e) {}
}

function openThemes() {
  const cur = document.documentElement.dataset.theme;
  $('modalBody').innerHTML = `<h2>🎨 اختر لونك</h2><p class="mute">اللون يتغير عندك أنت بس.</p><div class="themes">${
    Object.entries(THEMES).map(([id, t]) => {
      const v = themeVars(id);
      return `<button class="theme-opt${id === cur ? ' sel' : ''}" onclick="applyTheme('${id}'); openThemes()" style="--t1:${v.wine};--t2:${v.ochre};--t3:${v.bg};--t4:${v.clay}">
        <span class="sw"><i></i><i></i><i></i></span><b>${t.name}</b></button>`;
    }).join('')}</div>`;
  $('modal').classList.remove('hidden');
}

try { applyTheme(localStorage.getItem('samra-theme')); } catch (e) { applyTheme('samra'); }
