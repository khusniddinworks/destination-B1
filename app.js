/**
 * REMINDER Pro - Logic (Fixed & Robust)
 */
let units=[],curWords=[],curUnitName="",customUnits=JSON.parse(localStorage.getItem('my_custom_units'))||[],curIdx=0,score=0,combo=0;
let stats=JSON.parse(localStorage.getItem('me_stats'))||{xp:0,level:1,streak:0,nick:"",lastDate:null,mastered:{},badges:[],theme:'default',streakDates:[]};

const save=()=>{localStorage.setItem('me_stats',JSON.stringify(stats));updateHUD();};
const addXP=(n)=>{
  let g=n+(combo*2);stats.xp+=g;
  let next=stats.level*150;
  if(stats.xp>=next){stats.level++;stats.xp=0;if(window.SFX)SFX.levelUp();showLvlUp();}
  save();return g;
};

const showScreen=(s)=>{
  document.querySelectorAll('section').forEach(el=>el.classList.add('hidden'));
  const target=document.getElementById(`screen-${s}`);
  if(target)target.classList.remove('hidden');
  const main=['units','manage','ranks','achievements','settings'];
  const isMain=main.includes(s);
  const hud=document.getElementById('global-hud');
  const hdr=document.querySelector('header');
  const nav=document.querySelector('.navbar');
  if(hud)hud.classList.toggle('hidden',!isMain);
  if(hdr)hdr.classList.toggle('hidden',!isMain);
  if(nav)nav.classList.toggle('hidden',!isMain);
  if(s==='units')renderUnits();
  window.scrollTo(0,0);
};

const updateHUD=()=>{
  const c=document.getElementById('user-level-circle');
  const lText=document.getElementById('user-level');
  const sPill=document.getElementById('user-streak');
  const greet=document.getElementById('greeting-line');
  if(c){
    const next=stats.level*150;
    c.style.setProperty('--progress',`${(stats.xp/next)*100}%`);
    c.setAttribute('data-level',stats.level);
  }
  if(lText)lText.innerText=`LEVEL ${stats.level}`;
  if(sPill)sPill.innerText=`🔥 ${stats.streak}`;
  if(greet)greet.innerText=getGreeting();
};

const getGreeting=()=>{
  const h=new Date().getHours();
  const n=stats.nick||"Do'stim";
  if(h<12)return`Xayrli tong, ${n}! ☀️`;
  if(h<18)return`Xayrli kun, ${n}! 🌤️`;
  return`Xayrli kech, ${n}! 🌙`;
};

const setTheme=(t)=>{
  document.body.setAttribute('data-theme',t);
  stats.theme=t;save();
  document.querySelectorAll('.theme-dot').forEach(d=>d.classList.toggle('active',d.dataset.theme===t));
};

const parseData=()=>{
  units=[];
  if(typeof RAW_DATA==='undefined'){console.error("RAW_DATA undefined");return;}
  const lines=RAW_DATA.split('\n');
  let cur=null;
  lines.forEach(l=>{
    let t=l.trim();if(!t)return;
    // Match "Unit X:" or "UnitX:"
    if(t.toLowerCase().startsWith('unit')){
      cur={name:t,words:[]};
      units.push(cur);
    } else if(cur){
      // Robust dash matching (covers -, –, —)
      const dashMatch = t.match(/[-–—]/);
      if(dashMatch){
        const p=t.split(dashMatch[0]);
        if(p.length>=2){
          cur.words.push({
            en:p[0].replace(/\(.*?\)/,'').trim(),
            uz:p[1].trim(),
            type:'word'
          });
        }
      }
    }
  });
  customUnits.forEach(u=>units.push({...u,isCustom:true}));
};

const renderUnits=()=>{
  const list=document.getElementById('unit-list');if(!list)return;
  list.innerHTML='';
  if(units.length===0){
    list.innerHTML='<div class="unit-card" style="text-align:center;display:block;">Lug\'at yuklanmadi. data.js faylini tekshiring.</div>';
    return;
  }
  units.forEach((u,i)=>{
    const c=document.createElement('div');c.className='unit-card fade-up';
    c.style.animationDelay=`${i*0.05}s`;
    let m=stats.mastered[u.name];
    c.innerHTML=`<div class="unit-info"><span class="meta">${u.words.length} Words</span><span class="name">${u.name} ${m?'✅':''}</span></div><div class="unit-arrow">→</div>`;
    c.onclick=()=>{
      if(u.words.length>30)renderParts(u);
      else{curWords=[...u.words];curUnitName=u.name;showModes();}
    };
    list.appendChild(c);
  });
};

const renderParts=(u)=>{
  const l=document.getElementById('parts-list');if(!l)return;
  document.getElementById('parts-unit-name').innerText=u.name;
  l.innerHTML='';
  const sz=25;const ct=Math.ceil(u.words.length/sz);
  for(let i=0;i<ct;i++){
    let s=i*sz,e=Math.min(s+sz,u.words.length),p=u.words.slice(s,e),n=`${u.name} (P${i+1})`;
    const c=document.createElement('div');c.className='unit-card fade-up';
    c.innerHTML=`<div class="unit-info"><span class="meta">${s+1}-${e}</span><span class="name">Part ${i+1} ${stats.mastered[n]?'✅':''}</span></div><div class="unit-arrow">→</div>`;
    c.onclick=()=>{curWords=[...p];curUnitName=n;showModes();};
    l.appendChild(c);
  }
  showScreen('parts');
};

const showModes=()=>{
  const nameEl=document.getElementById('selected-unit-name');
  const countEl=document.getElementById('selected-unit-count');
  if(nameEl)nameEl.innerText=curUnitName;
  if(countEl)countEl.innerText=`${curWords.length} Words`;
  showScreen('modes');
};

const finish=()=>{
  let f=Math.round((score/curWords.length)*100)||100;
  if(f===100){stats.mastered[curUnitName]=true;checkBadges();save();}
  document.getElementById('results-score').innerText=`${f}%`;
  if(f>=80){if(window.SFX)SFX.levelUp();if(window.confetti)confetti({particleCount:150,spread:70});}
  showScreen('results');
  // Background sync to leaderboard
  updateRanksXP(true); 
};

// --- Game Modes ---
const startMode=(m)=>{
  curIdx=0;score=0;combo=0;if(window.SFX)SFX.click();
  if(m==='flashcard')updFC();
  if(m==='game'){curWords=shuffle([...curWords]);updGame();}
  if(m==='test')startTest();
  if(m==='match')startMatch();
  if(m==='listen'){curWords=shuffle([...curWords]);updListen();}
  showScreen(m);
};

const shuffle=a=>a.sort(()=>Math.random()-0.5);

// Flashcard
const updFC=()=>{
  let w=curWords[curIdx];
  const uz=document.getElementById('fc-uzbek'),en=document.getElementById('fc-english'),uzB=document.getElementById('fc-uzbek-back'),prg=document.getElementById('flashcard-progress');
  if(uz)uz.innerText=w.uz;if(en)en.innerText=w.en;if(uzB)uzB.innerText=w.uz;
  if(prg)prg.style.width=`${((curIdx+1)/curWords.length)*100}%`;
  const fc=document.getElementById('flashcard');if(fc)fc.classList.remove('flipped');
};
document.getElementById('fc-next').onclick=()=>{if(curIdx<curWords.length-1){curIdx++;updFC();}else finish();};
document.getElementById('fc-prev').onclick=()=>{if(curIdx>0){curIdx--;updFC();}};
document.getElementById('flashcard').onclick=function(){
  this.classList.toggle('flipped');
  if(window.SFX)SFX.click();
  if(this.classList.contains('flipped')){
    speak(curWords[curIdx].en);
  }
};
document.getElementById('fc-speak').onclick=(e)=>{
  e.stopPropagation(); // Kartani qayta aylantirib yubormaslik uchun
  speak(curWords[curIdx].en);
};

// Practice
const updGame=()=>{
  if(curIdx>=curWords.length)return finish();
  let w=curWords[curIdx];
  document.getElementById('game-uzbek').innerText=w.uz;
  const inp=document.getElementById('game-input');
  inp.value='';inp.focus();
  document.getElementById('game-correct').innerText=score;
  document.getElementById('game-remaining').innerText=curWords.length-curIdx;
  document.getElementById('game-feedback').classList.add('hidden');
};
const checkGame=()=>{
  let i=document.getElementById('game-input'),f=document.getElementById('game-feedback'),c=curWords[curIdx].en.toLowerCase(),v=i.value.trim().toLowerCase();
  if(v===c){score++;combo++;if(window.SFX)SFX.correct();f.innerText="SUPER!";f.style.color="var(--success)";f.classList.remove('hidden');addXP(15);setTimeout(()=>{curIdx++;updGame();},600);}
  else{combo=0;if(window.SFX)SFX.wrong();i.classList.add('shake');setTimeout(()=>i.classList.remove('shake'),400);f.innerText=`Xato! Javob: ${c}`;f.style.color="var(--error)";f.classList.remove('hidden');setTimeout(()=>{curIdx++;updGame();},1500);}
};
document.getElementById('game-check').onclick=checkGame;
document.getElementById('game-input').onkeyup=e=>e.key==='Enter'&&checkGame();

// Test
const startTest=()=>{curWords=shuffle([...curWords]).slice(0,10);updTest();};
const updTest=()=>{
  if(curIdx>=curWords.length)return finish();
  let w=curWords[curIdx];
  document.getElementById('test-question').innerText=w.uz;
  let o=shuffle([w.en,...shuffle(units.flatMap(u=>u.words).map(x=>x.en).filter(x=>x!==w.en)).slice(0,3)]);
  const g=document.getElementById('test-options');g.innerHTML='';
  o.forEach(opt=>{
    let b=document.createElement('button');b.className='quiz-btn';b.innerText=opt;
    b.onclick=()=>{
      if(opt===w.en){score++;combo++;if(window.SFX)SFX.correct();b.style.background="var(--success)";addXP(10);}
      else{combo=0;if(window.SFX)SFX.wrong();b.style.background="var(--error)";}
      setTimeout(()=>{curIdx++;updTest();},500);
    };
    g.appendChild(b);
  });
  document.getElementById('test-progress').style.width=`${((curIdx+1)/curWords.length)*100}%`;
};

// Match
let selMatch=null;
const startMatch=()=>{
  let w=shuffle([...curWords]).slice(0,6);
  let itms=shuffle([...w.map(x=>({t:x.en,m:x.en})),...w.map(x=>({t:x.uz,m:x.en}))]);
  const g=document.getElementById('match-grid');g.innerHTML='';
  itms.forEach(x=>{
    let d=document.createElement('div');d.className='match-card';d.innerText=x.t;
    d.onclick=()=>{
      if(window.SFX)SFX.click();
      if(selMatch){
        if(selMatch===d)return;
        if(selMatch.dataset.m===x.m){
          d.classList.add('matched');selMatch.classList.add('matched');if(window.SFX)SFX.correct();score++;addXP(5);
          if(document.querySelectorAll('.match-card:not(.matched)').length===0)setTimeout(finish,600);
        }else{
          d.classList.add('wrong');selMatch.classList.add('wrong');if(window.SFX)SFX.wrong();
          setTimeout(()=>{d.classList.remove('wrong','selected');selMatch.classList.remove('wrong','selected');selMatch=null;},500);
          return;
        }
        selMatch.classList.remove('selected');selMatch=null;
      }else{d.classList.add('selected');selMatch=d;d.dataset.m=x.m;}
    };
    g.appendChild(d);
  });
};

// Listen
const updListen=()=>{
  if(curIdx>=curWords.length)return finish();
  let w=curWords[curIdx];
  document.getElementById('listen-input').value='';
  document.getElementById('listen-feedback').classList.add('hidden');
  document.getElementById('listen-progress').style.width=`${((curIdx+1)/curWords.length)*100}%`;
};
document.getElementById('listen-play').onclick=()=>speak(curWords[curIdx].en);
document.getElementById('listen-check').onclick=()=>{
  let i=document.getElementById('listen-input'),f=document.getElementById('listen-feedback'),c=curWords[curIdx].en.toLowerCase(),v=i.value.trim().toLowerCase();
  if(v===c){score++;if(window.SFX)SFX.correct();addXP(20);setTimeout(()=>{curIdx++;updListen();},600);}
  else{if(window.SFX)SFX.wrong();f.innerText=`Javob: ${c}`;f.classList.remove('hidden');setTimeout(()=>{curIdx++;updListen();},1500);}
};

// --- Utilities ---
const speak=(t)=>{
  if(!('speechSynthesis' in window))return;
  window.speechSynthesis.cancel();
  let m=new SpeechSynthesisUtterance(t);m.lang='en-US';m.rate=0.8;window.speechSynthesis.speak(m);
};

const checkBadges=()=>{
  const b=stats.badges;const m=Object.keys(stats.mastered).length;
  if(m>=1&&!b.includes('first'))b.push('first');
  if(m>=10&&!b.includes('ten'))b.push('ten');
  if(stats.streak>=7&&!b.includes('week'))b.push('week');
};

const renderBadges=()=>{
  const l=document.getElementById('badges-list');if(!l)return;
  const all=[{id:'first',n:'Kashfiyotchi',i:'🌟'},{id:'ten',n:'Bilimdon',i:'📚'},{id:'week',n:'Intizomli',i:'🔥'}];
  l.innerHTML=all.map(x=>`<div class="badge-item ${stats.badges.includes(x.id)?'unlocked':'locked'}"><div class="badge-icon">${x.i}</div><div class="badge-name">${x.n}</div></div>`).join('');
};

const renderStreakCalendar=()=>{
  const g=document.getElementById('streak-days');if(!g)return;
  g.innerHTML='';
  const today=new Date();
  for(let i=6;i>=0;i--){
    let d=new Date();d.setDate(today.getDate()-i);
    let s=d.toDateString(),act=stats.streakDates.includes(s),isT=s===today.toDateString();
    g.innerHTML+=`<div class="cal-day ${act?'active':''} ${isT?'today':''}">${d.getDate()}</div>`;
  }
};

const updateNavActive=(el)=>{
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  el.classList.add('active');
};

const showLvlUp=()=>{
  const m=document.createElement('div');m.className='level-up-modal fade-up';
  m.innerHTML=`<div class="unit-card" style="text-align:center;display:block;"><h2>LEVEL UP!</h2><p>Siz ${stats.level}-darajaga chiqdingiz!</p><button class="quiz-btn" onclick="this.parentElement.parentElement.remove()">DAVOM ETISH</button></div>`;
  document.body.appendChild(m);
};

// --- Initialization ---
// --- Online Leaderboard (GetPantry.cloud) ---
const PANTRY_ID = "61d76378-b64e-4f35-9781-8178a9c27734"; // Shared Pantry for this app

const updateRanksXP = async (isBackground = false) => {
  const list = document.getElementById('ranks-list');
  if(!list) return;
  if(!isBackground) list.innerHTML = '<div style="text-align:center;padding:20px;opacity:0.6;">Yuklanmoqda...</div>';
  
  try {
    // 1. Faqat to'g'ri nick bo'lsa bazaga yozamiz
    if(stats.nick && stats.nick !== 'undefined' && stats.nick.trim() !== '') {
      await fetch(`https://getpantry.cloud/apiv1/pantry/${PANTRY_ID}/basket/${stats.nick}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ xp: stats.xp + (stats.level * 1000), level: stats.level, nick: stats.nick })
      });
    }

    // 2. Master ro'yxatni olamiz
    const masterRes = await fetch(`https://getpantry.cloud/apiv1/pantry/${PANTRY_ID}/basket/MASTER_LEADERBOARD`);
    let masterData = { players: [] };
    if(masterRes.ok) masterData = await masterRes.json();

    // 3. Bazadagi noto'g'ri yozuvlarni tozalaymiz
    const cleanPlayers = (masterData.players || []).filter(p => 
      p && p !== 'undefined' && p !== 'null' && p.trim() !== ''
    );
    let needsUpdate = cleanPlayers.length !== masterData.players.length;

    // 4. Yangi foydalanuvchini qo'shamiz
    if(stats.nick && stats.nick !== 'undefined' && !cleanPlayers.includes(stats.nick)) {
      cleanPlayers.push(stats.nick);
      needsUpdate = true;
    }

    // 5. Tozalangan ro'yxatni saqlaymiz
    if(needsUpdate) {
      await fetch(`https://getpantry.cloud/apiv1/pantry/${PANTRY_ID}/basket/MASTER_LEADERBOARD`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ players: cleanPlayers })
      });
    }

    // 6. Har bir o'yinchining ma'lumotini olamiz
    const results = await Promise.all(cleanPlayers.map(p => 
      fetch(`https://getpantry.cloud/apiv1/pantry/${PANTRY_ID}/basket/${p}`)
        .then(r => r.ok ? r.json() : null)
        .catch(() => null)
    ));

    // 7. Faqat to'g'ri ma'lumotlarni ko'rsatamiz
    const validPlayers = results.filter(p => 
      p && typeof p.nick === 'string' && p.nick !== 'undefined' && typeof p.xp === 'number'
    );
    const sorted = validPlayers.sort((a, b) => b.xp - a.xp).slice(0, 15);

    if(sorted.length === 0) {
      list.innerHTML = '<div style="text-align:center;padding:30px;opacity:0.5;">Hozircha hech kim yo\'q.<br><small>O\'yin o\'ynab natijangizni ro\'yxatga kiring!</small></div>';
      return;
    }

    list.innerHTML = sorted.map((p, i) => `
      <div class="unit-card fade-up" style="padding:16px 20px;${p.nick===stats.nick?'border-color:var(--accent);background:rgba(99,102,241,0.08);':''}">
        <div style="display:flex;align-items:center;gap:15px;">
          <b style="font-size:1.1rem;opacity:0.5;width:26px;text-align:center;">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</b>
          <div style="flex:1;overflow:hidden;">
            <div style="font-weight:800;font-size:1rem;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;">${p.nick}${p.nick===stats.nick?' 👈':''}</div>
            <div style="font-size:0.65rem;color:var(--text-muted);font-weight:700;">LEVEL ${p.level||1}</div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-weight:900;color:var(--accent);font-size:1.1rem;">${p.xp}<span style="font-size:0.65rem;opacity:0.7;"> XP</span></div>
          </div>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error("Leaderboard error:", err);
    if(!isBackground) list.innerHTML = '<div style="text-align:center;padding:20px;opacity:0.5;font-size:0.85rem;">Internetga ulanishda xato yuz berdi.</div>';
  }
};

const init=()=>{
  let today=new Date().toDateString();
  if(stats.lastDate!==today){
    if(stats.lastDate){
      let diff=(new Date()-new Date(stats.lastDate))/864e5;
      if(diff<=1.5)stats.streak++;else stats.streak=1;
    }else stats.streak=1;
    stats.lastDate=today;if(!stats.streakDates.includes(today))stats.streakDates.push(today);save();
  }
  parseData();updateHUD();setTheme(stats.theme||'default');
  if(!stats.nick)showScreen('onboarding');else showScreen('units');
};

document.addEventListener('DOMContentLoaded', init);

// Event Listeners
document.querySelectorAll('.mode-card').forEach(c=>c.onclick=()=>startMode(c.dataset.mode));
document.getElementById('onboarding-start').onclick=()=>{
  let n=document.getElementById('onboarding-nick').value.trim();
  if(n){stats.nick=n;save();showScreen('units');}
};
function openSettings(){document.getElementById('settings-nick').value=stats.nick;showScreen('settings');}
function saveSettingsName(){stats.nick=document.getElementById('settings-nick').value.trim();save();showScreen('units');}
function resetAllProgress(){if(confirm("Haqiqatan o'chirmoqchimisiz?")){localStorage.clear();location.reload();}}
function bulkImport(){
  const n=document.getElementById('import-unit-name').value.trim();
  const t=document.getElementById('import-text').value.trim();
  if(!n||!t)return alert("Unit nomi va so'zlarni kiriting!");
  const lines=t.split('\n');const w=[];
  lines.forEach(l=>{
    const p=l.split(/[-–—]/);
    if(p.length>=2)w.push({en:p[0].trim(),uz:p[1].trim(),type:'user'});
  });
  if(w.length){customUnits.push({name:"🌟 "+n,words:w});localStorage.setItem('my_custom_units',JSON.stringify(customUnits));parseData();renderUnits();alert("Tayyor!");}
}

