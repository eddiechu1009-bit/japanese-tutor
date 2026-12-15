import { renderDashboard } from './dashboard.js';
import { renderFlashcard, flipCard, rateCard, resetSession, speakWord, speakWordSlow, speakExample, speakExampleSlow, setAutoplay, autoplayCurrent } from './flashcard.js';
import { renderBadges } from './badges.js';
import { injectSprite } from './icons.js';
import { toggleSound, renderSoundButton, checkBadges, chooseTrack as pickTrack, TRACKS, toast } from './game.js';

function chooseTrack(id) {
    pickTrack(id);
    if (location.hash && location.hash !== '#dashboard') location.hash = '#dashboard';
    else navigate();
    toast(`已選擇 ${TRACKS[id].name}（${id}），從第 1 站出發`);
}
import { renderDialogue, openDialogue, closeDialogue, revealLine, completeDialogue, switchDialogueTab } from './dialogue.js';
import { renderProgress, exportBackup, importBackup, switchTrack } from './progress.js';
import { renderReview, startReview, answerQuiz, nextQuestion, resetQuiz } from './review.js';
import { renderJLPT, selectJLPTLevel, backToJLPTOverview, backToJLPTLevel, startJLPTExam, answerJLPT, nextJLPTQuestion } from './jlpt.js';
import { renderAIChat, sendAIMessage, sendAISuggestion, resetAIChat, saveGeminiKey, changeGeminiKey, speakAI, initAIChat, toggleVoiceInput, selectAITopic, backToTopics, endSession, addToSRS, addAllToSRS, switchVoiceLang, quickStart, leaveAIChat } from './ai-chat.js';
import { speak, speakSlow, startListening, stopListening } from './speech.js';

const routes = {
    '': renderDashboard,
    '#dashboard': renderDashboard,
    '#flashcard': renderFlashcard,
    '#dialogue': renderDialogue,
    '#ai-chat': renderAIChat,
    '#progress': renderProgress,
    '#review': renderReview,
    '#jlpt': renderJLPT,
    '#badges': renderBadges,
};

const TITLES = { '#flashcard': '單字卡', '#dialogue': '情境對話', '#ai-chat': 'AI 教室', '#progress': '路線', '#review': '週測', '#jlpt': 'JLPT', '#badges': '集章冊' };

let lastHash = null;

function navigate() {
    const hash = location.hash || '';
    if (lastHash === '#ai-chat' && hash !== '#ai-chat') leaveAIChat();
    lastHash = hash;
    const renderer = routes[hash] || renderDashboard;
    const main = document.getElementById('main-content');
    if (main) {
        main.innerHTML = renderer();
    }
    updateActiveNav(routes[hash] ? (hash || '#dashboard') : '#dashboard');
    document.title = `${TITLES[hash] || '今日手帳'}｜通勤日語`;
    window.scrollTo(0, 0);
    if (hash === '#ai-chat') initAIChat();
    if (hash === '#flashcard') autoplayCurrent();
}

function updateActiveNav(hash) {
    document.querySelectorAll('.nav__link').forEach(link => {
        const href = link.getAttribute('href');
        const on = href === hash;
        link.classList.toggle('active', on);
        if (on) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });
}

window.addEventListener('hashchange', navigate);

window.addEventListener('DOMContentLoaded', () => {
    injectSprite();
    renderSoundButton();
    checkBadges();          // 舊使用者第一次打開新版：依現有紀錄補蓋印章
    navigate();
});

window.JT = {
    flipCard,
    rateCard,
    resetSession,
    speakWord,
    speakWordSlow,
    speakExample,
    speakExampleSlow,
    setAutoplay,
    toggleSound,
    speak,
    speakSlow,
    startListening,
    stopListening,
    openDialogue,
    closeDialogue,
    revealLine,
    completeDialogue,
    switchDialogueTab,
    startReview,
    answerQuiz,
    nextQuestion,
    resetQuiz,
    selectJLPTLevel,
    backToJLPTOverview,
    backToJLPTLevel,
    startJLPTExam,
    answerJLPT,
    nextJLPTQuestion,
    sendAIMessage,
    sendAISuggestion,
    resetAIChat,
    saveGeminiKey,
    changeGeminiKey,
    speakAI,
    toggleVoiceInput,
    selectAITopic,
    backToTopics,
    endSession,
    addToSRS,
    addAllToSRS,
    switchVoiceLang,
    quickStart,
    exportBackup,
    switchTrack,
    chooseTrack,
    importBackup,
};

window.addEventListener('keydown', (e) => {
    const hash = location.hash;
    if (hash === '#flashcard') {
        // 焦點在按鈕、連結、輸入框時不攔截，讓鍵盤操作照常
        const t = e.target;
        if (t && (t.closest?.('a, button, input, textarea, select, [contenteditable="true"]'))) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            flipCard();
        }
        if (e.key === '1') rateCard(1);
        if (e.key === '2') rateCard(2);
        if (e.key === '3') rateCard(3);
        if (e.key === '4') rateCard(4);
    }
});
