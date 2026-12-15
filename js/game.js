// 東京出差線：站名、XP、職級、集章冊、練習音效（規則見 design/STYLE.md）
import { Store } from './store.js';
import { getToday, addDays, escapeHTML } from './utils.js';
import { curriculum } from '../data/curriculum.js';

const XP_KEY = 'jt_xp';
const SOUND_KEY = 'jt_sound';

export const STATIONS = [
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
    return { ...s, topic: c.theme_zh || '', topicJp: c.theme_jp || '', description: c.description || '' };
});

export function getStation(week) {
    return STATIONS[Math.min(Math.max(week, 1), STATIONS.length) - 1];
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
        if (typeof score === 'number' && score >= 70) events[`pass:${w}`] = XP.pass;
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
    { id: 'terminal', no: 10, name: '東京赴任', desc: '通過全部 12 站週測', icon: 'flag', shape: 'circle',
      test: s => STATIONS.every(st => passedWeek(s.p, st.week)) },
];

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
