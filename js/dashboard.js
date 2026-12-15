import { Store } from './store.js';
import { getToday, getGreeting, getDailyProverb, getDayOfWeek, addDays, parseDate, escapeHTML } from './utils.js';
import { getTodayRemaining } from './flashcard.js';

const AI_TOPIC_NAMES = { free: '自由', intro: '介紹', email: '郵件', phone: '電話', meeting: '會議', keigo: '敬語', negotiate: '談判', travel: '出差' };

function renderAIStatsCard(progress) {
    const sessions = progress.aiSessions || [];
    if (sessions.length === 0) {
        return `
            <div class="card ai-stats-card">
                <div class="ai-stats-card__title">AI 對話教室</div>
                <div class="ai-stats-card__stats">
                    <div class="today-stat">
                        <span class="today-stat__value">0</span>
                        <span class="today-stat__label">練習次數</span>
                    </div>
                    <div class="today-stat">
                        <span class="today-stat__value">0</span>
                        <span class="today-stat__label">糾正次數</span>
                    </div>
                    <div class="today-stat">
                        <span class="today-stat__value">—</span>
                        <span class="today-stat__label">最常練習</span>
                    </div>
                </div>
                <a href="#ai-chat" class="btn btn--ghost">開始練習</a>
            </div>`;
    }
    const totalSessions = sessions.length;
    const totalCorrections = sessions.reduce((sum, s) => sum + (s.corrections || 0), 0);
    const topicCount = {};
    sessions.forEach(s => { topicCount[s.topic] = (topicCount[s.topic] || 0) + 1; });
    const favoriteTopic = Object.entries(topicCount).sort((a, b) => b[1] - a[1])[0][0];
    return `
        <div class="card ai-stats-card">
            <div class="ai-stats-card__title">AI 對話教室</div>
            <div class="ai-stats-card__stats">
                <div class="today-stat">
                    <span class="today-stat__value">${totalSessions}</span>
                    <span class="today-stat__label">練習次數</span>
                </div>
                <div class="today-stat">
                    <span class="today-stat__value">${totalCorrections}</span>
                    <span class="today-stat__label">糾正次數</span>
                </div>
                <div class="today-stat">
                    <span class="today-stat__value">${escapeHTML(AI_TOPIC_NAMES[favoriteTopic] || favoriteTopic)}</span>
                    <span class="today-stat__label">最常練習</span>
                </div>
            </div>
            <a href="#ai-chat" class="btn btn--ghost">開始練習</a>
        </div>`;
}

export function renderDashboard() {
    const user = Store.getUser();
    const settings = Store.getSettings();
    const progress = Store.getProgress();
    const today = getToday();

    // 首頁和卡片頁共用同一套「今天剩餘額度」
    const { newToday, reviewToday } = getTodayRemaining();
    const todayReviewCount = reviewToday;
    const todayNewCount = newToday;
    const totalToday = todayReviewCount + todayNewCount;

    const todayLog = Store.getDailyLog(today);
    const proverb = getDailyProverb();
    const studyDates = Store.getStudyDates();
    const todayActs = progress.studyDays[today] || [];
    const streak = Store.getCurrentStreak();

    // 每日三件事：卡片做完、開口練一次、（加分）週測或 JLPT
    const plan = [
        { done: totalToday === 0 && todayLog.reviewed > 0, label: '單字卡：做完今天的份量', href: '#flashcard', hint: totalToday > 0 ? `還有 ${totalToday} 張` : '' },
        { done: todayActs.includes('ai') || todayActs.includes('dialogue'), label: '開口練：AI 對話 5 分鐘或一個情境', href: '#ai-chat', hint: '' },
        { done: todayActs.includes('quiz') || todayActs.includes('jlpt'), label: '加分：週測或 JLPT 一個分項', href: '#review', hint: '選做' },
    ];
    const planDone = plan.filter(p => p.done).length;

    const weekDays = [];
    const dayOfWeek = parseDate(today).getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    for (let i = 0; i < 7; i++) {
        const d = addDays(today, mondayOffset + i);
        weekDays.push({
            date: d,
            label: getDayOfWeek(d),
            done: studyDates.has(d),
            isToday: d === today,
        });
    }

    return `
    <div class="view">
        <div class="view__header">
            <div class="view__title">${getGreeting()}！準備學習了嗎？</div>
            <div class="view__subtitle">第 ${user.currentWeek} 週學習計畫</div>
        </div>

        <div class="dashboard-grid">
            <div class="today-card card">
                <div class="today-card__greeting">今日學習目標</div>
                <div class="today-card__title">
                    ${totalToday > 0 ? `還有 ${totalToday} 張卡片等你` : '今天的份量已完成！🎉'}
                </div>
                <div class="today-card__stats">
                    <div class="today-stat">
                        <span class="today-stat__value">${todayReviewCount}</span>
                        <span class="today-stat__label">複習卡</span>
                    </div>
                    <div class="today-stat">
                        <span class="today-stat__value">${todayNewCount}</span>
                        <span class="today-stat__label">新卡片</span>
                    </div>
                    <div class="today-stat">
                        <span class="today-stat__value">${todayLog.reviewed}</span>
                        <span class="today-stat__label">今日已學</span>
                    </div>
                </div>
                ${totalToday > 0 ? `
                <a href="#flashcard" class="btn btn--primary btn--large">開始學習</a>
                ` : ''}
            </div>

            <div class="card daily-plan">
                <div class="today-card__greeting">每日三件事（${planDone}/3）</div>
                <ul style="list-style:none;padding:0;margin:var(--space-2,8px) 0 0">
                    ${plan.map(p => `
                    <li style="display:flex;gap:8px;align-items:center;padding:6px 0">
                        <span aria-hidden="true">${p.done ? '✅' : '⬜'}</span>
                        <a href="${p.href}" style="flex:1">${p.label}</a>
                        <span style="font-size:12px;opacity:.7">${p.hint}</span>
                    </li>`).join('')}
                </ul>
            </div>

            <div class="ai-quick-start card" onclick="location.hash='#ai-chat'; setTimeout(()=>window.JT.quickStart(), 100)">
                <div class="ai-quick-start__icon">⚡</div>
                <div class="ai-quick-start__body">
                    <div class="ai-quick-start__title">5 分鐘快練</div>
                    <div class="ai-quick-start__desc">隨機主題，AI 對話直接開始</div>
                </div>
            </div>

            <div class="card streak-card">
                <div class="streak-card__flame">${streak > 0 ? '🔥' : '💤'}</div>
                <div class="streak-card__count">${streak}</div>
                <div class="streak-card__label">連續學習天數</div>
            </div>

            <div class="card week-overview">
                <div class="week-overview__header">
                    <span class="week-overview__title">本週學習紀錄</span>
                    <span class="badge badge--accent week-overview__badge">W${user.currentWeek}</span>
                </div>
                <div class="week-days">
                    ${weekDays.map(d => `
                        <div class="week-day ${d.done ? 'week-day--done' : ''} ${d.isToday ? 'week-day--today' : ''}">
                            <div class="week-day__label">${d.label}</div>
                            <div class="week-day__dot"></div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="quick-actions">
                <a href="#flashcard" class="quick-action">
                    <span class="quick-action__icon">📚</span>
                    <div>
                        <div class="quick-action__text">學習卡片</div>
                        <div class="quick-action__desc">單字與文法卡片</div>
                    </div>
                </a>
                <a href="#dialogue" class="quick-action">
                    <span class="quick-action__icon">💬</span>
                    <div>
                        <div class="quick-action__text">對話練習</div>
                        <div class="quick-action__desc">商務場景模擬</div>
                    </div>
                </a>
                <a href="#progress" class="quick-action">
                    <span class="quick-action__icon">📊</span>
                    <div>
                        <div class="quick-action__text">學習進度</div>
                        <div class="quick-action__desc">查看統計數據</div>
                    </div>
                </a>
            </div>

            ${renderAIStatsCard(progress)}

            <div class="proverb-card">
                <div class="proverb-card__jp jp-serif">${proverb.jp}</div>
                <div class="proverb-card__zh">${proverb.zh}</div>
            </div>
        </div>
    </div>
    `;
}
