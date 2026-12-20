(() => {
  const $ = id => document.getElementById(id);
  const themeSelect = $('theme-select');
  const wallpaperImg = document.querySelector('.wallpaper-img');
  const buttons = Array.from(document.querySelectorAll('.ws[data-page]'));
  const windowEl = $('window');
  const overview = $('overview');
  const titleText = $('window-title-text');
  const meta = $('window-meta');

  const I18N = {
    fr: {'theme.label':'thème','hero.kicker':'hex · rgb · hsl','hero.title':'Oma<span class="accent">color</span>.','hero.lead':'Pick, convertis et copie tes couleurs. Simple, rapide, style Omarchy.','label.picker':'Couleur','palette':'Palette','disclaimer':'Omacolor — outil local, rien n’est envoyé.','ov.text':'Convertisseur de couleurs.','btn.copy':'Copier'},
    en: {'theme.label':'theme','hero.kicker':'hex · rgb · hsl','hero.title':'Oma<span class="accent">color</span>.','hero.lead':'Pick, convert and copy your colors. Simple, fast, Omarchy style.','label.picker':'Color','palette':'Palette','disclaimer':'Omacolor — local tool, nothing is sent.','ov.text':'Color converter.','btn.copy':'Copy'}
  };
  function detectLang(){ const p=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||'en']; for(const l of p){ if(String(l).toLowerCase().startsWith('fr')) return 'fr'; } return 'en'; }
  const lang = detectLang();
  const t = k => (I18N[lang]&&I18N[lang][k]) || I18N.en[k] || k;
  function applyI18n(){ document.documentElement.lang=lang; document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n)); document.querySelectorAll('[data-i18n-html]').forEach(el=>el.innerHTML=t(el.dataset.i18nHtml)); document.querySelectorAll('[data-i18n-title]').forEach(el=>el.title=t(el.dataset.i18nTitle)); }

  // nav
  const labels={home:()=>'color picker', desktop:()=>'sommaire'};
  function setActive(pageId,opts={}){
    const btn=buttons.find(b=>b.dataset.page===pageId); if(!btn) return; const isDesktop=pageId==='desktop';
    buttons.forEach(b=>{const a=b.dataset.page===pageId; b.classList.toggle('active',a); b.setAttribute('aria-current',a?'page':'false');});
    if(windowEl) windowEl.classList.toggle('hidden-window', isDesktop);
    if(overview) overview.hidden=!isDesktop;
    if(isDesktop){ document.title='Omacolor — Sommaire'; if(overview&&!opts.silent){ overview.classList.remove('opening'); void overview.offsetWidth; overview.classList.add('opening'); } }
    else { titleText.textContent=labels[pageId]?labels[pageId]():pageId; meta.textContent=`${btn.dataset.index} / ${buttons.length}`; document.title=`Omacolor — ${titleText.textContent}`; if(!opts.silent){ windowEl.classList.remove('opening'); void windowEl.offsetWidth; windowEl.classList.add('opening'); } }
    history.replaceState(null,'',`#${pageId}`);
  }
  buttons.forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.page)));
  document.querySelectorAll('[data-goto]').forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.goto)));
  window.addEventListener('keydown',e=>{ if(e.target.closest('input,textarea,select')) return; if(e.key==='1') setActive('home'); if(e.key==='2') setActive('desktop'); });

  // color logic
  const picker=$('picker'), hex=$('hex'), rgb=$('rgb'), hsl=$('hsl'), preview=$('preview'), palette=$('palette');
  function clamp(n,min,max){ return Math.min(max,Math.max(min,n)); }
  function hexToRgb(h){ h=h.replace('#',''); if(h.length===3) h=h.split('').map(x=>x+x).join(''); if(h.length!==6) return null; const n=parseInt(h,16); return {r:(n>>16)&255,g:(n>>8)&255,b:n&255}; }
  function rgbToHex({r,g,b}){ const c=n=>clamp(Math.round(n),0,255).toString(16).padStart(2,'0'); return '#'+c(r)+c(g)+c(b); }
  function rgbToHsl({r,g,b}){ r/=255; g/=255; b/=255; const max=Math.max(r,g,b),min=Math.min(r,g,b); let h,s,l=(max+min)/2; if(max===min){h=s=0;} else { const d=max-min; s=l>0.5?d/(2-max-min):d/(max+min); switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;case b:h=(r-g)/d+4;break;} h/=6; } return {h:Math.round(h*360),s:Math.round(s*100),l:Math.round(l*100)}; }
  function hslToRgb({h,s,l}){ h/=360; s/=100; l/=100; let r,g,b; if(s===0){r=g=b=l;} else { const hue2rgb=(p,q,t)=>{ if(t<0) t+=1; if(t>1) t-=1; if(t<1/6) return p+(q-p)*6*t; if(t<1/2) return q; if(t<2/3) return p+(q-p)*(2/3-t)*6; return p; }; const q=l<0.5?l*(1+s):l+s-l*s; const p=2*l-q; r=hue2rgb(p,q,h+1/3); g=hue2rgb(p,q,h); b=hue2rgb(p,q,h-1/3);} return {r:Math.round(r*255),g:Math.round(g*255),b:Math.round(b*255)}; }
  function setColor(rgb){ const H=rgbToHex(rgb); const S=rgbToHsl(rgb); picker.value=H; hex.value=H; rgb.value=`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`; hsl.value=`hsl(${S.h}, ${S.s}%, ${S.l}%)`; preview.style.background=H; renderPalette(S); }
  function renderPalette(base){ palette.innerHTML=''; const vars=[{h:base.h,s:base.s,l:clamp(base.l-30,5,95)},{h:base.h,s:base.s,l:clamp(base.l-15,5,95)},{h:base.h,s:base.s,l:base.l},{h:(base.h+25)%360,s:base.s,l:base.l},{h:(base.h+180)%360,s:base.s,l:base.l}]; vars.forEach(v=>{ const rgb=hslToRgb(v); const h=rgbToHex(rgb); const b=document.createElement('button'); b.style.height='56px'; b.style.border='1px solid var(--border)'; b.style.background=h; b.style.cursor='pointer'; b.title=h; b.addEventListener('click',()=>setColor(rgb)); palette.appendChild(b); }); }
  picker.addEventListener('input', ()=>{ const c=hexToRgb(picker.value); if(c) setColor(c); });
  hex.addEventListener('input', ()=>{ const c=hexToRgb(hex.value.trim()); if(c) setColor(c); });
  rgb.addEventListener('input', ()=>{ const m=rgb.value.match(/(\d+)[^\d]+(\d+)[^\d]+(\d+)/); if(m) setColor({r:+m[1],g:+m[2],b:+m[3]}); });
  hsl.addEventListener('input', ()=>{ const m=hsl.value.match(/(\d+)[^\d]+(\d+)[^\d]+(\d+)/); if(m) setColor(hslToRgb({h:+m[1],s:+m[2],l:+m[3]})); });
  document.querySelectorAll('[data-copy]').forEach(btn=>btn.addEventListener('click',()=>{ const el=$(btn.dataset.copy); navigator.clipboard?.writeText(el.value||'').then(()=>{ const o=btn.textContent; btn.textContent='OK'; setTimeout(()=>btn.textContent=o,900); }); }));

  // theme
  const THEME_KEY='omarchy-site-theme';
  function hexToRgb2(hexv){ const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hexv||''); if(!m) return null; return {r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)}; }
  function rgba(hexv,a){ const c=hexToRgb2(hexv); if(!c) return `rgba(0,0,0,${a})`; return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`; }
  function applyTheme(theme){ const root=document.documentElement; const isLight=theme.mode==='light'; root.style.setProperty('--bg',theme.bg); root.style.setProperty('--bg-dark',theme.bgDark); root.style.setProperty('--bg-darker',theme.bgDark); root.style.setProperty('--bg-lighter',theme.bgLighter); root.style.setProperty('--bg-selection',theme.selection); root.style.setProperty('--fg',theme.fg); root.style.setProperty('--fg-dark',theme.fgDark); root.style.setProperty('--fg-light',theme.fg); root.style.setProperty('--fg-bright',theme.fgBright); root.style.setProperty('--accent',theme.accent); root.style.setProperty('--accent-soft',rgba(theme.accent,0.14)); root.style.setProperty('--accent-glow',rgba(theme.accent,0.28)); root.style.setProperty('--green',theme.green); root.style.setProperty('--cyan',theme.cyan); root.style.setProperty('--magenta',theme.magenta); root.style.setProperty('--border',theme.border); root.style.setProperty('--border-active',theme.accent); root.style.setProperty('--muted',theme.border); root.style.setProperty('--yellow',theme.yellow||'#e0af68'); root.style.setProperty('--red',theme.red||'#f7768e'); document.body.style.background=theme.bgDark; if(theme.wallpaper && wallpaperImg){ wallpaperImg.src=theme.wallpaper; } const overlay=document.querySelector('.wallpaper-overlay'); if(overlay){ overlay.style.background=isLight?`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bg,0.10)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bg,0.10)} 0%, ${rgba(theme.bgDark,0.30)} 100%)`:`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bgDark,0.08)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bgDark,0.08)} 0%, ${rgba(theme.bgDark,0.28)} 100%)`; if(wallpaperImg) wallpaperImg.style.filter=isLight?'saturate(0.85) brightness(0.95)':'saturate(0.9) brightness(0.88)'; } if(themeSelect){ themeSelect.style.background=rgba(theme.bgLighter,0.85); themeSelect.style.color=theme.fg; themeSelect.style.borderColor=theme.border; } try{ localStorage.setItem(THEME_KEY, theme.id);}catch(_){} }
  async function initThemes(){ if(!themeSelect) return; let themes=Array.isArray(window.OMARCHY_THEMES)?window.OMARCHY_THEMES:[]; if(!themes.length){ try{ const res=await fetch('assets/themes.json'); themes=await res.json(); }catch(e){ return; } } themeSelect.innerHTML=''; themes.forEach(t=>{ const opt=document.createElement('option'); opt.value=t.id; opt.textContent=t.name; themeSelect.appendChild(opt); }); const params=new URLSearchParams(location.search); const paramTheme=params.get('theme'); const saved=(()=>{try{return localStorage.getItem(THEME_KEY);}catch(_){return null;}})(); const defaultId='tokyo-night'; const initialId=(paramTheme&&themes.find(t=>t.id===paramTheme)?paramTheme:null)||(themes.find(t=>t.id===saved)?saved:defaultId); themeSelect.value=initialId; const initialTheme=themes.find(t=>t.id===initialId)||themes[0]; if(initialTheme) applyTheme(initialTheme); themeSelect.addEventListener('change',()=>{ const t=themes.find(x=>x.id===themeSelect.value); if(t) applyTheme(t); }); }

  applyI18n();
  const initial=(location.hash||'#home').replace('#',''); setActive(['home','desktop'].includes(initial)?initial:'home',{silent:true});
  initThemes();
  setColor({r:122,g:162,b:247});
})();
