(function(){
  if (window.__uxAssistLoaded) return; window.__uxAssistLoaded = true;

  // Utilities
  const isSameOrigin = (url)=>{ try{ const u=new URL(url, location.href); return u.origin===location.origin; }catch{ return false; } };
  const getUser = ()=> JSON.parse(localStorage.getItem('shyred_current_user')||'null');
  const setUser = (u)=> localStorage.setItem('shyred_current_user', JSON.stringify(u));
  const isGuest = ()=> { const u=getUser(); return !!(u && u.isGuest); };
  const get = (k, d)=>{ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch{ return d; } };
  const set = (k, v)=> localStorage.setItem(k, JSON.stringify(v));
  const now = ()=> new Date();

  // Styles
  const style = document.createElement('style');
  style.textContent = `
  .sr-transition-overlay{position:fixed;inset:0;pointer-events:none;background:radial-gradient( 1200px 600px at 80% 20%, rgba(180,71,235,.25) 0%, rgba(43,108,238,.2) 30%, rgba(10,11,26,.98) 70% );opacity:0;transform:scale(1.02);transition:opacity .45s ease, transform .45s ease;z-index:2147482998}
  .sr-transition-overlay.active{opacity:1;transform:scale(1)}
  .sr-robot{position:fixed;left:0;top:0;width:58px;height:58px;border-radius:50%;background:linear-gradient(145deg,#1b1c30,#0a0b1a);border:2px solid rgba(180,71,235,.6);box-shadow:0 10px 30px rgba(180,71,235,.25), inset 0 0 20px rgba(180,71,235,.18);display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;z-index:2147483000;transition:transform .2s ease}
  .sr-robot:hover{transform:translateY(-2px)}
  .sr-robot-face{position:relative;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 30% 30%, #6ee7ff, #3b82f6);box-shadow:0 0 12px rgba(59,130,246,.6)}
  .sr-robot-eye{position:absolute;top:11px;width:6px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.8)}
  .sr-robot-eye.left{left:8px}
  .sr-robot-eye.right{right:8px}
  .sr-robot-mouth{position:absolute;left:50%;bottom:8px;width:12px;height:6px;border-radius:0 0 12px 12px;background:#fff;transform:translateX(-50%)}
  .sr-robot-face[data-mood='happy']{background:radial-gradient(circle at 30% 30%, #a7f3d0, #10b981)}
  .sr-robot-face[data-mood='sad']{background:radial-gradient(circle at 30% 30%, #93c5fd, #3b82f6)}
  .sr-robot-face[data-mood='cry']::after{content:'';position:absolute;right:6px;top:16px;width:6px;height:10px;border-radius:3px;background:#60a5fa;box-shadow:0 0 8px #60a5fa;animation:sr-tear 1.2s linear infinite}
  @keyframes sr-tear{0%{transform:translateY(0);opacity:1}100%{transform:translateY(8px);opacity:0}}
  .sr-robot-face[data-mood='hello']{background:radial-gradient(circle at 30% 30%, #fde68a, #f59e0b)}
  .sr-robot-face[data-mood='hello'] .sr-robot-mouth{width:14px;height:8px;border-radius:12px;background:#fff}
  .sr-robot-face[data-mood='happy'] .sr-robot-mouth{height:8px;border-radius:0 0 12px 12px}
  .sr-robot-face[data-mood='sad'] .sr-robot-mouth{height:8px;border-radius:12px 12px 0 0;bottom:6px}
  .sr-robot-bubble{position:fixed;max-width:240px;right:88px;bottom:88px;background:rgba(10,11,26,.92);color:#e5e7eb;border:1px solid rgba(180,71,235,.35);padding:10px 12px;border-radius:12px;font-size:12px;line-height:1.4;box-shadow:0 10px 30px rgba(0,0,0,.35);z-index:2147483000;opacity:0;transform:translateY(6px);transition:all .2s ease}
  .sr-robot-bubble.active{opacity:1;transform:translateY(0)}
  .sr-robot-panel{position:fixed;right:18px;bottom:90px;width:360px;max-height:70vh;display:none;background:rgba(10,11,26,.92);backdrop-filter:blur(10px);border:1px solid rgba(180,71,235,.35);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.4);z-index:2147483000;overflow:hidden}
  .sr-robot-panel.active{display:block;animation:srPanelIn .2s ease both}
  @keyframes srPanelIn{from{transform:translateY(10px);opacity:0}to{transform:translateY(0);opacity:1}}
  .sr-robot-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(180,71,235,.2)}
  .sr-robot-title{font-weight:700;font-size:14px;color:#e5e7eb}
  .sr-tabs{display:flex;gap:6px}
  .sr-tab{font-size:11px;color:#cbd5e1;background:rgba(180,71,235,.12);border:1px solid rgba(180,71,235,.35);padding:4px 8px;border-radius:8px;cursor:pointer}
  .sr-tab.active{background:rgba(180,71,235,.35);color:white}
  .sr-robot-body{padding:8px;display:flex;flex-direction:column;gap:10px}
  .sr-section{display:none;max-height:50vh;overflow:auto;padding:4px}
  .sr-section.active{display:block}
  .sr-chat{display:flex;flex-direction:column;gap:8px}
  .sr-chat-messages{display:flex;flex-direction:column;gap:6px;max-height:42vh;overflow:auto}
  .sr-msg{display:flex;gap:8px;align-items:flex-start}
  .sr-msg.bot .b{background:rgba(59,130,246,.15);border:1px solid rgba(59,130,246,.35)}
  .sr-msg.user .b{background:rgba(180,71,235,.15);border:1px solid rgba(180,71,235,.35)}
  .sr-msg .b{padding:8px 10px;border-radius:10px;color:#e5e7eb;white-space:pre-wrap}
  .sr-robot-input{display:flex;gap:8px}
  .sr-robot-input input{flex:1;background:#0f1126;border:1px solid rgba(180,71,235,.35);color:#e5e7eb;border-radius:10px;padding:10px}
  .sr-robot-input button{background:linear-gradient(45deg,#b447eb,#2b6cee);border:none;color:white;border-radius:10px;padding:10px 12px;cursor:pointer}
  .sr-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .sr-tool{background:rgba(255,255,255,.06);border:1px solid rgba(180,71,235,.25);padding:10px;border-radius:10px;color:#e5e7eb;font-size:12px;cursor:pointer}
  .sr-notes textarea{width:100%;min-height:160px;background:#0f1126;border:1px solid rgba(180,71,235,.35);color:#e5e7eb;border-radius:10px;padding:10px}
  .sr-todos .row{display:flex;align-items:center;gap:6px;margin-bottom:6px}
  .sr-timers .row{display:flex;align-items:center;gap:6px;margin-bottom:6px}
  .sr-footer{display:flex;gap:8px;justify-content:flex-end;padding:6px 8px;border-top:1px solid rgba(180,71,235,.2)}
  .sr-handle{width:12px;height:12px;border:1px solid rgba(180,71,235,.35);border-radius:3px;cursor:nwse-resize}
  .sr-guest-banner{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;background:rgba(255,255,255,.06);color:#e5e7eb;border:1px solid rgba(180,71,235,.35);padding:8px 12px;border-radius:10px;z-index:2147482998;font-size:12px}
  .sr-confetti{position:fixed;width:8px;height:8px;border-radius:50%;pointer-events:none;z-index:2147483000}
  `;
  document.head.appendChild(style);

  // Overlay
  const overlay = document.createElement('div');
  overlay.className = 'sr-transition-overlay';
  document.body.appendChild(overlay);

  // Robot
  const robot = document.createElement('div');
  robot.className = 'sr-robot';
  robot.innerHTML = `<div class="sr-robot-face" data-mood="hello"><div class="sr-robot-eye left"></div><div class="sr-robot-eye right"></div><div class="sr-robot-mouth"></div></div>`;
  document.body.appendChild(robot);
  const face = robot.querySelector('.sr-robot-face');
  const bubble = document.createElement('div');
  bubble.className = 'sr-robot-bubble';
  document.body.appendChild(bubble);

  // Panel
  const panel = document.createElement('div');
  panel.className = 'sr-robot-panel';
  panel.innerHTML = `
    <div class="sr-robot-header">
      <div style="display:flex;align-items:center;gap:8px">
        <div class="sr-robot-face" style="width:20px;height:20px;box-shadow:none"><div class="sr-robot-eye left" style="top:6px"></div><div class="sr-robot-eye right" style="top:6px"></div></div>
        <div class="sr-robot-title">SHY Assistant</div>
      </div>
      <div class="sr-tabs">
        <button class="sr-tab sr-tab-chat active" data-tab="chat">Chat</button>
        <button class="sr-tab" data-tab="tools">Tools</button>
        <button class="sr-tab" data-tab="notes">Notes</button>
        <button class="sr-tab" data-tab="todos">Tasks</button>
        <button class="sr-tab" data-tab="timers">Timers</button>
        <button class="sr-tab" data-tab="settings">Settings</button>
      </div>
    </div>
    <div class="sr-robot-body">
      <div class="sr-section sr-section-chat active">
        <div class="sr-chat">
          <div class="sr-chat-messages" id="srChatMessages"></div>
          <div class="sr-robot-input">
            <input id="srRobotInput" placeholder="vd: đi tới video, nhắc tôi 10m uống nước, calc 2+2, coin" />
            <button id="srRobotSend">Gửi</button>
            <button id="srRobotMic" title="Voice">🎤</button>
          </div>
        </div>
      </div>
      <div class="sr-section sr-section-tools">
        <div class="sr-tools" id="srTools"></div>
      </div>
      <div class="sr-section sr-section-notes">
        <div class="sr-notes">
          <textarea id="srNotes" placeholder="Ghi chú của bạn..."></textarea>
          <div class="sr-footer">
            <button id="srNotesSave">Lưu</button>
            <button id="srNotesCopy">Copy</button>
            <button id="srNotesClear">Xoá</button>
          </div>
        </div>
      </div>
      <div class="sr-section sr-section-todos">
        <div class="sr-todos">
          <div class="row"><input id="srTodoText" placeholder="Thêm việc cần làm..." style="flex:1"/><button id="srTodoAdd">Thêm</button></div>
          <div id="srTodoList"></div>
        </div>
      </div>
      <div class="sr-section sr-section-timers">
        <div class="sr-timers">
          <div class="row"><button id="srTimer5">Timer 5m</button><button id="srPomodoro">Pomodoro</button><button id="srStopwatchStart">Stopwatch</button></div>
          <div id="srTimersStatus" style="font-size:12px;color:#9ca3af"></div>
        </div>
      </div>
      <div class="sr-section sr-section-settings">
        <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;color:#e5e7eb">
          <label><input type="checkbox" id="srSetVoice"> Voice</label>
          <label><input type="checkbox" id="srSetWander" checked> Tự di chuyển</label>
          <label><input type="checkbox" id="srSetBubbles" checked> Bubbles</label>
          <label><input type="checkbox" id="srSetFollow" checked> Theo chuột</label>
          <button id="srConfettiBtn">Confetti</button>
          <button id="srThemeCycle">Đổi theme</button>
          <button id="srMinimize">Thu nhỏ</button>
        </div>
      </div>
    </div>
    <div class="sr-footer"><div class="sr-handle" id="srResizeHandle" title="Resize"></div></div>
  `;
  document.body.appendChild(panel);

  // State
  let chatHistory = get('sr_chat_history', []);
  let todos = get('sr_todos', []);
  let notes = get('sr_notes', '');
  let voiceOn = get('sr_voice_on', false);
  let allowWander = get('sr_allow_wander', true);
  let allowBubbles = get('sr_allow_bubbles', true);
  let followCursor = get('sr_follow_cursor', true);

  // Face + bubbles + mood
  function showBubble(text){ bubble.textContent = text; if(!allowBubbles) return; bubble.classList.add('active'); setTimeout(()=>bubble.classList.remove('active'), 2400); }
  function setMood(m){ face.setAttribute('data-mood', m); }

  // Drag to move + snap to edges
  let drag=false, dx=0, dy=0;
  robot.addEventListener('mousedown', (e)=>{ drag=true; const r=robot.getBoundingClientRect(); dx=e.clientX - r.left; dy=e.clientY - r.top; e.preventDefault();});
  window.addEventListener('mousemove', (e)=>{ if(!drag) return; setTarget(e.clientX - dx + 29, e.clientY - dy + 29); });
  window.addEventListener('mouseup', ()=>{ if(!drag) return; drag=false; // snap
    const cx = x+29; const cy = y+29; const right = window.innerWidth - cx; const bottom = window.innerHeight - cy;
    const snapX = (cx < right) ? 10 : window.innerWidth - 80; const snapY = (cy < bottom) ? 10 : window.innerHeight - 80; setTarget(snapX, snapY);
  });

  // Open/close panel
  robot.addEventListener('click', ()=>{ if (drag) return; panel.classList.toggle('active'); focusChat(); });

  // Tabs
  panel.querySelectorAll('.sr-tab').forEach(t=> t.addEventListener('click', ()=>{
    panel.querySelectorAll('.sr-tab').forEach(a=>a.classList.remove('active')); t.classList.add('active');
    const tab = t.dataset.tab; panel.querySelectorAll('.sr-section').forEach(s=> s.classList.remove('active'));
    panel.querySelector(`.sr-section-${tab}`)?.classList.add('active');
  }));

  // Chat UI
  const chatBox = panel.querySelector('#srChatMessages');
  const chatInput = panel.querySelector('#srRobotInput');
  const chatSend = panel.querySelector('#srRobotSend');
  const chatMic = panel.querySelector('#srRobotMic');
  function renderChat(){ chatBox.innerHTML = ''; chatHistory.slice(-200).forEach(m=> addMsgEl(m.role, m.text)); chatBox.scrollTop = chatBox.scrollHeight; }
  function addMsgEl(role, text){ const row=document.createElement('div'); row.className = `sr-msg ${role}`; const b=document.createElement('div'); b.className='b'; b.textContent=text; row.appendChild(b); chatBox.appendChild(row); }
  function addMsg(role, text){ chatHistory.push({role, text, t:Date.now()}); set('sr_chat_history', chatHistory); addMsgEl(role, text); chatBox.scrollTop = chatBox.scrollHeight; if (role==='bot') speak(text); }
  function focusChat(){ setTimeout(()=> chatInput?.focus(), 0); }
  chatSend.addEventListener('click', ()=>{ const t=chatInput.value.trim(); if(!t) return; chatInput.value=''; addMsg('user', t); interpret(t, true); });
  chatInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter'){ e.preventDefault(); chatSend.click(); }});

  // Voice
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  chatMic.addEventListener('click', ()=>{ if(!SR){ toast('Thiết bị không hỗ trợ voice'); return; } if(rec){ rec.stop(); rec=null; chatMic.textContent='🎤'; return; } rec = new SR(); rec.lang = 'vi-VN'; rec.interimResults=false; rec.onresult=(ev)=>{ const t=Array.from(ev.results).map(r=>r[0].transcript).join(' '); chatInput.value=t; chatSend.click(); }; rec.onend=()=>{ chatMic.textContent='🎤'; rec=null; }; chatMic.textContent='⏺'; rec.start(); });
  function speak(text){ if(!voiceOn) return; try{ const ut=new SpeechSynthesisUtterance(text); ut.lang='vi-VN'; ut.rate=1.0; speechSynthesis.speak(ut);}catch{} }

  // Tools
  const tools = [
    {k:'home', label:'Home', run:()=> nav('/')},
    {k:'video', label:'Video', run:()=> nav('/video.html')},
    {k:'musichub', label:'Music Hub', run:()=> nav('/Music_Hub.html')},
    {k:'chatting', label:'Chatting', run:()=> nav('/chatting.html')},
    {k:'profile', label:'Profile', run:()=> nav('/profile.html')},
    {k:'settings', label:'Settings', run:()=> nav('/settings.html')},
    {k:'login', label:'Login', run:()=> nav('/login.html')},
    {k:'logout', label:'Logout', run:()=> { localStorage.removeItem('shyred_current_user'); location.reload(); }},
    {k:'theme-neon', label:'Theme Neon', run:()=> setTheme({primaryColor:'#00ffff',secondaryColor:'#ff00ff',accentColor:'#ffff00'})},
    {k:'theme-dark', label:'Theme Dark', run:()=> setTheme({primaryColor:'#1f2937',secondaryColor:'#374151',accentColor:'#6b7280'})},
    {k:'coin', label:'Tung xu', run:()=> reply(`Kết quả: ${Math.random()<0.5?'Mặt sấp':'Mặt ngửa'}`)},
    {k:'dice', label:'Xúc xắc', run:()=> reply(`Số: ${1+Math.floor(Math.random()*6)}`)},
    {k:'calc', label:'Calc 2+2', run:()=> interpret('calc 2+2', true)},
    {k:'confetti', label:'Confetti', run:()=> confetti()},
    {k:'timer5', label:'Timer 5m', run:()=> startTimer(5*60,'Uống nước nhé!')},
    {k:'stopwatch', label:'Stopwatch', run:()=> toggleStopwatch()},
    {k:'pomodoro', label:'Pomodoro', run:()=> startPomodoro()},
    {k:'battery', label:'Pin', run:()=> batteryInfo()},
    {k:'time', label:'Giờ', run:()=> reply(`Bây giờ là ${now().toLocaleTimeString()}`)},
    {k:'help', label:'Help', run:()=> help()}
  ];
  const toolsBox = panel.querySelector('#srTools');
  tools.forEach(t=>{ const b=document.createElement('button'); b.className='sr-tool'; b.textContent=t.label; b.addEventListener('click',()=>t.run()); toolsBox.appendChild(b); });

  // Notes
  const notesEl = panel.querySelector('#srNotes'); notesEl.value = notes||'';
  panel.querySelector('#srNotesSave').addEventListener('click', ()=>{ notes = notesEl.value; set('sr_notes', notes); reply('Đã lưu ghi chú.'); });
  panel.querySelector('#srNotesCopy').addEventListener('click', async()=>{ try{ await navigator.clipboard.writeText(notesEl.value); reply('Đã copy.'); }catch{ reply('Không thể copy.'); } });
  panel.querySelector('#srNotesClear').addEventListener('click', ()=>{ notesEl.value=''; notes=''; set('sr_notes', ''); reply('Đã xoá ghi chú.'); });

  // Todos
  const todoText = panel.querySelector('#srTodoText');
  const todoList = panel.querySelector('#srTodoList');
  function renderTodos(){ todoList.innerHTML=''; todos.forEach((t,i)=>{ const row=document.createElement('div'); row.className='row'; row.innerHTML = `<input type="checkbox" ${t.done?'checked':''} data-i="${i}"><span style="flex:1;${t.done?'text-decoration:line-through;color:#94a3b8':''}">${t.text}</span><button data-del="${i}">X</button>`; todoList.appendChild(row); }); }
  function saveTodos(){ set('sr_todos', todos); }
  panel.querySelector('#srTodoAdd').addEventListener('click', ()=>{ const v=todoText.value.trim(); if(!v) return; todos.push({text:v,done:false,t:Date.now()}); saveTodos(); todoText.value=''; renderTodos(); });
  todoList.addEventListener('change', (e)=>{ const i=e.target?.getAttribute('data-i'); if(i!=null){ todos[i].done = e.target.checked; saveTodos(); renderTodos(); }});
  todoList.addEventListener('click', (e)=>{ const i=e.target?.getAttribute('data-del'); if(i!=null){ todos.splice(+i,1); saveTodos(); renderTodos(); }});
  renderTodos();

  // Timers
  let timerId=null, timerEnd=0, stopwatchId=null, stopwatchStart=0, pomodoroId=null, pomodoroEnd=0;
  const timersStatus = panel.querySelector('#srTimersStatus');
  function updateTimersUI(){ const parts=[]; if(timerId){ parts.push(`Timer: ${fmtTime(timerEnd-Date.now())}`);} if(stopwatchId){ parts.push(`Stopwatch: ${fmtTime(Date.now()-stopwatchStart)}`);} if(pomodoroId){ parts.push(`Pomodoro: ${fmtTime(pomodoroEnd-Date.now())}`);} timersStatus.textContent=parts.join(' | '); }
  function fmtTime(ms){ ms=Math.max(0,Math.floor(ms/1000)); const m=Math.floor(ms/60), s=ms%60; return `${m}m${s.toString().padStart(2,'0')}s`; }
  function startTimer(sec, msg){ clearInterval(timerId); timerEnd = Date.now()+sec*1000; timerId=setInterval(()=>{ updateTimersUI(); if(Date.now()>=timerEnd){ clearInterval(timerId); timerId=null; updateTimersUI(); toast(msg||'Hết giờ!'); speak(msg||'Hết giờ'); confetti(); notifySound(); } }, 200); reply(`Đã đặt hẹn giờ ${Math.round(sec/60)} phút.`); }
  function toggleStopwatch(){ if(stopwatchId){ clearInterval(stopwatchId); stopwatchId=null; reply(`Đã dừng stopwatch: ${fmtTime(Date.now()-stopwatchStart)}`); } else { stopwatchStart=Date.now(); stopwatchId=setInterval(updateTimersUI, 200); reply('Đã bắt đầu stopwatch.'); } }
  function startPomodoro(){ clearInterval(pomodoroId); pomodoroEnd=Date.now()+25*60*1000; pomodoroId=setInterval(()=>{ updateTimersUI(); if(Date.now()>=pomodoroEnd){ clearInterval(pomodoroId); pomodoroId=null; updateTimersUI(); toast('Hết phiên Pomodoro! Nghỉ 5 phút nhé.'); speak('Hết phiên Pomodoro'); } }, 200); reply('Bắt đầu Pomodoro 25 phút.'); }
  panel.querySelector('#srTimer5').addEventListener('click', ()=> startTimer(5*60, 'Uống nước nhé!'));
  panel.querySelector('#srStopwatchStart').addEventListener('click', toggleStopwatch);
  panel.querySelector('#srPomodoro').addEventListener('click', startPomodoro);

  // Settings
  const setVoice = panel.querySelector('#srSetVoice'); setVoice.checked = !!voiceOn; setVoice.addEventListener('change', ()=>{ voiceOn = setVoice.checked; set('sr_voice_on', voiceOn); });
  const setWander = panel.querySelector('#srSetWander'); setWander.checked = !!allowWander; setWander.addEventListener('change', ()=>{ allowWander = setWander.checked; set('sr_allow_wander', allowWander); scheduleWander(); });
  const setBubbles = panel.querySelector('#srSetBubbles'); setBubbles.checked = !!allowBubbles; setBubbles.addEventListener('change', ()=>{ allowBubbles = setBubbles.checked; set('sr_allow_bubbles', allowBubbles); });
  const setFollow = panel.querySelector('#srSetFollow'); setFollow.checked = !!followCursor; setFollow.addEventListener('change', ()=>{ followCursor = setFollow.checked; set('sr_follow_cursor', followCursor); });
  panel.querySelector('#srConfettiBtn').addEventListener('click', ()=> confetti());
  panel.querySelector('#srThemeCycle').addEventListener('click', ()=> cycleTheme());
  panel.querySelector('#srMinimize').addEventListener('click', ()=>{ panel.classList.remove('active'); showBubble('Đã thu nhỏ'); });

  // Resize handle
  const handle = panel.querySelector('#srResizeHandle'); let rs=false, rdx=0, rdy=0, pw=0, ph=0;
  handle.addEventListener('mousedown', (e)=>{ rs=true; rdx=e.clientX; rdy=e.clientY; const r=panel.getBoundingClientRect(); pw=r.width; ph=r.height; e.preventDefault(); });
  window.addEventListener('mousemove', (e)=>{ if(!rs) return; const nw=Math.max(300, pw + (e.clientX-rdx)); const nh=Math.max(300, ph + (e.clientY-rdy)); panel.style.width=nw+'px'; panel.style.maxHeight=Math.max(300, nh)+'px'; });
  window.addEventListener('mouseup', ()=> rs=false);

  // Movement + mood + sayings
  let targetX = window.innerWidth - 80, targetY = window.innerHeight - 80, x=targetX, y=targetY;
  let wanderTimer=null, moodTimer=null, speakTimer=null, idleTimer=null;
  function setTarget(nx, ny){ targetX = Math.min(Math.max(nx, 10), window.innerWidth - 70); targetY = Math.min(Math.max(ny, 10), window.innerHeight - 70); }
  function tick(){ x += (targetX - x)*0.12; y += (targetY - y)*0.12; robot.style.transform = `translate(${x}px, ${y}px)`; requestAnimationFrame(tick); }
  robot.style.transform = `translate(${x}px, ${y}px)`; requestAnimationFrame(tick);
  function scheduleWander(){ clearInterval(wanderTimer); if(!allowWander) return; wanderTimer = setInterval(()=>{ if (panel.classList.contains('active')) return; const nx = Math.random()* (window.innerWidth-90) + 10; const ny = Math.random()* (window.innerHeight-90) + 10; setTarget(nx, ny); }, 4500); }
  function scheduleMood(){ clearInterval(moodTimer); moodTimer = setInterval(()=>{ const moods=['hello','happy','sad']; const m=moods[Math.floor(Math.random()*moods.length)]; setMood(m); }, 5000); }
  function scheduleSpeak(){ clearInterval(speakTimer); const sayings=[ 'Chúc bạn một ngày rực rỡ! ✨','Bạn muốn đi đâu nè?','Mình ở đây để giúp bạn!','Hãy thử theme Neon nhé!','Nhớ lưu tác phẩm của bạn!','Đừng quên nghỉ ngơi nha!','Mọi thứ sẽ ổn cả thôi 💜' ]; speakTimer = setInterval(()=>{ if (panel.classList.contains('active')) return; showBubble(sayings[Math.floor(Math.random()*sayings.length)]); }, 12000); }
  scheduleWander(); scheduleMood(); scheduleSpeak();
  window.addEventListener('mousemove', (e)=>{
    if (panel.classList.contains('active') || !followCursor) return;
    const cx = x+29, cy = y+29;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const min = 140;
    if (dist < min) {
      const ang = Math.atan2(dy, dx);
      const nx = e.clientX - Math.cos(ang)*min - 30;
      const ny = e.clientY - Math.sin(ang)*min - 30;
      setTarget(nx, ny);
    } else if (Math.random()<0.05) {
      setTarget(e.clientX + 80, e.clientY + 80);
    }
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (el && !el.closest('.sr-robot, .sr-robot-panel')){
      if (el.closest('button,a,[role="button"],.action-btn,.nav-link,.menu-item')){
        const awayX = (cx < window.innerWidth/2) ? cx - 140 : cx + 140;
        const awayY = (cy < window.innerHeight/2) ? cy - 100 : cy + 100;
        setTarget(awayX, awayY);
      }
    }
    resetIdle();
  });
  window.addEventListener('resize', ()=>{ setTarget(window.innerWidth-80, window.innerHeight-80); });

  // Idle sleep/wake
  function resetIdle(){ clearTimeout(idleTimer); setMood('hello'); idleTimer=setTimeout(()=> setMood('sad'), 20000); }
  resetIdle();

  // Transitions
  function startTransition(url){ overlay.classList.add('active'); setMood('hello'); setTarget(window.innerWidth/2 - 30, window.innerHeight/2 - 30); setTimeout(()=>{ location.href = url; }, 350); }
  function nav(path){
    try{
      let p = String(path||'');
      // Normalize to .html if no extension and not root
      try{ const u=new URL(p, location.href); if (!u.pathname.includes('.') && u.pathname !== '/') { u.pathname = u.pathname.replace(/\/$/, '') + '.html'; p = u.href; } else { p = u.href; } }catch{ if (p && !p.includes('.') && p !== '/') p += '.html'; }
      const url=new URL(p, location.href);
      if(isSameOrigin(url)) startTransition(url.href); else window.open(p,'_blank');
    }catch{ location.href=path; }
  }

  // Link interception
  function bindLinks(){ document.querySelectorAll('a[href]')?.forEach(a=>{ if (a.dataset.srBound) return; a.dataset.srBound='1'; a.addEventListener('click', (e)=>{ const href=a.getAttribute('href'); if (!href || href.startsWith('#') || a.target==='_blank' || a.hasAttribute('download')) return; const url=new URL(href, location.href); // only intercept html files or root
      const shouldIntercept = /\.(html?|htm)$/i.test(url.pathname) || url.pathname==='/' ;
      if (isSameOrigin(url) && url.href!==location.href && shouldIntercept){ e.preventDefault(); startTransition(url.href); }
    }); }); }
  overlay.classList.add('active'); setTimeout(()=>{ overlay.classList.remove('active'); }, 380);
  const mo = new MutationObserver(bindLinks); mo.observe(document.documentElement, {subtree:true, childList:true}); bindLinks();

  // Visibility: respect assistantEnabled
  function updateVisibility(){
    let enabled;
    const toggle = document.getElementById('assistantEnabled');
    if (toggle && typeof toggle.checked === 'boolean') {
      enabled = toggle.checked;
    } else {
      const user = getUser();
      enabled = !user || !user.settings || user.settings.assistantEnabled !== false;
    }
    robot.style.display = enabled ? 'flex' : 'none';
    panel.classList.remove('active');
    bubble.classList.remove('active');
    setTarget(window.innerWidth - 80, window.innerHeight - 80);
  }
  updateVisibility();
  window.addEventListener('storage', (e)=>{ if (e.key==='shyred_current_user') updateVisibility(); });
  document.addEventListener('change', function(e){ try{ if (e && e.target && e.target.id==='assistantEnabled') updateVisibility(); }catch{} });

  // Guest mode restrictions
  function enforceGuest(){
    if (!isGuest()) return;
    const banner = document.createElement('div'); banner.className='sr-guest-banner'; banner.textContent='Chế độ Khách: Chỉ xem nội dung, không thể thao tác.'; document.body.appendChild(banner);
    const gs = document.createElement('style');
    gs.textContent = 'button, input, select, textarea, [role="button"], .btn, .action-btn { pointer-events: none !important; filter: grayscale(0.2); opacity: .7; } form { pointer-events: none !important; } a, a * { pointer-events: auto !important; }';
    document.head.appendChild(gs);
    document.addEventListener('click', function(e){ const el = e.target.closest('button, input, select, textarea, [role="button"], .btn, .action-btn'); if (el && el.tagName !== 'A') { e.stopPropagation(); e.preventDefault(); showBubble('Bạn đang ở chế độ Khách 👀'); } }, true);
    document.addEventListener('submit', function(e){ e.preventDefault(); showBubble('Chỉ xem trong chế độ Khách'); }, true);
    document.addEventListener('keydown', function(e){ if (['Enter',' '].includes(e.key)) { const active=document.activeElement; if (active && ['INPUT','BUTTON','SELECT','TEXTAREA'].includes(active.tagName)) { e.preventDefault(); showBubble('Chế độ Khách: không thể nhập'); } } }, true);
  }
  enforceGuest();

  // Toast + sounds
  function toast(msg){ const n=document.createElement('div'); n.style.cssText='position:fixed;top:18px;right:18px;background:linear-gradient(45deg,var(--cyber-purple),var(--cyber-blue));color:#fff;padding:10px 14px;border-radius:10px;z-index:10000;box-shadow:0 10px 30px rgba(0,0,0,.35)'; n.textContent=msg; document.body.appendChild(n); setTimeout(()=>n.remove(),2500); }
  function notifySound(){ try{ const ctx=new (window.AudioContext||window.webkitAudioContext)(); const o=ctx.createOscillator(); const g=ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value=880; g.gain.value=0.001; o.start(); g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime+0.01); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+0.25); o.stop(ctx.currentTime+0.26); }catch{} }

  // Confetti
  function confetti(){ for(let i=0;i<80;i++){ const d=document.createElement('div'); d.className='sr-confetti'; const c=`hsl(${Math.floor(Math.random()*360)},90%,60%)`; d.style.background=c; d.style.left=(x+30)+'px'; d.style.top=(y+30)+'px'; const dx=(Math.random()-0.5)*6, dy=(Math.random()-1.2)*6; const rot=Math.random()*360; document.body.appendChild(d); (function(el, vx, vy){ let px=x+30, py=y+30, t=0; const id=setInterval(()=>{ t+=16; px+=vx*6; vy+=0.18; py+=vy*4; el.style.transform=`translate(${px}px, ${py}px) rotate(${rot+t/5}deg)`; el.style.opacity = String(Math.max(0, 1 - t/1200)); if(py>window.innerHeight || t>1200){ clearInterval(id); el.remove(); } }, 16); })(d, dx, dy); } }

  // Theme
  function setTheme(theme){
    const user = getUser();
    if (user){ user.settings = user.settings||{}; user.settings.theme = theme; setUser(user); }
    const root = document.documentElement;
    if (theme.primaryColor) root.style.setProperty('--cyber-purple', theme.primaryColor);
    if (theme.secondaryColor) root.style.setProperty('--cyber-blue', theme.secondaryColor);
    if (theme.accentColor) root.style.setProperty('--cyber-pink', theme.accentColor);
    root.style.setProperty('--cyber-glow', theme.primaryColor||getComputedStyle(root).getPropertyValue('--cyber-glow'));
    reply('Đã áp dụng theme.');
  }
  function cycleTheme(){ const presets=[
    {primaryColor:'#b447eb',secondaryColor:'#2b6cee',accentColor:'#e963bc'},
    {primaryColor:'#00ffff',secondaryColor:'#ff00ff',accentColor:'#ffff00'},
    {primaryColor:'#1f2937',secondaryColor:'#374151',accentColor:'#6b7280'},
    {primaryColor:'#10b981',secondaryColor:'#0ea5e9',accentColor:'#f59e0b'}
  ]; const i=get('sr_theme_i',0); set('sr_theme_i',(i+1)%presets.length); setTheme(presets[i]); }

  // Battery info
  async function batteryInfo(){ try{ const b=await navigator.getBattery(); reply(`Pin: ${(b.level*100).toFixed(0)}%${b.charging?' (đang sạc)':''}`);}catch{ reply('Không truy cập được pin.'); }}

  // Chatbot + commands
  function reply(text){ addMsg('bot', text); }
  function help(){ reply('Ví dụ: home, video, settings, theme neon, calc 2+2, coin, dice, pick a,b,c, convert 10cm to inch, timer 5m, remind in 10m uống nước, stopwatch, pomodoro, notes, todo, confetti, voice on/off, logout.'); }

  function handleCommand(cmd, arg){
    switch(cmd){
      case 'home': return nav('/');
      case 'video': return nav('/video.html');
      case 'musichub': return nav('/Music_Hub.html');
      case 'chatting': return nav('/chatting.html');
      case 'profile': return nav('/profile.html');
      case 'settings': return nav('/settings.html');
      case 'login': return nav('/login.html');
      case 'logout': localStorage.removeItem('shyred_current_user'); return location.reload();
      case 'theme-neon': return setTheme({primaryColor:'#00ffff',secondaryColor:'#ff00ff',accentColor:'#ffff00'});
      case 'theme-dark': return setTheme({primaryColor:'#1f2937',secondaryColor:'#374151',accentColor:'#6b7280'});
      case 'coin': return reply(`Kết quả: ${Math.random()<0.5?'Mặt sấp':'Mặt ngửa'}`);
      case 'dice': return reply(`Số: ${1+Math.floor(Math.random()*6)}`);
      case 'confetti': return confetti();
      case 'calc': return calc(arg);
      case 'pick': return pick(arg);
      case 'convert': return convert(arg);
      case 'timer': return parseTimer(arg);
      case 'stopwatch': return toggleStopwatch();
      case 'pomodoro': return startPomodoro();
      case 'remind': return parseReminder(arg);
      case 'notes': panel.querySelector('[data-tab="notes"]').click(); return reply('Mở ghi chú.');
      case 'todo': panel.querySelector('[data-tab="todos"]').click(); return reply('Mở tasks.');
      case 'voice-on': voiceOn=true; set('sr_voice_on', true); return reply('Đã bật voice.');
      case 'voice-off': voiceOn=false; set('sr_voice_on', false); return reply('Đã tắt voice.');
      case 'help': return help();
      case 'time': return reply(`Bây giờ là ${now().toLocaleTimeString()}`);
    }
  }

  function parseTimeToSec(s){ if(!s) return 0; let sec=0; const m=s.match(/(\d+)(h|m|s)/g); if(!m) return parseFloat(s)||0; m.forEach(p=>{ const n=parseFloat(p); if(p.endsWith('h')) sec+=n*3600; else if(p.endsWith('m')) sec+=n*60; else if(p.endsWith('s')) sec+=n; }); return sec; }
  function calc(expr){ try{ if(!expr) return reply('Dùng: calc 2+2*3'); const safe=expr.replace(/[^0-9+\-*/().% ]/g,'');
    const val=Function(`return (${safe})`)(); reply(`${expr} = ${val}`); }catch{ reply('Biểu thức không hợp lệ.'); } }
  function pick(str){ if(!str) return reply('Dùng: pick a,b,c'); const arr=str.split(/[,|]/).map(s=>s.trim()).filter(Boolean); if(!arr.length) return reply('Không có lựa chọn.'); const v=arr[Math.floor(Math.random()*arr.length)]; reply(`Chọn: ${v}`); }
  function convert(str){ if(!str) return reply('Dùng: convert 10cm to inch'); const m=str.match(/([\d.]+)\s*(cm|inch|kg|lb|c|f)\s*(to)?\s*(cm|inch|kg|lb|c|f)/i); if(!m) return reply('Định dạng: 10cm to inch'); const v=parseFloat(m[1]); const from=m[2].toLowerCase(), to=m[4].toLowerCase(); let out=null; if(from==='cm'&&to==='inch') out=v/2.54; if(from==='inch'&&to==='cm') out=v*2.54; if(from==='kg'&&to==='lb') out=v*2.20462; if(from==='lb'&&to==='kg') out=v/2.20462; if(from==='c'&&to==='f') out=v*9/5+32; if(from==='f'&&to==='c') out=(v-32)*5/9; if(out==null) return reply('Chuyển đổi không hỗ trợ.'); reply(`${v} ${from} = ${out.toFixed(2)} ${to}`); }
  function parseTimer(arg){ const sec=parseTimeToSec(arg||''); if(!sec) return reply('Dùng: timer 5m'); startTimer(sec, 'Hết giờ!'); }
  function parseReminder(arg){ const m=(arg||'').match(/in\s+([^ ]+)\s+(.+)/i); if(!m) return reply('Dùng: remind in 10m nội dung'); const sec=parseTimeToSec(m[1]); const msg=m[2]; if(!sec) return reply('Thời gian không hợp lệ.'); startTimer(sec, msg); }

  function interpret(text, fromUser=false){
    const t = text.toLowerCase();
    if (/\bhome\b|trang chủ/.test(t)) return handleCommand('home');
    if (/video/.test(t)) return handleCommand('video');
    if (/(music|nhạc|music hub)/.test(t)) return handleCommand('Music_Hub.html');
    if (/profile|hồ sơ/.test(t)) return handleCommand('profile');
    if (/setting|cài đặt/.test(t)) return handleCommand('settings');
    if (/login|đăng nhập/.test(t)) return handleCommand('login');
    if (/logout|đăng xuất/.test(t)) return handleCommand('logout');

    if (/theme.*neon/.test(t)) return handleCommand('theme-neon');
    if (/theme.*dark/.test(t)) return handleCommand('theme-dark');
    if (/coin|tung xu/.test(t)) return handleCommand('coin');
    if (/dice|xúc xắc/.test(t)) return handleCommand('dice');
    if (/confetti|pháo/.test(t)) return handleCommand('confetti');
    if (/^calc\b/.test(t)) return handleCommand('calc', t.replace(/^calc\s*/,''));
    if (/^pick\b/.test(t)) return handleCommand('pick', t.replace(/^pick\s*/,''));
    if (/^convert\b/.test(t)) return handleCommand('convert', t.replace(/^convert\s*/,''));
    if (/^timer\b/.test(t)) return handleCommand('timer', t.replace(/^timer\s*/,''));
    if (/stopwatch/.test(t)) return handleCommand('stopwatch');
    if (/pomodoro/.test(t)) return handleCommand('pomodoro');
    if (/^remind\b/.test(t)) return handleCommand('remind', t.replace(/^remind\s*/,''));
    if (/notes|ghi chú/.test(t)) return handleCommand('notes');
    if (/todo|task/.test(t)) return handleCommand('todo');
    if (/^voice on/.test(t)) return handleCommand('voice-on');
    if (/^voice off/.test(t)) return handleCommand('voice-off');
    if (/help|trợ giúp|hướng dẫn/.test(t)) return handleCommand('help');

    if (/^[\d\s.+\-*/()]+$/.test(t) && /[+\-*/]/.test(t)) return handleCommand('calc', t);

    if (/xin chào|chào|hello|hi\b/.test(t)) return reply(greet());
    if (/mấy giờ|time\b/.test(t)) return handleCommand('time', '');
    if (/bạn là ai|who are you/.test(t)) return reply('Mình là trợ lý SHY, đồng hành cùng bạn.');
    if (/kể chuyện|joke|đùa/.test(t)) return reply(randomJoke());
    if (/cảm ơn|thanks/.test(t)) return reply('Rất vui được giúp bạn!');

    reply('Mình đã ghi nhận: '+text);
  }

  function greet(){ const h=now().getHours(); if(h<11) return 'Chào buổi sáng ☀️'; if(h<18) return 'Chào buổi chiều 🌤️'; return 'Chào buổi tối 🌙'; }
  function randomJoke(){ const j=['Tại sao máy tính luôn mát? Vì có nhiều quạt 🤖','Bug không đáng sợ. Không tìm thấy bug mới đáng sợ 😅','Hôm nay code ổn không? Nếu không, mai làm lại!']; return j[Math.floor(Math.random()*j.length)]; }

  // Keyboard shortcuts
  window.addEventListener('keydown', (e)=>{
    if (e.altKey && e.key.toLowerCase()==='k'){ panel.classList.toggle('active'); if(panel.classList.contains('active')) focusChat(); }
    if (e.altKey && e.key.toLowerCase()==='m'){ voiceOn=!voiceOn; set('sr_voice_on', voiceOn); toast(voiceOn?'Voice on':'Voice off'); }
    if (e.key==='F1'){ e.preventDefault(); panel.classList.add('active'); handleCommand('help'); }
  });

  // Init chat with greeting and status
  function initGreeting(){ if(get('sr_greeted', false)) return; set('sr_greeted', true); panel.classList.add('active'); addMsg('bot', `${greet()} – Mình là SHY Assistant. Gõ help để xem khả năng.`); }

  // Render existing chat
  renderChat(); initGreeting();
})();
