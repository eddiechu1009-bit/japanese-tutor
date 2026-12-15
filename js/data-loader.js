import { week01 } from '../data/vocabulary/week01.js';
import { week02 } from '../data/vocabulary/week02.js';
import { week03 } from '../data/vocabulary/week03.js';
import { week04 } from '../data/vocabulary/week04.js';
import { week05 } from '../data/vocabulary/week05.js';
import { week06 } from '../data/vocabulary/week06.js';
import { week07 } from '../data/vocabulary/week07.js';
import { week08 } from '../data/vocabulary/week08.js';
import { week09 } from '../data/vocabulary/week09.js';
import { week10 } from '../data/vocabulary/week10.js';
import { week11 } from '../data/vocabulary/week11.js';
import { week12 } from '../data/vocabulary/week12.js';
import { keigoBasics } from '../data/grammar/keigo-basics.js';
import { n3Track } from '../data/tracks/n3.js';
import { n2Track } from '../data/tracks/n2.js';
import { n1Track } from '../data/tracks/n1.js';

const trackData = [n3Track, n2Track, n1Track];

const vocabularyData = [week01, week02, week03, week04, week05, week06, week07, week08, week09, week10, week11, week12];

const TEXT_FIELDS = ['id', 'word', 'reading', 'meaning_zh', 'example', 'example_zh', 'level'];

// AI 教室「加入複習」存的卡：只留文字欄位，ID 重複的保留第一筆
function loadCustomCards() {
    try {
        const raw = localStorage.getItem('jt_custom_cards');
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const seen = new Set();
        const out = [];
        for (const c of parsed) {
            if (!c || typeof c !== 'object' || typeof c.id !== 'string' || seen.has(c.id)) continue;
            seen.add(c.id);
            const card = { tags: ['custom'], custom: true };
            for (const f of TEXT_FIELDS) if (c[f] != null) card[f] = String(c[f]);
            out.push(card);
        }
        return out;
    } catch (e) {
        console.warn('[data-loader] Failed to parse jt_custom_cards:', e);
        return [];
    }
}

let builtinCache = null;
function getBuiltinCards() {
    if (builtinCache) return builtinCache;
    const cards = [];
    vocabularyData.forEach((week, i) => {
        week.words.forEach(w => cards.push({ ...w, week: i + 1, level: w.level || null, track: 'N4' }));
    });
    keigoBasics.forEach(g => {
        cards.push({
            id: g.id,
            word: g.pattern,
            reading: '',                 // 文法句型沒有單一讀音，不要把中文塞進讀音欄
            meaning_zh: `${g.meaning_zh}｜${g.explanation_zh}`,
            example: g.examples[0].jp,
            example_zh: g.examples[0].zh,
            tags: ['grammar'],
            track: 'N4',
            level: g.level || null,
            week: g.week || null,
        });
    });
    // N3／N2／N1 路線：每條 12 週
    trackData.forEach(t => {
        (t?.weeks || []).forEach(wk => {
            (wk.words || []).forEach(w => cards.push({ ...w, week: wk.week, level: w.level || t.level, track: t.level }));
        });
    });
    builtinCache = cards;
    return cards;
}

export function getAllCards() {
    return [...getBuiltinCards(), ...loadCustomCards()];
}

export function getAllCardIds() {
    return getAllCards().map(c => c.id);
}

export function getCardById(id) {
    return getAllCards().find(c => c.id === id) || null;
}
