import { MAPS, WEAPONS, GRENADES, PICKUPS, DEFAULT_RULES, MAX_PLAYERS, roomRules, Match, STEP, move, eyeHeight, direction, lineOfSight, siteAt, TEAMS, BOMB, KNIFE, GRENADE_HAND, BUY_MENU, EQUIPMENT } from './arena.mjs';
import { Renderer, scenic, firstPerson, preloadHeroes } from './render.mjs';
import { HEROES, modelHeroes, playerHero } from './heroes.mjs';
import { RADIO, RADIO_MENUS, itemPrice, HIDE, ROLES, propName, propShape, propTypes, propLabel, moveScale, packCmd, unpackCmd } from './arena.mjs';

const $ = id => document.getElementById(id);
const home = $('home');
const game = $('game');
const canvas = $('match-canvas');
const pause = $('pause');
const help = $('help');
const shop = $('shop');
const heroDialog = $('hero-dialog');
const codeField = $('join-code');
const roomButton = $('room-button');
const modes = ['create','join','practice'];
const tabs = modes.map(mode => $(mode+'-tab'));
const keys = new Set();
const motionCodes = new Set(['KeyW','KeyA','KeyS','KeyD','KeyG','KeyR','KeyB','KeyQ','KeyC','KeyE','KeyF','KeyV','ShiftLeft','ShiftRight','Space','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyM']);
const ruleFields = [$('round-minutes'),$('round-frags'),$('room-until'),$('room-bots'),$('bot-skill'),$('game-mode'),$('round-wins')];
const tokenFormat = new Intl.NumberFormat('uk-UA');
// Inside Telegram the page is a Mini App. FROST_SERVER (set in config.js) points
// at the Node server that hosts rooms with friends; without it only bots work.
const TG = window.Telegram?.WebApp?.initData ? window.Telegram.WebApp : null;
const API = String(window.FROST_SERVER || '').replace(/\/+$/,'');
const ROOMS = !TG || Boolean(API);
// Render's free plan sleeps after 15 idle minutes and needs up to a minute to wake.
// Knock as soon as the lobby opens, so the server is up by the time someone presses «Створити».
let serverAwake = false;
const wakeServer = () => fetch(API+'/api/sounds',{ cache:'no-store',signal:AbortSignal.timeout(70000) }).then(r => { serverAwake = r.ok; }).catch(() => {});
if (ROOMS) wakeServer();
const grenadeIcons = ['✹','✦','❄','☁','●','≋'];
const presses = [0,0,0,0];
const settings = {
  get(key) { try { return localStorage.getItem(`frost:${key}`) || ''; } catch { return ''; } },
  set(key, value) { try { localStorage.setItem(`frost:${key}`,value); } catch { /* The session still works. */ } },
};

let map = 'mega';
let action = 'create';
let avatar = settings.get('avatar');
let hero = playerHero(settings.get('hero') || undefined,Boolean(avatar));
let muted = settings.get('muted') === '1';
let scene;
let renderer;
let heroPreview;
let session;
// Test hook for automated checks only: /?debug exposes the running session (practice runs locally anyway).
if (new URLSearchParams(location.search).has("debug")) Object.defineProperty(window,"__frost",{ get:() => ({ session }) });
let audio;
let customAudio;
const shotClips = new Map();
const soundNames = ['citrus','snowgun','carol','ice','lights','salute','flash','frost'];
const bundledClips = new Map();
async function loadClip(name) {
  try {
    const response = await fetch('audio/'+name+'.ogg');
    if (response.ok) bundledClips.set(name,await audio.decodeAudioData(await response.arrayBuffer()));
  } catch { /* Synthesized effects cover unsupported codecs. */ }
}
function playClip(clip,volume,limit,rate = 1) {
  const src = audio.createBufferSource(), gain = audio.createGain();
  src.buffer = clip;
  src.playbackRate.value = rate;
  gain.gain.value = Math.min(.85,volume*4);
  src.connect(gain).connect(effectsBus);
  src.start(0,0,Math.min(clip.duration,limit));
}
let musicBus, effectsBus, noiseBuffer;
const effectsSlider = $('effects-volume');
effectsSlider.value = settings.get('effects-volume') || '75';
function updateEffects() {
  const value = Number(effectsSlider.value);
  $('effects-level').value = value+'%';
  if (effectsBus) effectsBus.gain.setTargetAtTime(muted ? 0 : value/100,audio.currentTime,.012);
}
updateEffects();
effectsSlider.addEventListener('input',() => {
  settings.set('effects-volume',effectsSlider.value);
  updateEffects();
});
let musicPlayer, lobbyPlayer, importedMusicUrl, lobbyTrack = '';
// Lobby: «Щедрик» (or the imported gamestartup.mp3); in a match: Jingle Bells.
function startMusic() {
  if (!musicPlayer) {
    musicPlayer = new Audio();
    musicPlayer.preload = 'none';
    musicPlayer.loop = true;
    audio.createMediaElementSource(musicPlayer).connect(musicBus);
    lobbyPlayer = new Audio();
    lobbyPlayer.crossOrigin = 'anonymous';
    lobbyPlayer.src = importedMusicUrl || lobbyTrack || 'audio/shchedryk.ogg';
    lobbyPlayer.loop = true;
    audio.createMediaElementSource(lobbyPlayer).connect(musicBus);
  }
  updateTrack();
}
function updateTrack() {
  if (!musicPlayer) return;
  if (session && !musicPlayer.src) musicPlayer.src = 'audio/jingle.ogg';
  const [play,stop] = session ? [musicPlayer,lobbyPlayer] : [lobbyPlayer,musicPlayer];
  stop.pause();
  play.play().catch(() => {});
}
for (const type of ['pointerdown','keydown']) document.addEventListener(type,() => { if (!muted) enableSound(); },{ once:true });
const musicSlider = $('music-volume');
const storedMusic = settings.get('music');
musicSlider.value = storedMusic === '' ? '30' : storedMusic;
function updateMusic() {
  $('music-level').value = musicSlider.value+'%';
  if (musicBus) musicBus.gain.setTargetAtTime(muted || document.hidden ? 0 : Number(musicSlider.value)/320,audio.currentTime,.025);
}
updateMusic();
musicSlider.addEventListener('input',() => {
  enableSound();
  settings.set('music',musicSlider.value);
  updateMusic();
});
document.addEventListener('visibilitychange',updateMusic);
for (const [index,item] of WEAPONS.entries()) $('shot-slot').add(new Option(item.name,String(index)));
$('shot-file').addEventListener('change',async event => {
  const index = Number($('shot-slot').value);
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 6000000) { status('audio-status','Вибери аудіо до 6 МБ.'); return; }
  try {
    enableSound();
    shotClips.set(index,await audio.decodeAudioData(await file.arrayBuffer()));
    shotSound(index,.10);
    status('audio-status',WEAPONS[index].name+' · '+file.name+' · діє до оновлення сторінки.');
  } catch { status('audio-status','Не вдалося прочитати звук. Спробуй WAV або MP3.'); }
});
// ---- Sounds the player imports from their own CS 1.6 folder, kept in IndexedDB on this computer only. ----
const CS_SHOT = [null,'glock18-2.wav','usp1.wav','p228-1.wav','deagle-1.wav','elite_fire.wav','fiveseven-1.wav','m3-1.wav','xm1014-1.wav',
  'mac10-1.wav','tmp-1.wav','mp5-1.wav','ump45-1.wav','p90-1.wav','galil-1.wav','famas-1.wav','ak47-1.wav','m4a1-1.wav','sg552-1.wav',
  'aug-1.wav','scout_fire-1.wav','awp1.wav','g3sg1-1.wav','sg550-1.wav','m249-1.wav'];
const CS_RELOAD = ['glock','usp','p228','deagle','elite','fiveseven','m3','xm1014','mac10','tmp','mp5','ump45','p90','galil','famas','ak47','m4a1','sg552','aug','scout','awp','g3sg1','sg550','m249']
  .flatMap(n => [n+'_clipout.wav',n+'_clipin.wav',n+'_boltpull.wav',n+'_slideback.wav',n+'_sliderelease.wav',n+'_slidepull.wav']);
const CS_WEAPONS = [];
const CS_NAMED = new Set([...CS_SHOT.filter(Boolean),...CS_RELOAD,'knife_slash1.wav','knife_slash2.wav','knife_hit1.wav','knife_hit2.wav','knife_hit3.wav',
  'knife_hit4.wav','knife_stab.wav','knife_hitwall1.wav','knife_deploy1.wav','flashbang-1.wav','flashbang-2.wav','sg_explode.wav','hegrenade-2.wav',
  'grenade_hit1.wav','grenade_hit2.wav','grenade_hit3.wav','pinpull.wav','zoom.wav','dryfire_rifle.wav','dryfire_pistol.wav','c4_beep4.wav','c4_beep5.wav',
  'c4_click.wav','pl_snow1.wav','pl_snow2.wav','pl_snow3.wav','pl_snow4.wav','pl_snow5.wav','pl_snow6.wav','bhit_helmet-1.wav','bhit_kevlar-1.wav',
  'gunpickup2.wav','ammopickup2.wav','kevlar.wav','9mmclip1.wav','wpn_denyselect.wav','wpn_select.wav','go.wav','com_go.wav','fireinhole.wav',
  'ct_fireinhole.wav','enemydown.wav','takepoint.wav','rounddraw.wav','bombpl.wav','bombdef.wav','die1.wav','die2.wav','die3.wav','death6.wav','headshot1.wav','headshot2.wav','headshot3.wav',
  'bhit_flesh-1.wav','bhit_flesh-2.wav','bhit_flesh-3.wav','bombpl.wav','bombdef.wav','terwin.wav','ctwin.wav','rounddraw.wav',
  'letsgo.wav','locknload.wav','moveout.wav','c4_beep1.wav','c4_beep2.wav','c4_beep3.wav','c4_plant.wav','c4_disarm.wav','c4_explode1.wav',
  'headshot.wav','doublekill.wav','triplekill.wav','multikill.wav','megakill.wav','ultrakill.wav','monsterkill.wav','ludicrouskill.wav',
  'killingspree.wav','rampage.wav','dominating.wav','unstoppable.wav','godlike.wav','wickedsick.wav','holyshit.wav','firstblood.wav',
  'humiliation.wav','prepare.wav','hegrenade-1.wav','gamestartup.mp3',...CS_WEAPONS]);
const library = new Map();
function openStore() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('frost-frag-sounds',1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storeFiles(entries, clear = false) {
  try {
    const db = await openStore();
    await new Promise((resolve,reject) => {
      const tx = db.transaction('files','readwrite');
      const store = tx.objectStore('files');
      if (clear) store.clear();
      for (const [name,bytes] of entries) store.put(bytes,name);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  } catch { /* Sounds still work until the page reloads. */ }
}
async function loadStoredFiles() {
  try {
    const db = await openStore();
    return await new Promise((resolve,reject) => {
      const tx = db.transaction('files','readonly');
      const store = tx.objectStore('files');
      const out = [];
      const cursor = store.openCursor();
      cursor.onsuccess = () => { const c = cursor.result; if (!c) return resolve(out); out.push([c.key,c.value]); c.continue(); };
      cursor.onerror = () => reject(cursor.error);
    });
  } catch { return []; }
}
async function useSoundFile(name, bytes) {
  if (name === 'gamestartup.mp3') {
    if (importedMusicUrl) URL.revokeObjectURL(importedMusicUrl);
    importedMusicUrl = URL.createObjectURL(new Blob([bytes],{ type:'audio/mpeg' }));
    if (lobbyPlayer && !lobbyTrack) { lobbyPlayer.src = importedMusicUrl; updateTrack(); }
    return;
  }
  const clip = await audio.decodeAudioData(bytes.slice(0));
  if (name === 'hegrenade-1.wav') customAudio = clip;
  library.set(name,clip);
}
let storedLoaded = false;
// Sounds the host copied into public/audio/cs are fetched for every player.
async function loadServerSounds() {
  try {
    // In Telegram the sounds live on the game server (FROST_SERVER), not in the public Mini App build.
    const base = API;
    const list = await (await fetch(TG && !API ? 'audio/cs/index.json' : base+'/api/sounds')).json();
    const at = url => url.startsWith('/') ? base+url : url;
    if (list.lobby) { lobbyTrack = at(list.lobby); if (lobbyPlayer && !importedMusicUrl) { lobbyPlayer.src = lobbyTrack; updateTrack(); } }
    const wanted = new Map();
    for (const url of list.files || []) {
      const name = url.split('/').pop().toLowerCase();
      if (CS_NAMED.has(name) && !wanted.has(name)) wanted.set(name,at(url));
    }
    for (const [name,url] of wanted) {
      fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(bytes => bytes && useSoundFile(name,bytes)).catch(() => {});
    }
    if (wanted.size) console.info(`Frost Frag: звуків CS з сервера — ${wanted.size}`);
  } catch { /* Optional. */ }
}
// Gun, effect and CS sounds are fetched when a match starts, so the lobby stays light.
let matchAudioLoaded = false;
function loadMatchAudio() {
  if (matchAudioLoaded || !audio) return;
  matchAudioLoaded = true;
  soundNames.forEach(loadClip);
  loadFx();
  loadServerSounds();
}
async function restoreSounds() {
  if (storedLoaded || !audio) return;
  storedLoaded = true;
  for (const [name,bytes] of await loadStoredFiles()) { try { await useSoundFile(name,bytes); } catch { /* Skip broken files. */ } }
}
function playNamed(names, volume) {
  if (!audio || muted || audio.state !== 'running') return false;
  const found = names.filter(name => library.has(name));
  if (!found.length) return false;
  playClip(library.get(found[Math.floor(Math.random()*found.length)]),volume,6);
  return true;
}
$('cs-files').addEventListener('change', async event => {
  enableSound();
  const picked = [];
  for (const file of event.target.files) {
    const name = file.name.toLowerCase();
    if (!CS_NAMED.has(name) || file.size > 12000000) continue;
    try {
      const bytes = await file.arrayBuffer();
      await useSoundFile(name,bytes);
      picked.push([name,bytes]);
    } catch { continue; }
  }
  await storeFiles(picked);
  status('audio-status',picked.length ? `Підключено файлів: ${picked.length}. Гра запам’ятала їх у цьому браузері.` : 'У вибраній папці немає підтримуваних аудіофайлів CS 1.6.');
});
$('cs-clear').addEventListener('click', async () => {
  await storeFiles([],true);
  library.clear(); shotClips.clear(); customAudio = null;
  if (importedMusicUrl) { URL.revokeObjectURL(importedMusicUrl); importedMusicUrl = null; if (lobbyPlayer) { lobbyPlayer.src = 'audio/shchedryk.ogg'; updateTrack(); } }
  status('audio-status','Збережені звуки CS забуто.');
});

// ---- Recorded sound effects and voice lines (Meta Open Sound, CC BY 4.0; Kenney Voiceover, CC0). ----
const FX_GROUPS = {
  death_m:6, death_f:6, hurt_m:6, hurt_f:6, effort_m:2, effort_f:2, swoosh:6, shell:3, walk:5, run:5, land:2, punch:2, lever:2,
};
const FX_SINGLE = ['scream_m1','win','lose','levelup','mallet','crash','victory_mallet','glass','coin',
  ...['round','go','ready','you_win','you_lose','game_over','objective_achieved','mission_failed','war_fire_in_the_hole','war_reloading',
    'war_go_go_go','war_target_destroyed','hurry_up','final_round','time_over','congratulations','power_up','war_sniper',
    '1','2','3','4','5','6','7','8','9','10'].map(n => 'v_'+n)];
const fx = new Map();
let fxLoading = false;
// All effects live in one file (fx.ogg) with an index of offsets: one request instead of ninety.
async function loadFx() {
  if (fxLoading || !audio) return;
  fxLoading = true;
  try {
    const [index,bytes] = await Promise.all([fetch('audio/fx.json').then(r => r.json()),fetch('audio/fx.ogg').then(r => r.arrayBuffer())]);
    const sprite = await audio.decodeAudioData(bytes);
    for (const [name,[offset,duration]] of Object.entries(index)) fx.set(name,{ sprite,offset,duration });
  } catch { fxLoading = false; }
}
// Plays a recorded effect; position gives distance falloff and stereo panning relative to the camera.
function sfx(group, volume, { rate = 1, at = null, delay = 0 } = {}) {
  if (!audio || muted || audio.state !== 'running') return false;
  const count = FX_GROUPS[group];
  const name = count ? group+(1+Math.floor(Math.random()*count)) : group;
  const clip = fx.get(name);
  if (!clip) return false;
  void FX_SINGLE;
  let gainValue = volume, pan = 0;
  if (at && session?.you) {
    const me = session.predicted || session.you;
    const dx = at[0]-me.x, dz = at[1]-me.z, dist = Math.hypot(dx,dz);
    gainValue = volume/(1+dist*.11);
    pan = Math.max(-1,Math.min(1,(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(dist,1)*.8));
    if (dist > 45) return true;
  }
  const src = audio.createBufferSource(), gain = audio.createGain();
  src.buffer = clip.sprite;
  src.playbackRate.value = rate*(0.96+Math.random()*.08);
  gain.gain.value = Math.min(1.4,gainValue);
  let node = src.connect(gain);
  if (audio.createStereoPanner) { const p = audio.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
  node.connect(effectsBus);
  src.start(audio.currentTime+delay,clip.offset,clip.duration);
  return true;
}
function voice(line, volume = .9, delay = 0) { return sfx('v_'+line,volume,{ delay }); }
const voiceOf = id => HEROES[id]?.voice === 'f' ? 'f' : 'm';

// ---- Announcer: imported quake-style files, or the browser's speech voice. ----
const announcerField = $('announcer');
announcerField.value = settings.get('announcer') || 'voice';
announcerField.addEventListener('change',() => settings.set('announcer',announcerField.value));
function say(text, files = [], volume = .16) {
  if (playNamed(files,volume)) return;
  if (announcerField.value !== 'voice' || muted || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    line.voice = voices.find(v => /en[-_](US|GB)/i.test(v.lang) && /male|david|daniel|guy|george/i.test(v.name)) || voices.find(v => /^en/i.test(v.lang)) || null;
    line.lang = 'en-US';
    line.pitch = .55;
    line.rate = .92;
    line.volume = Math.min(1,Number(effectsSlider.value)/100*1.2);
    speechSynthesis.speak(line);
  } catch { /* Speech is optional. */ }
}

// Own death and hit sounds, used when no CS files are imported.
function deathSound(volume, hero, at) {
  if (playNamed(['die1.wav','die2.wav','die3.wav','death6.wav'],volume)) return;
  if (sfx('death_'+voiceOf(hero),volume*5,{ at })) return;
  if (!audio || audio.state !== 'running' || muted) return;
  tone(240,70,.42,volume*.9,'sawtooth');
  tone(180,55,.5,volume*.6,'triangle',.05);
}
function headshotSound(volume, helmet) {
  if (helmet && playNamed(['bhit_helmet-1.wav'],volume)) return;
  if (playNamed(['headshot1.wav','headshot2.wav','headshot3.wav'],volume)) return;
  tone(1250,1900,.06,volume*.7,'square'); tone(420,90,.12,volume*.6,'triangle',.03);
}

let pointerDown = false;
let dragAim = false;
let freeAim = false;
let fireTap = false;
let jumpTap = false;
let reloadTap = false;
let lastWeapon = 0;
let weapon = 0;
let grenadeType = 0;
let clock = 0;
let prev = 0;
let prevScenery = 0;
let yaw = 0;
let pitch = 0;
let kickAt = -10;
let hitAt = -10;
let hurtAt = -10;
let viewKick = 0;
let eyeLevel = 1.6;
let landDip = 0;
let quality = settings.get('quality') || 'high';
let thirdPerson = false;
let tossAt = -10;
let switchAt = -10;
let lastBeep = 0;
let scoped = 0;

function status(id, text = '') {
  const element = $(id);
  element.textContent = text;
  element.hidden = !text;
}

function display(id, value) {
  const element = $(id);
  const text = String(value);
  if (element.textContent !== text) element.textContent = text;
}

function setTab(next, focus = false) {
  action = next;
  const create = next === 'create';
  for (const [index,tab] of tabs.entries()) {
    const active = modes[index] === next;
    tab.classList.toggle('active',active);
    tab.setAttribute('aria-selected',active);
    tab.tabIndex = active ? 0 : -1;
    if (active && focus) tab.focus();
  }
  $('code-field').hidden = next !== 'join';
  codeField.disabled = next !== 'join';
  document.querySelector('.arenas').hidden = next === 'join';
  document.querySelector('.hero-map').hidden = next === 'join';
  $('mode-capacity').textContent = next === 'practice' ? 'Ти та 6 ботів' : 'До 20 гравців';
  $('room-settings').hidden = next === 'join';
  ruleFields.forEach(field => { field.disabled = next === 'join'; });
  $('until-row').hidden = !create;
  document.querySelector('.until-row').hidden = !create;
  if (next === 'practice' && !$('room-bots').dataset.touched) $('room-bots').value = '6';
  if (create && !$('room-bots').dataset.touched) $('room-bots').value = '0';
  refreshRules();
  $('room-form').setAttribute('aria-labelledby',next+'-tab');
  roomButton.firstElementChild.textContent = create ? 'Створити й грати' : next === 'practice' ? 'Почати тренування' : 'Приєднатися';
  status('form-status');
}

function selectedRules() {
  const [minutes,frags,until,bots,skill,mode,rounds] = ruleFields;
  let closes = 0;
  if (until.value && action === 'create') {
    const [hours,mins] = until.value.split(':').map(Number);
    const date = new Date();
    date.setHours(hours,mins,0,0);
    if (date.getTime() <= Date.now()) date.setDate(date.getDate()+1);
    closes = date.getTime();
  }
  return { minutes:minutes.valueAsNumber,frags:frags.valueAsNumber,closes,bots:bots.valueAsNumber,skill:Number(skill.value),
    mode:mode.value,rounds:rounds.valueAsNumber };
}

function shortRules(rules, includeEnd = true) {
  const localHour = rules.closes ? new Date(rules.closes).toLocaleTimeString('uk-UA',{ hour:'2-digit',minute:'2-digit' }) : '';
  const bots = rules.bots ? ` · ботів ${rules.bots}` : '';
  const goal = rules.mode === 'bomb' ? `Бомба · до ${rules.rounds} перемог` : rules.mode === 'hide' ? `Хованки · ${rules.rounds} раундів` : `${rules.minutes} хв · ${rules.frags} фрагів`;
  return `${goal}${bots}${includeEnd && localHour ? ` · до ${localHour}` : ''}`;
}

function refreshRules() {
  const { rules } = roomRules(selectedRules());
  if (!rules) return;
  $('settings-preview').textContent = shortRules(rules);
  $('round-summary').textContent = rules.mode === 'bomb' ? `Закладка бомби · до ${rules.rounds} перемог` : rules.mode === 'hide' ? `Хованки · ${rules.rounds} раундів по ${HIDE.seek/60} хв` : `${rules.minutes} хв або ${rules.frags} фрагів`;
  syncMode(rules.mode);
  if (action === 'practice') $('mode-capacity').textContent = rules.bots ? `Ти та ${rules.bots} ${rules.bots === 1 ? 'бот' : rules.bots < 5 ? 'боти' : 'ботів'}` : 'Тільки ти';
}
function syncMode(mode) {
  const bomb = mode === 'bomb', rounds = bomb || mode === 'hide';
  for (const el of document.querySelectorAll('.dm-only')) el.hidden = rounds;
  for (const el of document.querySelectorAll('.bomb-only')) el.hidden = !rounds;
  $('round-wins-label').textContent = bomb ? 'Перемог для виграшу матчу' : 'Раундів у матчі';
  $('hide-note').hidden = mode !== 'hide';
  for (const card of document.querySelectorAll('.arena')) card.classList.toggle('unavailable',bomb && !MAPS[card.dataset.map].sites);
  if (bomb && !MAPS[map].sites) selectMap('yarmarok');
}
for (const field of ruleFields) field.addEventListener('input',() => {
  if (field.id === 'room-bots') field.dataset.touched = '1';
  refreshRules();
});

tabs.forEach((tab,index) => {
  tab.addEventListener('click', () => setTab(modes[index]));
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? modes.length-1 :
      (index + (event.key === 'ArrowRight' ? 1 : -1) + modes.length) % modes.length;
    setTab(modes[target],true);
  });
});

function selectMap(id) {
  map = id;
  $('hero-name').textContent = MAPS[map].title;
  for (const item of document.querySelectorAll('.arena')) {
    item.classList.toggle('selected',item.dataset.map === id);
    item.setAttribute('aria-pressed',item.dataset.map === id);
  }
}
for (const card of document.querySelectorAll('.arena')) {
  card.addEventListener('click', () => {
    if ($('game-mode').value === 'bomb' && !MAPS[card.dataset.map].sites) {
      $('game-mode').value = 'dm';
      refreshRules();
    }
    selectMap(card.dataset.map);
  });
}

function portrait(preview, id) {
  const item = HEROES[id];
  const src = id === 'custom' ? avatar : item.image;
  preview.style.setProperty('--hero-accent',item.accent);
  if (!src) { preview.textContent = '❄'; return; }
  const picture = new Image();
  picture.src = src;
  picture.alt = '';
  if (item.preview) {
    const [left,top,w] = item.preview;
    picture.className = 'hero-crop';
    picture.style.width = `${item.dimensions[0]/w*100}%`;
    picture.style.left = `${-left/w*100}%`;
    picture.style.top = `${-top/w*100}%`;
  }
  preview.replaceChildren(picture);
}

const choices = Object.entries(HEROES).map(([id,item]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hero-choice';
  button.style.setProperty('--hero-accent',item.accent);
  const picture = document.createElement('span');
  picture.className = 'hero-picture';
  picture.setAttribute('aria-hidden','true');
  const text = document.createElement('span');
  text.className = 'hero-choice-name';
  const title = document.createElement('strong');
  title.textContent = item.name;
  const detail = document.createElement('small');
  detail.textContent = item.detail;
  text.append(title,detail);
  const check = document.createElement('span');
  check.className = 'hero-choice-check';
  check.textContent = '✓';
  check.setAttribute('aria-hidden','true');
  button.append(picture,text,check);
  button.addEventListener('click',() => chooseHero(id));
  $('hero-choices').append(button);
  portrait(picture,id);
  return { id,button,picture };
});

const quickHeroes = modelHeroes.map(id => {
  const button = document.createElement('button');
  button.type = 'button';
  const picture = document.createElement('span');
  picture.className = 'hero-picture';
  picture.setAttribute('aria-hidden','true');
  portrait(picture,id);
  button.append(picture,HEROES[id].name);
  button.addEventListener('click',() => {
    chooseHero(id);
    $('hero-picker').click();
  });
  $('quick-heroes').append(button);
  return {id,button};
});

function chooseHero(id) {
  for (const entry of quickHeroes) entry.button.setAttribute('aria-pressed',entry.id === id);
  hero = playerHero(id,Boolean(avatar));
  settings.set('hero',hero);
  const item = HEROES[hero];
  display('picked-hero',item.name);
  display('hero-stage-name',item.name);
  $('nick').placeholder = hero === 'custom' ? HEROES.snow.name : item.name;
  portrait($('avatar-preview'),hero);
  portrait($('hero-stage-fallback'),hero);
  for (const choice of choices) {
    choice.button.hidden = choice.id === 'custom' && !avatar;
    choice.button.setAttribute('aria-pressed',choice.id === hero);
    if (choice.id === 'custom' && avatar) portrait(choice.picture,'custom');
  }
}

$('nick').value = settings.get('name');
if (TG) {
  document.documentElement.classList.add('telegram');
  try {
    TG.ready();
    TG.expand();
    TG.disableVerticalSwipes?.();
    TG.setHeaderColor?.('#0a141f');
    TG.setBackgroundColor?.('#0a141f');
    if (['tdesktop','macos','weba','webk'].includes(TG.platform)) TG.requestFullscreen?.();
  } catch { /* Older Telegram apps lack some of these. */ }
  const user = TG.initDataUnsafe?.user;
  if (!$('nick').value && user) $('nick').value = [user.first_name,user.last_name].filter(Boolean).join(' ').slice(0,24);
}
// Telegram Serverless endpoints: the shared leaderboard.
function tgCall(name,input = {}) {
  return new Promise((resolve,reject) => {
    if (!TG?.Serverless?.call) return reject(Error('offline'));
    TG.Serverless.call(name,input,(error,value) => error ? reject(error) : resolve(value));
  });
}
async function showLeaders() {
  const box = $('leaders');
  if (!TG?.Serverless?.call || !box) return;
  try {
    const { top = [],you } = await tgCall('top');
    const rows = top.map((p,i) => {
      const row = document.createElement('li');
      if (you && p.id === you.id) row.className = 'you';
      row.innerHTML = '<b></b><span></span><em></em>';
      row.children[0].textContent = i+1;
      row.children[1].textContent = p.name;
      row.children[2].textContent = `${p.kills} фр. · ${p.deaths} см. · рекорд ${p.best}`;
      return row;
    });
    if (!rows.length) { const empty = document.createElement('li'); empty.className = 'empty'; empty.textContent = 'Ще ніхто не грав. Будь першим!'; rows.push(empty); }
    $('leaders-list').replaceChildren(...rows);
    box.hidden = false;
  } catch { box.hidden = true; } // No Telegram Serverless on this hosting.
}
function reportMatch(current) {
  const you = current?.you;
  if (!TG || !you || current.reported || (you.k|0)+(you.d|0) === 0) return;
  current.reported = true;
  tgCall('report',{ kills:you.k|0,deaths:you.d|0,hero:current.hero || hero,name:playerName(),map:current.map })
    .then(showLeaders).catch(() => {});
}
chooseHero(hero);
$('hero-picker').addEventListener('click',() => {
  heroDialog.showModal();
  status('hero-status');
  try {
    heroPreview ||= new Renderer($('hero-inspect'));
    $('hero-inspect').hidden = false;
    $('hero-stage-fallback').hidden = true;
  } catch { /* Portraits remain selectable if WebGL is unavailable. */ }
});

$('avatar').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 8_000_000 || (file.type && file.type !== 'image/png') || !file.name.toLowerCase().endsWith('.png')) {
    status('hero-status','Вибери PNG розміром до 8 МБ.');
    return;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const face = document.createElement('canvas');
    face.width = face.height = 128;
    const scale = 128 / Math.max(bitmap.width,bitmap.height);
    const w = bitmap.width*scale, h = bitmap.height*scale;
    face.getContext('2d').drawImage(bitmap,(128-w)/2,(128-h)/2,w,h);
    bitmap.close();
    avatar = face.toDataURL('image/png');
    settings.set('avatar',avatar);
    chooseHero('custom');
    status('hero-status');
  } catch { status('hero-status','Не вдалося відкрити цей PNG.'); }
});

const joined = new URLSearchParams(location.search).get('room') || (ROOMS ? TG?.initDataUnsafe?.start_param : '');
if (joined && /^[A-Z2-9]{5}$/i.test(joined)) {
  setTab('join');
  codeField.value = joined.toUpperCase();
  status('form-status',`Тебе запросили в кімнату ${codeField.value}. Обери героя й натисни «Приєднатися».`);
  $('form-status').classList.add('invite-note');
}
if (!ROOMS) {
  // Telegram build without a game server: only matches with bots.
  $('create-tab').hidden = $('join-tab').hidden = true;
  setTab('practice');
}
showLeaders();
codeField.addEventListener('input', () => { codeField.value = codeField.value.toUpperCase().replace(/[^A-Z2-9]/g,''); });

function enableSound() {
  if (!audio && window.AudioContext) audio = new AudioContext();
  if (audio && !musicBus) {
    effectsBus = audio.createGain();
    effectsBus.connect(audio.destination);
    updateEffects();
    restoreSounds();
    if (session) loadMatchAudio();
    musicBus = audio.createGain();
    musicBus.connect(audio.destination);

    updateMusic();
  }
  audio?.resume().catch(() => {});
  if (musicBus) startMusic();
}

function displaySound() {
  $('sound-icon').textContent = muted ? '◖×' : '◖))';
  $('sound').setAttribute('aria-label',muted ? 'Увімкнути звук' : 'Вимкнути звук');
  $('sound').setAttribute('aria-pressed',muted);
}
displaySound();
$('sound').addEventListener('click', () => {
  muted = !muted;
  settings.set('muted',muted ? '1' : '0');
  displaySound();
  updateEffects();
  updateMusic();
  if (!muted) { enableSound(); tone(330,560,.12,.035,'sine'); }
});

function tone(start, end, duration, volume, kind, offset = 0) {
  if (!audio || audio.state !== 'running' || muted) return;
  const at = audio.currentTime+offset;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = kind;
  osc.frequency.setValueAtTime(start,at);
  osc.frequency.exponentialRampToValueAtTime(end,at+duration);
  gain.gain.setValueAtTime(volume,at);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain).connect(effectsBus);
  osc.start(at);
  osc.stop(at+duration);
}

const shotProfiles = [[175,.11,2100],[122,.22,1200],[245,.085,3500],[135,.18,2700],[155,.13,1700]];
// Bundled samples stand in for guns without their own CS file; the rate changes the character.
const SHOT_FALLBACK = [null,['carol',1.35],['carol',1.2],['carol',1.25],['carol',1],['carol',1.3],['carol',1.3],['snowgun',1],['snowgun',1.12],
  ['lights',1.3],['lights',1.4],['lights',1.25],['lights',1.15],['lights',1.35],['citrus',.95],['citrus',1.08],['citrus',1],['citrus',1.12],
  ['citrus',1.05],['citrus',1.1],['ice',1.2],['ice',1],['ice',1.1],['ice',1.12],['lights',1],null,['snowgun',.78],null,['ice',.85]];
function shotSound(index,volume) {
  if (!audio || muted || audio.state !== 'running') return;
  if (shotClips.has(index)) return playClip(shotClips.get(index),volume,3);
  if (CS_SHOT[index] && library.has(CS_SHOT[index])) return playClip(library.get(CS_SHOT[index]),volume,3);
  const fallback = SHOT_FALLBACK[index];
  if (fallback && bundledClips.get(fallback[0])) return playClip(bundledClips.get(fallback[0]),volume*(index <= 6 ? .8 : 1),3,fallback[1]);
  if (!fallback) return;
  const shotProfiles = [[175,.11,2100],[122,.22,1200],[245,.085,3500],[135,.18,2700],[155,.13,1700]];
  const [low,duration,cutoff] = shotProfiles[{ pistol:2, shotgun:1, smg:4, rifle:0, sniper:3, mg:4 }[WEAPONS[index].cls] ?? 0];
  const src = audio.createBufferSource(), gain = audio.createGain();
  if (!noiseBuffer) {
    noiseBuffer = audio.createBuffer(1,Math.ceil(audio.sampleRate*.3),audio.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
  }
  const at = audio.currentTime, filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff,at);
  filter.frequency.exponentialRampToValueAtTime(420,at+duration);
  gain.gain.setValueAtTime(volume*1.8,at);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  src.buffer = noiseBuffer;
  src.connect(filter).connect(gain).connect(effectsBus);
  src.start(at,Math.random()*.05,duration);
  tone(low,44,duration,volume*.75,'triangle');
}
function fireworks(volume) {
  if (!audio || audio.state !== 'running' || muted) return;
  if (customAudio) {
    const src = audio.createBufferSource();
    const gain = audio.createGain();
    gain.gain.value = Math.min(.65,volume*4);
    src.buffer = customAudio;
    src.connect(gain).connect(effectsBus);
    src.start();
    src.stop(audio.currentTime+Math.min(6,customAudio.duration));
    return;
  }
  tone(104,32,.29,volume,'triangle');
  for (let i=0;i<5;i++) tone(700+i*192,280+i*98,.17,volume*.25,'triangle',.039*i);
}

function showHelp() { help.showModal(); }
$('controls').addEventListener('click',showHelp);
$('match-controls').addEventListener('click',showHelp);
$('grenade-audio').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 6_000_000) { status('audio-status','Вибери аудіо розміром до 6 МБ.'); return; }
  try {
    enableSound();
    customAudio = await audio.decodeAudioData(await file.arrayBuffer());
    status('audio-status',`Завантажено: ${file.name}. Звук діє до оновлення сторінки.`);
    fireworks(.11);
  } catch { status('audio-status','Браузеру не вдалося відкрити це аудіо. Спробуй MP3 або WAV.'); }
});

function playerName() {
  const input = $('nick').value.trim().slice(0,24);
  settings.set('name',input);
  return input || HEROES[hero === 'custom' ? 'snow' : hero].name;
}

function verifyDesktop() {
  renderer ||= new Renderer(canvas,quality);
}
const qualityField = $('quality');
qualityField.value = quality;
qualityField.addEventListener('change',() => {
  quality = qualityField.value;
  settings.set('quality',quality);
  for (const r of [renderer,heroPreview]) r?.setQuality(quality);
  scene?.setQuality(quality === 'low' ? 'low' : 'scenery');
});

function practice() {
  try {
    verifyDesktop();
    enableSound();
    const { rules,error } = roomRules({ ...selectedRules(),closes:0 });
    if (error) throw Error(error);
    const arena = rules.mode === 'bomb' && !MAPS[map].sites ? 'yarmarok' : map;
    const simulation = new Match(arena,rules.bots,rules);
    simulation.add('local',playerName(),Boolean(avatar),false,hero);
    start({ id:'local', map:arena, hero, simulation, rules });
    receive(simulation.snapshot());
  } catch (error) { status('form-status',error.message); }
}

$('room-form').addEventListener('submit', async event => {
  event.preventDefault();
  status('form-status');
  $('form-status').classList.remove('invite-note');
  if (action === 'practice') return practice();
  if (action === 'join' && codeField.value.length !== 5) {
    status('form-status','Введи п’ять символів із запрошення друга.');
    codeField.focus();
    return;
  }
  try {
    const configuration = action === 'create' ? roomRules(selectedRules()) : {};
    if (configuration.error) throw Error(configuration.error);
    verifyDesktop();
    enableSound();
    roomButton.disabled = true;
    tabs.forEach(tab => { tab.disabled = true; });
    const payload = JSON.stringify({ action,code:codeField.value,map,name:playerName(),hero,avatar:hero === 'custom' ? avatar : undefined,rules:configuration.rules });
    let response, data;
    const until = Date.now()+90_000;
    for (let attempt=0;;attempt++) {
      try {
        response = await fetch(API+'/api/room',{ method:'POST',headers:{ 'Content-Type':'application/json' },body:payload,signal:AbortSignal.timeout(serverAwake ? 12000 : 25000) });
        data = await response.json();
        if (response.status < 500) break;
      } catch (error) { if (Date.now() > until) throw error; }
      if (Date.now() > until) break;
      status('form-status','Сервер гри прокидається після сну — зачекай до хвилини, кімната відкриється сама…');
      $('form-status').classList.add('invite-note');
      await new Promise(resolve => setTimeout(resolve,attempt ? 3000 : 1000));
    }
    serverAwake = true;
    status('form-status');
    if (!response.ok) throw Error(data.error || 'Не вдалося підключитися.');
    start(data);
    const current = session;
    current.joinedWith = { name:playerName(),hero,avatar:hero === 'custom' ? avatar : undefined,map,rules:configuration.rules };
    openStream(current);
  } catch (error) {
    const text = error.name === 'TimeoutError' || error instanceof TypeError ? 'Сервер гри не відповідає. Перевір адресу кімнати.' : error.message;
    status('form-status',text);
  } finally {
    roomButton.disabled = false;
    tabs.forEach(tab => { tab.disabled = false; });
  }
});

function openStream(current) {
  const stream = new EventSource(`${API}/api/state?room=${current.room}&key=${current.token}`);
  current.stream = stream;
  stream.onmessage = event => { if (session === current) receive(JSON.parse(event.data)); };
  stream.onerror = () => {
    if (session !== current || current.stream !== stream) return;
    if (stream.readyState === EventSource.CLOSED) reconnect(current);
    else if (current.lastFrame + 3 < clock) showPause('Відновлюємо з’єднання…');
  };
  clearInterval(current.tick);
  current.tick = setInterval(() => sendInput(current),40);
}

// Lost the room (network drop, server restart or sleep): come back to the same
// room code by ourselves instead of throwing the player out to the lobby.
async function reconnect(current) {
  if (current.reconnecting || session !== current) return;
  current.reconnecting = true;
  clearInterval(current.tick);
  current.stream?.close();
  current.stream = null;
  showPause('Зв’язок втрачено. Повертаємо тебе в кімнату…');
  const until = Date.now()+90_000;
  while (session === current && Date.now() < until) {
    try {
      const response = await fetch(API+'/api/room',{ method:'POST',headers:{ 'Content-Type':'application/json' },signal:AbortSignal.timeout(20000),
        body:JSON.stringify({ action:'rejoin',code:current.room,token:current.token,...current.joinedWith,map:current.map,rules:current.rules }) });
      const data = await response.json().catch(() => ({}));
      if (session !== current) return;
      if (response.ok) {
        if (!data.resumed) { current.lastEvent = 0; current.seq = 0; }
        Object.assign(current,{ id:data.id,token:data.token,room:data.room,map:data.map,rules:data.rules || current.rules });
        current.reconnecting = false;
        openStream(current);
        showPause(data.resumed ? 'З’єднання відновлено.' : 'Ти знову в кімнаті '+data.room+'.');
        return;
      }
      if (response.status === 410 || response.status === 409 || response.status === 400) { current.reconnecting = false; return exit(data.error || 'Не вдалося повернутися в кімнату.'); }
    } catch { /* server asleep or offline: try again */ }
    await new Promise(resolve => setTimeout(resolve,2500));
  }
  current.reconnecting = false;
  if (session === current) exit('Не вдалося повернутися в кімнату. Спробуй увійти знову.');
}

function roundOrder(snapshot) {
  if (snapshot.mode === 'hide') return [...snapshot.p].sort((a,b) => (b.pts || 0)-(a.pts || 0) || b.k-a.k || a.n.localeCompare(b.n,'uk'));
  return [...snapshot.p].sort((a,b) => b.k-a.k || a.d-b.d || a.n.localeCompare(b.n,'uk'));
}

function start(data) {
  session = { ...data, rules:data.rules || DEFAULT_RULES, seq:0, lastFrame:clock, lastEvent:0, effects:[], visuals:new Map(), accumulator:0 };
  TG?.enableClosingConfirmation?.();
  home.hidden = $('header').hidden = true;
  game.hidden = false;
  $('match-map').textContent = MAPS[data.map].title;
  $('invite').hidden = !data.room;
  $('invite-code').textContent = data.room || '';
  $('invite-url').textContent = data.room ? gameAddress() : '';
  status('match-rules', shortRules(session.rules));
  status('match-hero',`Герой · ${HEROES[data.hero || hero].name}`);
  $('resume').hidden = false;
  $('resume').disabled = !data.simulation;
  $('pause-shop').disabled = !data.simulation;
  $('pause-stats').hidden = true;
  status('copy-status');
  status('cash-change');
  status('combat-note');
  weapon = grenadeType = 0; lastWeapon = KNIFE; scoped = 0;
  presses.fill(0);
  kickAt = hitAt = hurtAt = -10;
  showPause(data.room ? 'Підключаємося до кімнати…' : 'Натисни «Грати», щоб захопити курсор.');
  viewKick = landDip = 0;
  eyeLevel = 1.6;
  thirdPerson = false;
  loadMatchAudio();
  preloadHeroes();
  setTimeout(() => { if (session && !session.state?.closed) combatNote(`${HEROES[data.hero || hero]?.name || 'Твій герой'} · натисни V, щоб побачити себе`); },1200);
  updateTrack();
  if (data.simulation) $('resume').focus();
}

function showPause(text) {
  if (!session) return;
  $('resume-hint').hidden = true;
  freeAim = false;
  dragAim = false;
  $('fallback-keys').hidden = true;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  keys.clear();
  pointerDown = fireTap = jumpTap = reloadTap = false;
  $('score').hidden = true;
  const finished = session.state?.closed;
  $('pause-title').textContent = finished ? 'Гру завершено' : session.simulation ? 'Тренування' : 'Кімната друзів';
  $('pause-desc').textContent = text || (finished ? 'Сплив час, заданий у налаштуваннях кімнати.' : session.simulation ? 'Зіграй deathmatch з героями RSOC.' : 'Надішли друзям посилання та код. У лобі вони обирають «За кодом».');
  pause.hidden = false;
}

function gameAddress() {
  // In Telegram, invite with a t.me link that opens the Mini App straight into the room.
  if (TG && window.FROST_INVITE && session?.room) return `${String(window.FROST_INVITE).replace(/\/+$/,'')}?startapp=${session.room}`;
  const url = new URL(location.href);
  if (['localhost','127.0.0.1','[::1]'].includes(url.hostname) && session.lan) url.hostname = session.lan;
  url.search = session?.room ? `?room=${session.room}` : '';
  url.hash = '';
  return url.href;
}

async function copyInvite(value,message) {
  if (!session?.room) return;
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
    else {
      const field = document.createElement('textarea');
      field.value = value;
      field.style.position = 'fixed';
      field.style.left = '-9999px';
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      if (!copied) throw Error();
    }
    status('copy-status',message);
  } catch { status('copy-status',value); }
}
$('copy').addEventListener('click',() => copyInvite(gameAddress(),'Запрошення скопійовано. Другу достатньо відкрити посилання й натиснути «Приєднатися».'));
$('copy-code').addEventListener('click',() => copyInvite(session?.room,'Код скопійовано.'));

function endpoint(current, name) { return `${API}/api/${name}?room=${current.room}`; }

function disconnect(current, keepalive = false) {
  clearInterval(current.tick);
  current.stream?.close();
  if (current.room) fetch(endpoint(current,'leave'),{ method:'POST',headers:{ Authorization:`Bearer ${current.token}` },keepalive }).catch(() => {});
}

function exit(message = '', keepalive = false) {
  if (!session) return;
  reportMatch(session);
  TG?.disableClosingConfirmation?.();
  disconnect(session, keepalive);
  session = null;
  if (shop.open) shop.close();
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  keys.clear();
  pointerDown = false;
  game.hidden = true;
  home.hidden = $('header').hidden = false;
  updateTrack();
  status('form-status',message);
  $('room-button').focus({ preventScroll:true });
}

$('leave').addEventListener('click', () => exit());
window.addEventListener('pagehide', () => { if (session) exit('',true); });

// Telegram's built-in browser often may not hide the mouse; a real browser can. Offer it on computers.
const TG_DESKTOP = TG && ['tdesktop','macos','weba','webk','unigram'].includes(TG.platform);
$('open-browser').hidden = !TG_DESKTOP;
$('open-browser').addEventListener('click',() => { try { TG.openLink(location.href.split('#')[0]); } catch { window.open(location.href,'_blank'); } });
function activateFallback() {
  if (!session || session.state?.closed || document.pointerLockElement === canvas) return;
  if (TG_DESKTOP && !session.toldBrowser) { session.toldBrowser = true; combatNote('Telegram не дає сховати курсор. Esc → «Відкрити в браузері»'); session.combatNoteUntil = clock+6; }
  freeAim = true;
  pause.hidden = true;
  $('fallback-keys').hidden = false;
  canvas.focus();
}

async function enterArena() {
  if (!session || !session.you || session.state?.closed) return;
  const current = session;
  current.quietLock = false;
  enableSound();
  // Even after falling back to drag-to-look, every click asks for the mouse again: the fallback is never permanent.
  if (typeof canvas.requestPointerLock !== 'function') { activateFallback(); return; }
  try { await canvas.requestPointerLock(); current.lockFails = 0; }
  catch { if (session === current) lockRefused(current); }
}
// Chrome refuses the mouse for about a second after Esc. Only fall back to
// drag-to-look after repeated refusals; until then a click simply retries.
function lockRefused(current) {
  // The promise rejection and the pointerlockerror event report the same refusal.
  if (performance.now()-(current.refusedAt || 0) < 100) return;
  current.refusedAt = performance.now();
  // Clicks during Chrome's ~1 s pause after Esc are refused by design; they must not push us into drag-to-look.
  if (performance.now()-(current.unlockedAt || 0) > 1600) current.lockFails = (current.lockFails || 0)+1;
  if (current.fallback) { activateFallback(); return; }
  if (current.lockFails >= 3) { current.fallback = true; activateFallback(); return; }
  pause.hidden = true;
  $('resume-hint').hidden = false;
}
$('resume').addEventListener('click',enterArena);

document.addEventListener('pointerlockchange', () => {
  if (!session) return;
  if (document.pointerLockElement === canvas) {
    freeAim = false;
    session.fallback = false;
    session.lockFails = 0;
    $('fallback-keys').hidden = true;
    pause.hidden = true;
    $('resume-hint').hidden = true;
  } else {
    session.unlockedAt = performance.now();
    if (shop.open && !shop.matches(':modal')) {
    // Esc released the mouse while shopping: close the shop, no pause menu.
    shop.close();
    } else if (!freeAim && $('resume-hint').hidden) showPause();
  }
});
document.addEventListener('pointerlockerror', () => {
  if (!session) return;
  if (session.quietLock) { session.quietLock = false; return; }
  lockRefused(session);
});
window.addEventListener('blur', () => {
  pointerDown = fireTap = jumpTap = reloadTap = dragAim = false;
  keys.clear();
  if (session) $('score').hidden = true;
});
const engaged = () => !shop.open && !session?.state?.closed && (freeAim || document.pointerLockElement === canvas);
function aim(dx, dy) {
  if (scoped) { const z = WEAPONS[session?.you?.w]?.scope?.[scoped-1] || 1; dx *= z/1.25; dy *= z/1.25; }
  yaw = (yaw+dx)%(Math.PI*2);
  pitch = Math.max(-1.38,Math.min(1.38,pitch+dy));
}
document.addEventListener('mousemove', event => {
  if (shop.open && document.pointerLockElement === canvas) { moveShopCursor(event.movementX,event.movementY); return; }
  if (document.pointerLockElement === canvas || (freeAim && dragAim)) aim(event.movementX*.00235,-event.movementY*.00235);
});
canvas.addEventListener('mousedown', event => {
  if (shop.open && document.pointerLockElement === canvas) {
    event.preventDefault();
    if (event.button !== 0) return;
    const el = document.elementFromPoint(shopCursor.x,shopCursor.y);
    if (el && shop.contains(el)) el.click(); else shop.close();
    return;
  }
  if (session && !engaged() && pause.hidden && !shop.open && !session.state?.closed) {
    event.preventDefault();
    enterArena();
    return;
  }
  if (freeAim && event.button === 0 && typeof canvas.requestPointerLock === 'function' && document.pointerLockElement !== canvas) {
    session.quietLock = true;
    try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* stay in drag mode */ }
  }
  if (session?.you?.hp <= 0 && event.button === 0) session.spectate = (session.spectate || 0) + 1;
  if (!engaged()) return;
  event.preventDefault();
  if (event.button === 0) {
    pointerDown = fireTap = true; presses[0]++;
    if (weapon === GRENADE_HAND && session.you?.stock[grenadeType] && clock-tossAt > .6) {
      tossAt = clock;
      sfx('effort_'+voiceOf(session.you.hero),.5);
      if (!playNamed(['pinpull.wav'],.1) && Math.random() < .6) voice('war_fire_in_the_hole',.6,.1);
    }
  }
  if (event.button === 2) {
    const levels = WEAPONS[session?.you?.w]?.scope;
    if (document.pointerLockElement === canvas && levels) {
      scoped = (scoped+1) % (levels.length+1);
      if (!playNamed(['zoom.wav'],.1)) tone(1800,1400,.04,.02,'square');
    } else { dragAim = true; rightTap = { at:performance.now(), moved:0 }; }
  }
});
let rightTap = null;
document.addEventListener('mousemove', event => { if (rightTap) rightTap.moved += Math.abs(event.movementX)+Math.abs(event.movementY); });
window.addEventListener('mouseup', event => {
  if (event.button === 0) pointerDown = false;
  if (event.button === 2) {
    dragAim = false;
    const levels = WEAPONS[session?.you?.w]?.scope;
    if (rightTap && levels && freeAim && performance.now()-rightTap.at < 320 && rightTap.moved < 8) {
      scoped = (scoped+1) % (levels.length+1);
      if (!playNamed(['zoom.wav'],.1)) tone(1800,1400,.04,.02,'square');
    }
    rightTap = null;
  }
});
canvas.addEventListener('contextmenu', event => event.preventDefault());
document.addEventListener('keydown', event => {
  if (session && shop.open) { shopKey(event); return; }
  if (session && engaged() && !event.repeat && chatKeys(event)) return;
  if (session && event.code === 'Escape' && !$('resume-hint').hidden && !shop.open) { showPause(); return; }
  if (!session || !engaged()) return;
  if (freeAim && event.code === 'Escape') { event.preventDefault(); showPause(); return; }
  if (!$('score').hidden && (event.code === 'PageUp' || event.code === 'PageDown')) {
    event.preventDefault();
    $('score').scrollTop += event.code === 'PageDown' ? 160 : -160;
    return;
  }
  if (!motionCodes.has(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
  if (event.code === 'Tab') { $('score').hidden = false; updateScore(); }
  if (event.repeat) return;
  const you = session.you;
  // Hide and seek. Hiders: Q/E pick an object from the map's list, R turns it, F whistles.
  // Found players watching the round: Q/E switch whom they follow. Each press is counted, never lost.
  if (session.state?.mode === 'hide' && you) {
    if (you.hp <= 0 && you.out && (event.code === 'KeyQ' || event.code === 'KeyE')) { session.spectate = (session.spectate || 0)+(event.code === 'KeyE' ? 1 : -1); return; }
    if (you.ro === 'H' && you.hp > 0 && ['KeyQ','KeyE','KeyR','KeyF'].includes(event.code)) {
      const list = propTypes(MAPS[session.map]);
      if (event.code === 'KeyQ' || event.code === 'KeyE') {
        const step = event.code === 'KeyE' ? 1 : -1, current = session.propSel ?? list.indexOf(you.pr);
        session.propSel = current < 0 ? (step > 0 ? 0 : list.length-1) : (current+step+list.length)%list.length;
        session.propWant = list[session.propSel];
        session.propSeq = (session.propSeq || 0)+1;
        tone(step > 0 ? 760 : 620,step > 0 ? 980 : 520,.05,.03,'sine');
      }
      if (event.code === 'KeyR') session.rotSeq = (session.rotSeq || 0)+1;
      if (event.code === 'KeyF') session.whistleSeq = (session.whistleSeq || 0)+1;
      return;
    }
  }
  const select = index => {
    if (index === weapon && index !== GRENADE_HAND) return;
    if (index !== weapon) lastWeapon = weapon;
    weapon = index;
    if (!playNamed(['wpn_select.wav'],.08)) tone(900,1100,.03,.012,'square');
  };
  if (/^Digit[1-5]$/.test(event.code) && you) {
    const n = Number(event.code.at(-1));
    if (n === 4 && weapon === GRENADE_HAND) {
      // Pressing 4 again cycles through the grenades you carry.
      for (let i=1;i<=GRENADES.length;i++) { const next = (grenadeType+i)%GRENADES.length; if (you.stock[next]) { grenadeType = next; break; } }
      combatNote(GRENADES[grenadeType].name);
    } else if (n === 5) {
      combatNote(you.team === 'T' ? 'Бомба: утримуй E на точці A або B' : 'Розмінування: утримуй E біля бомби');
    } else {
      const index = slotWeapon(you,n);
      if (index >= 0 && has(you,index)) {
        if (index === GRENADE_HAND && !you.stock[grenadeType]) grenadeType = you.stock.findIndex(Boolean);
        select(index);
        if (index === GRENADE_HAND) combatNote(GRENADES[grenadeType].name);
      } else denySound();
    }
  }
  if (event.code === 'KeyQ' && you && has(you,lastWeapon)) select(lastWeapon);
  if (event.code === 'KeyB') {
    if (session?.state?.mode === 'hide') { denySound(); combatNote('У хованках закупу немає'); }
    else showShop();
  }
  if (event.code === 'KeyM' && session.state?.mode === 'bomb' && session.you) chooseTeam(session.you.team === 'T' ? 'CT' : 'T');
  if (event.code === 'KeyG') {
    if (weapon === KNIFE || weapon === GRENADE_HAND) denySound();
    else presses[3]++;
  }
  if (event.code === 'Space') { jumpTap = true; presses[1]++; }
  if (event.code === 'KeyR') { reloadTap = true; presses[2]++; }
});
document.addEventListener('keyup', event => {
  keys.delete(event.code);
  if (event.code === 'Tab' && session) $('score').hidden = true;
});
window.addEventListener('wheel', event => {
  if ($('score').hidden || !engaged()) return;
  event.preventDefault();
  $('score').scrollTop += event.deltaY;
}, { passive:false });

function controls(consume = false) {
  const active = engaged();
  const has = key => active && keys.has(key);
  const input = { yaw,pitch,weapon,grenadeType,presses,
    forward:Number(has('KeyW'))-Number(has('KeyS')),side:Number(has('KeyD'))-Number(has('KeyA')),
    jump:active&&(jumpTap||has('Space')),walk:has('ShiftLeft')||has('ShiftRight'),crouch:has('KeyC'),use:has('KeyE'),scope:scoped,
    propSeq:session?.propSeq || 0,propWant:session?.propWant ?? -1,rotSeq:session?.rotSeq || 0,whistleSeq:session?.whistleSeq || 0,
    reload:active&&(reloadTap||has('KeyR')),fire:active&&(fireTap||pointerDown), s:session?.you?.s ?? -1 };
  if (consume) fireTap = jumpTap = reloadTap = false;
  return input;
}

// ---- HUD slots: 1 primary, 2 pistol, 3 knife, 4 grenades. ----
const slotRows = [1,2,3,4].map(n => {
  const row = document.createElement('li');
  row.className = 'weapon-slot';
  const key = document.createElement('kbd');
  key.textContent = n;
  const name = document.createElement('span');
  name.className = 'slot-name';
  row.append(key,name);
  $('weapon-slots').append(row);
  return { row,name };
});
const slotWeapon = (you, n) => n === 1 ? you.pri : n === 2 ? you.sec : n === 3 ? KNIFE : you.stock.some(Boolean) ? GRENADE_HAND : -1;
const has = (you, index) => index === KNIFE || (index === GRENADE_HAND ? you.stock.some(Boolean) : index === you.pri || index === you.sec);

function denySound() {
  if (playNamed(['wpn_denyselect.wav'],.15)) return;
  tone(240,180,.09,.04,'square'); tone(200,150,.09,.03,'square',.07);
}

// ---- Buy menu modelled on CS 1.6: a digit opens a category, a second digit buys, 0 goes back. ----
let buyCategory = -1, viewCategory = 3;
function shopMessage(text = '',success = false) {
  $('shop-status').classList.toggle('success',success);
  status('shop-status',text);
}
function itemInfo(entry) {
  if (typeof entry === 'number') {
    const w = WEAPONS[entry];
    return { name:w.name, price:w.price, team:w.team, detail:w.detail, weapon:w };
  }
  const e = EQUIPMENT[entry];
  return { name:e.name, price:e.price, team:e.team, detail:e.detail, equip:entry };
}
function blocked(info) {
  const { you, state } = session;
  if (state.mode === 'bomb' && info.team && info.team !== you.team) return `Тільки для «${TEAMS[info.team].name}»`;
  if (info.equip === 'kit' && state.mode !== 'bomb') return 'Лише в режимі бомби';
  if (info.weapon && (WEAPONS.indexOf(info.weapon) === you.pri || WEAPONS.indexOf(info.weapon) === you.sec)) return 'Уже є';
  if (info.equip && EQUIPMENT[info.equip].grenade !== undefined) {
    const k = EQUIPMENT[info.equip].grenade;
    if (you.stock[k] >= GRENADES[k].max) return 'Максимум';
  }
  if (info.equip === 'vest' && you.ar >= 100) return 'Уже є';
  if (info.equip === 'vesthelm' && you.ar >= 100 && you.hm) return 'Уже є';
  if (info.equip === 'kit' && you.kit) return 'Уже є';
  return '';
}
function priceOf(info) {
  const { you, state } = session;
  return itemPrice(info.weapon ? WEAPONS.indexOf(info.weapon) : info.equip,you,state.deal,Boolean(state.free));
}
function priceText(info) {
  const cost = priceOf(info);
  if (cost === 0) return session.state.free ? 'БЕЗКОШТОВНО' : 'ПОДАРУНОК';
  return cost < info.price && !(info.equip === 'vesthelm') ? `$${cost} −${session.state.deal.pct}%` : `$${cost}`;
}
function bar(label, value) {
  const row = document.createElement('div');
  row.className = 'buy-bar';
  row.innerHTML = '<small></small><i><b></b></i>';
  row.querySelector('small').textContent = label;
  row.querySelector('b').style.width = `${Math.round(Math.max(.04,Math.min(1,value))*100)}%`;
  return row;
}
const statsOf = w => [['Шкода',w.damage*(w.pellets || 1)/120],['Темп',(1/w.delay)/14],['Точність',1-Math.min(1,(w.spread+w.moveSpread*.4)*8)],['Броня',w.pen],['Рух',(w.speed-200)/60]];
// Arcade rarity by price: grey-blue, blue, purple, orange. Only colours the cards, no gameplay effect.
const TIERS = ['Звичайна','Рідкісна','Епічна','Легендарна'];
const tierOf = info => info.price < 1000 ? 0 : info.price < 2600 ? 1 : info.price < 4000 ? 2 : 3;
let detailEntry = null;
function showDetail(entry) {
  const box = $('buy-detail');
  detailEntry = entry ?? null;
  if (entry === undefined || entry === null) { box.replaceChildren(); return; }
  const info = itemInfo(entry);
  const reason = blocked(info), cost = priceOf(info), { you, state } = session;
  const title = document.createElement('h4');
  title.textContent = info.name;
  const about = document.createElement('p');
  about.className = 'buy-about';
  about.textContent = info.detail || '';
  const rarity = document.createElement('p');
  rarity.className = 'buy-rarity';
  rarity.textContent = TIERS[tierOf(info)];
  const parts = [rarity,title,about];
  box.dataset.tier = tierOf(info);
  if (info.team && state.mode === 'bomb') {
    const team = document.createElement('p');
    team.className = `buy-team team-${info.team}`;
    team.textContent = `Зброя ${info.team === 'T' ? 'Грінчів' : 'Варти'}`;
    parts.push(team);
  }
  if (info.weapon) {
    const w = info.weapon;
    parts.push(...statsOf(w).map(([label,value]) => bar(label,value)));
    const mag = document.createElement('p');
    mag.className = 'buy-mag';
    mag.textContent = w.melee ? 'Ніж' : `Магазин ${w.capacity} · запас ${w.reserve}${w.scope ? ' · приціл на ПКМ' : ''}`;
    parts.push(mag);
  }
  const buy = document.createElement('button');
  buy.type = 'button';
  buy.className = 'button primary buy-now';
  buy.disabled = Boolean(reason) || !state.buy || you.cash < cost;
  buy.innerHTML = '<span></span><span></span>';
  buy.firstChild.textContent = reason || (!state.buy ? 'Закуп закрито' : you.cash < cost ? 'Не вистачає жетонів' : 'Купити');
  buy.lastChild.textContent = reason ? '' : priceText(info);
  buy.addEventListener('click',() => buyEntry(entry));
  parts.push(buy);
  box.replaceChildren(...parts);
}
// Everything you carry, so you can see at a glance what is still missing.
function renderLoadout() {
  const { you } = session;
  const slot = (label, value, on) => {
    const el = document.createElement('div');
    el.className = `loadout-slot${on ? ' on' : ''}`;
    el.innerHTML = '<small></small><strong></strong>';
    el.firstChild.textContent = label;
    el.lastChild.textContent = value;
    return el;
  };
  const grenades = GRENADES.map((g,i) => you.stock[i] ? `${g.name}${you.stock[i] > 1 ? ' ×'+you.stock[i] : ''}` : '').filter(Boolean);
  $('buy-loadout').replaceChildren(
    slot('Основна',you.pri >= 0 ? WEAPONS[you.pri].name : 'немає',you.pri >= 0),
    slot('Пістолет',you.sec >= 0 ? WEAPONS[you.sec].name : 'немає',you.sec >= 0),
    slot('Броня',you.ar > 0 ? `${you.ar}${you.hm ? ' + шолом' : ''}` : 'немає',you.ar > 0),
    slot('Гранати',grenades.length ? grenades.join(', ') : 'немає',grenades.length > 0),
  );
  const again = lastBuys().filter(entry => { const info = itemInfo(entry); return !blocked(info); });
  $('buy-again').disabled = !again.length || !session.state.buy;
  $('buy-again').title = again.length ? again.map(entry => itemInfo(entry).name).join(', ') : lastBuys().length ? 'Усе з минулого закупу вже є' : 'Ще нічого не купувалось';
}
function renderBuy() {
  if (!shop.open || !session?.you) return;
  const { you, state } = session;
  display('shop-coins',state.free ? '∞' : tokenFormat.format(you.cash));
  const deal = state.deal && WEAPONS[state.deal.w];
  display('buy-deal',deal ? `Black Friday: ${deal.name} −${state.deal.pct}%, а четверта граната в подарунок` : '');
  const cats = BUY_MENU.map((cat,i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `buy-cat${i === viewCategory ? ' active' : ''}${cat.ammo ? ' ammo' : ''}`;
    button.innerHTML = '<kbd></kbd><span></span><em></em>';
    button.querySelector('kbd').textContent = i+1;
    button.querySelector('span').textContent = cat.title;
    button.querySelector('em').textContent = cat.ammo ? `$${cat.price}` : cat.items.length;
    button.addEventListener('click',() => chooseCategory(i));
    button.addEventListener('mouseenter',() => { if (!cat.ammo && viewCategory !== i) { viewCategory = i; renderBuy(); } });
    li.append(button);
    return li;
  });
  $('buy-categories').replaceChildren(...cats);
  const cat = BUY_MENU[viewCategory];
  display('buy-title',cat ? cat.title : '');
  $('buy-legend').hidden = !cat?.items?.some(entry => typeof entry === 'number');
  const items = cat?.items ? cat.items.map((entry,i) => {
    const info = itemInfo(entry);
    const reason = blocked(info);
    const cost = priceOf(info);
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `buy-card tier-${tierOf(info)}${entry === detailEntry ? ' focus' : ''}`;
    const poor = !reason && you.cash < cost;
    button.setAttribute('aria-disabled',String(Boolean(reason) || !state.buy || poor));
    if (reason) button.classList.add('blocked');
    if (poor) button.classList.add('poor');
    if (info.team && state.mode === 'bomb') button.classList.add(`team-${info.team}`);
    if (!reason && cost < info.price && info.equip !== 'vesthelm') button.classList.add('deal');
    button.innerHTML = '<kbd></kbd><strong></strong><em></em><span class="card-bars"></span><small></small>';
    button.querySelector('kbd').textContent = buyCategory === viewCategory ? i+1 : '';
    button.querySelector('strong').textContent = info.name;
    button.querySelector('em').textContent = reason || priceText(info);
    if (info.weapon) {
      for (const [label,value] of statsOf(info.weapon).slice(0,3)) {
        const b = document.createElement('i');
        b.title = label;
        b.style.setProperty('--v',Math.max(.06,Math.min(1,value)).toFixed(2));
        button.querySelector('.card-bars').append(b);
      }
    } else button.querySelector('small').textContent = info.detail || '';
    button.addEventListener('click',() => buyEntry(entry));
    button.addEventListener('mouseenter',() => showDetail(entry));
    button.addEventListener('focus',() => showDetail(entry));
    li.append(button);
    return li;
  }) : [];
  $('buy-list').replaceChildren(...items);
  if (cat?.items && !cat.items.includes(detailEntry)) showDetail(cat.items.find(entry => !blocked(itemInfo(entry))) ?? cat.items[0]);
  else if (cat?.items) showDetail(detailEntry);
  renderLoadout();
  $('buy-hint-keys').textContent = buyCategory >= 0 ? `${buyCategory+1} · ${BUY_MENU[buyCategory].title}: цифра купує` : 'Цифра — категорія, ще одна — купити';
}
// "Buy what I bought last time": the most recent distinct purchases, kept between matches.
function lastBuys() {
  try { return JSON.parse(localStorage.getItem('frost-last-buys') || '[]'); } catch { return []; }
}
function rememberBuy(entry) {
  const slot = e => typeof e === 'number' ? (WEAPONS[e].cls === 'pistol' ? 'sec' : 'pri') : e;
  const list = lastBuys().filter(e => slot(e) !== slot(entry));
  list.unshift(entry);
  try { localStorage.setItem('frost-last-buys',JSON.stringify(list.slice(0,6))); } catch { /* Private mode. */ }
}
async function buyAgain() {
  const list = lastBuys().reverse();
  for (const entry of list) {
    if (!shop.open || !session?.you) return;
    if (blocked(itemInfo(entry)) || session.you.cash < priceOf(itemInfo(entry))) continue;
    await buyItem(typeof entry === 'number' ? 'weapon' : 'equip',entry,true);
  }
}
$('buy-again').addEventListener('click',() => buyAgain());
function buyEntry(entry) {
  if (typeof entry === 'number') return buyItem('weapon',entry);
  return buyItem('equip',entry);
}
function chooseCategory(i) {
  const cat = BUY_MENU[i];
  if (!cat) return;
  if (cat.ammo) { buyItem('ammo',cat.ammo); return; }
  buyCategory = viewCategory = i;
  session.lastCategory = i;
  renderBuy();
}
function updateShop() {
  if (!shop.open || !session?.you) return;
  const key = [session.you.cash,session.you.pri,session.you.sec,...session.you.stock,session.you.ar,session.you.hm,session.you.kit,session.state.buy,session.state.deal?.w,buyCategory,viewCategory].join('/');
  if (session.shopKey === key) return;
  session.shopKey = key;
  renderBuy();
}
const shopCursor = { el:document.createElement('div'), x:0, y:0, hover:null };
shopCursor.el.className = 'shop-cursor';
shopCursor.el.hidden = true;
document.body.append(shopCursor.el);
function moveShopCursor(dx,dy) {
  shopCursor.x = Math.max(0,Math.min(innerWidth-2,shopCursor.x+dx));
  shopCursor.y = Math.max(0,Math.min(innerHeight-2,shopCursor.y+dy));
  shopCursor.el.style.transform = `translate(${shopCursor.x}px,${shopCursor.y}px) rotate(-25deg) translate(-7px,0)`;
  const target = document.elementFromPoint(shopCursor.x,shopCursor.y)?.closest('button,li,[role=button]');
  const inside = target && shop.contains(target) ? target : null;
  if (inside !== shopCursor.hover) { shopCursor.hover?.classList.remove('vhover'); inside?.classList.add('vhover'); shopCursor.hover = inside; inside?.dispatchEvent(new Event('mouseenter')); }
}
function showShop(message = '') {
  if (!session?.you || session.state.closed || shop.open || session.state.mode === 'hide') return;
  buyCategory = -1;
  viewCategory = session.lastCategory ?? (session.you.cash >= 2700 ? 3 : 0);
  detailEntry = null;
  keys.clear();
  pointerDown = fireTap = jumpTap = reloadTap = dragAim = false;
  $('score').hidden = true;
  if (document.pointerLockElement === canvas) {
    // Keep the mouse captured: the shop gets its own cursor, so closing it
    // drops you straight back into the fight with no extra click.
    pause.hidden = true;
    shop.show();
    shopCursor.x = innerWidth/2; shopCursor.y = innerHeight/2;
    moveShopCursor(0,0);
    shopCursor.el.hidden = false;
    document.activeElement?.blur?.();
  } else {
    showPause();
    shop.showModal();
  }
  session.shopKey = null;
  shopMessage(message || (session.you.hp <= 0 ? 'Закуп знову доступний після відродження.' : session.state.buy === false ? 'Час закупу минув. Закуп працює на початку раунду.' : ''));
  updateShop();
}
async function buyItem(category,index,quiet = false) {
  const current = session;
  if (!current || current.buying) return;
  current.buying = true;
  shopMessage();
  try {
    let result;
    if (current.simulation) result = current.simulation.buy(current.id,category,index);
    else {
      const response = await fetch(endpoint(current,'buy'),{ method:'POST',headers:{ 'Content-Type':'application/json',Authorization:`Bearer ${current.token}` },
        body:JSON.stringify({ category,index }),signal:AbortSignal.timeout(5000) });
      result = await response.json();
    }
    if (session !== current) return;
    if (result.ok) {
      if (result.weapon !== undefined) weapon = result.weapon;
      if (current.simulation) receive(current.simulation.snapshot());
      const name = category === 'weapon' ? WEAPONS[index].name : category === 'ammo' ? 'набої' : EQUIPMENT[index].name;
      shopMessage(`Придбано: ${name}`,true);
      if (category !== 'ammo') rememberBuy(index);
      if (!playNamed([category === 'weapon' ? 'gunpickup2.wav' : category === 'ammo' ? 'ammopickup2.wav' : index === 'vest' || index === 'vesthelm' ? 'kevlar.wav' : 'gunpickup2.wav'],.14)) sfx('coin',.5);
      buyCategory = -1;
    } else if (!quiet) { shopMessage(result.error || 'Не придбано.'); denySound(); }
  } catch {
    if (session === current) shopMessage('Не вдалося перевірити покупку. Зачекай на оновлення.');
  } finally {
    current.buying = false;
    if (session === current) { session.shopKey = null; updateShop(); }
  }
}

function combatNote(text) {
  session.combatNoteUntil = clock+2;
  status('combat-note',text);
}

$('pause-shop').addEventListener('click',() => showShop());
async function chooseTeam(team) {
  const current = session;
  if (!current?.state || current.state.mode !== 'bomb') return;
  if (current.you?.team === team) { status('team-note',`Ти вже за «${TEAMS[team].name}».`); return; }
  let result;
  try {
    if (current.simulation) { result = current.simulation.setTeam(current.id,team); receive(current.simulation.snapshot()); }
    else result = await (await fetch(endpoint(current,'team'),{ method:'POST',headers:{ 'Content-Type':'application/json',Authorization:`Bearer ${current.token}` },
      body:JSON.stringify({ team }),signal:AbortSignal.timeout(5000) })).json();
  } catch { result = { error:'Сервер не відповів, спробуй ще раз.' }; }
  if (session !== current) return;
  if (result.ok) status('team-note',current.state.phase === 'live' ? `Перехід за «${TEAMS[team].name}» — зʼявишся в наступному раунді.` : `Тепер ти за «${TEAMS[team].name}».`);
  else { status('team-note',result.error || 'Не вдалося змінити команду.'); denySound(); }
}
function syncTeamPick(state, you) {
  const bomb = state?.mode === 'bomb' && !state.closed;
  $('team-pick').hidden = !bomb;
  if (!bomb) return;
  for (const t of ['T','CT']) $('team-'+t).classList.toggle('active',you?.team === t);
}
$('team-T').addEventListener('click',() => chooseTeam('T'));
$('team-CT').addEventListener('click',() => chooseTeam('CT'));
// Closing the shop in any way (Esc, ×, B) returns straight to the match.
function quickResume() {
  shopCursor.el.hidden = true;
  shopCursor.hover?.classList.remove('vhover'); shopCursor.hover = null;
  if (!session || session.state?.closed) return;
  pause.hidden = true;
  if (document.pointerLockElement === canvas) { $('resume-hint').hidden = true; return; }
  $('resume-hint').hidden = false;
  if (typeof canvas.requestPointerLock !== 'function') { activateFallback(); $('resume-hint').hidden = true; return; }
  session.quietLock = true;
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* A click resumes. */ }
}
$('shop-close').addEventListener('click',() => shop.close());
shop.addEventListener('close',quickResume);
function shopKey(event) {
  if (event.code === 'Escape') { event.preventDefault(); shop.close(); return; }
  if (event.repeat) return;
  if (event.code === 'KeyB') { event.preventDefault(); shop.close(); return; }
  if (event.code === 'KeyR') { event.preventDefault(); buyAgain(); return; }
  if (event.code === 'Digit0' || event.code === 'Backspace') { event.preventDefault(); if (buyCategory >= 0) { buyCategory = -1; renderBuy(); } else shop.close(); return; }
  const digit = /^Digit([1-9])$/.exec(event.code);
  if (!digit) return;
  event.preventDefault();
  const n = Number(digit[1])-1;
  if (buyCategory < 0) chooseCategory(n);
  else {
    const entry = BUY_MENU[buyCategory].items?.[n];
    if (entry !== undefined) buyEntry(entry);
  }
}

async function sendInput(current) {
  // Up to three inputs in flight: a slow round trip no longer delays the next one (the server drops stale ones by seq).
  if ((current.sending || 0) >= 3) return;
  current.sending = (current.sending || 0)+1;
  const input = { ...controls(true), seq:++current.seq };
  if (current.cmds?.length) input.mv = current.cmds.slice(-120);
  const sentAt = performance.now();
  try {
    const response = await fetch(endpoint(current,'input'),{ method:'POST',headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${current.token}` },
      body:JSON.stringify(input),signal:AbortSignal.timeout(3000) });
    // Round trip of one input request: what players feel as ping.
    const rtt = performance.now()-sentAt;
    current.ping = current.ping ? current.ping*.8+rtt*.2 : rtt;
    if (response.status === 404 && session === current) reconnect(current);
  } catch {
    if (session === current && current.lastFrame + 3 < clock) showPause('Відновлюємо з’єднання…');
  } finally { current.sending--; }
}

function receive(state) {
  const current = session;
  if (!current) return;
  const you = state.p.find(p => p.id === current.id);
  if (!you) return;
  const recovering = current.lastFrame + 3 < clock || !current.state;
  const old = current.you;
  // A disguised hider moves with the object's footprint and height.
  const shape = you.pr >= 0 ? propShape(MAPS[current.map],you.pr,you.po || 0) : null;
  you.radius = shape?.radius || 0;
  you.propH = shape?.height || 0;
  you.float = Boolean(shape?.float);
  if (current.predicted) Object.assign(current.predicted,{ radius:you.radius, propH:you.propH, float:you.float });
  if (you.pr < 0 && old?.pr >= 0) current.propSel = null;
  if (current.state?.round !== state.round) {
    current.cashChangeUntil = 0;
    $('cash-change').hidden = true;
  } else if (old && old.cash !== you.cash && !state.free) {
    const delta = you.cash-old.cash;
    $('cash-change').dataset.tone = delta > 0 ? 'earn' : 'spend';
    status('cash-change',`${delta > 0 ? '+' : '−'}${tokenFormat.format(Math.abs(delta))} жет.`);
    current.cashChangeUntil = clock+2.4;
  }
  if (!old || old.s !== you.s) {
    current.predicted = { ...you };
    current.cmds = []; current.history = [];
    yaw = you.yaw;
    pitch = you.pitch;
    if (!old || !has(you,weapon) || state.mode === 'hide') weapon = you.w; // hide and seek: the role decides the loadout
    if (!you.stock[grenadeType]) grenadeType = Math.max(0,you.stock.findIndex(Boolean));
    keys.delete('Space');
  }
  if (old && !old.reload && you.reload && you.hp > 0) {
    const cs = ['','glock','usp','p228','deagle','elite','fiveseven','m3','xm1014','mac10','tmp','mp5','ump45','p90','galil','famas','ak47','m4a1','sg552','aug','scout','awp','g3sg1','sg550','m249'][you.w];
    if (!(cs && playNamed([cs+'_clipout.wav'],.12))) sfx('lever',.35);
    else setTimeout(() => playNamed([cs+'_clipin.wav'],.12),Math.max(200,(WEAPONS[you.w].reload-.6)*1000));
  }
  // The server may switch weapons for us (grenades used up, weapon dropped or picked up).
  if (old && (old.w !== you.w) && !has(you,weapon)) weapon = you.w;
  if (old && you.pri !== old.pri && you.pri >= 0 && you.w === you.pri) weapon = you.pri;
  current.state = state;
  current.you = you;
  current.lastFrame = clock;
  $('resume').disabled = state.closed;
  $('pause-shop').disabled = state.closed;
  syncTeamPick(state,you);
  $('pause-mode').textContent = state.mode === 'bomb' ? 'Закладка бомби' : state.mode === 'hide' ? 'Хованки' : 'Deathmatch';
  $('pause-shop').disabled = state.closed || state.mode === 'hide';
  $('pause-map').textContent = $('match-map').textContent;
  if (state.closed && !current.finished) {
    current.finished = true;
    reportMatch(current);
    if (shop.open) shop.close();
    $('invite').hidden = true;
    $('resume').hidden = true;
    showPause();
  }
  if (recovering && !pause.hidden && document.pointerLockElement !== canvas) showPause();
  for (const e of state.e) {
    if (e.id <= current.lastEvent) continue;
    current.lastEvent = e.id;
    if (state.t-e.time > .55) continue;
    if (e.type === 'shot') {
      if (e.from === current.id) {
        kickAt = clock; viewKick = Math.min(.12,viewKick+WEAPONS[e.w].kick);
        if (e.w !== 1 && Math.random() < .7) sfx('shell',.25,{ delay:.22+Math.random()*.1 });
      }
      const dist = Math.hypot(you.x-e.a[0],you.z-e.a[2]);
      shotSound(e.w,.10/(1+dist*.24));
    }
    if (e.type === 'hit') {
      if (e.to === current.id) {
        hurtAt = clock;
        damageFrom(state.p.find(p => p.id === e.from),you,e.dmg);
      }
      if (e.from === current.id && e.to !== current.id) {
        hitAt = clock;
        headAt = e.hs ? clock : headAt;
        tone(e.hs ? 980 : 575,e.hs ? 1500 : 910,.08,e.hs ? .05 : .037,'sine');
      }
    }
    if (e.type === 'block' && e.from === current.id) tone(300,260,.06,.02,'square');
    if (e.type === 'tink') {
      const volume = .02/(1+Math.hypot(you.x-e.x,you.z-e.z)*.3);
      if (!playNamed(['grenade_hit1.wav','grenade_hit2.wav','grenade_hit3.wav'],volume*6)) tone(1900,1500,.05,volume,'triangle');
    }
    if (e.type === 'dry' && e.from === current.id) {
      if (!playNamed([WEAPONS[e.w].cls === 'pistol' ? 'dryfire_pistol.wav' : 'dryfire_rifle.wav'],.12)) tone(1200,900,.03,.03,'square');
    }
    if ((e.type === 'pickup' && e.to === current.id) || (e.type === 'drop' && e.from === current.id)) {
      if (!playNamed(['gunpickup2.wav'],.12)) sfx('lever',.3);
      if (e.type === 'pickup') combatNote(`Підібрано: ${WEAPONS[e.w].name}`);
    }
    if (e.type === 'toss' && e.from !== current.id) {
      const thrower = state.p.find(p => p.id === e.from);
      if (thrower && (state.mode !== 'bomb' || thrower.team === you.team)) playNamed(['fireinhole.wav','ct_fireinhole.wav'],.1);
    }
    if (e.type === 'pick' && e.to === current.id && e.kind !== 'surprise') {
      if (!sfx('coin',.6)) { tone(660,990,.12,.04,'sine'); tone(990,1320,.14,.03,'sine',.08); }
      voice('power_up',.6,.15);
      combatNote(e.kind === 'tea' ? `+${PICKUPS.tea.heal} HP · ${PICKUPS.tea.name}` : e.kind === 'boosty' ? 'BOOSTY · jedna miarka z wodą · швидкість і стрибки 12 с' : `${PICKUPS.gift.name} · граната й +100 жет.`);
    }
    if (e.type === 'frag') {
      const victim = state.p.find(p => p.id === e.toId);
      const near = victim ? .16/(1+Math.hypot(you.x-victim.x,you.z-victim.z)*.12) : .05;
      deathSound(e.toId === current.id ? .22 : near,victim?.hero,e.toId === current.id || !victim ? null : [victim.x,victim.z]);
      if (e.fromId === current.id && e.toId !== current.id && WEAPONS[e.w]?.scope && Math.random() < .5) voice('war_sniper',.7,.5);
      const first = !current.blooded && e.fromId !== e.toId;
      if (first) current.blooded = true;
      if (e.fromId === current.id && e.toId !== current.id) announce(e,first);
    }
    if (e.type === 'hit') {
      const victim = state.p.find(p => p.id === e.to);
      if (victim && !e.hs && e.armor) playNamed(['bhit_kevlar-1.wav'],.12/(1+Math.hypot(you.x-victim.x,you.z-victim.z)*.12));
      else if (victim && !e.hs) playNamed(['bhit_flesh-1.wav','bhit_flesh-2.wav','bhit_flesh-3.wav'],.12/(1+Math.hypot(you.x-victim.x,you.z-victim.z)*.12));
      current.hurtSounds ||= {};
      if (victim && victim.hp > 0 && (current.hurtSounds[e.to] || 0) < clock-.45) {
        current.hurtSounds[e.to] = clock;
        sfx('hurt_'+voiceOf(victim.hero),e.to === current.id ? .7 : .9,{ at:e.to === current.id ? null : [victim.x,victim.z] });
      }
    }
    if (e.type === 'slash' && e.c) {
      // Rubber chicken: a squeak (two quick rising tones), louder on a hit.
      const near = e.from === current.id ? 1 : 1/(1+Math.hypot(you.x-e.x,you.z-e.z)*.15);
      tone(1150,1700,.09,.06*near,'square'); tone(1500,2300,.14,(e.hit ? .07 : .045)*near,'square',.08);
      if (e.from === current.id) kickAt = clock;
    }
    if (e.type === 'slash' && !e.c) {
      const near = e.from === current.id ? 1 : 1/(1+Math.hypot(you.x-e.x,you.z-e.z)*.15);
      if (!playNamed(e.hit ? ['knife_hit1.wav','knife_hit2.wav','knife_hit3.wav','knife_hit4.wav'] : ['knife_slash1.wav','knife_slash2.wav'],.16*near)) {
        sfx('swoosh',.6,{ at:e.from === current.id ? null : [e.x,e.z], rate:1.2 });
        if (e.hit) sfx('punch',.8,{ at:e.from === current.id ? null : [e.x,e.z], delay:.06 });
      }
      if (e.from === current.id) kickAt = clock;
    }
    if (e.type === 'launch') {
      const at = e.from === current.id ? null : [e.a[0],e.a[2]];
      sfx('swoosh',.9,{ at, rate:.6 });
      if (e.from === current.id) { kickAt = clock; viewKick = Math.min(.14,viewKick+WEAPONS[7].kick); }
      tone(110,45,.35,.06/(1+(at ? Math.hypot(you.x-at[0],you.z-at[1])*.1 : 0)),'sawtooth');
    }
    if (e.type === 'zap') {
      const at = e.from === current.id ? null : [e.pts[0][0],e.pts[0][2]];
      const near = 1/(1+(at ? Math.hypot(you.x-at[0],you.z-at[1])*.15 : 0));
      tone(1800,120,.16,.05*near,'sawtooth'); tone(2600,900,.1,.03*near,'square',.03);
      if (e.pts.length > 2) tone(2200,400,.12,.04*near,'sawtooth',.08);
      if (e.from === current.id) { kickAt = clock; viewKick = Math.min(.12,viewKick+WEAPONS[e.w].kick); }
      current.effects.push({ ...e, at:clock });
    }
    if (e.type === 'surprise') {
      const what = e.w !== undefined ? WEAPONS[e.w].name : GRENADES[e.g].name+(GRENADES[e.g].max > 1 ? ' ×'+GRENADES[e.g].max : '');
      if (e.to === current.id) {
        for (let i=0;i<4;i++) tone(660+i*220,990+i*220,.12,.04,'triangle',i*.07);
        if (e.w !== undefined) weapon = e.w;
        combatNote(`🎁 Сюрприз: ${what}!`);
        current.combatNoteUntil = clock+3;
      } else if (e.w !== undefined && WEAPONS[e.w].gold) {
        combatNote(`⚠ ${e.n} отримав Золотий AWP`);
        current.combatNoteUntil = clock+3;
      }
    }
    if (e.type === 'spent' && e.to === current.id) { weapon = you.w; combatNote(`${WEAPONS[e.w].name} порожній`); }
    if (e.type === 'live') voice('war_go_go_go',.85);
    if (e.type === 'chat') showChat(e);
    if (e.type === 'egg') easterEgg(e,current);
    if (e.type === 'teamswitch') combatNote(e.to === current.id ? `Ти тепер за «${TEAMS[e.team].name}»` : `${e.n} → «${TEAMS[e.team].name}»${e.auto ? ' (баланс)' : ''}`);
    if (e.type === 'shot' && e.from === current.id) bannerShots(e,current);
    if (e.type === 'hit' && e.hs) {
      const victim = state.p.find(p => p.id === e.to);
      if (victim) headshotSound(.14/(1+Math.hypot(you.x-victim.x,you.z-victim.z)*.12),e.helm && victim.hp > 0);
    }
    if (e.type === 'round') {
      current.blooded = false;
      announceText([`РАУНД ${e.n}`],'Закуп · 5 секунд');
      const point = state.score && Math.max(state.score.T,state.score.CT) === session.rules.rounds-1;
      if (!playNamed(['letsgo.wav','locknload.wav','moveout.wav'],.14)) {
        if (point) voice('final_round');
        else if (voice('round') && e.n <= 10) voice(String(e.n),.9,.55);
        else if (!fx.size) say('Round '+e.n);
      }
    }
    if (e.type === 'planted') {
      announceText(['БОМБУ ЗАКЛАДЕНО'],`Точка ${e.site} · ${BOMB.timer} секунд`);
      if (you.team === 'CT') voice('hurry_up',.8,1.8);
      playNamed(['c4_plant.wav'],.12);
      say('The bomb has been planted',['bombpl.wav'],.18);
    }
    if (e.type === 'defused') {
      announceText(['БОМБУ РОЗМІНОВАНО'],e.name); playNamed(['c4_disarm.wav'],.12);
      if (!playNamed(['bombdef.wav'],.18)) voice(you.team === 'CT' ? 'objective_achieved' : 'mission_failed');
    }
    if (e.type === 'bombboom') {
      const d = Math.hypot(you.x-e.x,you.z-e.z);
      if (!playNamed(['c4_explode1.wav'],.4/(1+d*.04))) { fireworks(.35/(1+d*.05)); tone(70,25,1.4,.3/(1+d*.05),'sawtooth'); }
      current.effects.push({ type:'burst',x:e.x,y:e.y+.5,z:e.z,kind:0,id:e.id,at:clock },{ type:'burst',x:e.x+1,y:e.y+1.4,z:e.z-1,kind:1,id:e.id+1,at:clock+.08 });
    }
    if (state.mode === 'hide') hideEvent(e,state,you,current);
    if (e.type === 'roundend') {
      const team = TEAMS[e.winner].name.toUpperCase();
      announceText([`${team} ПЕРЕМОГЛИ`],`${reasons[e.reason]} · ${e.score.T} : ${e.score.CT}`,e.winner);
      const won = you.team === e.winner;
      sfx(won ? 'win' : 'lose',.55);
      if (!playNamed([e.winner === 'T' ? 'terwin.wav' : 'ctwin.wav'],.18)) {
        if (!voice(won ? 'you_win' : 'you_lose',.9,1.2)) say(e.winner === 'T' ? 'Terrorists win' : 'Counter-terrorists win');
      }
    }
    if (e.type === 'matchend' && state.mode !== 'hide') voice(you.team === e.winner ? 'congratulations' : 'game_over',.9,2.4);
    if (e.type === 'matchend' && state.mode !== 'hide') announceText([`МАТЧ ВИГРАЛИ ${TEAMS[e.winner].name.toUpperCase()}`],`${e.score.T} : ${e.score.CT} · новий матч за 9 с`,e.winner);
    if (e.type === 'burst') {
      const volume = .19/(1+Math.hypot(you.x-e.x,you.z-e.z)*.15);
      if (e.kind === 2) sfx('glass',.5,{ at:[e.x,e.z] });
      if (e.kind === 1 && playNamed(['flashbang-1.wav','flashbang-2.wav'],volume*2)) { current.effects.push({ ...e, at:clock }); continue; }
      if (e.kind === 3) { if (!playNamed(['sg_explode.wav'],volume*2)) tone(400,120,.6,volume*.4,'sawtooth'); current.effects.push({ ...e, at:clock }); continue; }
      if (e.kind === 5) { tone(220,70,.35,volume*.5,'triangle'); tone(140,60,.3,volume*.4,'sine',.05); current.effects.push({ ...e, at:clock }); continue; }
      if (e.kind === 4) { sfx('crash',.35,{ at:[e.x,e.z] }); for (let i=0;i<6;i++) tone(900+Math.random()*1500,300,.12,volume*.25,'triangle',.08+i*.05); }
      const clip = bundledClips.get(soundNames[5+(e.kind === 4 ? 0 : e.kind)]);
      if (!e.kind && customAudio) fireworks(volume);
      else if (clip && !muted && audio?.state === 'running') playClip(clip,volume,4);
      else if (!e.kind) fireworks(volume);
      else tone(e.kind === 1 ? 1300 : 508,e.kind === 1 ? 1750 : 207,.26,volume*.48,'sine');
    }
    if (e.type === 'shot' || e.type === 'burst') current.effects.push({ ...e, at:clock });
  }
  updateHud();
  updateShop();
  if (!$('score').hidden) updateScore();
}

// ---- Hide and seek: announcements, the bell, notes. ----
function bell(at, volume) {
  if (!audio || audio.state !== 'running' || muted) return;
  const me = session?.predicted || session?.you;
  let gainValue = volume, pan = 0;
  if (at && me) {
    const dx = at[0]-me.x, dz = at[1]-me.z, dist = Math.hypot(dx,dz);
    gainValue = volume/(1+dist*.07);
    pan = Math.max(-1,Math.min(1,(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(dist,1)*.85));
  }
  const out = audio.createStereoPanner ? audio.createStereoPanner() : audio.createGain();
  if (out.pan) out.pan.value = pan;
  out.connect(effectsBus);
  // Sleigh bells: three quick shakes of bright partials.
  for (let k=0;k<3;k++) for (const [f,v] of [[2350,1],[3520,.6],[4690,.35]]) {
    const t = audio.currentTime+k*.14+Math.random()*.02;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f*(1+(Math.random()-.5)*.02),t);
    gain.gain.setValueAtTime(gainValue*v*.5,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.35);
    osc.connect(gain).connect(out);
    osc.start(t); osc.stop(t+.36);
  }
}
const hidePings = [];
// A two-note whistle from where the hider stands.
function whistleSound(at, volume) {
  if (!audio || audio.state !== 'running' || muted) return;
  const me = session?.predicted || session?.you;
  let gainValue = volume, pan = 0;
  if (at && me) {
    const dx = at[0]-me.x, dz = at[1]-me.z, dist = Math.hypot(dx,dz);
    gainValue = volume/(1+dist*.035);
    pan = Math.max(-1,Math.min(1,(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(dist,1)*.85));
  }
  const out = audio.createStereoPanner ? audio.createStereoPanner() : audio.createGain();
  if (out.pan) out.pan.value = pan;
  out.connect(effectsBus);
  for (const [t0,f0,f1,len] of [[0,1700,2500,.16],[.2,2500,1900,.22]]) {
    const t = audio.currentTime+t0, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0,t);
    osc.frequency.exponentialRampToValueAtTime(f1,t+len);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(gainValue,t+.02);
    gain.gain.exponentialRampToValueAtTime(.0001,t+len);
    osc.connect(gain).connect(out);
    osc.start(t); osc.stop(t+len+.02);
  }
}
function hideEvent(e, state, you, current) {
  const mine = e.to === current.id;
  if (e.type === 'hround') {
    current.blooded = false;
    // Points at the start of the round, so the round's table can show what each player earned.
    current.ptsAtRound = new Map(current.state?.p.map(p => [p.id,p.pts || 0]) || []);
    const seeker = you.ro === 'S';
    current.propSel = null; current.propWant = -1;
    announceText([`РАУНД ${e.n}`],seeker ? `Ти шукач · заплющ очі на ${HIDE.hide} с` : `Ховайся! ${HIDE.hide} секунд · Q / E — вибери предмет`,seeker ? 'S' : 'H');
    voice('round') && e.n <= 10 && voice(String(e.n),.9,.55);
  }
  if (e.type === 'seek') {
    announceText(['ШУКАЧІ ВИЙШЛИ'],you.ro === 'S' ? 'Шукай предмети, яких тут не було' : 'Стій тихо · рух видно здалеку','S');
    voice('war_go_go_go',.85);
  }
  if (e.type === 'found') {
    if (e.toId === current.id) session.lastFound = you.s;
    if (e.toId === current.id) { announceText(['ТЕБЕ ЗНАЙШЛИ'],`${e.from} · до кінця раунду спостерігаєш, Q / E — інший гравець`,'S'); sfx('lose',.4); }
    else if (e.fromId === current.id) { announceText(['ЗНАЙДЕНО!'],e.k ? `${e.to} ховався як «${e.k}»` : e.to,'S'); sfx('levelup',.45); }
    else combatNote(`${e.from} знайшов ${e.to}${e.k ? ` · «${e.k}»` : ''}`);
  }
  if (e.type === 'hideend') {
    const won = e.winner === 'H' ? you.ro === 'H' && you.hp > 0 : you.ro === 'S';
    announceText([e.winner === 'H' ? 'ХОВАЛЬНИКИ ВИСТОЯЛИ' : 'УСІХ ЗНАЙДЕНО'],
      e.winner === 'H' ? `Вижили: ${e.survivors.join(', ')} · ${e.score.H} : ${e.score.S}` : `Ховаються ${e.score.H} : ${e.score.S} Шукачі`,e.winner);
    sfx(won ? 'win' : 'lose',.55);
    voice(won ? 'you_win' : 'you_lose',.9,1.2);
  }
  if (e.type === 'matchend') {
    announceText(['МАТЧ ЗАВЕРШЕНО'],`Ховаються ${e.score.H} : ${e.score.S} Шукачі · новий матч за 9 с`);
    voice('congratulations',.9,2.4);
  }
  if (e.type === 'jingle') {
    bell([e.x,e.z],mine ? .05 : .16);
    if (mine) combatNote('Твій дзвіночок задзвенів · шукачі його почули');
    else if (you.ro === 'S') {
      // The radar shows roughly where it rang: a few metres off, never the exact spot.
      const r = ((e.id*2654435761)>>>0)/4294967296, a = r*Math.PI*2, d = 1+((e.id*40503)%100)/100*2.5;
      hidePings.push({ x:e.x+Math.cos(a)*d, z:e.z+Math.sin(a)*d, at:clock });
    }
  }
  if (e.type === 'whistle') {
    whistleSound([e.x,e.z],mine ? .14 : .55);
    if (mine) combatNote(e.pt ? 'Ти свиснув · +1 очко' : 'Ти свиснув');
    else if (you.ro === 'S') hidePings.push({ x:e.x+((e.id*37)%5-2)*.6, z:e.z+((e.id*53)%5-2)*.6, at:clock });
  }
  if (e.type === 'disguise' && mine) { combatNote(`Ти тепер: «${propName(MAPS[current.map].solids[e.i])}»`); tone(520,1240,.16,.05,'sine'); }
  if (e.type === 'nodisguise' && mine) { combatNote('Тут цей предмет не поміститься · відійди трохи'); denySound(); }
  if (e.type === 'penalty' && mine) { combatNote(`−${HIDE.penalty} HP · це справжній предмет`); tone(330,180,.14,.05,'square'); }
}

let headAt = -10;
function damageFrom(attacker, you, amount) {
  if (!attacker || attacker.id === you.id) return;
  const angle = Math.atan2(attacker.x-you.x,-(attacker.z-you.z)) - yaw;
  const arc = document.createElement('i');
  arc.style.setProperty('--turn',`${angle}rad`);
  arc.style.setProperty('--strength',Math.min(1,.35+(amount || 20)/60));
  $('damage-dir').append(arc);
  setTimeout(() => arc.remove(),900);
}

const multiNames = ['', '', 'ПОДВІЙНИЙ ФРАГ', 'ПОТРІЙНИЙ ФРАГ', 'МЕГАФРАГ', 'НЕЗУПИННИЙ'];
const streakNames = { 3:'СЕРІЯ · 3', 5:'НЕСТРИМНИЙ · 5', 8:'СНІГОВА ЛАВИНА · 8', 12:'ЛЕГЕНДА ЯРМАРКУ · 12' };
function announceText(lines, small = '', team = '') {
  const banner = $('announce');
  const nodes = lines.map(text => { const b = document.createElement('b'); b.textContent = text; if (team) b.className = `team-${team}`; return b; });
  if (small) { const sub = document.createElement('b'); sub.textContent = small; nodes.push(sub); }
  banner.replaceChildren(...nodes);
  banner.hidden = false;
  banner.classList.remove('pop');
  void banner.offsetWidth;
  banner.classList.add('pop');
  session.announceUntil = clock+2.6;
}
const voiceMulti = { 2:['Double kill',['doublekill.wav']], 3:['Triple kill',['triplekill.wav']], 4:['Multi kill',['multikill.wav','megakill.wav']],
  5:['Ultra kill',['ultrakill.wav','megakill.wav']], 6:['Monster kill',['monsterkill.wav','ludicrouskill.wav','holyshit.wav']] };
const voiceStreak = { 3:['Killing spree',['killingspree.wav']], 5:['Rampage',['rampage.wav']], 8:['Dominating',['dominating.wav','unstoppable.wav']],
  12:['Godlike',['godlike.wav','wickedsick.wav']] };
function announce(e, first = false) {
  const voice = voiceMulti[Math.min(6,e.multi)] || voiceStreak[e.streak] || (e.w === KNIFE ? ['Humiliation',['humiliation.wav']] : null)
    || (first ? ['First blood',['firstblood.wav']] : null) || (e.hs ? ['Headshot',['headshot.wav']] : null);
  if (voice) say(voice[0],voice[1]);
  if (e.multi >= 2) sfx(e.multi >= 3 ? 'levelup' : 'mallet',.45);
  const lines = [];
  if (e.multi >= 2) lines.push(multiNames[Math.min(5,e.multi)]);
  if (streakNames[e.streak]) lines.push(streakNames[e.streak]);
  if (e.hs) lines.push('ХЕДШОТ');
  if (!lines.length) return;
  const banner = $('announce');
  banner.replaceChildren(...lines.map(text => { const b = document.createElement('b'); b.textContent = text; return b; }));
  banner.hidden = false;
  banner.classList.remove('pop');
  void banner.offsetWidth;
  banner.classList.add('pop');
  session.announceUntil = clock+1.8;
  tone(520,1040,.18,.04,'triangle'); tone(780,1560,.2,.03,'triangle',.09);
}

const reasons = { elim:'Супротивників знешкоджено', defuse:'Бомбу розміновано', explode:'Бомба вибухнула', time:'Час вийшов' };
function updateHideObjective(state, you, predicted) {
  $('team-bar').hidden = false;
  $('team-bar').classList.add('hide');
  display('side-t','ХОВАЮТЬСЯ');
  display('side-ct','ШУКАЧІ');
  display('score-t',state.score.H);
  display('score-ct',state.score.S);
  const alive = role => state.p.filter(p => p.ro === role && p.hp > 0).length;
  const total = role => state.p.filter(p => p.ro === role).length;
  display('alive-t',`${'●'.repeat(alive('H'))}${'○'.repeat(Math.max(0,total('H')-alive('H')))}`);
  display('alive-ct',`${'●'.repeat(total('S'))}`);
  const left = Math.max(0,Math.ceil(state.ends-state.t));
  display('phase-clock',`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`);
  $('phase-clock').parentElement.classList.toggle('bomb',state.phase === 'seek' && left <= 20);
  display('phase-label',{ warmup:'ЧЕКАЄМО ГРАВЦІВ', hide:'ХОВАЮТЬСЯ', seek:`ПОШУК · РАУНД ${state.round}`, post:'РАУНД ЗАВЕРШЕНО', over:'МАТЧ ЗАВЕРШЕНО' }[state.phase] || '');
  $('act-bar').hidden = true;
  // Seekers keep their eyes shut while the others hide.
  const blind = you.ro === 'S' && state.phase === 'hide' && you.hp > 0;
  $('blindfold').hidden = !blind;
  if (blind) display('blind-left',`${left}`);
  let hint = '';
  const map = MAPS[session.map];
  if (state.phase === 'warmup') hint = 'Розминка: потрібно щонайменше двоє гравців (або додай ботів)';
  else if (you.hp <= 0) hint = '';
  else if (you.ro === 'H') {
    const shape = you.pr >= 0 ? propShape(map,you.pr,you.po || 0) : null;
    if (you.pr < 0) hint = 'Q / E — вибери, ким стати · стань поряд із такими самими предметами';
    else if (shape.float) hint = `Пробіл / C — вгору й вниз · R — повернути${you.po === 2 ? ' (лежить)' : ''} · F — свиснути`;
    else hint = `Стій поряд із такими самими · R — повернути · F — свиснути`;
  } else if (state.phase === 'seek') hint = `Шукай предмети не на своєму місці · постріл у справжній предмет −${HIDE.penalty} HP`;
  $('obj-hint').hidden = !hint;
  if (hint) display('obj-hint',hint);
  updatePropPicker(state,you);
}
// The object list for hiders: the current choice in the middle, its neighbours on Q and E.
function updatePropPicker(state, you) {
  const show = state.mode === 'hide' && you.ro === 'H' && you.hp > 0 && (state.phase === 'hide' || state.phase === 'seek');
  $('prop-picker').hidden = !show;
  if (!show) return;
  const map = MAPS[session.map], list = propTypes(map);
  const at = session.propSel ?? list.indexOf(you.pr);
  const label = k => k < 0 ? '' : propLabel(map,list[(k+list.length)%list.length]);
  const key = `${at}:${you.pr}:${you.po}`;
  if (session.pickerKey === key) return;
  session.pickerKey = key;
  display('prop-prev',at < 0 ? label(list.length-1) : label(at-1));
  display('prop-now',you.pr >= 0 ? propLabel(map,you.pr) : 'Людина');
  display('prop-next',at < 0 ? label(0) : label(at+1));
  display('prop-count',at < 0 ? `${list.length} предметів` : `${at+1} з ${list.length}`);
  $('prop-now').classList.toggle('waiting',session.propWant >= 0 && session.propWant !== you.pr);
}
function updateObjective(state, you, predicted, spectating) {
  const bomb = state.mode === 'bomb', hide = state.mode === 'hide';
  game.classList.toggle('bomb-mode',bomb);
  game.classList.toggle('hide-mode',hide);
  game.classList.toggle('hider',hide && you.ro === 'H');
  game.classList.toggle('seeker',hide && you.ro === 'S');
  if (!hide) { $('blindfold').hidden = true; $('team-bar').classList.remove('hide'); display('side-t','ГРІНЧІ'); display('side-ct','ВАРТА'); }
  $('team-bar').hidden = !bomb;
  for (const el of document.querySelectorAll('.bomb-key')) el.hidden = !bomb;
  for (const el of document.querySelectorAll('.hide-key')) el.hidden = !(hide && you.ro === 'H');
  if (hide) { updateHideObjective(state,you,predicted); return; }
  if (!bomb) { $('act-bar').hidden = $('obj-hint').hidden = true; return; }
  display('score-t',state.score.T);
  display('score-ct',state.score.CT);
  const alive = team => state.p.filter(p => p.team === team && p.hp > 0).length;
  const total = team => state.p.filter(p => p.team === team).length;
  display('alive-t',`${'●'.repeat(alive('T'))}${'○'.repeat(Math.max(0,total('T')-alive('T')))}`);
  display('alive-ct',`${'●'.repeat(alive('CT'))}${'○'.repeat(Math.max(0,total('CT')-alive('CT')))}`);
  const planted = state.bomb?.s === 'planted' && state.phase === 'live';
  const left = Math.max(0,Math.ceil(planted ? state.bomb.at-state.t : state.ends-state.t));
  display('phase-clock',`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`);
  $('phase-clock').parentElement.classList.toggle('bomb',planted);
  display('phase-label',{ warmup:'ЧЕКАЄМО КОМАНДИ', freeze:'ЗАКУП', live:planted ? `БОМБА НА ${state.bomb.site}` : `РАУНД ${state.round}`,
    post:'РАУНД ЗАВЕРШЕНО', over:'МАТЧ ЗАВЕРШЕНО' }[state.phase] || '');
  $('act-bar').hidden = !(you.act > 0);
  if (you.act > 0) {
    display('act-label',you.team === 'T' ? 'Закладаєш бомбу…' : 'Розміновуєш…');
    $('act-fill').style.setProperty('--p',Math.min(1,you.act));
  }
  let hint = '';
  if (you.wait) hint = 'Ти з’явишся на початку наступного раунду';
  else if (state.phase === 'warmup') hint = 'Розминка: потрібен хоча б один гравець у кожній команді';
  else if (you.hp > 0 && state.phase === 'freeze') hint = `Ти в команді «${TEAMS[you.team].name}» · B — закуп`;
  else if (you.hp > 0 && state.bomb?.s === 'carried' && state.bomb.by === you.id) {
    hint = siteAt(MAPS[session.map],predicted.x,predicted.z) ? 'Утримуй E, щоб закласти бомбу' : 'У тебе бомба · неси її на точку A або B';
  } else if (you.hp > 0 && you.team === 'CT' && planted && Math.hypot(predicted.x-state.bomb.x,predicted.z-state.bomb.z) < 1.6) {
    hint = 'Утримуй E, щоб розмінувати';
  } else if (you.hp > 0 && you.team === 'T' && state.bomb?.s === 'dropped') hint = 'Бомбу впущено · підбери її (жовте сяйво)';
  $('obj-hint').hidden = !hint || you.act > 0 || Boolean(spectating);
  if (hint) display('obj-hint',hint);
}

function updateHud() {
  const { state,you } = session;
  const scheduled = session.rules.closes ? (session.rules.closes-Date.now())/1000 : Infinity;
  const rem = state.closed ? 0 : Math.max(0,Math.ceil(Math.min(state.ends-state.t,scheduled)));
  display('clock',`${String(Math.floor(rem/60)).padStart(2,'0')}:${String(rem%60).padStart(2,'0')}`);
  $('clock').parentElement.classList.toggle('ending',rem <= 20);
  display('round-label',state.mode === 'bomb' ? `ЗАКЛАДКА БОМБИ · РАУНД ${state.round}` : state.mode === 'hide' ? `ХОВАНКИ · РАУНД ${state.round} · ${you.ro === 'S' ? 'ТИ ШУКАЧ' : 'ТИ ХОВАЄШСЯ'}` : `DEATHMATCH · РАУНД ${state.round}`);
  display('live-count',session.room ? `${state.p.length} / ${MAX_PLAYERS}${session.ping ? ` · ${Math.round(session.ping)} мс` : ''}` : `${state.p.length} гравців`);
  display('frags',you.k);
  display('frag-target',state.mode === 'hide' ? '' : `/${session.rules.frags}`);
  display('frags-label',state.mode === 'hide' ? 'ЗНАЙШОВ' : 'ФРАГИ');
  display('deaths-label',state.mode === 'hide' ? 'ОЧКИ' : 'СМЕРТІ');
  display('deaths',state.mode === 'hide' ? you.pts || 0 : you.d);
  const cash = state.free ? '∞' : tokenFormat.format(you.cash);
  display('match-cash',cash);
  display('pause-cash',cash);
  display('pause-frags',you.k);
  display('pause-deaths',you.d);
  $('pause-stats').hidden = false;

  display('hp',you.hp);
  $('health-card').classList.toggle('low',you.hp <= (you.mh || 100)*.3);
  $('health-fill').style.setProperty('--fill',you.hp/(you.mh || 100));
  const gun = WEAPONS[you.w];
  display('ammo',gun.melee ? '∞' : you.w === GRENADE_HAND ? you.stock[grenadeType] : you.a);
  display('capacity',gun.melee ? '' : you.w === GRENADE_HAND ? GRENADES[grenadeType].name : `/ ${you.res}`);
  display('weapon-label',gun.name.toUpperCase());
  $('ammo-card').classList.toggle('low',you.a <= Math.max(1,Math.floor(gun.capacity*.18)));
  $('ammo-card').classList.toggle('reloading',Boolean(you.reload));
  $('reload-caption').hidden = !you.reload;
  const reload = 1-Math.min(1,Math.max(0,(you.reload-state.t)/(gun.reload || 1.25)));
  $('ammo-fill').style.setProperty('--fill',you.reload ? reload : you.a/gun.capacity);
  for (const [i,{ row,name }] of slotRows.entries()) {
    const n = i+1, index = slotWeapon(you,n);
    const label = n === 4 ? (you.stock.some(Boolean) ? you.stock.map((c,k) => c ? grenadeIcons[k]+c : '').join(' ') : '—') : index >= 0 ? WEAPONS[index].name : '—';
    if (name.textContent !== label) name.textContent = label;
    row.classList.toggle('locked',index < 0);
    row.classList.toggle('current',index >= 0 && index === you.w);
  }
  display('grenades',you.stock[grenadeType]);
  display('grenade-label',you.stock.some(Boolean) ? GRENADES[grenadeType].name.toUpperCase() : 'ГРАНАТ НЕМАЄ');
  display('grenade-icon',grenadeIcons[grenadeType]);
  $('grenade-card').classList.toggle('empty',!you.stock[grenadeType]);
  display('armor',you.ar ? `${you.hm ? '⛑' : '◈'} ${you.ar}` : '');
  const frag = state.e.filter(event => event.type === 'frag').slice(-4).reverse();
  const signature = frag.map(e=>e.id).join(',');
  if (session.feedSignature !== signature) {
    $('feed').replaceChildren(...frag.map(e => {
      const row = document.createElement('div');
      const author = document.createElement('b');
      author.textContent = e.from;
      const weaponName = document.createElement('span');
      weaponName.className = 'feed-weapon';
      weaponName.textContent = e.w >= 0 ? (e.hide ? '🔍 '+WEAPONS[e.w].name : WEAPONS[e.w].name) : e.w === -2 ? 'Мегахлопавка' : e.w === -3 ? 'штраф' : e.w === -4 ? GRENADES[4].name : GRENADES[0].name;
      const killer = state.p.find(p => p.id === e.fromId), dead = state.p.find(p => p.id === e.toId);
      if (killer?.team) author.className = `team-${killer.team}`;
      if (e.hide) author.className = 'role-S';
      if (e.w >= 0) weaponName.style.color = `#${WEAPONS[e.w].color.toString(16).padStart(6,'0')}`;
      const victim = document.createElement('span');
      victim.textContent = e.to;
      if (dead?.team) victim.className = `team-${dead.team}`;
      row.append(author,weaponName);
      if (e.hs) { const head = document.createElement('span'); head.className = 'feed-head'; head.textContent = '◎'; head.title = 'Хедшот'; row.append(head); }
      row.append(victim);
      if (e.fromId === session.id || e.toId === session.id) row.className = 'mine';
      return row;
    }));
    session.feedSignature = signature;
  }
  const showAwards = Boolean(state.aw && (state.reset || state.phase === 'over'));
  if (showAwards) renderAwards(state); else if (!$('awards').hidden) { $('awards').hidden = true; session.awardsKey = ''; }
  // Hide and seek: between rounds the points table opens by itself, best first, with what each earned this round.
  const roundTable = state.mode === 'hide' && state.phase === 'post';
  if (roundTable !== Boolean(session.roundTable)) {
    session.roundTable = roundTable;
    if (!keys.has('Tab')) $('score').hidden = !roundTable;
    $('score').classList.toggle('round-end',roundTable);
    session.scoreKey = '';
  }
  if (roundTable) updateScore();
  const down = $('down');
  down.hidden = showAwards || !(state.reset || you.hp <= 0) || (state.mode === 'bomb' && state.phase !== 'warmup') || (state.mode === 'hide' && you.out);
  if (!down.hidden) {
    if (state.reset) {
      $('down-ad').hidden = true;
      const board = roundOrder(state);
      display('down-detail',`Новий раунд за ${Math.max(1,Math.ceil(state.reset-state.t))} с`);
      const lead = board[0];
      display('down-title',lead && lead.k > 0 && lead.k !== board[1]?.k ? `Переможець · ${lead.n}` : 'Раунд завершено');
    } else if (state.mode === 'hide') {
      $('down-ad').hidden = true;
      display('down-detail',`${you.ro === 'S' ? 'Повернешся шукачем' : 'Відродження'} за ${Math.max(1,Math.ceil(you.respawn-state.t))} с`);
      display('down-title',session.lastFound === you.s ? 'Тебе знайшли' : 'Забагато хибних пострілів');
    } else {
      display('down-detail',`Відродження за ${Math.max(1,Math.ceil(you.respawn-state.t))} с`);
      display('down-title','Тебе зафрагали');
      // One ad-style line per death, the way the team's RSOC voiceovers sound.
      const line = DEATH_ADS[(you.d*7+(session.id?.charCodeAt(0) || 0)) % DEATH_ADS.length];
      const ad = $('down-ad');
      if (ad.dataset.line !== line) { ad.dataset.line = line; ad.replaceChildren(line,Object.assign(document.createElement('b'),{ textContent:'Learn more →' })); }
      ad.hidden = false;
    }
  }
}

// CS-style radio menus (Z, X). Text chat was removed on request.
let radioMenu = null, radioTimer = 0;
function chatKeys(event) {
  if (radioMenu && /^Digit[1-9]$/.test(event.code)) {
    const index = RADIO_MENUS[radioMenu][Number(event.code.slice(5))-1];
    closeRadio();
    event.preventDefault();
    if (index !== undefined) sendChat({ radio:index });
    return true;
  }
  if (RADIO_MENUS[event.code]) { event.preventDefault(); radioMenu === event.code ? closeRadio() : openRadio(event.code); return true; }
  if (radioMenu && event.code === 'Escape') { closeRadio(); return false; }
  return false;
}
function openRadio(code) {
  radioMenu = code;
  const box = $('radio-menu');
  const title = document.createElement('b'); title.textContent = code === 'KeyZ' ? 'Радіо · Команди (Z)' : 'Радіо · Відповіді (X)';
  box.replaceChildren(title,...RADIO_MENUS[code].map((index,i) => { const row = document.createElement('span'); row.textContent = `${i+1}. ${RADIO[index]}`; return row; }));
  box.hidden = false;
  clearTimeout(radioTimer);
  radioTimer = setTimeout(closeRadio,5000);
}
function closeRadio() { radioMenu = null; $('radio-menu').hidden = true; clearTimeout(radioTimer); }
async function sendChat(data) {
  const current = session;
  if (!current) return;
  if (current.simulation) { current.simulation.chat(current.id,data); return; }
  try {
    await fetch(endpoint(current,'chat'),{ method:'POST',headers:{ 'Content-Type':'application/json',Authorization:`Bearer ${current.token}` },body:JSON.stringify(data),signal:AbortSignal.timeout(4000) });
  } catch { /* lost message is fine */ }
}
function showChat(e) {
  const you = session.you;
  const side = session.state?.mode === 'hide' ? you?.ro : you?.team;
  if (e.team && side && e.team !== side) return;
  const row = document.createElement('div');
  row.className = (e.r >= 0 ? 'radio' : '')+(e.team ? ' team' : '')+(e.from === session.id ? ' mine' : '');
  const who = document.createElement('b');
  who.textContent = (e.dead ? '☠ ' : '')+(e.r >= 0 ? '📻 ' : e.team ? '(команді) ' : '')+e.n+':';
  row.append(who,' '+e.text);
  const log = $('chat-log');
  log.append(row);
  while (log.children.length > 7) log.firstChild.remove();
  setTimeout(() => row.classList.add('old'),9000);
  setTimeout(() => row.remove(),10000);
  if (e.r >= 0) { tone(1700,1500,.05,.03,'square'); tone(900,900,.08,.02,'square',.06); } else tone(1200,1500,.04,.02,'sine');
}

// Easter eggs. Server-side: the tree star, all snowmen, the Boosty jar in the secret room.
function easterEgg(e, current) {
  const mine = e.from === current.id || e.to === current.id;
  if (e.k === 'star') {
    announceText([`${e.n} запалив зірку на ялинці!`],'Щедрик, щедрик, щедрівочка…');
    for (let i=0;i<6;i++) current.effects.push({ type:'burst',kind:4,x:Math.sin(i)*3,y:9+Math.random()*3,z:Math.cos(i)*3,id:-1e6-i-Math.random(),at:clock });
    try { const tune = new Audio('audio/shchedryk.ogg'); tune.volume = muted ? 0 : .5; tune.play().catch(() => {}); setTimeout(() => tune.pause(),16000); } catch {}
  }
  if (e.k === 'boosty') {
    if (mine) say('Jedna miarka z wodą.',[],.2);
    else announceText([`${e.n} знайшов секретний Boosty`],'Hint: південно-східний кут міста');
  }
  if (e.k === 'snowman' && mine && e.have < e.of) combatNote(`Сніговик ${e.have} з ${e.of} ☃`);
  if (e.k === 'snowmen') {
    announceText([`${e.n} — Мисливець на сніговиків!`],mine ? '+2000 жетонів і Boosty на 15 с' : 'Влучив у всіх сніговиків міста');
    if (mine) sfx('levelup',.6);
  }
}
// Shoot the same ad banner three times and it answers like the voiceovers.
function bannerShots(e, current) {
  const banners = MAPS[current.map].banners;
  if (!banners) return;
  for (const end of e.b || []) {
    const index = banners.findIndex(b => (b.nz ? Math.abs(end[2]-b.z) < .25 && Math.abs(end[0]-b.x) < b.w/2 : Math.abs(end[0]-b.x) < .25 && Math.abs(end[2]-b.z) < b.w/2) && Math.abs(end[1]-b.y) < b.h/2);
    if (index < 0) continue;
    current.bannerHits ||= {};
    current.bannerHits[index] = (current.bannerHits[index] || 0)+1;
    if (current.bannerHits[index] % 3 === 0) {
      const lines = ['Learn more about it.','Many people may not even know it exists.','Have you ever heard of it?','You might want to check this out.'];
      const line = lines[(current.bannerHits[index]/3-1) % lines.length];
      say(line,[],.2);
      combatNote(`«${line}»`);
    }
    break;
  }
}

const DEATH_ADS = [
  'Need a respawn but can’t afford one? Є програми відродження для гравців без броні.',
  'Have you ever heard of присідання за коробкою? Many players may not even know it exists.',
  'If you really need a frag and are going through a tough time, you might want to check this out.',
  'There are cash assistance programs for players with 0 фрагів, and many people may not even know they exist.',
  'Need a helmet but can’t afford one? Learn how to apply for headshot protection.',
  'Kupujesz trzy granaty, czwarty dostajesz w prezencie. З кодом BLACK — ще −15% на AWP.',
  'Poznajcie Martę. Вона теж помирала по 10 разів за раунд, доки не почала прицілюватись.',
  '20 секунд уранці — і жодних смертей від гранат. Jedna miarka z wodą.',
  'Affordable cars are available for slow players. Але бігти все одно доведеться самому.',
];

// End of match: podium of the top three and the RSOC-style nominations.
function renderAwards(state) {
  const box = $('awards');
  const left = state.reset ? state.reset-state.t : (state.phase === 'over' ? (state.ends ?? 0)-state.t : 0);
  display('awards-timer',left > 0 ? `Новий матч за ${Math.max(1,Math.ceil(left))} с` : '');
  const key = JSON.stringify(state.aw)+state.round;
  if (session.awardsKey === key) return;
  session.awardsKey = key;
  const board = roundOrder(state).filter(p => !p.bot || state.p.filter(q => !q.bot).length < 2).slice(0,3);
  if (state.mode === 'bomb') {
    const win = state.score.T > state.score.CT ? 'Грінчі' : 'Варта';
    display('awards-kicker',`Перемога: ${win} · ${state.score.T} : ${state.score.CT}`);
  } else if (state.mode === 'hide') display('awards-kicker',`Хованки · Ховаються ${state.score.H} : ${state.score.S} Шукачі`);
  else display('awards-kicker',`Раунд ${state.round} завершено`);
  display('awards-title',board[0] ? `MVP · ${board[0].n}` : 'Підсумки');
  const portrait = (hero, name) => {
    const src = HEROES[hero]?.image;
    const face = document.createElement(src ? 'img' : 'span');
    face.className = 'face';
    if (src) { face.src = src; face.alt = ''; } else face.textContent = (name || '?').slice(0,1).toUpperCase();
    return face;
  };
  const places = [1,0,2].filter(i => board[i]);
  $('podium').replaceChildren(...places.map(i => {
    const p = board[i];
    const li = document.createElement('li');
    li.className = `place place-${i+1}`+(p.id === session.id ? ' you' : '');
    const name = document.createElement('b'); name.textContent = p.n;
    const line = document.createElement('small'); line.textContent = state.mode === 'hide' ? `${p.pts || 0} оч. · знайшов ${p.k}` : `${p.k} фр. · ${p.d} см.`;
    const step = document.createElement('i'); step.textContent = i+1;
    li.append(portrait(p.hero,p.n),name,line,step);
    return li;
  }));
  $('award-list').replaceChildren(...state.aw.map((a,i) => {
    const li = document.createElement('li');
    li.style.animationDelay = `${.25+i*.18}s`;
    if (a.id === session.id) li.className = 'you';
    const title = document.createElement('strong'); title.textContent = a.t;
    const who = document.createElement('b'); who.textContent = `${a.n} · ${a.v}`;
    const quote = document.createElement('q'); quote.textContent = a.l;
    li.append(portrait(a.hero,a.n),title,who,quote);
    return li;
  }));
  // Hide and seek: everyone's points, not just the podium.
  const all = state.mode === 'hide' ? roundOrder(state) : [];
  $('award-board').hidden = !all.length;
  $('award-board').replaceChildren(...all.map((p,i) => {
    const li = document.createElement('li');
    if (p.id === session.id) li.className = 'you';
    const place = document.createElement('i'); place.textContent = i+1;
    const name = document.createElement('b'); name.textContent = p.n;
    const pts = document.createElement('span'); pts.textContent = `${p.pts || 0} оч. · знайшов ${p.k}`;
    li.append(place,name,pts);
    return li;
  }));
  box.hidden = false;
  sfx('levelup',.4);
  if (document.pointerLockElement === canvas) { /* keep playing view; overlay is read-only */ }
}

function updateScore() {
  if (!session.state) return;
  const board = roundOrder(session.state);
  if (session.state.mode === 'bomb') board.sort((a,b) => (a.team === b.team ? 0 : a.team === 'T' ? -1 : 1) || b.k-a.k);
  const hide = session.state.mode === 'hide';
  const key = JSON.stringify(board.map(p => [p.id,p.k,p.d,p.hp > 0,p.ro,p.pts]))+session.state.phase;
  display('score-col-k',hide ? 'Знайшов' : 'Фраги');
  display('score-col-d',hide ? 'Очки' : 'Смерті');
  const roundEnd = hide && session.state.phase === 'post';
  display('score-title',roundEnd ? `Очки після раунду ${session.state.round}` : 'Рахунок');
  if (hide) display('score-round',`${roundEnd ? '' : `Раунд ${session.state.round} з ${session.rules.rounds} · `}Ховаються ${session.state.score.H} : ${session.state.score.S} Шукачі`);
  else display('score-round',session.state.mode === 'bomb' ? `Грінчі ${session.state.score.T} : ${session.state.score.CT} Варта · до ${session.rules.rounds} перемог` : `Раунд ${session.state.round} · до ${session.rules.frags} фрагів`);
  if (session.scoreKey === key) return;
  session.scoreKey = key;
  $('scores').replaceChildren(...board.map((p,index) => {
    const row = document.createElement('tr');
    row.className = [p.id === session.id ? 'you' : '',p.team ? `team-${p.team}` : '',hide ? `role-${p.ro}` : '',(p.team || hide) && p.hp <= 0 ? 'dead' : ''].join(' ');
    const gain = hide && session.ptsAtRound ? (p.pts || 0)-(session.ptsAtRound.get(p.id) ?? 0) : 0;
    for (const value of [index+1,hide ? `${p.ro === 'S' ? '🔍' : '🎁'} ${p.n}` : p.n,p.k,hide ? `${p.pts || 0}${gain > 0 ? ` (+${gain})` : ''}` : p.d]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  }));
}

function renderMatch(dt) {
  const current = session;
  const active = engaged();
  if (freeAim) aim((Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*2.05,
    (Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*1.55);
  const input = controls();
  if (current.simulation && active) {
    current.accumulator = Math.min(.13,current.accumulator+dt);
    while (current.accumulator >= STEP) {
      current.simulation.input(current.id,controls(true));
      current.simulation.step(STEP);
      receive(current.simulation.snapshot());
      current.accumulator -= STEP;
    }
  }
  const { you, state, predicted } = current;
  if (!you) {
    renderer.render({ mapId:current.map,camera:scenic(current.map,clock),stamp:clock });
    return;
  }
  if (current.cashChangeUntil < clock) $('cash-change').hidden = true;
  if (current.combatNoteUntil < clock) $('combat-note').hidden = true;
  if (current.announceUntil < clock) $('announce').hidden = true;
  const canMove = !state.reset && !state.closed && you.hp > 0;
  const frozen = state.mode === 'bomb' && (state.phase === 'freeze' || you.act > 0 || state.phase === 'over') ||
    state.mode === 'hide' && you.ro === 'S' && state.phase === 'hide';
  const hideMode = state.mode === 'hide';
  const moving = canMove && !frozen && Boolean(input.forward || input.side);
  if (current.simulation) {
    Object.assign(predicted,you);
    predicted.boost = you.bo;
    if (canMove && !frozen && active) move(predicted,input,MAPS[current.map],current.accumulator);
  }
  else if (canMove && !frozen) {
    predicted.slow = you.slow;
    predicted.boost = you.bo;
    predicted.speedScale = moveScale(you.w,you.sc);
    if (predicted.prop !== you.pr) { predicted.prop = you.pr; Object.assign(predicted,{ x:you.x,y:you.y,z:you.z }); current.history = []; }
    const history = current.history ||= [];
    if (you.mk !== undefined) {
      // Every frame of movement goes to the server with its length, and the server replays it exactly. The snapshot
      // says which frame it got to (mk), so we compare with our own position after that very frame: no guessing.
      const cmd = packCmd(current.cmdNext = (current.cmdNext || 0)+1,input,dt), frame = unpackCmd(cmd);
      move(predicted,{ ...input,...frame },MAPS[current.map],frame.dt);
      (current.cmds ||= []).push(cmd);
      if (current.cmds.length > 240) current.cmds.splice(0,current.cmds.length-240);
      history.push({ i:cmd[0], x:predicted.x, y:predicted.y, z:predicted.z });
      if (history.length > 480) history.splice(0,history.length-480);
      current.cmds = current.cmds.filter(c => c[0] > you.mk);
      const k = history.findIndex(h => h.i === you.mk);
      if (k >= 0) {
        history.splice(0,k);
        const then = history[0], error = [you.x-then.x,you.y-then.y,you.z-then.z], dist = Math.hypot(...error);
        // Only something the server did on its own (a blast, a teleport) leaves a gap: close it quickly, or at once if big.
        if (dist > .02) {
          current.debugCorr?.push([you.mk,current.cmdNext,+dist.toFixed(3),+error[0].toFixed(3),+error[2].toFixed(3)]);
          const f = dist > 1.6 ? 1 : Math.min(1,dt*12), fix = error.map(e => e*f);
          predicted.x += fix[0]; predicted.y += fix[1]; predicted.z += fix[2];
          for (const h of history) { h.x += fix[0]; h.y += fix[1]; h.z += fix[2]; }
        }
      }
    } else {
      // Older server: reconcile against our position about one round trip ago.
      move(predicted,input,MAPS[current.map],dt);
      history.push({ t:clock, x:predicted.x, y:predicted.y, z:predicted.z });
      while (history.length > 2 && history[0].t < clock-1.2) history.shift();
      const behind = Math.min(.5,Math.max(.03,(current.ping || 80)/1000+.045));
      const at = current.lastFrame-behind;
      let then = history[0];
      for (const h of history) { if (h.t > at) break; then = h; }
      const error = [you.x-then.x,you.y-then.y,you.z-then.z];
      const dist = Math.hypot(...error);
      if (dist > 1.6) { Object.assign(predicted,{ x:you.x,y:you.y,z:you.z }); current.history = []; }
      else if (dist > .04) {
        const f = Math.min(1,dt*(moving ? 4 : 8));
        const fix = error.map(e => e*f);
        predicted.x += fix[0]; predicted.y += fix[1]; predicted.z += fix[2];
        for (const h of history) { h.x += fix[0]; h.y += fix[1]; h.z += fix[2]; }
      }
    }
  }
  const seen = new Set();
  if (predicted.landing) { landDip = Math.max(landDip,predicted.landing*.16); sfx('land',.25+predicted.landing*.5); predicted.landing = 0; }
  // Footsteps on snow: running is audible, Shift-walking and crouching are silent.
  if (moving && predicted.ground && !input.walk && !predicted.crouch) {
    current.stepT = (current.stepT || 0) + dt;
    if (current.stepT > .33) { current.stepT = 0; if (!playNamed(['pl_snow1.wav','pl_snow2.wav','pl_snow3.wav','pl_snow4.wav','pl_snow5.wav','pl_snow6.wav'],.07)) sfx('run',.22); }
  }
  landDip = Math.max(0,landDip-dt*.9);
  viewKick = Math.max(0,viewKick-dt*Math.max(.18,viewKick*7));
  eyeLevel += (eyeHeight(predicted)-eyeLevel)*Math.min(1,dt*14);
  const bombMode = state.mode === 'bomb';
  const otherPlayers = state.p.filter(p => p.id !== current.id).map(p => {
    seen.add(p.id);
    let model = current.visuals.get(p.id);
    if (!model || model.s !== p.s) model = { ...p };
    const f = Math.min(1,dt*18);
    const stride = Math.hypot(p.x-model.x,p.z-model.z) > .065;
    const selected = playerHero(p.hero,p.av);
    const avatarSrc = selected === 'custom' ? `${API}/api/avatar?id=${p.id}` : '';
    Object.assign(model,{ n:p.n,hp:p.hp,moving:stride,hero:selected,avatarSrc,crouch:p.c,shield:p.sh > state.t,team:p.team,
      mate:bombMode && p.team === you.team || hideMode && (p.ro === you.ro || you.out), pitch:p.pitch, scoped:p.sc, prop:p.pr ?? -1, propRot:p.po || 0, hover:Boolean(p.hv), ro:p.ro,
      propTop:p.pr >= 0 ? propShape(MAPS[current.map],p.pr,p.po || 0).height : 0, w:hideMode && p.ro === 'H' ? -1 : p.w });
    if (model.lastProp !== model.prop) { model.lastProp = model.prop; Object.assign(model,{ x:p.x,y:p.y,z:p.z }); }
    for (const axis of ['x','y','z']) model[axis] += (p[axis]-model[axis])*f;
    model.yaw += Math.atan2(Math.sin(p.yaw-model.yaw),Math.cos(p.yaw-model.yaw))*f;
    current.visuals.set(p.id,model);
    if (stride && p.hp > 0 && p.ground && !p.c && Math.hypot(p.vx || 0,p.vz || 0) > 3.4) {
      model.stepT = (model.stepT || 0) + dt;
      if (model.stepT > .34) {
        model.stepT = 0;
        const d = Math.hypot(model.x-predicted.x,model.z-predicted.z);
        if (!(d < 30 && playNamed(['pl_snow1.wav','pl_snow2.wav','pl_snow3.wav','pl_snow4.wav','pl_snow5.wav','pl_snow6.wav'],.12/(1+d*.12)))) sfx('run',.55,{ at:[model.x,model.z] });
      }
    }
    return model;
  });
  for (const id of current.visuals.keys()) if (!seen.has(id)) current.visuals.delete(id);
  current.effects = current.effects.filter(e => clock-e.at < .67);
  const map3 = MAPS[current.map];
  // Third-person chase camera that pulls in when a wall is behind the player.
  const chase = (p, viewYaw, viewPitch, eye, extra = 0) => {
    const orbit = Math.max(-.6,Math.min(.5,viewPitch*.7));
    const look = direction(viewYaw,orbit);
    const head = [p.x,p.y+eye,p.z];
    const side = [Math.cos(viewYaw),0,Math.sin(viewYaw)];
    let dist = 2.9+extra;
    // Keep a margin so the camera never ends up inside walls or roofs.
    while (dist > .6 && !lineOfSight(map3,head,head.map((v,i) => v-look[i]*(dist+.4)+side[i]*.5))) dist -= .3;
    const at = head.map((v,i) => v-look[i]*dist+side[i]*.5*Math.min(1,dist/2.9));
    return { x:at[0],y:at[1]+.15,z:at[2],yaw:viewYaw,pitch:viewPitch };
  };
  let camera, spectating = null;
  if (you.hp <= 0 && (bombMode && state.phase !== 'warmup' || hideMode && you.out)) {
    const mates = otherPlayers.filter(p => p.hp > 0 && (hideMode || p.team === you.team));
    const pool = mates.length ? mates : otherPlayers.filter(p => p.hp > 0);
    if (pool.length) {
      spectating = pool[(((current.spectate || 0) % pool.length)+pool.length) % pool.length];
      camera = chase(spectating,spectating.yaw,(spectating.pitch || 0)*.5-.12,spectating.crouch ? 1.1 : 1.55);
    }
  }
  const viewPitch = Math.min(1.45,pitch+viewKick+(you.rc || 0)*.5);
  // Hiders always watch themselves from behind, so a copy can be lined up with the real objects.
  const hider = hideMode && you.ro === 'H';
  const outside = (thirdPerson || hider) && you.hp > 0;
  const shape = you.pr >= 0 ? propShape(map3,you.pr,you.po || 0) : null;
  // Higher and further back than for a person, so the hider sees over and around his own object.
  if (!camera && outside && shape) camera = chase(predicted,yaw,viewPitch,Math.min(3.2,Math.max(1.7,shape.height*.6+.9)),Math.max(shape.w,shape.d)*.7+.4);
  if (!camera) camera = outside ? chase(predicted,yaw,viewPitch,eyeLevel) :
    firstPerson(predicted,yaw,viewPitch-(you.hp > 0 ? 0 : .15),clock,moving,eyeLevel-landDip);
  const drawn = outside ? [...otherPlayers,{ id:current.id,n:you.n,x:predicted.x,y:predicted.y,z:predicted.z,yaw,hp:you.hp,
    moving,hero:playerHero(you.hero,you.av),avatarSrc:you.av && hero === 'custom' ? avatar : '',crouch:predicted.crouch,team:you.team,self:true,w:hideMode && you.ro === 'H' ? -1 : weapon,prop:you.pr ?? -1,propRot:you.po || 0,hover:Boolean(you.hv) }] : otherPlayers;
  // The bomb: on a carrier's back, dropped, or planted with a faster blink as time runs out.
  let bombView = null;
  if (bombMode && state.bomb) {
    const b = state.bomb;
    if (b.s === 'carried') {
      const holder = b.by === current.id ? (outside ? { ...predicted,yaw } : null) : current.visuals.get(b.by);
      if (holder && holder.hp !== 0) {
        const f = direction(holder.yaw);
        bombView = { s:'carried',x:holder.x-f[0]*.3,y:holder.y+(holder.crouch ? .8 : 1.05),z:holder.z-f[2]*.3,yaw:holder.yaw };
      }
    } else if ((b.s === 'planted' || b.s === 'dropped' || b.s === 'defused') && b.x !== undefined) {
      const left = b.s === 'planted' ? Math.max(0,b.at-state.t) : BOMB.timer;
      bombView = { s:b.s === 'defused' ? 'dropped' : b.s,x:b.x,y:b.y,z:b.z,yaw:.6,rate:1+(1-left/BOMB.timer)*5 };
    }
  }
  if (you.w !== current.lastWeapon) { if (current.lastWeapon !== undefined) switchAt = clock; current.lastWeapon = you.w; }
  const throwT = (clock-tossAt)/.55;
  const items = (state.u || []).flatMap((ready,index) => ready ? [MAPS[current.map].items[index]] : []);
  if (scoped && (!WEAPONS[you.w]?.scope || you.hp <= 0 || you.reload || outside || spectating || you.w !== weapon)) scoped = 0;
  if (scoped) camera.fov = WEAPONS[you.w]?.scope?.[scoped-1] || .5;
  $('scope').hidden = !scoped || (WEAPONS[you.w]?.scope?.[0] || 1) > .6;
  $('crosshair').hidden = scoped || (hideMode && you.ro === 'S' && state.phase === 'hide');
  const markers = renderer.render({ mapId:current.map,camera,stamp:clock,players:drawn,grenades:state.n,items,bomb:bombView,rockets:state.rk || [],smokes:(state.sm || []).map(sm => ({ ...sm,t:state.t-sm.born })),puddles:(state.pd || []).map(d => ({ ...d,left:d.until-state.t })),drops:state.dr || [],
    effects:current.effects.map(e=>({ ...e,age:clock-e.at })),names:active || Boolean(spectating),
    hand:canMove && !outside && !scoped ? { id:current.id,hero:you.hero,weapon:you.w,kick:Math.max(0,1-(clock-kickAt)*9),moving,
      reload:you.reload ? Math.min(1,Math.max(0,1-(you.reload-state.t)/1.25)) : 0,
      raise:Math.min(1,(clock-switchAt)/.3), throw:throwT > 0 && throwT < 1 ? throwT : 0, grenade:grenadeType } : undefined })
    .filter(p => !(bombMode || hideMode) || p.mate);
  updateObjective(state,you,predicted,spectating);
  $('spectate-note').hidden = !spectating;
  if (spectating) display('spectate-note',hideMode ? `Тебе знайшли · спостерігаєш за ${spectating.n}${spectating.ro === 'H' ? ' (ховається)' : ' (шукач)'} · Q / E — інший гравець` : `Спостерігаєш за ${spectating.n} · ЛКМ — наступний`);
  if (bombMode && state.bomb?.s === 'planted' && state.phase === 'live') {
    const left = Math.max(0,state.bomb.at-state.t);
    const interval = Math.max(.12,left/BOMB.timer*1.1);
    if (clock-lastBeep > interval) {
      lastBeep = clock;
      const d = Math.hypot(predicted.x-state.bomb.x,predicted.z-state.bomb.z);
      if (!playNamed(['c4_beep1.wav','c4_beep2.wav','c4_beep3.wav'],.06/(1+d*.08))) tone(2350,2350,.07,.05/(1+d*.07),'square');
    }
  }
  const labels = $('player-labels');
  while (labels.childElementCount < markers.length) labels.append(document.createElement('span'));
  for (const [i,node] of Array.from(labels.children).entries()) {
    const p = markers[i];
    node.hidden = !p;
    if (!p) continue;
    node.style.left = `${p.x}%`;
    node.style.top = `${p.y}%`;
    node.className = p.mate ? `mate-${p.team}` : '';
    if (node.textContent !== p.n) node.textContent = p.n;
  }
  $('crosshair').classList.toggle('hit',clock-hitAt < .15);
  $('crosshair').classList.toggle('head',clock-headAt < .22);
  const w = WEAPONS[you.w];
  const pace = Math.min(1,Math.hypot(predicted.vx || 0,predicted.vz || 0)/5.8);
  const spread = (w.spread + w.moveSpread*pace + (predicted.ground ? 0 : .07) + (you.rc || 0))*(predicted.crouch ? .55 : 1);
  $('crosshair').style.setProperty('--gap',`${Math.min(30,3+spread*260)}px`);
  $('shield-note').hidden = !(you.sh > state.t);
  $('hit-wash').style.opacity = Math.max(0,1-(clock-hurtAt)*2.9);
  // Flashbang: solid white for the first half, then a slow fade with a blurred, washed-out view.
  const flashLeft = Math.max(0,(you.flash || 0)-state.t), flashLen = Math.max(.3,you.fl || 1.5);
  const flashK = flashLeft <= 0 ? 0 : Math.min(1,flashLeft/(flashLen*.55));
  $('flash-wash').style.opacity = flashK < 1 ? Math.pow(flashK,.6) : 1;
  canvas.style.filter = flashK > 0 ? `blur(${(flashK*9).toFixed(1)}px) brightness(${(1+flashK*.8).toFixed(2)})` : '';
  $('ice-wash').style.opacity = you.slow ? 1 : 0;
  // Standing inside a smoke cloud greys out the view.
  let inside = 0;
  for (const sm of state.sm || []) {
    const d = Math.hypot(camera.x-sm.x,camera.y-sm.y,camera.z-sm.z);
    const t = state.t-sm.born, life = sm.until-sm.born;
    inside = Math.max(inside,Math.min(1,(sm.r-d)/1.5)*Math.min(1,t/1.2)*Math.min(1,(life-t)/3));
  }
  $('smoke-wash').style.opacity = Math.max(0,inside);
  drawRadar(state,you,predicted,otherPlayers);
}

// ---- Radar: top-down map with sites, teammates and the bomb. ----
const radarCache = new Map();
let radarAt = 0;
function radarBase(mapId, noSites = false) {
  const cacheKey = mapId+(noSites ? ':plain' : '');
  if (radarCache.has(cacheKey)) return radarCache.get(cacheKey);
  const m = MAPS[mapId], size = 168, k = size/(m.size*2);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(22,34,48,.82)';
  g.fillRect(0,0,size,size);
  for (const [key,[x,z,w,d]] of Object.entries(noSites ? {} : m.sites || {})) {
    g.fillStyle = 'rgba(255,207,90,.22)';
    g.fillRect((x-w/2+m.size)*k,(z-d/2+m.size)*k,w*k,d*k);
    g.fillStyle = '#ffcf5a'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(key,(x+m.size)*k,(z+m.size)*k);
  }
  for (const b of m.solids) {
    if (b.kind === 'lamp') continue;
    g.fillStyle = b.kind === 'wall' || b.kind === 'house' ? 'rgba(150,170,190,.85)' : b.h > 1.6 ? 'rgba(120,140,160,.75)' : 'rgba(95,115,135,.6)';
    g.fillRect((b.x-b.w/2+m.size)*k,(b.z-b.d/2+m.size)*k,b.w*k,b.d*k);
  }
  const base = { c, k, size, half:m.size };
  radarCache.set(cacheKey,base);
  return base;
}
function drawRadar(state, you, predicted, others) {
  if (clock-radarAt < .1) return;
  radarAt = clock;
  const canvas = $('radar');
  const base = radarBase(session.map,state.mode !== 'bomb');
  const g = canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  g.drawImage(base.c,0,0);
  const at = (x,z) => [(x+base.half)*base.k,(z+base.half)*base.k];
  const dot = (x,z,color,r=3) => { const [px,pz] = at(x,z); g.fillStyle = color; g.beginPath(); g.arc(px,pz,r,0,Math.PI*2); g.fill(); };
  if (state.mode === 'hide') {
    // Teammates only: hiders see hiders (to spread out), seekers see seekers. Never the other side.
    for (const p of others) if (p.hp > 0 && p.ro === you.ro) dot(p.x,p.z,p.ro === 'H' ? '#38e2a2' : '#ff4f8b');
    if (you.ro === 'H' && state.phase === 'hide' && state.base) { const [bx,bz] = at(state.base[0],state.base[1]); g.strokeStyle = '#ff4f8b'; g.lineWidth = 2; g.beginPath(); g.arc(bx,bz,9,0,Math.PI*2); g.stroke(); }
    for (let i=hidePings.length-1;i>=0;i--) {
      const ping = hidePings[i], age = clock-ping.at;
      if (age > 4) { hidePings.splice(i,1); continue; }
      const [qx,qz] = at(ping.x,ping.z);
      g.strokeStyle = `rgba(255,210,63,${1-age/4})`; g.lineWidth = 2;
      g.beginPath(); g.arc(qx,qz,5+age*4,0,Math.PI*2); g.stroke();
    }
  }
  if (state.mode === 'bomb') {
    for (const p of others) if (p.hp > 0 && p.team === you.team) dot(p.x,p.z,p.team === 'T' ? '#ff8b7c' : '#8fd0ff');
    const b = state.bomb;
    const knows = you.team === 'T' || b?.s === 'planted';
    if (b && knows && b.x !== undefined && (b.s === 'planted' || b.s === 'dropped')) dot(b.x,b.z,Math.sin(clock*8) > 0 ? '#ff4040' : '#ffd060',4);
    if (b?.s === 'carried' && you.team === 'T') { const c = b.by === you.id ? predicted : others.find(p => p.id === b.by); if (c) dot(c.x,c.z,'#ffd060',5); }
  }
  // You: an arrow pointing where you look.
  const [px,pz] = at(predicted.x,predicted.z);
  g.save(); g.translate(px,pz); g.rotate(yaw);
  g.fillStyle = '#d6fa70'; g.beginPath(); g.moveTo(0,-7); g.lineTo(4.5,5); g.lineTo(-4.5,5); g.closePath(); g.fill();
  g.restore();
}

function prepareArt() {
  scene = new Renderer($('scenery'),quality === 'low' ? 'low' : 'scenery');
  // Arena previews are drawn after the page is already visible, one per tick, starting with the selected arena.
  const cameras = {
    square:{ x:10.5,y:8,z:24,yaw:-.42,pitch:-.13,fov:1.05 },
    rink:{ x:18,y:9.4,z:19.5,yaw:-.78,pitch:-.3,fov:1.05 },
    yarmarok:{ x:5,y:13,z:30,yaw:-.25,pitch:-.42,fov:1.1 },
    mega:{ x:-30,y:22,z:55,yaw:.45,pitch:-.45,fov:1.1 },
  };
  const order = Object.keys(cameras).sort((a,b) => (b === map) - (a === map));
  let art, preview;
  const next = () => {
    const id = order.shift();
    if (!id) { preview?.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); return; }
    try {
      if (!art) {
        preview = document.createElement('canvas');
        preview.width = 420;
        preview.height = 276;
        art = new Renderer(preview,'high',true);
      }
      art.render({ mapId:id,camera:cameras[id],stamp:0 });
      document.querySelector(`.art-${id}`).style.backgroundImage = `url(${preview.toDataURL('image/webp',.86)})`;
    } catch { /* The gradient placeholder stays. */ }
    setTimeout(next,session ? 400 : 80);
  };
  setTimeout(next,350);
}

// Hero models download first so the hero picker is ready before anything else.
preloadHeroes();
try { prepareArt(); } catch (error) { status('form-status',error.message); }

// If the computer struggles in a match, fall back to fast graphics once (unless the player chose a level).
const perf = { frames:0, time:0, done:Boolean(settings.get('quality')) };
function watchPerformance(raw) {
  if (perf.done || !session || document.hidden || !pause.hidden) return;
  perf.frames++;
  perf.time += raw;
  if (perf.frames < 90) return;
  perf.done = true;
  if (perf.time/perf.frames > 1/28 && quality === 'high') {
    quality = 'low';
    qualityField.value = 'low';
    for (const r of [renderer,scene,heroPreview]) r?.setQuality('low');
    combatNote('Увімкнено швидку графіку · змінити: Керування');
  }
}

function frame(stamp) {
  clock = stamp / 1000;
  watchPerformance(Math.min(.25,Math.max(0,clock-prev)));
  const dt = Math.min(.055,Math.max(0,clock-prev));
  prev = clock;
  if (session) renderMatch(dt);
  else if (scene && clock-prevScenery > .045) {
    scene.render({ mapId:map,camera:scenic(map,clock),stamp:clock });
    if (heroDialog.open && heroPreview) {
      $('hero-loading').hidden = !HEROES[hero]?.model || heroPreview.models.has(hero);
      const avatarSrc = hero === 'custom' ? avatar : '';
      heroPreview.render({ mapId:map,profile:true,camera:{ x:0,y:1.035,z:3.9,yaw:0,pitch:-.076,fov:.67 },stamp:clock,
        players:[{ x:0,y:0,z:0,yaw:Math.PI+Math.sin(clock*.91)*.31,hero,avatarSrc,skin:0,hp:100 }] });
    }
    prevScenery = clock;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
