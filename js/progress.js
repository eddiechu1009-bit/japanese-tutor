import { Store } from './store.js';
import { getCardStatus } from './srs.js';
import { getToday, addDays, formatDate } from './utils.js';
import { getAllCardIds } from './data-loader.js';
import { TRACKS, TRACK_IDS, setTrack, getTrack, getTrackWeek, getScore, getStation, icon } from './game.js';

const pad2 = n => String(n).padStart(2, '0');

function renderRoute(user, progress) {
    const track = getTrack(user);
    const line = TRACKS[track];
    const cur = getTrackWeek(track, user);
    const passed = w => { const v = getScore(progress, track, w); return v !== null && v >= 70; };
    const passedCount = line.stations.filter(s => passed(s.week)).length;
    const here = getStation(cur, track);
    const tabs = TRACK_IDS.map(id => {
        const t = TRACKS[id];
        const n = t.stations.filter(s => { const v = getScore(progress, id, s.week); return v !== null && v >= 70; }).length;
        return `<button type="button" class="line-tab ${id === track ? 'on' : ''}" aria-pressed="${id === track}" onclick="window.JT.switchTrack('${id}')"><b>${id}</b><span>${escapeText(t.name)}</span><small class="mono">${String(n).padStart(2, '0')} / 12</small></button>`;
    }).join('');
    const stops = line.stations.map(s => {
        const status = passed(s.week) ? 'passed' : s.week > cur ? 'locked' : 'current';
        const label = { passed: '已通過', current: '進行中', locked: '未解鎖' }[status];
        const best = getScore(progress, track, s.week);
        const gate = status === 'locked' ? `通過第 ${s.week - 1} 週的週測後開放。`
            : status === 'passed' ? `已通過，最佳成績 ${best}%。可以回來複習。`
            : '本週課程已開放，週測答對 70% 就能前往下一站。';
        const links = status === 'locked' ? '' : `<a class="text-link" href="#review" onclick="setTimeout(()=>window.JT.startReview(${s.week}), 60)">前往${escapeText(s.topic)}週測 ${icon('arrow')}</a>`;
        return `<li class="route-stop ${status}"><span class="node" aria-hidden="true">${icon({ passed: 'check', current: 'train', locked: 'lock' }[status])}</span>
            <details ${s.week === cur ? 'open' : ''}><summary class="stop-toggle"><span class="stop-number">W${pad2(s.week)}</span><span class="stop-main"><strong>${escapeText(s.name)}</strong><small>${escapeText(s.topic)}</small></span><span class="stop-state">${label}</span>${icon('turn', 'row-chevron')}</summary>
            <div class="stop-detail"><p>${escapeText(s.scene)}</p><p class="small">${gate}</p>${links}</div></details></li>`;
    }).join('');
    return `
        <header class="page-heading"><div><div class="overline">${icon('route')} 商務日語 · ${line.range}</div><h1>${escapeText(line.name)}</h1><p class="page-sub">${escapeText(line.intro)}點站名看該週的工作情境。</p></div></header>
        <div class="line-tabs" role="group" aria-label="選擇 JLPT 等級路線">${tabs}</div>
        <p class="small line-note">換路線後，新卡改從那一級出；已經學過的卡照常複習。每條路線的進度分開記。</p>
        <div class="route-layout">
            <ol class="slab route-list" aria-label="十二站課程順序">${stops}</ol>
            <figure class="slab itinerary"><div class="mini-print"><strong>沿線風景 · ${escapeText(here.name)}</strong><svg viewBox="0 0 616 240" aria-hidden="true"><use href="#${here.art}-print"/></svg></div>
                <figcaption><div class="flex-between"><h2>乘車紀錄</h2><b class="mono">${pad2(passedCount)} / 12</b></div>
                <p class="rule">已通過 ${passedCount} 站，目前在第 ${cur} 週的${escapeText(here.name)}。</p>
                <p class="rule">當週週測答對至少 70% 即可前進。舊站可以回去複習。</p></figcaption></figure>
        </div>`;
}

export function switchTrack(id) {
    setTrack(id);
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderProgress();
}

function escapeText(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderProgress() {
    const progress = Store.getProgress();
    const user = Store.getUser();
    const allIds = getAllCardIds();
    const srs = Store.getSRS();   // 讀一次就好

    let newCount = 0, learningCount = 0, matureCount = 0;
    allIds.forEach(id => {
        const status = getCardStatus(id, srs);
        if (status === 'new') newCount++;
        else if (status === 'learning') learningCount++;
        else matureCount++;
    });

    const totalReviewed = Object.values(progress.dailyLog).reduce((sum, d) => sum + d.reviewed, 0);
    const totalCorrect = Object.values(progress.dailyLog).reduce((sum, d) => sum + d.correct, 0);
    const accuracy = totalReviewed > 0 ? Math.round((totalCorrect / totalReviewed) * 100) : 0;
    const studyDays = Store.getStudyDates().size;   // 卡片、AI 對話、情境、測驗都算

    const curriculumProgress = Math.round(((matureCount + learningCount) / Math.max(allIds.length, 1)) * 100);

    const heatmapData = buildHeatmap(progress.dailyLog);
    const weeklyData = buildWeeklyChart(progress.dailyLog);

    const total = newCount + learningCount + matureCount;
    const newPct = total > 0 ? (newCount / total) * 100 : 0;
    const learnPct = total > 0 ? (learningCount / total) * 100 : 0;
    const maturePct = total > 0 ? (matureCount / total) * 100 : 0;

    return `
    <div class="view">
        ${renderRoute(user, progress)}

        <div class="section-heading records-heading"><h2>學習紀錄</h2><span class="small">只存在這台裝置</span></div>

        <div class="stats-grid" style="margin-bottom: var(--space-6);">
            <div class="stat-card">
                <div class="stat-card__value">${studyDays}</div>
                <div class="stat-card__label">學習天數</div>
            </div>
            <div class="stat-card">
                <div class="stat-card__value">${totalReviewed}</div>
                <div class="stat-card__label">總複習次數</div>
            </div>
            <div class="stat-card">
                <div class="stat-card__value">${accuracy}%</div>
                <div class="stat-card__label">正確率</div>
            </div>
            <div class="stat-card">
                <div class="stat-card__value">${Store.getCurrentStreak()}</div>
                <div class="stat-card__label">連續天數</div>
            </div>
        </div>

        <div class="progress-grid">
            <div class="level-card">
                <div class="level-card__header">
                    <span class="level-card__title">課程進度</span>
                    <span class="level-card__percent">${curriculumProgress}%</span>
                </div>
                <div class="level-card__bar">
                    <div class="level-card__fill" style="width: ${curriculumProgress}%"></div>
                </div>
                <div class="level-card__labels">
                    <span>N4</span>
                    <span>→</span>
                    <span>N3</span>
                </div>
            </div>

            <div class="level-card">
                <div class="level-card__header">
                    <span class="level-card__title">備份學習紀錄</span>
                </div>
                <p style="font-size:13px;opacity:.8;margin:6px 0 10px">進度只存在這台裝置的瀏覽器。換手機、清除瀏覽資料前，先匯出備份檔。</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button class="btn btn--secondary" onclick="window.JT.exportBackup()">匯出備份</button>
                    <label class="btn btn--ghost" style="cursor:pointer">匯入備份
                        <input type="file" accept="application/json,.json" style="display:none" onchange="window.JT.importBackup(this)">
                    </label>
                </div>
            </div>

            <div class="mastery-card">
                <div class="mastery-card__title">單字掌握度</div>
                <div class="mastery-chart">
                    <div class="mastery-ring">
                        <svg width="120" height="120" viewBox="0 0 120 120">
                            <circle cx="60" cy="60" r="50" stroke="var(--bg-tertiary)" stroke-width="12"/>
                            <circle cx="60" cy="60" r="50" stroke="var(--coral)" stroke-width="12"
                                stroke-dasharray="${newPct * 3.14} ${314 - newPct * 3.14}"
                                stroke-dashoffset="0"/>
                            <circle cx="60" cy="60" r="50" stroke="var(--amber)" stroke-width="12"
                                stroke-dasharray="${learnPct * 3.14} ${314 - learnPct * 3.14}"
                                stroke-dashoffset="${-newPct * 3.14}"/>
                            <circle cx="60" cy="60" r="50" stroke="var(--matcha)" stroke-width="12"
                                stroke-dasharray="${maturePct * 3.14} ${314 - maturePct * 3.14}"
                                stroke-dashoffset="${-(newPct + learnPct) * 3.14}"/>
                        </svg>
                    </div>
                    <div class="mastery-legend">
                        <div class="mastery-legend__item">
                            <span class="mastery-legend__dot" style="background: var(--coral)"></span>
                            <span>未學 ${newCount}</span>
                        </div>
                        <div class="mastery-legend__item">
                            <span class="mastery-legend__dot" style="background: var(--amber)"></span>
                            <span>學習中 ${learningCount}</span>
                        </div>
                        <div class="mastery-legend__item">
                            <span class="mastery-legend__dot" style="background: var(--matcha)"></span>
                            <span>已熟練 ${matureCount}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="weekly-chart">
                <div class="weekly-chart__title">近 14 天學習量</div>
                <div class="weekly-chart__bars">
                    ${weeklyData.map(d => `
                        <div class="weekly-chart__bar">
                            <div class="weekly-chart__fill" style="height: ${d.height}%"></div>
                            <span class="weekly-chart__label">${d.label}</span>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="heatmap">
                <div class="heatmap__title">學習熱力圖（近 12 週）</div>
                <div class="heatmap__grid">
                    ${heatmapData.map(d => `
                        <div class="heatmap__cell heatmap__cell--${d.level}" title="${d.date}: ${d.count} 張"></div>
                    `).join('')}
                </div>
            </div>
        </div>
    </div>
    `;
}

function buildHeatmap(dailyLog) {
    const today = getToday();
    const cells = [];
    for (let i = 83; i >= 0; i--) {
        const date = addDays(today, -i);
        const log = dailyLog[date];
        const count = log ? log.reviewed : 0;
        let level = 'l0';
        if (count >= 30) level = 'l4';
        else if (count >= 20) level = 'l3';
        else if (count >= 10) level = 'l2';
        else if (count > 0) level = 'l1';
        cells.push({ date, count, level });
    }
    return cells;
}

function buildWeeklyChart(dailyLog) {
    const today = getToday();
    const data = [];
    let maxVal = 1;
    for (let i = 13; i >= 0; i--) {
        const date = addDays(today, -i);
        const log = dailyLog[date];
        const count = log ? log.reviewed : 0;
        if (count > maxVal) maxVal = count;
        data.push({ date, count, label: formatDate(date) });
    }
    return data.map(d => ({
        ...d,
        height: Math.round((d.count / maxVal) * 100),
    }));
}

export function exportBackup() {
    const blob = new Blob([Store.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `japanese-tutor-backup-${getToday()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function importBackup(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!confirm('匯入會覆蓋這台裝置目前的學習紀錄，確定嗎？')) { input.value = ''; return; }
    file.text().then(text => {
        try {
            Store.importAll(text);
            alert('已匯入，頁面會重新整理。');
            location.reload();
        } catch (e) {
            alert(`匯入失敗：${e.message}`);
        }
    });
}
