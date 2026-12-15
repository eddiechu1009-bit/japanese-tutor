import { Store } from './store.js';
import { getToday, addDays } from './utils.js';

const MIN_EASE = 1.3;
const INITIAL_EASE = 2.5;

export function createNewCard() {
    return {
        ease: INITIAL_EASE,
        interval: 0,
        reps: 0,
        due: getToday(),
        lastReview: null,
        history: [],
    };
}

// 只算排程、不寫入：預覽按鈕上的時間與實際儲存共用同一套規則
function schedule(card, quality) {
    const next = { ...card, history: [...(card.history || []).slice(-9), quality] };
    if (quality < 3) {
        // 重來／困難：今天這一輪結束前再練一次，明天再出現
        next.reps = 0;
        next.interval = 1;
    } else {
        next.reps = (card.reps || 0) + 1;
        if (next.reps === 1) next.interval = quality === 4 ? 3 : 1;
        else if (next.reps === 2) next.interval = quality === 4 ? 6 : 3;
        else next.interval = Math.max(card.interval + 1, Math.round(card.interval * card.ease * (quality === 4 ? 1.3 : 1)));
    }
    next.ease = Math.max(MIN_EASE, card.ease + (0.1 - (4 - quality) * (0.08 + (4 - quality) * 0.02)));
    return next;
}

export function reviewCard(cardId, quality) {
    const existing = Store.getCardSRS(cardId);
    const card = schedule(existing || createNewCard(), quality);
    const today = getToday();
    card.lastReview = today;
    card.due = addDays(today, card.interval);
    Store.setCardSRS(cardId, card);
    return { card, wasNew: !existing || !existing.lastReview };
}

export function getDueCards(allCardIds, allCards) {
    const today = getToday();
    const srs = Store.getSRS();          // 一次讀取，不要每張卡都 parse 一次
    const due = [];
    const newCards = [];

    for (const id of allCardIds) {
        const card = srs[id];
        if (!card || !card.lastReview) {
            newCards.push(id);
        } else if (card.due <= today) {
            due.push(id);
        }
    }

    // 新卡依課程順序（第 1 週先），同週內 N5 → N4 → N3 交錯
    if (allCards && newCards.length > 0) {
        const cardMap = new Map(allCards.map(c => [c.id, c]));
        const levelRank = { N5: 0, N4: 1, N3: 2, N2: 3, N1: 4 };
        newCards.sort((a, b) => {
            const ca = cardMap.get(a) || {}, cb = cardMap.get(b) || {};
            const wa = ca.custom ? -1 : (ca.week || 99), wb = cb.custom ? -1 : (cb.week || 99);
            if (wa !== wb) return wa - wb;
            return (levelRank[ca.level] ?? 1) - (levelRank[cb.level] ?? 1);
        });
    }

    return { due, newCards };
}

export function getCardStatus(cardId, srs) {
    const card = srs ? srs[cardId] : Store.getCardSRS(cardId);
    if (!card || !card.lastReview) return 'new';
    if (card.interval >= 21) return 'mature';
    return 'learning';
}

export function getNextInterval(cardId, quality) {
    if (quality < 3) return '本輪再練';
    const card = Store.getCardSRS(cardId) || createNewCard();
    const interval = schedule(card, quality).interval;
    if (interval === 1) return '1天';
    if (interval < 7) return `${interval}天`;
    if (interval < 30) return `${Math.round(interval / 7)}週`;
    return `${Math.round(interval / 30)}月`;
}
