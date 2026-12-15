// 東京出差線：站名、XP、職級、集章冊、練習音效（規則見 design/STYLE.md）
import { Store } from './store.js';
import { getToday, addDays, escapeHTML } from './utils.js';
import { curriculum } from '../data/curriculum.js';

const XP_KEY = 'jt_xp';
const SOUND_KEY = 'jt_sound';

const N4_STATIONS = [
    { week: 1, name: '台北松山', roman: 'SONGSHAN', art: 'station', scene: '用「〜と申します」向第一次見面的同事介紹姓名與所屬部門。' },
    { week: 2, name: '羽田機場', roman: 'HANEDA', art: 'bridge', scene: '在抵達時問候接待同事，練習道謝與道歉。' },
    { week: 3, name: '東京站', roman: 'TŌKYŌ', art: 'station', scene: '接聽客戶來電，確認對方想找誰，再轉接或留下口信。' },
    { week: 4, name: '日本橋站', roman: 'NIHONBASHI', art: 'bridge', scene: '寫一封確認會面時間的郵件，交代主旨與回覆期限。' },
    { week: 5, name: '大手町站', roman: 'ŌTEMACHI', art: 'station', scene: '在晨會上提出一個議題，回應同事並整理結論。' },
    { week: 6, name: '神田站', roman: 'KANDA', art: 'bridge', scene: '用敬語請同事協助，並委婉說明無法配合的時程。' },
    { week: 7, name: '秋葉原站', roman: 'AKIHABARA', art: 'station', scene: '向主管說明進度，約定下一次聯絡的時間。' },
    { week: 8, name: '御茶之水站', roman: 'OCHANOMIZU', art: 'bridge', scene: '用日語介紹一張圖表，從數字帶到提案。' },
    { week: 9, name: '有樂町站', roman: 'YŪRAKUCHŌ', art: 'station', scene: '和客戶協商交期，提出雙方能配合的條件。' },
    { week: 10, name: '新橋站', roman: 'SHIMBASHI', art: 'bridge', scene: '向客戶道歉，釐清問題並提出補救方法。' },
    { week: 11, name: '銀座站', roman: 'GINZA', art: 'station', scene: '接待來訪客戶，從席間寒暄練到散會送客。' },
    { week: 12, name: '品川站', roman: 'SHINAGAWA', art: 'bridge', scene: '串起電話、會議與談判，完成本次赴任的綜合週測。' },
].map(s => {
    const c = curriculum.find(w => w.week === s.week) || {};
    return { ...s, topic: c.theme_zh || '', description: c.description || '' };
});

// [站名, 羅馬拼音, 中文主題, 工作情境]
const line = rows => rows.map(([name, roman, topic, scene], i) => ({
    week: i + 1, name, roman, topic, scene, description: scene, art: i % 2 ? 'bridge' : 'station',
}));

export const TRACKS = {
    N4: { id: 'N4', name: '東京出差線', range: 'N4 → N3', intro: '從台北報到，到東京獨立接案。', stations: N4_STATIONS },
    N3: { id: 'N3', name: '大阪支社線', range: 'N3', intro: '駐在第一年，獨立處理日常業務。', stations: line([
        ['新大阪站', 'SHIN-ŌSAKA', '業務報告與數字', '用數字向課長報告本月業績與差異原因。'],
        ['梅田站', 'UMEDA', '接待與帶路', '在大廳迎接來訪客戶，帶路到會議室並安排茶水。'],
        ['淀屋橋站', 'YODOYABASHI', '電話留言與確認', '替出差中的同事接電話，複誦要點並留下正確口信。'],
        ['本町站', 'HOMMACHI', '郵件往返與附件', '回覆客戶詢問，附上修改後的資料並請對方確認。'],
        ['心齋橋站', 'SHINSAIBASHI', '主持會議', '開場說明議程，控制時間並在最後整理決議事項。'],
        ['難波站', 'NAMBA', '調整行程', '和三方協調會議日期，提出替代時段。'],
        ['天王寺站', 'TENNŌJI', '報價與下單', '依客戶需求提出報價，確認數量與付款條件。'],
        ['京橋站', 'KYŌBASHI', '出貨與交期', '通知出貨延遲，說明新交期與因應方式。'],
        ['大阪城公園站', 'ŌSAKAJŌ-KŌEN', '問題回報與對策', '報告系統故障的影響範圍，提出暫時與長期對策。'],
        ['中之島站', 'NAKANOSHIMA', '委婉表達', '用緩衝語拒絕追加需求，同時保住合作關係。'],
        ['弁天町站', 'BENTENCHŌ', '職場閒聊與人際', '午餐和下班後的閒聊，聊興趣也聊公司近況。'],
        ['關西機場', 'KANSAI AIRPORT', '總複習', '綜合大阪一年的業務情境，完成駐在總複習。'],
    ]) },
    N2: { id: 'N2', name: '京都本社線', range: 'N2', intro: '升任主管，對內帶人、對外談判。', stations: line([
        ['京都站', 'KYŌTO', '簡報與說服', '向客戶簡報新方案，用數據說服對方採用。'],
        ['烏丸站', 'KARASUMA', '談判與讓步', '在價格談判中守住底線，用條件交換讓步。'],
        ['四條站', 'SHIJŌ', '契約條款', '逐條確認契約的責任範圍、期限與解約條件。'],
        ['河原町站', 'KAWARAMACHI', '客訴進階處理', '處理重大客訴，說明原因、補償與預防措施。'],
        ['祇園四條站', 'GION-SHIJŌ', '指導部屬與回饋', '和部屬一對一面談，肯定優點並具體指出待改進處。'],
        ['三條站', 'SANJŌ', '跨部門協調', '協調業務、製造、品保三個部門的優先順序。'],
        ['出町柳站', 'DEMACHIYANAGI', '企劃書', '撰寫新事業企劃書，交代背景、目標與時程。'],
        ['二條站', 'NIJŌ', '預算與成本', '說明預算超支原因，提出削減成本的方案。'],
        ['嵯峨嵐山站', 'SAGA-ARASHIYAMA', '風險與法遵', '評估新專案的風險，確認是否符合法規與公司規定。'],
        ['伏見稻荷站', 'FUSHIMI-INARI', '產業新聞', '讀懂產業新聞，在會議上說明對公司的影響。'],
        ['宇治站', 'UJI', '正式場合致詞', '在新年會與歡送會上致詞，掌握正式場合的說法。'],
        ['山科站', 'YAMASHINA', '總複習', '綜合主管一年的情境，完成本社總複習。'],
    ]) },
    N1: { id: 'N1', name: '本社役員線', range: 'N1', intro: '進入經營層，面對正式書面與公開場合。', stations: line([
        ['霞關站', 'KASUMIGASEKI', '經營策略', '在經營會議上說明中期經營計畫的方向。'],
        ['永田町站', 'NAGATACHŌ', '財報與投資人關係', '在法說會上解讀財報，回答投資人提問。'],
        ['虎之門站', 'TORANOMON', '合作與併購', '評估併購對象，說明綜效與整合風險。'],
        ['赤坂站', 'AKASAKA', '法務與契約談判', '和對方律師逐條談判契約的關鍵條款。'],
        ['六本木站', 'ROPPONGI', '危機處理與道歉記者會', '在記者會上說明事件經過、致歉並提出改善措施。'],
        ['表參道站', 'OMOTESANDŌ', '人事與組織改革', '向全體員工說明組織改革的目的與人事安排。'],
        ['澀谷站', 'SHIBUYA', '高階談判', '在僵局中提出折衷方案，引導雙方達成共識。'],
        ['新宿站', 'SHINJUKU', '正式公文與書面語', '撰寫對外公告與正式公文，掌握書面語用法。'],
        ['池袋站', 'IKEBUKURO', '評論文章閱讀', '讀懂經濟評論的論點與立場。'],
        ['上野站', 'UENO', '慣用句與四字熟語', '在致詞與文章中正確使用慣用句和四字熟語。'],
        ['淺草站', 'ASAKUSA', '演講與致詞', '在週年慶典上發表演講，兼顧感謝與願景。'],
        ['豐洲站', 'TOYOSU', '總複習', '綜合經營層的情境，完成本社役員總複習。'],
    ]) },
};
export const TRACK_IDS = ['N4', 'N3', 'N2', 'N1'];

// 舊程式與資料都把東京出差線當成預設，週測成績鍵沿用純數字週次
export const STATIONS = N4_STATIONS;
export function testKey(track, week) { return track === 'N4' || !track ? String(week) : `${track}-${week}`; }
export function getTrack(user = Store.getUser()) { return TRACKS[user.track] ? user.track : 'N4'; }
export function getTrackWeek(track, user = Store.getUser()) {
    if (track === 'N4') return user.currentWeek || 1;
    return (user.trackWeeks && user.trackWeeks[track]) || 1;
}
export function setTrackWeek(track, week) {
    const user = Store.getUser();
    if (track === 'N4') user.currentWeek = week;
    else user.trackWeeks = { ...(user.trackWeeks || {}), [track]: week };
    Store.setUser(user);
}
export function setTrack(track) {
    if (!TRACKS[track]) return;
    const user = Store.getUser();
    user.track = track;
    Store.setUser(user);
}
// 第一次打開要先選程度；已經有學習紀錄或選過路線的舊使用者不用再選
export function needsLevelChoice(user = Store.getUser()) {
    if (user.levelChosen || user.track) return false;
    return Store.getStudyDates().size === 0;
}
export function chooseTrack(track) {
    if (!TRACKS[track]) return;
    const user = Store.getUser();
    user.track = track;
    user.levelChosen = true;
    Store.setUser(user);
}

export function getScore(progress, track, week) {
    const v = progress.weeklyTests[testKey(track, week)];
    return typeof v === 'number' ? v : null;
}

export function getStation(week, track = getTrack()) {
    const st = TRACKS[track].stations;
    return st[Math.min(Math.max(week, 1), st.length) - 1];
}

export const LEVELS = [
    { min: 0, name: '新人' },
    { min: 120, name: '擔當' },
    { min: 300, name: '主任' },
    { min: 600, name: '係長' },
    { min: 1000, name: '課長' },
    { min: 1600, name: '部長' },
];

export const XP = { card: 4, ai: 12, dialogue: 12, quiz: 10, pass: 30, jlpt: 10 };

// ---------- XP 帳本 ----------
// events 只記需要防重複的獎勵（對話場次、週測場次、首次及格、JLPT 同日同分項）；
// 單字卡用 SRS 的 lastReview 判斷「今天第一次評這張」，不必逐張記帳。
function seedFromHistory() {
    const p = Store.getProgress();
    let total = 0;
    for (const log of Object.values(p.dailyLog)) total += (log?.reviewed || 0) * XP.card;
    total += (p.aiSessions?.length || 0) * XP.ai;
    total += (p.dialoguesCompleted?.length || 0) * XP.dialogue;
    for (const score of Object.values(p.weeklyTests)) {
        if (typeof score === 'number') total += XP.quiz + (score >= 70 ? XP.pass : 0);
    }
    total += (p.jlptAttempts?.length || 0) * XP.jlpt;
    const events = {};
    for (const [w, score] of Object.entries(p.weeklyTests)) {
        if (typeof score === 'number' && score >= 70) events[`pass:${w}`] = XP.pass;   // w 已是 testKey
    }
    return { total, events, badges: {}, seeded: getToday() };
}

function loadXP() {
    try {
        const raw = localStorage.getItem(XP_KEY);
        if (raw) {
            const d = JSON.parse(raw);
            if (d && typeof d.total === 'number' && d.events && typeof d.events === 'object') {
                return { badges: {}, ...d };
            }
        }
    } catch { /* 壞資料就重建 */ }
    const seeded = seedFromHistory();
    saveXP(seeded);
    return seeded;
}

function saveXP(d) {
    try { localStorage.setItem(XP_KEY, JSON.stringify(d)); } catch { /* Store.save 已提示過 */ }
}

export function getXP() { return loadXP().total; }

export function getLevel(xp = getXP()) {
    let i = 0;
    while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i++;
    const next = LEVELS[i + 1] || null;
    return { index: i, no: i + 1, name: LEVELS[i].name, next, xp };
}

// 回傳實際發出的 XP（重複的 eventId 回 0）
export function awardXP(amount, eventId = null, reason = '') {
    const d = loadXP();
    if (eventId && d.events[eventId] !== undefined) return 0;
    const before = getLevel(d.total);
    d.total += amount;
    if (eventId) d.events[eventId] = amount;
    saveXP(d);
    const after = getLevel(d.total);
    const newBadges = checkBadges();
    const parts = [`+${amount} XP${reason ? ` · ${reason}` : ''}`];
    if (after.index > before.index) parts.push(`晉升${after.name}`);
    if (newBadges.length) parts.push(`蓋章「${newBadges.map(b => b.name).join('」「')}」`);
    toast(parts.join('　'));
    return amount;
}

export function hasEvent(eventId) {
    return loadXP().events[eventId] !== undefined;
}

// ---------- 集章冊 ----------
function maxStreak(dates) {
    const sorted = [...dates].sort();
    let best = 0, run = 0, prev = null;
    for (const d of sorted) {
        run = prev && addDays(prev, 1) === d ? run + 1 : 1;
        best = Math.max(best, run);
        prev = d;
    }
    return best;
}

const passedWeek = (p, w) => typeof p.weeklyTests[w] === 'number' && p.weeklyTests[w] >= 70;

export const BADGES = [
    { id: 'first', no: 1, name: '出發日', desc: '完成第一天學習', icon: 'ticket', shape: 'circle',
      test: s => s.dates.size > 0 },
    { id: 'voice', no: 2, name: '初次開口', desc: '完成第一場 AI 對話', icon: 'mic', shape: 'octagon',
      test: s => s.p.aiSessions.length > 0 },
    { id: 'streak', no: 3, name: '七日通勤', desc: '連續學習 7 天', icon: 'lantern', shape: 'shield',
      test: s => maxStreak(s.dates) >= 7 },
    { id: 'cards', no: 4, name: '單字索引', desc: '評過 20 張不同的卡', icon: 'cards', shape: 'circle',
      test: s => Object.values(s.srs).filter(c => c && c.lastReview).length >= 20 },
    { id: 'phone', no: 5, name: '電話值班', desc: '通過第 3 週電話週測', icon: 'phone', shape: 'octagon',
      test: s => passedWeek(s.p, 3) },
    { id: 'mail', no: 6, name: '郵件往來', desc: '通過第 4 週郵件週測', icon: 'mail', shape: 'shield',
      test: s => passedWeek(s.p, 4) },
    { id: 'meeting', no: 7, name: '會議發言', desc: '完成 3 場會議 AI 對話', icon: 'talk', shape: 'circle',
      test: s => s.p.aiSessions.filter(a => a.topic === 'meeting').length >= 3 },
    { id: 'keigo', no: 8, name: '敬語過關', desc: '通過第 6 週請求與拒絕', icon: 'case', shape: 'octagon',
      test: s => passedWeek(s.p, 6) },
    { id: 'jlpt', no: 9, name: '分項研習', desc: '同一級的語彙、文法、讀解各完成一次', icon: 'pencil', shape: 'shield',
      test: s => ['N1', 'N2', 'N3', 'N4', 'N5'].some(lv =>
          ['vocabulary', 'grammar', 'reading'].every(sec => s.p.jlptAttempts.some(a => a.level === lv && a.section === sec))) },
    { id: 'terminal', no: 10, name: '東京赴任', desc: '通過東京出差線全部 12 站', icon: 'flag', shape: 'circle',
      test: s => STATIONS.every(st => passedWeek(s.p, st.week)) },
    { id: 'line-n3', no: 11, name: '大阪駐在', desc: '通過大阪支社線（N3）全部 12 站', icon: 'train', shape: 'octagon',
      test: s => lineDone(s.p, 'N3') },
    { id: 'line-n2', no: 12, name: '京都主管', desc: '通過京都本社線（N2）全部 12 站', icon: 'id', shape: 'shield',
      test: s => lineDone(s.p, 'N2') },
    { id: 'line-n1', no: 13, name: '本社役員', desc: '通過本社役員線（N1）全部 12 站', icon: 'star', shape: 'circle',
      test: s => lineDone(s.p, 'N1') },
];

function lineDone(p, track) {
    return TRACKS[track].stations.every(st => passedWeek(p, testKey(track, st.week)));
}

// 印章一旦蓋了就留著（例如 AI 紀錄只保留最近 50 場，舊條件之後可能讀不到）
export function checkBadges() {
    const d = loadXP();
    const state = { p: Store.getProgress(), srs: Store.getSRS(), dates: Store.getStudyDates() };
    const fresh = [];
    for (const b of BADGES) {
        if (d.badges[b.id]) continue;
        let ok = false;
        try { ok = b.test(state); } catch { ok = false; }
        if (ok) { d.badges[b.id] = getToday(); fresh.push(b); }
    }
    if (fresh.length) saveXP(d);
    return fresh;
}

export function getEarnedBadges() {
    checkBadges();
    return loadXP().badges;
}

// ---------- 回饋：提示列與練習音效 ----------
let toastTimer = null;
export function toast(message) {
    try { showToast(message); } catch { /* 提示列失敗不影響記分 */ }
}

function showToast(message) {
    if (typeof document === 'undefined' || !document.body) return;
    let el = document.getElementById('jt-toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'jt-toast';
        el.className = 'jt-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

let audioCtx = null;
export function isSoundOn() {
    try { return localStorage.getItem(SOUND_KEY) === '1'; } catch { return false; }
}

export async function toggleSound() {
    const on = !isSoundOn();
    if (on) {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            audioCtx = audioCtx || new Ctx();
            await audioCtx.resume();
        } catch {
            toast('此瀏覽器無法播放練習音效');
            return;
        }
    }
    localStorage.setItem(SOUND_KEY, on ? '1' : '0');
    renderSoundButton();
    if (on) playTone(true);
}

export function renderSoundButton() {
    const btn = document.getElementById('sound-toggle');
    if (!btn) return;
    const on = isSoundOn();
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? '關閉練習音效' : '開啟練習音效';
    btn.innerHTML = icon(on ? 'soundon' : 'soundoff') + `<span class="sound-label">${on ? '音效開啟' : '音效關閉'}</span>`;
}

export function playTone(success) {
    if (!isSoundOn()) return;
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audioCtx = audioCtx || new Ctx();
        if (audioCtx.state !== 'running') audioCtx.resume();
        const tone = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        tone.type = 'sine';
        tone.frequency.value = success ? 587 : 330;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
        tone.connect(gain).connect(audioCtx.destination);
        tone.start(now);
        tone.stop(now + 0.11);
    } catch { /* 沒聲音就算了 */ }
}

export function icon(name, cls = '') {
    return `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${escapeHTML(name)}"/></svg>`;
}
