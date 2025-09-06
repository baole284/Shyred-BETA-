(function(){
  if (window.__GlobalPlayerLoaded) return; window.__GlobalPlayerLoaded = true;
  const BUS = new EventTarget();
  const storage = {
    get(k, d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch{ return d; } },
    set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
  };

  // PWA registration (idempotent)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(()=>{});
  }

  // HTMLAudio + WebAudio graph with EQ and crossfade
  const AudioContext_ = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let analyser = null;
  const graph = ()=>{
    if (ctx) return ctx;
    ctx = new AudioContext_();
    return ctx;
  };

  function makeChain(audio){
    const c = graph();
    const src = c.createMediaElementSource(audio);
    const gain = c.createGain(); gain.gain.value = 1;
    // EQ: bass (lowshelf), vocal (peaking mid), treble (highshelf)
    const bass = c.createBiquadFilter(); bass.type='lowshelf'; bass.frequency.value=150; bass.gain.value = storage.get('gp_eq_bass', 0);
    const vocal = c.createBiquadFilter(); vocal.type='peaking'; vocal.frequency.value=1200; vocal.Q.value=1; vocal.gain.value = storage.get('gp_eq_vocal', 0);
    const treble = c.createBiquadFilter(); treble.type='highshelf'; treble.frequency.value=3500; treble.gain.value = storage.get('gp_eq_treble', 0);
    analyser = analyser || c.createAnalyser(); analyser.fftSize = 512;
    src.connect(bass); bass.connect(vocal); vocal.connect(treble); treble.connect(analyser); analyser.connect(gain); gain.connect(c.destination);
    return {gain, bass, vocal, treble};
  }

  // Notification helper
  async function notify(title, body){ try{
    if (!('Notification' in window)) return;
    if (Notification.permission==='default') await Notification.requestPermission();
    if (Notification.permission==='granted') new Notification(title, { body, icon:'/favicon.ico' });
  }catch{} }

  // Cache recent audios for offline replay
  async function cacheAudio(url){ try{
    if (!('caches' in window)) return;
    const cache = await caches.open('gp-audio-v1');
    const req = new Request(url, {mode:'cors'});
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
  }catch{} }
  async function getCached(url){ try{ const cache=await caches.open('gp-audio-v1'); const res=await cache.match(url); return res?URL.createObjectURL(await res.blob()):null; }catch{ return null; } }

  // Core state
  const state = {
    queue: storage.get('gp_queue', []),
    i: storage.get('gp_i', -1),
    pos: 0,
    shuffle: storage.get('gp_shuffle', false),
    repeat: storage.get('gp_repeat', 'none'), // none | one | all
    vol: storage.get('gp_vol', 1),
    quality: storage.get('gp_quality', '320'), // '128'|'320'|'flac'
    sleepAt: storage.get('gp_sleepAt', 0),
  };

  // Two audio elements for crossfade
  const a1 = new Audio(); a1.crossOrigin='anonymous'; a1.preload='auto'; a1.loop=false;
  const a2 = new Audio(); a2.crossOrigin='anonymous'; a2.preload='auto'; a2.loop=false;
  [a1,a2].forEach(a=> a.addEventListener('timeupdate', ()=>{
    BUS.dispatchEvent(new CustomEvent('gp:time', {detail:{ct:a.currentTime||0, dt:a.duration||0, paused:a.paused}}));
  }));
  a1.volume = 1; a2.volume = 0;
  let using = 1; // 1=>a1 active output
  let chain1 = null, chain2 = null;

  function ensureChains(){ try{
    if (!chain1){ chain1 = makeChain(a1); chain1.gain.gain.value = using===1?state.vol:0; }
    if (!chain2){ chain2 = makeChain(a2); chain2.gain.gain.value = using===2?state.vol:0; }
  }catch(e){}}

  function currentAudio(){ return using===1 ? a1 : a2; }
  function standbyAudio(){ return using===1 ? a2 : a1; }
  function currentChain(){ return using===1 ? chain1 : chain2; }
  function standbyChain(){ return using===1 ? chain2 : chain1; }

  // Mini player UI
  const ui = document.createElement('div');
  ui.id = 'gp-mini';
  ui.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147482999;display:flex;align-items:center;gap:10px;background:rgba(10,11,26,.92);border:1px solid rgba(180,71,235,.3);backdrop-filter:blur(10px);padding:8px 10px;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.35)';
  ui.innerHTML = `
    <button id="gp-prev" title="Prev" style="background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer">⏮</button>
    <button id="gp-pp" title="Play/Pause" style="background:linear-gradient(45deg,#b447eb,#2b6cee);border:0;color:#fff;border-radius:999px;width:36px;height:36px;cursor:pointer">▶</button>
    <button id="gp-next" title="Next" style="background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer">⏭</button>
    <div id="gp-title" style="max-width:220px;color:#e5e7eb;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Chưa phát</div>
    <div id="gp-open" title="Open Music Hub" style="margin-left:6px;cursor:pointer;color:#cbd5e1">🎵</div>
  `;
  document.addEventListener('DOMContentLoaded', ()=> document.body.appendChild(ui));
  ui.querySelector('#gp-open').addEventListener('click', ()=>{ location.href = '/Music_Hub.html'; });

  // Voice search (simple)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function voiceSearch(){ if(!SR) return; const r=new SR(); r.lang='vi-VN'; r.onresult=(e)=>{ const t=Array.from(e.results).map(r=>r[0].transcript).join(' '); BUS.dispatchEvent(new CustomEvent('gp:voice',{detail:t})); }; r.start(); }

  // Lyrics sync
  function parseLRC(lrc){
    const out=[]; if(!lrc) return out;
    lrc.split(/\r?\n/).forEach(line=>{ const m=line.match(/\[(\d+):(\d+)(?:\.(\d+))?\](.*)/); if(m){ const s=+m[1]*60 + +m[2] + (+m[3]||0)/100; out.push({t:s, text:m[4].trim()}); }});
    return out.sort((a,b)=>a.t-b.t);
  }

  // Queue ops
  function resolveSrc(track){
    const q=state.quality;
    if (track.sources && track.sources[q]) return track.sources[q];
    if (track.url) return track.url; // fallback
    const any = track.sources && Object.values(track.sources)[0];
    return any || '';
  }

  async function load(i, {autoplay=true, crossfade=true}={}){
    if (i<0 || i>=state.queue.length) return;
    ensureChains();
    state.i = i; storage.set('gp_i', state.i);
    const track = state.queue[state.i];
    const src = resolveSrc(track);
    const standby = standbyAudio(); const standbyC = standbyChain();
    try{ const cached = await getCached(src); standby.src = cached || src; }catch{ standby.src = src; }
    standby.currentTime = 0; standby.pause(); await standby.load?.();
    const durReady = new Promise(res=> standby.onloadedmetadata = ()=> res()); await durReady.catch(()=>{});
    // Crossfade
    const FADE = crossfade? 1.8 : 0;
    if (autoplay){
      await graph().resume().catch(()=>{});
      standby.play().catch(()=>{});
      const from = currentChain(); const to = standbyC; const step = 30; const steps = Math.max(1, Math.floor(FADE*1000/step));
      const fromStart = Date.now();
      let k=0; const iv = setInterval(()=>{
        k++; const p = Math.min(1, k/steps);
        if (from) from.gain.gain.value = (1-p)*state.vol;
        if (to) to.gain.gain.value = p*state.vol;
        if (p>=1){ clearInterval(iv); currentAudio().pause(); using = (using===1?2:1); BUS.dispatchEvent(new Event('gp:changed')); notify('Đang phát', `${track.title} — ${track.artist||''}`); cacheAudio(src); }
      }, step);
    } else {
      using = (using===1?2:1); currentChain().gain.gain.value = state.vol; standby.pause();
    }
    updateMini();
  }

  function next(){
    if (state.queue.length===0) return;
    if (state.repeat==='one') return seek(0);
    if (state.shuffle){
      let ni = Math.floor(Math.random()*state.queue.length);
      if (ni===state.i) ni = (ni+1)%state.queue.length;
      return load(ni);
    }
    let ni = state.i+1;
    if (ni>=state.queue.length){ if (state.repeat==='all') ni=0; else return; }
    load(ni);
  }
  function prev(){ if (currentAudio().currentTime>3) return seek(0); const ni = Math.max(0, state.i-1); load(ni, {autoplay:true}); }
  function playPause(){ ensureChains(); const a=currentAudio(); if (a.paused){ graph().resume().catch(()=>{}); a.play().catch(()=>{}); currentChain().gain.gain.value = state.vol; } else { a.pause(); } updateMini(); }
  function seek(sec){ const a=currentAudio(); a.currentTime = Math.max(0, Math.min(a.duration||0, sec)); }
  function setVolume(v){ state.vol = Math.max(0, Math.min(1, v)); storage.set('gp_vol', state.vol); if (currentChain()) currentChain().gain.gain.value = state.vol; }

  // Sleep timer
  function setSleep(minutes){ if (!minutes){ state.sleepAt=0; storage.set('gp_sleepAt',0); return; } state.sleepAt = Date.now() + minutes*60000; storage.set('gp_sleepAt', state.sleepAt); }
  setInterval(()=>{ if (state.sleepAt && Date.now()>=state.sleepAt){ currentAudio().pause(); state.sleepAt=0; storage.set('gp_sleepAt',0); notify('Sleep timer','Đã dừng nhạc'); } }, 1000);

  // EQ controls API
  const EQ = {
    set(b,v){ ensureChains(); if (b==='bass'){ chain1&&(chain1.bass.gain.value=v); chain2&&(chain2.bass.gain.value=v); storage.set('gp_eq_bass', v); }
               if (b==='vocal'){ chain1&&(chain1.vocal.gain.value=v); chain2&&(chain2.vocal.gain.value=v); storage.set('gp_eq_vocal', v); }
               if (b==='treble'){ chain1&&(chain1.treble.gain.value=v); chain2&&(chain2.treble.gain.value=v); storage.set('gp_eq_treble', v); } },
  };

  // Expose API
  const API = {
    BUS,
    state,
    queue(list){ state.queue = Array.isArray(list)? list.slice():[]; storage.set('gp_queue', state.queue); if (state.i<0 && state.queue.length) load(0, {autoplay:false,crossfade:false}); updateMini(); },
    add(t){ state.queue.push(t); storage.set('gp_queue', state.queue); updateMini(); },
    play(i){ if (typeof i==='number') return load(i); if (state.i<0) return load(0); playPause(); },
    next, prev, playPause, seek, setVolume,
    shuffle(v){ state.shuffle = v; storage.set('gp_shuffle', v); },
    repeat(mode){ state.repeat = mode; storage.set('gp_repeat', mode); },
    quality(q){
      try{ const u=JSON.parse(localStorage.getItem('shyred_current_user')||'null'); if(q==='flac' && !(u&&u.isPremium)){ alert('FLAC yêu cầu Premium'); return; } }catch{}
      state.quality = q; storage.set('gp_quality', q); if (state.i>=0) load(state.i, {autoplay:!currentAudio().paused, crossfade:false});
    },
    sleep(minutes){ setSleep(minutes); },
    eq: EQ,
    useLyrics(lrc){ API._lyrics = parseLRC(lrc||''); BUS.dispatchEvent(new Event('gp:lyrics')); },
    voiceSearch,
    analyser(){ ensureChains(); return analyser; },
    current(){ return state.queue[state.i]||null; },
    time(){ const a=currentAudio(); return {currentTime:a.currentTime||0, duration:a.duration||0, paused:a.paused}; },
  };
  window.GlobalPlayer = API;

  // UI bindings
  function updateMini(){
    const t = state.queue[state.i];
    ui.querySelector('#gp-title').textContent = t ? `${t.title} — ${t.artist||''}` : 'Chưa phát';
    ui.querySelector('#gp-pp').textContent = currentAudio().paused? '▶' : '⏸';
  }
  ui.querySelector('#gp-prev').addEventListener('click', prev);
  ui.querySelector('#gp-next').addEventListener('click', next);
  ui.querySelector('#gp-pp').addEventListener('click', playPause);

  // Track end handling
  [a1,a2].forEach(a=> a.addEventListener('ended', next));

  // Restore previous queue
  if (state.queue.length){ updateMini(); }

})();
