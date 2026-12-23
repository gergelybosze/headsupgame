(function () {
  const KEY = "headsup.categories.v1";
  const SEEN_KEY = "headsup.seenDefaults.v1";
  const $ = (id) => document.getElementById(id);
  const TIMES = [30, 60, 90, 120];
  const CARD_PORTRAITS = new Map([
    ["⚽ Focisták (Aktuális)", new Map([
      ["Kylian Mbappé", "mbappe"],
      ["Lamine Yamal", "yamal"],
      ["Erling Haaland", "haaland"],
      ["Jude Bellingham", "bellingham"],
      ["Mohamed Salah", "salah"],
      ["Harry Kane", "kane"],
      ["Cristiano Ronaldo", "ronaldo"],
      ["Lionel Messi", "messi"],
      ["Neymar", "neymar"],
      ["Dominik Szoboszlai", "szoboszlai"],
    ])],
    ["🎭 Színészek (Külföldi)", new Map([
      ["Brad Pitt", "pitt"],
      ["Tom Hanks", "hanks"],
      ["Leonardo DiCaprio", "dicaprio"],
      ["Johnny Depp", "depp"],
      ["Morgan Freeman", "freeman"],
      ["Meryl Streep", "streep"],
      ["Scarlett Johansson", "johansson"],
      ["Natalie Portman", "portman"],
      ["Robert De Niro", "deniro"],
      ["Al Pacino", "pacino"],
    ])],
    ["🏎️ Formula 1 (2026)", new Map([
      ["Kimi Antonelli", "antonelli"],
      ["Max Verstappen", "verstappen"],
      ["George Russell", "russell"],
      ["Lando Norris", "norris"],
      ["Lewis Hamilton", "hamilton"],
      ["Charles Leclerc", "leclerc"],
      ["Oscar Piastri", "piastri"],
      ["Isack Hadjar", "hadjar"],
      ["Liam Lawson", "lawson"],
      ["Pierre Gasly", "gasly"],
    ])],
  ]);
  const fmtTime = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const timeLabel = (s) => (s / 60).toString().replace(".", ",") + " p";

  let categories = load();
  const SETTINGS_KEY = "headsup.settings.v1";
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (e) { return {}; } })();
  let selectedCat = Math.max(0, categories.findIndex((c) => c.name === saved.category));
  let selectedTime = TIMES.includes(saved.time) ? saved.time : 90;
  let editIdx = 0;
  let game = null;
  let tiltActive = false;
  let tiltOn = saved.tilt === true;
  let vibOn = saved.vibration === true;
  let soundOn = saved.sound !== false;
  let gameMode = saved.mode === "hangman" ? "hangman" : "headsup";
  let passSnd = saved.passSound === "puki" ? "puki" : "whoosh";
  let tiltGranted = false;
  function saveSettings() {
    const c = categories[selectedCat];
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        category: c ? c.name : null, time: selectedTime, tilt: tiltOn, vibration: vibOn, sound: soundOn, mode: gameMode, passSound: passSnd
      }));
    } catch (e) {}
  }

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  // ABC sorrend (az emojik nélkül)
  function catKey(c) { return c.name.replace(/^[^\p{L}\p{N}]+/u, ""); }
  function sortCats(list) {
    list.sort((a, b) => catKey(a).localeCompare(catKey(b), "hu"));
  }
  function resort() {
    const sel = categories[selectedCat], ed = categories[editIdx];
    sortCats(categories);
    selectedCat = Math.max(0, categories.indexOf(sel));
    editIdx = Math.max(0, categories.indexOf(ed));
  }
  function load() {
    let cats = null;
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(d) && d.length) cats = d;
    } catch (e) {}
    const defaults = window.DEFAULT_CATEGORIES;
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem(SEEN_KEY)); } catch (e) {}
    if (!Array.isArray(seen)) seen = [];
    if (!cats) {
      cats = clone(defaults);
      seen = defaults.map((c) => c.name);
    } else {
      // Átnevezett/lecserélt régi alapkategóriák eltávolítása
      const OBSOLETE = [
        "🇭🇺 Magyar hírességek", "🎬 Filmek",
        "🎭 Külföldi színészek", "🎭 Magyar színészek", "Külföldi színészek", "Magyar színészek",
        "🎭 Színéesz (Külföldi)", "Színéesz (Külföldi)",
        "🏴 Premier League csapatok", "🏴 Premier League csapatok (Akasztófa)",
        "🦁 Premier League csapatok (Akasztófa)", "🏈 NFL csapatok (Akasztófa)", "📚 Könyvcímek (Akasztófa)",
      ];
      cats = cats.filter((x) => !OBSOLETE.includes(x.name));
      seen = seen.filter((n) => !OBSOLETE.includes(n));
      // A filmcímek egyszeri javítása a sorozatkategóriák bevezetésekor.
      if (!seen.includes("📺 Sorozatok (Magyar)")) {
        const filmReplacements = new Map([
          ["🎬 Filmek (Külföldi)", new Map([
            ["A Gyűrűk Ura", "A Gyűrűk Ura: A Gyűrű Szövetsége"],
            ["Harry Potter", "Harry Potter és a bölcsek köve"],
            ["Karib-tenger kalózai", "A Karib-tenger kalózai: A Fekete Gyöngy átka"],
            ["Argo", "Az Argo-akció"],
            ["Kevin otthon egyedül", "Reszkessetek, betörők!"],
            ["Kill Bill", "Kill Bill: 1. rész"],
            ["Indiana Jones", "Az elveszett frigyláda fosztogatói"],
          ])],
          ["🎬 Filmek (Magyar)", new Map([
            ["Tüskevár", "Kojot"],
            ["Abigél", "BUÉK"],
            ["Régimódi történet", "Felkészülés meghatározatlan ideig tartó együttlétre"],
            ["A Mágus", "Coming out"],
          ])],
        ]);
        cats.forEach((cat) => {
          const replacements = filmReplacements.get(cat.name);
          if (!replacements) return;
          const existing = new Set(cat.words);
          cat.words = cat.words.flatMap((word) => {
            const replacement = replacements.get(word);
            return !replacement ? [word] : existing.has(replacement) ? [] : [replacement];
          });
        });
      }
      const oldPlaces = cats.find((cat) => cat.name === "🌍 Földrajzi helyek");
      const splitPlaces = defaults.filter((cat) =>
        cat.name === "🌍 Földrajzi helyek (Külföldi)" || cat.name === "🌍 Földrajzi helyek (Magyar)");
      if (oldPlaces && splitPlaces.length === 2 && splitPlaces.every((cat) => !seen.includes(cat.name))) {
        const builtInPlaces = new Set(splitPlaces.flatMap((cat) => cat.words));
        splitPlaces.forEach(({ name, words }) => {
          const known = new Set(words);
          const savedWords = oldPlaces.words.filter((word) => known.has(word));
          const existing = cats.find((cat) => cat.name === name);
          if (existing) existing.words = [...new Set([...existing.words, ...savedWords])];
          else if (savedWords.length) cats.push({ name, words: savedWords });
          seen.push(name);
        });
        oldPlaces.words = oldPlaces.words.filter((word) => !builtInPlaces.has(word));
        if (!oldPlaces.words.length) cats = cats.filter((cat) => cat !== oldPlaces);
      }
      // Az újonnan felvett alapkategóriák bekerülnek a mentett listába (a töröltek nem térnek vissza)
      defaults.forEach((c) => {
        if (!seen.includes(c.name)) {
          seen.push(c.name);
          if (!cats.some((x) => x.name === c.name)) cats.push(clone(c));
        }
      });
    }
    const hungarianPlaces = defaults.find((cat) => cat.name === "🌍 Földrajzi helyek (Magyar)");
    const placesExpansion = "migration:hungarian-places-80";
    if (hungarianPlaces?.words.length >= 80 && !seen.includes(placesExpansion)) {
      const savedPlaces = cats.find((cat) => cat.name === hungarianPlaces.name);
      if (savedPlaces) {
        const original = new Set(["Budapest","Balaton","Duna","Tisza","Hortobágy","Tihany","Eger","Pécs","Debrecen","Szeged","Szentendre","Visegrád","Sopron","Győr","Miskolc"]);
        const added = hungarianPlaces.words.filter((word) => !original.has(word));
        savedPlaces.words = [...new Set([...savedPlaces.words, ...added])];
      }
      seen.push(placesExpansion);
    }
    sortCats(cats);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
      localStorage.setItem(KEY, JSON.stringify(cats));
    } catch (e) {}
    return cats;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(categories)); }
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    window.scrollTo(0, 0);
  }

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const hasMotion = "DeviceMotionEvent" in window;

  // ---------- Home ----------
  function renderHome() {
    if (selectedCat >= categories.length) selectedCat = 0;
    const c = $("categories");
    c.innerHTML = "";
    const query = $("categorySearch").value.trim().toLocaleLowerCase("hu");
    const shouldFilter = Array.from(query).length >= 2;
    const matches = categories
      .map((cat, i) => ({ cat, i }))
      .filter(({ cat }) => !shouldFilter || cat.name.toLocaleLowerCase("hu").includes(query));
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "Nincs ilyen kategória.";
      c.appendChild(empty);
    }
    matches.forEach(({ cat, i }) => {
      const b = document.createElement("button");
      b.className = "tile" + (i === selectedCat ? " sel" : "");
      b.textContent = cat.name;
      const s = document.createElement("small");
      s.textContent = cat.words.length + " szó";
      b.appendChild(s);
      b.onclick = () => { selectedCat = i; renderHome(); };
      c.appendChild(b);
    });
    const md = $("modes");
    md.innerHTML = "";
    [["headsup", "🤳 Heads up", "A teljes szó látszik"], ["hangman", "🔤 Akasztófa", "Egyes betűk hiányoznak"]].forEach(([id, label, desc]) => {
      const b = document.createElement("button");
      b.className = "tile" + (id === gameMode ? " sel" : "");
      b.textContent = label;
      const s = document.createElement("small");
      s.textContent = desc;
      b.appendChild(s);
      b.onclick = () => { gameMode = id; renderHome(); };
      md.appendChild(b);
    });
    const t = $("times");
    t.innerHTML = "";
    TIMES.forEach((s) => {
      const b = document.createElement("button");
      b.className = "time" + (s === selectedTime ? " sel" : "");
      b.textContent = timeLabel(s);
      b.onclick = () => { selectedTime = s; renderHome(); };
      t.appendChild(b);
    });
    const tb = $("tiltBtn");
    tb.className = "time" + (tiltOn ? " sel" : "");
    tb.disabled = !isMobile;
    tb.textContent = "Döntéses vezérlés " + (tiltOn ? "✅" : "❌");
    const vb = $("vibBtn");
    vb.className = "time" + (vibOn ? " sel" : "");
    vb.disabled = !isMobile;
    vb.textContent = "Rezgés " + (vibOn ? "✅" : "❌");
    const sb = $("soundBtn");
    sb.className = "time" + (soundOn ? " sel" : "");
    sb.textContent = "Hang " + (soundOn ? "✅" : "❌");
    const ps = $("passSndBtn");
    ps.className = "time";
    ps.textContent = "Passz hang: " + (passSnd === "whoosh" ? "🌬️ Whoosh" : "💨 Puki");
    ps.disabled = !soundOn;
    ps.hidden = false;
    saveSettings();
    const tiltInfo = $("tiltInfo");
    if (!isMobile) {
      tiltInfo.innerHTML = "A döntéses vezérlés és a rezgés csak mobilkészüléken érhető el.<br>A képernyő jobb oldalát kattinva: ✔ helyes, a képernyő bal oldalát kattintva: ✖ passz";
    } else if (!tiltOn) {
      tiltInfo.textContent = "A képernyő jobb oldalát érintve: helyes, a képernyő bal oldalát érintve: passz";
    } else if (!window.isSecureContext) {
      tiltInfo.textContent = "Figyelem: a giroszkóphoz HTTPS kapcsolat kell, HTTP-n a böngésző letiltja.";
    } else {
      tiltInfo.textContent = "Előre döntés (kijelző lefelé) = helyes, hátra döntés (kijelző felfelé) = passz.";
    }
  }

  // ---------- Motion ----------
  async function requestMotionPermission() {
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try { return (await DeviceMotionEvent.requestPermission()) === "granted"; } catch (e) { return false; }
    }
    return true;
  }

  let armed = true, lastAction = 0, gotMotion = false;
  function onMotion(e) {
    const g = e.accelerationIncludingGravity;
    if (!g || g.z == null) return;
    gotMotion = true;
    if (!game || game.phase !== "play") return;
    // z > 0: kijelző felfelé (Androidon); iOS-en fordított az előjel
    let z = (isIOS ? -g.z : g.z) / 9.81;
    const now = Date.now();
    if (Math.abs(z) < 0.45) { armed = true; return; }
    if (!armed || now - lastAction < 600) return;
    if (z < -0.75) { armed = false; answer(true); }
    else if (z > 0.75) { armed = false; answer(false); }
  }

  // ---------- Game ----------
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // A korábban használt szavak kategóriánként megmaradnak; a még nem látottak jönnek először
  const USED_KEY = "headsup.used.v1";
  function loadUsed() {
    try { return JSON.parse(localStorage.getItem(USED_KEY)) || {}; } catch (e) { return {}; }
  }
  function markUsed(cat, word) {
    const all = loadUsed();
    const list = all[cat.name] || (all[cat.name] = []);
    if (!list.includes(word)) list.push(word);
    try { localStorage.setItem(USED_KEY, JSON.stringify(all)); } catch (e) {}
  }
  function buildDeck(cat) {
    const all = loadUsed();
    let used = new Set(all[cat.name] || []);
    if (cat.words.every((w) => used.has(w))) {
      delete all[cat.name];
      try { localStorage.setItem(USED_KEY, JSON.stringify(all)); } catch (e) {}
      used = new Set();
    }
    const fresh = shuffle(cat.words.filter((w) => !used.has(w)));
    const old = shuffle(cat.words.filter((w) => used.has(w)));
    return old.concat(fresh); // a pakli végéről húzunk
  }

  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
  const fsSupported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function enterFullscreen() {
    if (!fsSupported || fsElement()) return;
    const el = document.documentElement;
    try {
      const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
  function toggleFullscreen() {
    if (fsElement()) {
      try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
    } else enterFullscreen();
  }

  async function start() {
    initAudio();
    if (isMobile) enterFullscreen();
    const cat = categories[selectedCat];
    if (!cat || !cat.words.length) { alert("A kategória üres – adj hozzá szavakat!"); return; }
    tiltActive = tiltOn && hasMotion;
    if (tiltActive && !tiltGranted) tiltGranted = await requestMotionPermission();
    if (tiltActive && !tiltGranted) tiltActive = false;
    if (tiltActive) {
      window.removeEventListener("devicemotion", onMotion);
      window.addEventListener("devicemotion", onMotion);
    }
    try { if (isMobile && screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape"); } catch (e) {}
    game = { cat, deck: buildDeck(cat), correct: [], passed: [], left: selectedTime, mode: gameMode, phase: "countdown", word: "", timer: null };
    $("game").classList.toggle("tilt", tiltActive);
    $("hint").innerHTML = tiltActive ? "Előre = helyes · Hátra = passz" : "Nyilak: → helyes, ← passz<br>A képernyő jobb oldalát kattinva: ✔ helyes, a képernyő bal oldalát kattintva: ✖ passz";
    show("game");
    $("word").textContent = "";
    clearMark();
    $("timer").textContent = fmtTime(game.left);
    updateScore();
    let n = 3;
    const ov = $("overlay");
    ov.classList.add("show");
    $("overlayText").textContent = tiltActive ? "Tedd a homlokodra!" : "Készülj!";
    const g = game;
    setTimeout(function tick() {
      if (game !== g || g.phase === "done") return ov.classList.remove("show");
      if (n === 0) {
        ov.classList.remove("show");
        g.phase = "play";
        playSound("go");
        armed = false; lastAction = Date.now();
        nextWord();
        g.timer = setInterval(() => {
          g.left--;
          $("timer").textContent = fmtTime(g.left);
          if (g.left <= 0) {
            clearInterval(g.timer);
            g.timeUp = true;
            playSound("end");
            $("timer").textContent = "⏰ " + fmtTime(0);
            $("hint").textContent = "Lejárt az idő – tippelj az utolsó kártyára!";
          }
        }, 1000);
        return;
      }
      playSound("light");
      $("overlayText").textContent = n--;
      setTimeout(tick, 1000);
    }, 1500);
  }

  function updateScore() {
    const used = game.correct.length + game.passed.length;
    $("score").textContent = "✔ " + used + "/" + game.correct.length;
  }

  // Akasztófa: minden szó első betűje látszik, a többi betű kb. fele alulvonás
  function maskWord(w) {
    const chars = [...w];
    const idx = [];
    chars.forEach((ch, i) => {
      if (/\p{L}/u.test(ch) && (i === 0 || chars[i - 1] === " " || chars[i - 1] === "-" || chars[i - 1] === ".")) return;
      if (/\p{L}/u.test(ch)) idx.push(i);
    });
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const hide = new Set(idx.slice(0, Math.max(1, Math.round(idx.length * 0.5))));
    return chars.map((ch, i) => (hide.has(i) ? "_" : ch)).join("\u00A0").split("\u00A0 \u00A0").join("  ");
  }

  function nextWord() {
    if (!game.deck.length) { finish(true); return; }
    game.word = game.deck.pop();
    markUsed(game.cat, game.word);
    const word = $("word");
    word.textContent = game.mode === "hangman" ? maskWord(game.word) : game.word;
    const portrait = CARD_PORTRAITS.get(game.cat.name)?.get(game.word);
    if (portrait) {
      const img = document.createElement("img");
      img.className = "word-portrait";
      img.alt = "";
      img.onerror = () => {
        console.warn("Nem sikerült betölteni a játékos portréját:", img.src);
        img.remove();
      };
      img.src = `src/portraits/${portrait}.jpg`;
      word.prepend(img);
    }
    updateScore();
  }

  function clearMark() {
    $("mark").textContent = "";
    $("layerOk").classList.remove("show");
    $("layerPass").classList.remove("show");
  }

  // ---------- Hangok (Web Audio) ----------
  let audioCtx = null;
  function initAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) { audioCtx = null; }
  }
  function tone(freq, t0, dur, type, vol, freqEnd, vibrato) {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    if (vibrato) {
      const lfo = audioCtx.createOscillator();
      const lg = audioCtx.createGain();
      lfo.frequency.value = 9; lg.gain.value = vibrato;
      lfo.connect(lg); lg.connect(o.frequency);
      lfo.start(t0); lfo.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // Rövid, kellemes pittyenés
  function yes() {
    const t = audioCtx.currentTime + 0.01;
    tone(1047, t, 0.1, "sine", 0.25);
    tone(1568, t + 0.08, 0.16, "sine", 0.22);
  }
  // Rövid, "puki" hang: mélyről induló, remegő, lecsúszó fűrészhang
  function fart(t0) {
    const dur = 0.22;
    const o = audioCtx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(260, t0);
    o.frequency.exponentialRampToValueAtTime(90, t0 + dur);
    const lfo = audioCtx.createOscillator();
    const lg = audioCtx.createGain();
    lfo.type = "square"; lfo.frequency.value = 70; lg.gain.value = 70;
    lfo.connect(lg); lg.connect(o.frequency);
    const lp = audioCtx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1400; lp.Q.value = 3;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.7, t0 + 0.01);
    g.gain.setValueAtTime(0.7, t0 + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
    o.start(t0); lfo.start(t0);
    o.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
  }
  // Whoosh: zajból készült, felfelé majd lefelé söprő suhogás
  function whoosh(t0) {
    const dur = 0.45;
    const len = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = "bandpass"; bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(300, t0);
    bp.frequency.exponentialRampToValueAtTime(3000, t0 + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(500, t0 + dur);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.9, t0 + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }
  function playSound(kind) {
    if (!soundOn) return;
    initAudio();
    if (!audioCtx) return;
    const t = audioCtx.currentTime + 0.01;
    if (kind === "light") {
      // rajtlámpa: rövid pittyenés
      tone(660, t, 0.25, "square", 0.12);
    } else if (kind === "go") {
      // lámpák kialszanak: hosszabb, magasabb pittyenés
      tone(1320, t, 0.8, "square", 0.14);
    } else if (kind === "ok") {
      yes();
    } else if (kind === "pass") {
      if (passSnd === "whoosh") whoosh(t); else fart(t);
    } else if (kind === "end") {
      // csengettyűszerű emelkedő akkord
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.13, 0.7, "triangle", 0.22));
    }
  }

  function showMark(ok) {
    playSound(ok ? "ok" : "pass");
    const m = $("mark");
    $(ok ? "layerOk" : "layerPass").classList.add("show");
    m.textContent = ok ? "✔" : "✖";
    m.className = ok ? "good" : "bad";
    if (vibOn && navigator.vibrate) navigator.vibrate(ok ? 80 : [40, 40, 40]);
  }

  function answer(ok) {
    if (!game || game.phase !== "play") return;
    const g = game;
    lastAction = Date.now();
    (ok ? g.correct : g.passed).push(g.word);
    g.phase = "feedback";
    updateScore();
    showMark(ok);
    setTimeout(() => {
      if (game !== g || g.phase !== "feedback") return;
      clearMark();
      if (g.timeUp) { finish(); return; }
      g.phase = "play";
      lastAction = Date.now();
      nextWord();
    }, 500);
  }

  function finish(exhausted) {
    const g = game;
    if (!g) return;
    clearInterval(g.timer);
    g.phase = "done";
    clearMark();
    window.removeEventListener("devicemotion", onMotion);
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    const used = g.correct.length + g.passed.length;
    const result = used + "/" + g.correct.length;
    $("finalScore").textContent = exhausted === true ? "Elfogytak a szavak, a játék véget ért!" : "Vége!";
    let history = [];
    try {
      const savedHistory = JSON.parse(localStorage.getItem("headsup.results.v1"));
      if (Array.isArray(savedHistory)) {
        history = savedHistory.filter((entry) => typeof entry === "string" && /^\d+\/\d+$/.test(entry));
      }
    } catch (e) {
      console.warn("Nem sikerült beolvasni a korábbi játékok eredményeit.", e);
    }
    history = [result, ...history].slice(0, 4);
    try {
      localStorage.setItem("headsup.results.v1", JSON.stringify(history));
    } catch (e) {
      console.warn("Nem sikerült elmenteni a játékok eredményeit.", e);
    }
    $("gameHistory").querySelectorAll("tbody td").forEach((cell, index) => {
      cell.textContent = history[index] || "—";
    });
    $("stats").textContent = "Kategória: " + g.cat.name + "\nHasznált kártyák: " + used + " · Találat: " + g.correct.length + " · Passz: " + g.passed.length;
    const fill = (id, arr) => {
      const ul = $(id); ul.innerHTML = "";
      arr.forEach((w) => { const li = document.createElement("li"); li.textContent = w; ul.appendChild(li); });
    };
    fill("correctList", g.correct);
    fill("passList", g.passed);
    show("result");
  }

  function quit() {
    if (game) { clearInterval(game.timer); game.phase = "done"; }
    game = null;
    clearMark();
    window.removeEventListener("devicemotion", onMotion);
    $("overlay").classList.remove("show");
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    renderHome();
    show("home");
  }

  // ---------- Editor ----------
  function renderEditor() {
    if (editIdx >= categories.length) editIdx = categories.length - 1;
    const sel = $("catSelect");
    sel.innerHTML = "";
    categories.forEach((c, i) => {
      const o = document.createElement("option");
      o.value = i; o.textContent = c.name;
      sel.appendChild(o);
    });
    const has = editIdx >= 0;
    $("catEdit").style.display = has ? "" : "none";
    if (!has) return;
    sel.value = editIdx;
    const cat = categories[editIdx];
    $("catName").value = cat.name;
    renderWords();
  }

  function renderWords() {
    const cat = categories[editIdx];
    const f = $("filter").value.trim().toLowerCase();
    $("wordCount").textContent = cat.words.length;
    const ul = $("wordList");
    ul.innerHTML = "";
    cat.words.forEach((w, i) => {
      if (f && !w.toLowerCase().includes(f)) return;
      const li = document.createElement("li");
      const inp = document.createElement("input");
      inp.type = "text"; inp.value = w;
      inp.onchange = () => {
        const v = inp.value.trim();
        if (v) cat.words[i] = v; else cat.words.splice(i, 1);
        save(); renderWords();
      };
      const del = document.createElement("button");
      del.textContent = "✖";
      del.setAttribute("aria-label", "Törlés");
      del.onclick = () => { cat.words.splice(i, 1); save(); renderWords(); };
      li.append(inp, del);
      ul.appendChild(li);
    });
  }

  function addWords() {
    const cat = categories[editIdx];
    const lines = $("newWords").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const existing = new Set(cat.words.map((w) => w.toLowerCase()));
    lines.forEach((l) => { if (!existing.has(l.toLowerCase())) { cat.words.push(l); existing.add(l.toLowerCase()); } });
    $("newWords").value = "";
    save(); renderWords();
  }

  // ---------- Events ----------
  $("tiltBtn").onclick = async () => {
    if (tiltOn) { tiltOn = false; playSound("pass"); renderHome(); return; }
    if (!hasMotion) {
      alert("A böngésző nem engedi a giroszkópot (HTTPS kapcsolat kell), gombokkal játszhatsz.");
      return;
    }
    if (!tiltGranted) tiltGranted = await requestMotionPermission();
    if (!tiltGranted) { alert("A mozgásérzékelő engedélyezése elutasítva."); return; }
    tiltOn = true;
    playSound("ok");
    renderHome();
  };
  $("vibBtn").onclick = () => { vibOn = !vibOn; playSound(vibOn ? "ok" : "pass"); renderHome(); };
  $("passSndBtn").onclick = () => {
    passSnd = passSnd === "whoosh" ? "puki" : "whoosh";
    initAudio();
    playSound("pass");
    renderHome();
  };
  $("soundBtn").onclick = () => {
    initAudio();
    if (soundOn) playSound("pass");
    soundOn = !soundOn;
    if (soundOn) playSound("ok");
    renderHome();
  };
  $("fsBtn").hidden = !fsSupported;
  $("fsBtn").onclick = toggleFullscreen;
  const syncFs = () => { $("fsBtn").textContent = fsElement() ? "✕" : "⛶"; };
  document.addEventListener("fullscreenchange", syncFs);
  document.addEventListener("webkitfullscreenchange", syncFs);
  syncFs();
  // Oldalra döntéskor megpróbál teljes képernyőre váltani (a böngészők gyakran csak felhasználói érintésre engedik)
  // Forgatás/átméretezés után a nézet tetejére ugrik, hogy a játékképernyő ne csússzon el
  const resetScroll = () => { if (game) { window.scrollTo(0, 0); setTimeout(() => window.scrollTo(0, 0), 300); } };
  window.addEventListener("resize", resetScroll);
  window.addEventListener("orientationchange", resetScroll);
  window.addEventListener("orientationchange", () => {
    if (isMobile && Math.abs(window.orientation || 0) === 90) enterFullscreen();
  });
  $("startBtn").onclick = start;
  $("editBtn").onclick = () => { editIdx = selectedCat; $("filter").value = ""; renderEditor(); show("editor"); };
  $("okBtn").onclick = () => answer(true);
  $("passBtn").onclick = () => answer(false);
  $("quitBtn").onclick = quit;
  const gameEl = $("game");
  const clearHover = () => { $("layerOk").classList.remove("hover"); $("layerPass").classList.remove("hover"); };
  gameEl.addEventListener("pointermove", (e) => {
    clearHover();
    if (e.pointerType !== "mouse" || !game || game.phase !== "play" || e.target.closest("button")) { gameEl.style.cursor = ""; return; }
    gameEl.style.cursor = "pointer";
    $(e.clientX >= window.innerWidth / 2 ? "layerOk" : "layerPass").classList.add("hover");
  });
  gameEl.addEventListener("pointerleave", clearHover);
  $("game").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    answer(e.clientX >= window.innerWidth / 2);
  });
  $("endBtn").onclick = () => {
    playSound("end");
    finish();
  };
  $("againBtn").onclick = start;
  $("homeBtn").onclick = () => { game = null; renderHome(); show("home"); };
  $("backBtn").onclick = () => { renderHome(); show("home"); };
  $("catSelect").onchange = (e) => { editIdx = +e.target.value; $("filter").value = ""; renderEditor(); };
  $("catName").onchange = (e) => {
    const v = e.target.value.trim();
    if (v) { categories[editIdx].name = v; resort(); save(); }
    renderEditor();
  };
  $("newCatBtn").onclick = () => {
    const name = prompt("Az új kategória neve:");
    if (!name || !name.trim()) return;
    categories.push({ name: name.trim(), words: [] });
    editIdx = categories.length - 1;
    resort();
    editIdx = categories.findIndex((c) => c.name === name.trim());
    save(); renderEditor();
  };
  $("delCatBtn").onclick = () => {
    if (categories.length <= 1) { alert("Legalább egy kategóriának maradnia kell."); return; }
    if (!confirm("Biztosan törlöd a(z) \"" + categories[editIdx].name + "\" kategóriát?")) return;
    categories.splice(editIdx, 1);
    editIdx = 0; selectedCat = 0;
    save(); renderEditor();
  };
  $("addWordsBtn").onclick = addWords;
  $("filter").oninput = renderWords;
  $("categorySearch").oninput = renderHome;
  $("resetBtn").onclick = () => {
    if (!confirm("Minden módosítás elvész, visszaáll az alap kategóriákra. Biztos?")) return;
    categories = clone(window.DEFAULT_CATEGORIES);
    sortCats(categories);
    editIdx = 0; selectedCat = 0;
    save(); renderEditor();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") answer(true);
    else if (e.key === "ArrowLeft") answer(false);
  });

  // ---------- Témák ----------
  const THEMES = { indigo: ["Indigó", "#4f46e5"], orange: ["Narancs", "#f97316"], green: ["Zöld", "#10b981"], pink: ["Rózsaszín", "#ec4899"], darkblue: ["Sötétkék", "#2563eb"], darkgrey: ["Sötétszürke", "#6b7280"] };
  function applyTheme(name) {
    if (!THEMES[name]) name = "darkblue";
    document.documentElement.dataset.theme = name;
    document.querySelector('meta[name="theme-color"]').setAttribute("content", THEMES[name][1]);
    document.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("sel", b.dataset.theme === name));
    try { localStorage.setItem("headsup.theme", name); } catch (e) {}
  }
  Object.keys(THEMES).forEach((k) => {
    const b = document.createElement("button");
    b.className = "swatch";
    b.dataset.theme = k;
    b.title = THEMES[k][0];
    b.setAttribute("aria-label", "Színtéma: " + THEMES[k][0]);
    b.onclick = () => applyTheme(k);
    $("themes").appendChild(b);
  });
  applyTheme(localStorage.getItem("headsup.theme") || "darkblue");

  renderHome();
})();
