import { Store } from './store.js';
import { getToday, getDailyProverb, getDayOfWeek, addDays, parseDate, escapeHTML } from './utils.js';
import { getTodayRemaining } from './flashcard.js';
import { getStation, getLevel, getXP, XP, icon, TRACKS, TRACK_IDS, getTrack, getTrackWeek, getScore, needsLevelChoice } from './game.js';

const LEVEL_HINTS = {
    N4: { who: '剛開始學，或想從商務基本說法練起', words: '名刺・会議・お世話になっております' },
    N3: { who: '看得懂簡單日文，想獨立處理日常業務', words: '見積・納期・恐れ入りますが' },
    N2: { who: '能讀一般文章，要帶人、談判、寫企劃', words: '妥当・譲歩・に際して' },
    N1: { who: '要面對經營會議、正式公文與公開致詞', words: '是正・妥結・二の足を踏む' },
};

function renderLevelChoice() {
    return `
    <div class="view">
        <header class="page-heading"><div>
            <div class="overline">${icon('train')} 歡迎搭乘通勤日語</div>
            <h1>先選你的程度</h1>
            <p class="page-sub">每個程度是一條 12 站的路線，每週一站。之後隨時可以在「路線」頁換。</p>
        </div></header>
        <ul class="level-pick">
            ${TRACK_IDS.map(id => {
                const t = TRACKS[id], h = LEVEL_HINTS[id];
                return `<li><button type="button" class="level-card" onclick="window.JT.chooseTrack('${id}')">
                    <span class="level-card__id mono">${id}</span>
                    <span class="level-card__body"><strong>${t.name}</strong><span>${h.who}</span><small lang="ja">${h.words}</small></span>
                    ${icon('arrow')}
                </button></li>`;
            }).join('')}
        </ul>
        <p class="small level-note">不確定的話從 N4 開始：卡片上的詞都看得懂，就到「路線」頁換高一級。</p>
        <div class="slab side-note level-howto">
            <h2>${icon('book')}每天約 20 分鐘</h2>
            <p>1. 單字卡：做完今天的份量，單字和例句都能聽發音。</p>
            <p>2. 開口練：AI 對話或情境對話。</p>
            <p>3. 週測（選做）：答對 70% 就前往下一站。</p>
            <p>學習紀錄只存在這台裝置。建議把網頁加到手機主畫面。</p>
        </div>
    </div>`;
}

const pad2 = n => String(n).padStart(2, '0');
const BARCODE = '<svg class="barcode" aria-hidden="true" viewBox="0 0 46 20" preserveAspectRatio="none"><path fill="currentColor" d="M0 0h2v20H0zm4 0h1v20H4zm3 0h4v20H7zm6 0h2v20h-2zm5 0h1v20h-1zm3 0h3v20h-3zm5 0h1v20h-1zm3 0h2v20h-2zm5 0h4v20h-4zm6 0h1v20h-1zm3 0h3v20h-3z"/></svg>';
const RANK_MARK = '<svg viewBox="0 0 52 58" class="rank-mark" aria-hidden="true"><path d="m26 2 21 8v19c0 13-9 21-21 26C14 50 5 42 5 29V10Z" fill="#e2ebd8" stroke="currentColor" stroke-width="1.7"/><path d="m26 7 16 6v16c0 9-6 16-16 21-10-5-16-12-16-21V13Z" fill="none" stroke="currentColor" stroke-dasharray="2 2"/><path d="m15 29 11-7 11 7m-22 6 11-7 11 7" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="26" cy="15" r="2" fill="#a33f2c"/></svg>';
const checked = `<span class="checked tick">${icon('check')}已完成</span>`;

export function renderDashboard() {
    const user = Store.getUser();
    if (needsLevelChoice(user)) return renderLevelChoice();
    const progress = Store.getProgress();
    const today = getToday();
    const track = getTrack(user);
    const line = TRACKS[track];
    const week = getTrackWeek(track, user);
    const station = getStation(week, track);

    // 首頁和卡片頁共用同一套「今天剩餘額度」
    const { newToday, reviewToday } = getTodayRemaining();
    const cardsLeft = newToday + reviewToday;
    const todayLog = Store.getDailyLog(today);
    const todayActs = progress.studyDays[today] || [];
    const studyDates = Store.getStudyDates();
    const streak = Store.getCurrentStreak();
    const studiedToday = studyDates.has(today);

    const cardDone = cardsLeft === 0 && todayLog.reviewed > 0;
    const talkDone = todayActs.includes('ai') || todayActs.includes('dialogue');
    const quizDone = todayActs.includes('quiz') || todayActs.includes('jlpt');
    const weekScore = getScore(progress, track, week);
    const weekPassed = weekScore !== null && weekScore >= 70;
    const doneCount = [cardDone, talkDone, quizDone].filter(Boolean).length;
    const nextTask = !cardDone && cardsLeft > 0 ? 'card' : !talkDone ? 'talk' : !quizDone ? 'quiz' : null;

    const hero = {
        card: { href: '#flashcard', label: todayLog.reviewed > 0 ? '繼續單字卡' : '開始今日單字' },
        talk: { href: '#ai-chat', label: '開口練日語' },
        quiz: { href: '#review', label: '前往本週測驗' },
    }[nextTask] || { href: '#progress', label: '查看路線' };

    const xp = getXP();
    const lv = getLevel(xp);

    const dayOfWeek = parseDate(today).getDay();
    const monday = addDays(today, dayOfWeek === 0 ? -6 : 1 - dayOfWeek);
    const days = Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const [, m, dd] = d.split('-').map(Number);
        const studied = studyDates.has(d);
        const state = studied ? '已學習' : d > today ? '尚未到來' : d === today ? '今天還沒練' : '沒有學習';
        return `<li class="${studied ? 'studied' : ''}" ${d === today ? 'aria-current="date"' : ''} aria-label="${m} 月 ${dd} 日，星期${getDayOfWeek(d)}，${state}">${getDayOfWeek(d)}<span aria-hidden="true">${studied ? icon('check') : dd}</span></li>`;
    }).join('');
    const sunday = addDays(monday, 6);
    const fmt = d => d.slice(5).replace('-', '.');

    const proverb = getDailyProverb();
    const [y, mo, da] = today.split('-');
    const keepStreak = !studiedToday && streak > 0;

    const task = (key, done, iconName, title, sub, end, href, more = '') => `
        <li class="task ${nextTask === key ? 'next' : ''} ${done ? 'done' : ''}" data-task="${key}">
            <a href="${href}" class="row-link"><span class="task-icon">${icon(iconName)}</span><span class="task-copy"><strong>${title}</strong><small>${sub}</small></span><span class="task-end">${done ? checked : end}</span>${icon('turn', 'row-chevron')}</a>
            ${more}
        </li>`;

    return `
    <div class="view">
        <header class="page-heading">
            <div>
                <div class="overline">${icon('calendar')}<time datetime="${today}" class="mono">${y}.${mo}.${da}</time><span>星期${getDayOfWeek(today)}</span></div>
                <h1>今日手帳</h1>
            </div>
            <span class="streak ${streak > 0 ? '' : 'off'}">${icon('lantern')}${streak > 0 ? `連續 ${streak} 天` : '點亮今天的燈籠'}</span>
        </header>

        <article class="hero" aria-label="本週學習站">
            <div class="ticket-body"><div class="hero-copy">
                <div class="line-label">${icon('train')} ${line.name} · ${line.range} <i class="sep" aria-hidden="true"></i><span>第 ${pad2(station.week)} 週</span></div>
                <div class="station-heading"><h2>${escapeHTML(station.name)}</h2><span class="roman" lang="en">${escapeHTML(station.roman)}</span></div>
                <p>${escapeHTML(station.topic)}・${escapeHTML(station.description.split('、')[0].replace(/。$/, ''))}</p>
                <a class="action light" href="${hero.href}"><span>${hero.label}</span>${icon('arrow')}</a>
            </div><svg class="landscape" role="img" aria-label="${station.art === 'bridge' ? '石橋與街燈插畫' : '紅磚站舍插畫'}" viewBox="0 0 616 240"><use href="#${station.art}-print"/></svg></div>
            <div class="stub" aria-hidden="true"><strong lang="ja">乗車券</strong><span class="week">${pad2(station.week)}</span><span class="of">/ 12</span>${BARCODE}</div>
        </article>

        <div class="home-grid">
            <section aria-labelledby="tasks-heading">
                <div class="section-heading"><h2 id="tasks-heading">今日任務</h2><span class="small">${doneCount} / 3 完成</span></div>
                <ul class="tasks">
                    ${task('card', cardDone, 'cards', '複習今日單字',
                        `${escapeHTML(station.topic)} · ${cardsLeft > 0 ? `還有 ${cardsLeft} 張` : todayLog.reviewed > 0 ? `今天練了 ${todayLog.reviewed} 張` : '今天沒有到期的卡'}`,
                        cardsLeft > 0 ? `+${cardsLeft * XP.card} XP` : '', '#flashcard')}
                    ${task('talk', talkDone, 'talk', '開口練日語', 'AI 對話約 5 分鐘，或做一個情境對話', `+${XP.ai} XP`, '#ai-chat',
                        `<div class="task-more"><a href="#dialogue">情境對話（不需 API Key）${icon('turn')}</a><a href="#ai-chat" onclick="setTimeout(()=>window.JT.quickStart(), 100)">5 分鐘快練${icon('turn')}</a></div>`)}
                    ${task('quiz', quizDone, 'pencil', '挑戰本週測驗', '選做 · 週測或 JLPT 一個分項',
                        weekPassed ? `+${XP.quiz} XP` : `最高 +${XP.quiz + XP.pass} XP`, '#review',
                        `<div class="task-more"><a href="#jlpt">改做 JLPT 分項${icon('turn')}</a></div>`)}
                </ul>
            </section>

            <section aria-labelledby="pass-heading">
                <div class="section-heading"><h2 id="pass-heading">我的通勤證</h2></div>
                <div class="slab pass">
                    <div class="pass-top">
                        <div class="rank">${RANK_MARK}<div><small>LEVEL ${pad2(lv.no)}</small><strong>${lv.name}</strong></div></div>
                        <a class="pass-link" href="#badges">看集章冊 ${icon('turn')}</a>
                    </div>
                    <div class="xp-label"><span><b class="mono">${xp}</b> <span class="mono">${lv.next ? `/ ${lv.next.min} XP` : 'XP'}</span></span><span>${lv.next ? `距${lv.next.name}還差 ${lv.next.min - xp} XP` : '已達最高職級'}</span></div>
                    <progress value="${xp}" max="${lv.next ? lv.next.min : Math.max(xp, 1)}" aria-label="累積經驗值，下一職級門檻"></progress>
                    <div class="week-strip">
                        <div class="week-head"><strong>本週出席</strong><span class="mono">${fmt(monday)} — ${fmt(sunday)}</span></div>
                        <ol class="days">${days}</ol>
                        ${keepStreak ? `<p class="streak-hint">今天練一次，燈籠就會亮（目前連續 ${streak} 天）。</p>` : ''}
                    </div>
                </div>
            </section>
        </div>

        <aside class="daily-phrase"><span class="phrase-title">${icon('bookmark')}今日一句</span><span lang="ja">${escapeHTML(proverb.jp)}</span><span class="translation">${escapeHTML(proverb.zh)}</span></aside>
    </div>
    `;
}
