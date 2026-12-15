import { getToday, addDays } from './utils.js';

const STORE_VERSION = 2;
const KEYS = {
    user: 'jt_user',
    srs: 'jt_srs',
    progress: 'jt_progress',
    settings: 'jt_settings',
    version: 'jt_version',
};

// 備份／還原：核心資料加上 XP 帳本、AI 加入的自訂卡、偏好設定
const BACKUP_KEYS = [...Object.values(KEYS), 'jt_xp', 'jt_custom_cards', 'jt_autoplay', 'jt_sound'];

function getDefault(key) {
    const defaults = {
        [KEYS.user]: {
            startDate: getToday(),
            currentWeek: 1,
            streakDays: 0,
            lastStudyDate: null,
        },
        [KEYS.srs]: {},
        [KEYS.progress]: {
            dailyLog: {},          // { 'YYYY-MM-DD': { reviewed, correct, new } }
            studyDays: {},         // { 'YYYY-MM-DD': ['cards', 'ai', 'dialogue', ...] }
            weeklyTests: {},       // { week: bestScore }
            grammarCompleted: [],
            dialoguesCompleted: [],
            aiSessions: [],
            jlptAttempts: [],      // [{ date, level, section, score, total }]
        },
        [KEYS.settings]: {
            newCardsPerDay: 10,
            reviewLimit: 50,
            showFurigana: true,
        },
    };
    return defaults[key];
}

function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// 讀進來的資料與預設值合併：缺欄位、型別錯的欄位補預設，不讓整頁崩潰
function normalize(key, data) {
    const def = getDefault(key);
    if (!isPlainObject(data)) return def;
    if (key === KEYS.srs) return data;
    const out = { ...def, ...data };
    for (const [k, v] of Object.entries(def)) {
        if (Array.isArray(v) && !Array.isArray(out[k])) out[k] = v;
        else if (isPlainObject(v) && !isPlainObject(out[k])) out[k] = v;
        else if (typeof v === 'number' && typeof out[k] !== 'number') out[k] = v;
    }
    return out;
}

function load(key) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return getDefault(key);
        return normalize(key, JSON.parse(raw));
    } catch {
        return getDefault(key);
    }
}

let saveErrorShown = false;
function save(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (e) {
        // 無痕模式、儲存空間滿：提示一次，避免默默丟進度
        if (!saveErrorShown) {
            saveErrorShown = true;
            alert('學習進度無法儲存（瀏覽器儲存空間不足或在無痕模式）。請改用一般視窗，或到「進度」頁匯出備份。');
        }
        return false;
    }
}

export const Store = {
    getUser() { return load(KEYS.user); },
    setUser(data) { return save(KEYS.user, data); },

    getSRS() { return load(KEYS.srs); },
    setSRS(data) { return save(KEYS.srs, data); },

    getCardSRS(cardId) {
        const srs = this.getSRS();
        return srs[cardId] || null;
    },

    setCardSRS(cardId, cardData) {
        const srs = this.getSRS();
        srs[cardId] = cardData;
        return save(KEYS.srs, srs);
    },

    getProgress() { return load(KEYS.progress); },
    setProgress(data) { return save(KEYS.progress, data); },

    getSettings() { return load(KEYS.settings); },
    setSettings(data) { return save(KEYS.settings, data); },

    getDailyLog(date = getToday()) {
        const log = this.getProgress().dailyLog[date];
        return { reviewed: 0, correct: 0, new: 0, ...(log || {}) };
    },

    logDailyStudy(date, reviewed, correct, newCards) {
        const progress = this.getProgress();
        if (!progress.dailyLog[date]) {
            progress.dailyLog[date] = { reviewed: 0, correct: 0, new: 0 };
        }
        progress.dailyLog[date].reviewed += reviewed;
        progress.dailyLog[date].correct += correct;
        progress.dailyLog[date].new += newCards;
        save(KEYS.progress, progress);
    },

    // 任何一種練習（卡片、AI 對話、情境、週測、JLPT）都算當天有學
    markStudyDay(activity, date = getToday()) {
        const progress = this.getProgress();
        const list = progress.studyDays[date] || [];
        if (!list.includes(activity)) list.push(activity);
        progress.studyDays[date] = list;
        save(KEYS.progress, progress);
        this.updateStreak(date);
    },

    getStudyDates() {
        const progress = this.getProgress();
        const dates = new Set(Object.keys(progress.studyDays));
        for (const [d, log] of Object.entries(progress.dailyLog)) {
            if (log && log.reviewed > 0) dates.add(d);
        }
        return dates;
    },

    updateStreak(date) {
        const user = this.getUser();
        if (user.lastStudyDate === date) return;
        if (user.lastStudyDate === addDays(date, -1)) {
            user.streakDays += 1;
        } else {
            user.streakDays = 1;
        }
        user.lastStudyDate = date;
        save(KEYS.user, user);
    },

    // 顯示用：昨天和今天都沒學，連續天數歸零
    getCurrentStreak() {
        const user = this.getUser();
        const today = getToday();
        if (user.lastStudyDate === today || user.lastStudyDate === addDays(today, -1)) {
            return user.streakDays;
        }
        return 0;
    },

    completeDialogue(scenarioId) {
        const progress = this.getProgress();
        if (!progress.dialoguesCompleted.includes(scenarioId)) {
            progress.dialoguesCompleted.push(scenarioId);
            save(KEYS.progress, progress);
        }
        this.markStudyDay('dialogue');
    },

    logAISession(date, topic, corrections) {
        const progress = this.getProgress();
        progress.aiSessions.push({ date, topic, corrections, timestamp: Date.now() });
        if (progress.aiSessions.length > 50) progress.aiSessions = progress.aiSessions.slice(-50);
        save(KEYS.progress, progress);
        this.markStudyDay('ai', date);
    },

    // 週測只保留該週最佳成績；回傳是否通過（>= 70）
    saveWeeklyTest(week, score) {
        const progress = this.getProgress();
        const prev = progress.weeklyTests[week];
        progress.weeklyTests[week] = typeof prev === 'number' ? Math.max(prev, score) : score;
        save(KEYS.progress, progress);
        this.markStudyDay('quiz');
    },

    logJLPTAttempt(level, section, score, total) {
        const progress = this.getProgress();
        progress.jlptAttempts.push({ date: getToday(), level, section, score, total });
        if (progress.jlptAttempts.length > 200) progress.jlptAttempts = progress.jlptAttempts.slice(-200);
        save(KEYS.progress, progress);
        this.markStudyDay('jlpt');
    },

    exportAll() {
        const out = {};
        for (const k of BACKUP_KEYS) out[k] = localStorage.getItem(k);
        return JSON.stringify({ app: 'japanese-tutor', exportedAt: new Date().toISOString(), data: out });
    },

    importAll(json) {
        const parsed = JSON.parse(json);
        if (!parsed || parsed.app !== 'japanese-tutor' || !isPlainObject(parsed.data)) {
            throw new Error('不是這個 app 匯出的備份檔');
        }
        for (const k of BACKUP_KEYS) {
            const v = parsed.data[k];
            if (typeof v === 'string') localStorage.setItem(k, v);
        }
    },

    init() {
        const ver = parseInt(localStorage.getItem(KEYS.version) || '0', 10);
        if (ver < 2) {
            // v1 → v2：開卡時預先建檔、還沒作答的卡（lastReview 為 null）改回「未學」，
            // 避免被當成到期卡，也讓每日新卡額度只算真正作答的卡
            const srs = this.getSRS();
            let changed = false;
            for (const [id, card] of Object.entries(srs)) {
                if (card && card.lastReview == null && (!card.history || card.history.length === 0)) {
                    delete srs[id];
                    changed = true;
                }
            }
            if (changed) save(KEYS.srs, srs);
        }
        if (ver < STORE_VERSION) {
            localStorage.setItem(KEYS.version, STORE_VERSION.toString());
        }
    },

    reset() {
        BACKUP_KEYS.forEach(k => localStorage.removeItem(k));
    }
};

Store.init();
