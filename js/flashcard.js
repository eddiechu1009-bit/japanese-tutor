import { Store } from './store.js';
import { getDueCards, reviewCard, getNextInterval } from './srs.js';
import { getToday, shuffle, escapeHTML } from './utils.js';
import { getAllCards, getAllCardIds } from './data-loader.js';
import { speak, speakSlow, isSpeechSupported, hasJapaneseVoice } from './speech.js';
import { awardXP, playTone, XP, getTrack } from './game.js';

let sessionCards = [];
let currentIndex = 0;
let isFlipped = false;
let sessionStats = { reviewed: 0, correct: 0, newLearned: 0 };
let sessionDate = null;
let requeued = new Set();   // 本輪按過「重來／困難」的卡，只再排一次
let cardMap = new Map();

// 今天還能學幾張新卡、複習幾張：以「今天實際作答」扣掉，開卡沒作答不算
export function getTodayRemaining() {
    const settings = Store.getSettings();
    const log = Store.getDailyLog();
    const allCards = getAllCards();
    const track = getTrack();
    const trackOf = new Map(allCards.map(c => [c.id, c.custom ? 'custom' : (c.track || 'N4')]));
    const res = getDueCards(allCards.map(c => c.id), allCards);
    const due = res.due;
    // 新卡只從目前路線（和 AI 教室加入的自訂卡）出；已學過的卡不論路線都照排程複習
    const newCards = res.newCards.filter(id => { const t = trackOf.get(id); return t === track || t === 'custom'; });
    const newLeft = Math.max(0, settings.newCardsPerDay - log.new);
    const reviewLeft = Math.max(0, settings.reviewLimit - (log.reviewed - log.new));
    return {
        due, newCards,
        newToday: Math.min(newLeft, newCards.length),
        reviewToday: Math.min(reviewLeft, due.length),
    };
}

function buildSession() {
    const allCards = getAllCards();
    cardMap = new Map(allCards.map(c => [c.id, c]));
    const { due, newCards, newToday, reviewToday } = getTodayRemaining();

    const reviewCards = shuffle(due).slice(0, reviewToday);
    const newToStudy = newCards.slice(0, newToday);

    sessionCards = [...reviewCards, ...newToStudy];
    currentIndex = 0;
    isFlipped = false;
    requeued = new Set();
    sessionDate = getToday();
    sessionStats = { reviewed: 0, correct: 0, newLearned: 0 };
}

function getCardData(cardId) {
    return cardMap.get(cardId) || getAllCards().find(c => c.id === cardId);
}

function furigana(word, reading) {
    const w = escapeHTML(word);
    if (!word || !reading) return w;
    if (word === reading) return `<span class="jp">${w}</span>`;
    const hasKanji = /[一-龯㐀-䶿々]/.test(word);
    if (!hasKanji) return `<span class="jp">${w}</span>`;
    return `<ruby class="jp">${w}<rt>${escapeHTML(reading)}</rt></ruby>`;
}

function renderCard() {
    if (currentIndex >= sessionCards.length) {
        return renderComplete();
    }

    const cardId = sessionCards[currentIndex];
    const card = getCardData(cardId);
    if (!card) {
        currentIndex++;
        return renderCard();
    }

    const total = sessionCards.length;
    const progress = Math.round((currentIndex / total) * 100);
    const hasTTS = isSpeechSupported();
    const jaVoice = hasJapaneseVoice();
    const auto = isAutoplay();

    return `
    <div class="view">
        <div class="flashcard-container">
            <div class="flashcard-progress">
                <span class="flashcard-progress__text">${currentIndex + 1} / ${total}</span>
                <div class="progress-bar flashcard-progress__bar">
                    <div class="progress-bar__fill" style="width: ${progress}%"></div>
                </div>
            </div>

            ${hasTTS ? `
            <div class="speech-tools">
                <label><input type="checkbox" ${auto ? 'checked' : ''} onchange="window.JT.setAutoplay(this.checked)">自動唸（換卡唸單字、翻面唸例句）</label>
            </div>
            ${jaVoice === false ? `<div class="voice-hint" role="note">這台裝置沒有日文語音，發音可能用別的語言的腔調唸，或沒有聲音。到系統設定加入日文語音：Windows「設定 › 時間與語言 › 語音 › 新增語音」選日本語；Android「文字轉語音」安裝日文；iPhone「輔助使用 › 朗讀內容 › 聲音」下載日本語。</div>` : ''}
            ` : `<div class="voice-hint" role="note">這個瀏覽器不支援語音播放，換 Chrome、Edge 或 Safari 就能聽發音。</div>`}

            <div class="flashcard-scene" onclick="window.JT.flipCard()">
                <div class="flashcard ${isFlipped ? 'flipped' : ''}" id="flashcard">
                    <div class="flashcard__face flashcard__front">
                        <div class="flashcard__word">${furigana(card.word, card.reading)}</div>
                        ${card.reading && card.reading !== card.word && !/[一-龯㐀-䶿々]/.test(card.word) ? `<div class="flashcard__reading jp">${escapeHTML(card.reading)}</div>` : ''}
                        ${hasTTS ? `
                        <div class="flashcard__audio">
                            <button class="audio-btn" title="播放發音" aria-label="播放單字發音" onclick="event.stopPropagation(); window.JT.speakWord()">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
                            </button>
                            <button class="audio-btn audio-btn--slow" onclick="event.stopPropagation(); window.JT.speakWordSlow()" title="慢速播放" aria-label="慢速播放單字">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/></svg>
                                <span style="font-size:10px">慢</span>
                            </button>
                        </div>
                        ` : ''}
                        <div class="flashcard__type">${escapeHTML(card.tags ? card.tags[0] : '')}${card.level ? ` · ${escapeHTML(card.level)}` : ''}${card.week ? ` · 第${card.week}週` : ''}</div>
                        <div class="flashcard__hint">點擊翻面</div>
                    </div>
                    <div class="flashcard__face flashcard__back">
                        <div class="flashcard__meaning">${escapeHTML(card.meaning_zh)}</div>
                        <div class="flashcard__example jp-serif" lang="ja">${escapeHTML(card.example)}</div>
                        <div class="flashcard__example-zh">${escapeHTML(card.example_zh)}</div>
                        ${hasTTS ? `
                        <div class="flashcard__audio">
                            <button class="audio-btn" title="播放例句" aria-label="播放例句" onclick="event.stopPropagation(); window.JT.speakExample()">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
                                <span style="font-size:11px; margin-left:4px">例句</span>
                            </button>
                            <button class="audio-btn audio-btn--slow" title="慢速播放例句" aria-label="慢速播放例句" onclick="event.stopPropagation(); window.JT.speakExampleSlow()">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/></svg>
                                <span style="font-size:10px">慢</span>
                            </button>
                        </div>
                        ` : ''}
                    </div>
                </div>
            </div>

            <div class="flashcard-rating ${isFlipped ? 'visible' : ''}" id="rating-buttons">
                <button class="rating-btn rating-btn--again" onclick="window.JT.rateCard(1)">
                    <span class="rating-btn__label">重來</span>
                    <span class="rating-btn__time">${getNextInterval(cardId, 1)}</span>
                </button>
                <button class="rating-btn rating-btn--hard" onclick="window.JT.rateCard(2)">
                    <span class="rating-btn__label">困難</span>
                    <span class="rating-btn__time">${getNextInterval(cardId, 2)}</span>
                </button>
                <button class="rating-btn rating-btn--good" onclick="window.JT.rateCard(3)">
                    <span class="rating-btn__label">良好</span>
                    <span class="rating-btn__time">${getNextInterval(cardId, 3)}</span>
                </button>
                <button class="rating-btn rating-btn--easy" onclick="window.JT.rateCard(4)">
                    <span class="rating-btn__label">簡單</span>
                    <span class="rating-btn__time">${getNextInterval(cardId, 4)}</span>
                </button>
            </div>
        </div>
    </div>
    `;
}

function renderComplete() {
    const accuracy = sessionStats.reviewed > 0
        ? Math.round((sessionStats.correct / sessionStats.reviewed) * 100)
        : 0;

    return `
    <div class="view">
        <div class="session-complete">
            <div class="session-complete__icon">🎉</div>
            <div class="session-complete__title">這一輪完成！</div>
            <p style="text-align:center;color:var(--text-secondary,#666)">今天還可以去「AI 對話」或「情境對話」練口說，連續學習天數一樣會累積。</p>
            <div class="session-complete__stats">
                <div class="stat-card">
                    <div class="stat-card__value">${sessionStats.reviewed}</div>
                    <div class="stat-card__label">複習卡片</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card__value">${sessionStats.newLearned}</div>
                    <div class="stat-card__label">新學卡片</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card__value">${accuracy}%</div>
                    <div class="stat-card__label">正確率</div>
                </div>
            </div>
            <a href="#dashboard" class="btn btn--primary btn--large">回到首頁</a>
        </div>
    </div>
    `;
}

export function renderFlashcard() {
    // 換日、或上一輪做完：重新依今天剩餘額度組一輪
    if (sessionCards.length === 0 || currentIndex >= sessionCards.length || sessionDate !== getToday()) {
        buildSession();
    }
    if (sessionCards.length === 0) {
        return `
        <div class="view">
            <div class="empty-state">
                <div class="empty-state__icon">📭</div>
                <div class="empty-state__title">今天的卡片都完成了 👏</div>
                <p>新卡與複習都達到今日額度。明天會有新的到期卡；今天可以去 AI 對話或情境對話練口說。</p>
                <br>
                <a href="#dashboard" class="btn btn--secondary">回到首頁</a>
            </div>
        </div>
        `;
    }
    return renderCard();
}

export function flipCard() {
    if (currentIndex >= sessionCards.length) return;
    isFlipped = !isFlipped;
    const el = document.getElementById('flashcard');
    const btns = document.getElementById('rating-buttons');
    if (el) el.classList.toggle('flipped', isFlipped);
    if (btns) btns.classList.toggle('visible', isFlipped);
    if (isAutoplay()) (isFlipped ? speakExample : speakWord)();
}

const AUTOPLAY_KEY = 'jt_autoplay';
export function isAutoplay() {
    try { return localStorage.getItem(AUTOPLAY_KEY) === '1'; } catch { return false; }
}
export function setAutoplay(on) {
    try { localStorage.setItem(AUTOPLAY_KEY, on ? '1' : '0'); } catch { /* 無痕模式 */ }
    if (on) speakWord();
}
// 進到卡片頁或換下一張時呼叫：開了自動唸就唸正面的單字
export function autoplayCurrent() {
    if (isAutoplay() && !isFlipped && currentIndex < sessionCards.length) speakWord();
}

export function speakWord() {
    const cardId = sessionCards[currentIndex];
    const card = getCardData(cardId);
    if (card) speak(card.word);
}

export function speakWordSlow() {
    const cardId = sessionCards[currentIndex];
    const card = getCardData(cardId);
    if (card) speakSlow(card.word);
}

export function speakExample() {
    const cardId = sessionCards[currentIndex];
    const card = getCardData(cardId);
    if (card && card.example) speak(card.example);
}

export function speakExampleSlow() {
    const cardId = sessionCards[currentIndex];
    const card = getCardData(cardId);
    if (card && card.example) speakSlow(card.example);
}

export function rateCard(quality) {
    // 還沒翻面、或這一輪已結束：不評分（避免鍵盤快捷鍵寫出 undefined 卡）
    if (!isFlipped || currentIndex >= sessionCards.length) return;
    const cardId = sessionCards[currentIndex];
    if (!cardId || ![1, 2, 3, 4].includes(quality)) return;

    const ratedTodayBefore = Store.getCardSRS(cardId)?.lastReview === getToday();
    const { wasNew } = reviewCard(cardId, quality);
    playTone(quality >= 3);
    // 同一張卡同一天只給一次 XP（重練、重開頁面都不重發）
    if (!ratedTodayBefore) awardXP(XP.card, null, quality >= 3 ? '記住了' : '已記下，稍後再練');
    const firstTimeThisSession = !requeued.has(cardId);

    if (firstTimeThisSession) {
        sessionStats.reviewed++;
        if (quality >= 3) sessionStats.correct++;
        if (wasNew) sessionStats.newLearned++;
        Store.logDailyStudy(getToday(), 1, quality >= 3 ? 1 : 0, wasNew ? 1 : 0);
        Store.markStudyDay('cards');
    }
    // 答不出來的卡：本輪最後再出現一次
    if (quality < 3 && firstTimeThisSession) {
        requeued.add(cardId);
        sessionCards.push(cardId);
    }

    currentIndex++;
    isFlipped = false;

    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderCard();
    autoplayCurrent();
}

export function resetSession() {
    sessionCards = [];
    currentIndex = 0;
}
