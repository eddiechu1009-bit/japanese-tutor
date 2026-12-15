import { Store } from './store.js';
import { shuffle, escapeHTML } from './utils.js';
import { getAllCards } from './data-loader.js';
import { curriculum } from '../data/curriculum.js';
import { awardXP, hasEvent, playTone, getStation, XP, TRACKS, getTrack, getTrackWeek, setTrackWeek, testKey, getScore, icon } from './game.js';

let quizQuestions = [];
let currentQuestion = 0;
let score = 0;
let selectedAnswer = null;
let showingResult = false;
let quizTrack = 'N4';
let lastGained = 0;
let quizWeek = null;          // 這一場考的是第幾週（舊版用 currentWeek 記分，重考會記錯週）
let resultMessage = '';

export function renderReview() {
    const user = Store.getUser();
    const progress = Store.getProgress();

    if (quizQuestions.length > 0 && currentQuestion < quizQuestions.length) {
        return renderQuiz();
    }
    if (quizQuestions.length > 0 && currentQuestion >= quizQuestions.length) {
        return renderQuizResult();
    }

    const track = getTrack(user);
    const line = TRACKS[track];
    const currentWeek = getTrackWeek(track, user);

    return `
    <div class="view">
        <header class="page-heading"><div>
            <div class="overline">${icon('pencil')} ${line.name} · ${line.range}</div>
            <h1>週測驗</h1>
            <p class="page-sub">當週答對 70% 就能前往下一站。<a class="text-link" href="#progress">換路線</a>　<a class="text-link" href="#jlpt">JLPT 分項練習</a></p>
        </div></header>

        <div class="dialogue-grid">
            ${line.stations.map(st => {
                const testScore = getScore(progress, track, st.week);
                const isUnlocked = st.week <= currentWeek;
                const isPassed = testScore !== null && testScore >= 70;
                return `
                <div class="scenario-card ${isPassed ? 'scenario-card--done' : ''}"
                     ${isUnlocked ? `onclick="window.JT.startReview(${st.week})" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.JT.startReview(${st.week})}"` : 'aria-disabled="true"'}
                     style="${!isUnlocked ? 'opacity:0.55;cursor:not-allowed;' : ''}">
                    <div class="scenario-card__header">
                        <span class="stop-number">W${String(st.week).padStart(2, '0')}</span>
                        ${testScore !== null ? `<span class="badge ${isPassed ? 'badge--success' : 'badge--warning'}">最佳 ${testScore}%</span>` : ''}
                        ${!isUnlocked ? `<span class="badge badge--warning">${icon('lock')} 未解鎖</span>` : ''}
                    </div>
                    <div class="scenario-card__title">${escapeHTML(st.name)}</div>
                    <div class="scenario-card__subtitle">${escapeHTML(st.topic)}</div>
                    <div class="scenario-card__desc">${escapeHTML(st.scene)}</div>
                </div>
                `;
            }).join('')}
        </div>
    </div>
    `;
}

// 干擾選項不可和正解同字（避免兩個都對）
function pickDistractors(pool, correct, field, n = 3) {
    const seen = new Set([correct]);
    const out = [];
    for (const c of shuffle(pool)) {
        const v = c[field];
        if (!v || seen.has(v)) continue;
        seen.add(v);
        out.push(v);
        if (out.length === n) break;
    }
    return out;
}

function generateQuiz(week, track) {
    const allCards = getAllCards().filter(c => !c.custom);
    const weekCards = allCards.filter(c => c.week === week && (c.track || 'N4') === track && c.tags?.[0] !== 'grammar');
    if (weekCards.length === 0) return [];

    // 一半「日→中」認得意思，一半「中→日」想得出日文（較接近實際要用的能力）
    return shuffle(weekCards).slice(0, 10).map((card, i) => {
        const toJapanese = i % 2 === 1;
        const field = toJapanese ? 'word' : 'meaning_zh';
        const correct = card[field];
        const options = shuffle([correct, ...pickDistractors(allCards.filter(c => c.id !== card.id), correct, field)]);
        return {
            type: toJapanese ? 'produce' : 'meaning',
            prompt: toJapanese ? card.meaning_zh : card.word,
            reading: toJapanese ? '' : card.reading,
            correctAnswer: correct,
            options,
            example: card.example,
            example_zh: card.example_zh,
        };
    });
}

function renderQuiz() {
    const q = quizQuestions[currentQuestion];
    const total = quizQuestions.length;

    return `
    <div class="view">
        <div class="flashcard-container">
            <div class="flashcard-progress">
                <span class="flashcard-progress__text">問題 ${currentQuestion + 1} / ${total}</span>
                <div class="progress-bar flashcard-progress__bar">
                    <div class="progress-bar__fill" style="width: ${(currentQuestion / total) * 100}%"></div>
                </div>
            </div>

            <div class="card" style="text-align: center; padding: var(--space-8);">
                <div style="font-size: var(--text-sm); color: var(--text-muted); margin-bottom: var(--space-2);">
                    第 ${quizWeek} 週｜${q.type === 'produce' ? '這個意思用日文怎麼說？' : '這個詞是什麼意思？'}
                </div>
                <div class="${q.type === 'produce' ? '' : 'jp'}" style="font-size: ${q.type === 'produce' ? '1.5rem' : '2.5rem'}; font-weight: 700; margin-bottom: var(--space-2);">
                    ${escapeHTML(q.prompt)}
                </div>
                <div class="jp" style="color: var(--accent-light); margin-bottom: var(--space-6);">
                    ${q.reading && q.reading !== q.prompt ? escapeHTML(q.reading) : ''}
                </div>

                <div style="display: flex; flex-direction: column; gap: var(--space-3);">
                    ${q.options.map((opt, i) => {
                        let btnClass = 'btn btn--secondary btn--block';
                        if (showingResult) {
                            if (opt === q.correctAnswer) btnClass = 'btn btn--success btn--block';
                            else if (opt === selectedAnswer && opt !== q.correctAnswer) btnClass = 'btn btn--danger btn--block';
                        }
                        return `
                        <button class="${btnClass}"
                                onclick="window.JT.answerQuiz(${i})"
                                ${showingResult ? 'disabled' : ''}>
                            <span ${q.type === 'produce' ? 'lang="ja" class="jp"' : ''}>${escapeHTML(opt)}</span>
                        </button>
                        `;
                    }).join('')}
                </div>

                ${showingResult ? `
                <div style="margin-top: var(--space-6); padding: var(--space-4); background: var(--bg-tertiary); border-radius: var(--radius-md);">
                    <div class="jp-serif" lang="ja" style="color: var(--text-secondary);">${escapeHTML(q.example)}</div>
                    <div style="color: var(--text-muted); font-size: var(--text-sm); margin-top: 4px;">${escapeHTML(q.example_zh || '')}</div>
                </div>
                <button class="btn btn--primary" style="margin-top: var(--space-4);" onclick="window.JT.nextQuestion()">
                    ${currentQuestion < total - 1 ? '下一題' : '查看結果'}
                </button>
                ` : ''}
            </div>
        </div>
    </div>
    `;
}

function renderQuizResult() {
    const total = quizQuestions.length;
    const percent = Math.round((score / total) * 100);
    const passed = percent >= 70;
    const st = getStation(quizWeek, quizTrack);
    const wk = String(quizWeek).padStart(2, '0');

    return `
    <div class="view">
        <div class="practice-layout" style="grid-template-columns:minmax(0,640px);justify-content:center">
            <article class="slab study-sheet receipt">
                <div class="sheet-head"><span>${icon('ticket')}第 ${wk} 週 · ${escapeHTML(st.name)}</span><span>週測票根</span></div>
                <div aria-hidden="true" class="result-seal ${passed ? '' : 'retry'}"><small>WEEK ${wk}</small>${passed ? '通過' : '復習'}</div>
                <h2>${passed ? `${escapeHTML(st.topic)}，通過！` : `再熟悉一下${escapeHTML(st.topic)}`}</h2>
                <p class="score">${score} / ${total}</p>
                <p class="small">答對 ${percent}% · 通過門檻 70%</p>
                <div class="receipt-line"><span>本場經驗值</span><b>+${lastGained} XP</b></div>
                <div class="arrival">${icon(passed ? 'train' : 'repeat')}${escapeHTML(resultMessage)}</div>
                <div class="result-actions">
                    <a class="action" href="${passed ? '#progress' : '#flashcard'}">${passed ? '查看路線' : '複習單字卡'} ${icon('arrow')}</a>
                    <button type="button" class="text-link" onclick="window.JT.resetQuiz()">返回週測清單</button>
                </div>
            </article>
        </div>
    </div>
    `;
}

export function startReview(week, track = getTrack()) {
    quizTrack = TRACKS[track] ? track : 'N4';
    quizWeek = week;
    quizQuestions = generateQuiz(week, quizTrack);
    currentQuestion = 0;
    score = 0;
    selectedAnswer = null;
    showingResult = false;

    if (quizQuestions.length === 0) return;
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderQuiz();
}

export function answerQuiz(optionIndex) {
    if (showingResult) return;
    const q = quizQuestions[currentQuestion];
    selectedAnswer = q.options[optionIndex];
    showingResult = true;

    if (selectedAnswer === q.correctAnswer) {
        score++;
    }
    playTone(selectedAnswer === q.correctAnswer);

    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderQuiz();
}

export function nextQuestion() {
    currentQuestion++;
    selectedAnswer = null;
    showingResult = false;

    if (currentQuestion >= quizQuestions.length) {
        const total = quizQuestions.length;
        const percent = Math.round((score / total) * 100);
        const key = testKey(quizTrack, quizWeek);
        const currentWeek = getTrackWeek(quizTrack);
        const lastWeek = TRACKS[quizTrack].stations.length;

        // 成績記在「實際考的那一條路線的那一週」；只有通過「目前這一週」才往前解鎖
        Store.saveWeeklyTest(key, percent);
        // 每場交卷 +10；該週第一次及格再 +30（只發一次）
        const firstPass = percent >= 70 && !hasEvent(`pass:${key}`);
        const gained = firstPass
            ? awardXP(XP.quiz + XP.pass, `pass:${key}`, '週測首次及格')
            : awardXP(XP.quiz, null, '週測交卷');
        lastGained = gained;
        if (percent >= 70 && quizWeek === currentWeek && currentWeek < lastWeek) {
            setTrackWeek(quizTrack, currentWeek + 1);
            resultMessage = `已解鎖第 ${currentWeek + 1} 週「${getStation(currentWeek + 1, quizTrack).name}」！`;
        } else if (percent >= 70) {
            resultMessage = quizWeek === lastWeek && quizWeek === currentWeek
                ? `${TRACKS[quizTrack].name} 12 站全部通過，可以換下一條路線。`
                : '複習通過（只更新這一週的最佳成績）。';
        } else {
            resultMessage = '需要 70% 以上才能解鎖下一週，先去單字卡複習這週的詞再來。';
        }

        const main = document.getElementById('main-content');
        if (main) main.innerHTML = renderQuizResult();
    } else {
        const main = document.getElementById('main-content');
        if (main) main.innerHTML = renderQuiz();
    }
}

export function resetQuiz() {
    quizQuestions = [];
    currentQuestion = 0;
    score = 0;
    quizWeek = null;
    quizTrack = 'N4';
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderReview();
}
