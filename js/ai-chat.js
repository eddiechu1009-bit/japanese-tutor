import { Store } from './store.js';
import { getToday, escapeHTML } from './utils.js';
import { speak, startListening, stopListening, isRecognitionSupported, getVoiceLang, toggleVoiceLang } from './speech.js';
import { awardXP, XP } from './game.js';

// 2026-12-15 核對 Groq Rate Limits 頁：免費方案的聊天模型是這三個（每個模型每天約 100 次請求）。
// 舊預設 llama-3.3-70b-versatile 已不在免費清單。
const FREE_MODELS = [
    { id: 'openai/gpt-oss-120b', label: 'gpt-oss-120b（預設）' },
    { id: 'openai/gpt-oss-20b', label: 'gpt-oss-20b（較快）' },
    { id: 'qwen/qwen3.8-27b', label: 'qwen3.8-27b' },
];
const DEFAULT_MODEL = FREE_MODELS[0].id;
const GROQ_BASE = 'https://api.groq.com/openai/v1/chat/completions';
const KEY_STORAGE = 'jt_groq_key';
let voiceTimeout = null;
const MODEL_STORAGE = 'jt_groq_model';

function getModel() {
    return localStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL;
}

// 推理型模型會先「思考」再回答；思考也吃 max_tokens，額度太小會回空白
function requestOptions(model, maxTokens) {
    const opts = { max_tokens: maxTokens };
    if (model.startsWith('openai/gpt-oss')) opts.reasoning_effort = 'low';
    if (model.startsWith('qwen/')) opts.reasoning_format = 'hidden';
    return opts;
}

function stripThinking(text) {
    return String(text || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

const TOPICS = [
    {
        id: 'free',
        icon: '💬',
        title: '自由對話',
        title_jp: 'フリートーク',
        desc: '跟老師聊任何主題',
        prompt: '生徒が自由に話したいトピックを選びます。何について話したいか聞いてください。',
    },
    {
        id: 'intro',
        icon: '🤝',
        title: '自我介紹',
        title_jp: '自己紹介',
        desc: '練習商務場合的自我介紹',
        prompt: '今日のテーマは「自己紹介」です。ビジネスの場面で使える自己紹介を練習しましょう。まず、簡単な場面を設定して（例：新しい取引先との初対面）、生徒に自己紹介をさせてください。',
    },
    {
        id: 'email',
        icon: '📧',
        title: '商務郵件',
        title_jp: 'ビジネスメール',
        desc: '學習郵件的敬語與格式',
        prompt: '今日のテーマは「ビジネスメール」です。メールの書き方（件名、挨拶、本文、結び）を練習しましょう。具体的な場面を設定して（例：会議の日程調整、お礼メール）、生徒にメールを書かせてください。',
    },
    {
        id: 'phone',
        icon: '📞',
        title: '電話應對',
        title_jp: '電話対応',
        desc: '接電話、轉接、留言',
        prompt: '今日のテーマは「電話対応」です。電話の受け方、取り次ぎ、伝言の預かり方を練習しましょう。あなたが電話をかける側の役を演じて、生徒に対応させてください。',
    },
    {
        id: 'meeting',
        icon: '🏢',
        title: '會議發言',
        title_jp: '会議',
        desc: '提案、贊成、反對、總結',
        prompt: '今日のテーマは「会議」です。会議での発言（提案、賛成、反対、質問、まとめ）を練習しましょう。会議の場面を設定して、生徒に発言させてください。',
    },
    {
        id: 'keigo',
        icon: '🎌',
        title: '敬語特訓',
        title_jp: '敬語',
        desc: '尊敬語、謙讓語、丁寧語',
        prompt: '今日のテーマは「敬語」です。尊敬語、謙譲語、丁寧語の使い分けを練習しましょう。普通の文を提示して、生徒に正しい敬語に変換させてください。間違えたら丁寧に説明してください。',
    },
    {
        id: 'negotiate',
        icon: '💼',
        title: '商業談判',
        title_jp: '交渉',
        desc: '價格協商、條件討論',
        prompt: '今日のテーマは「交渉・ネゴシエーション」です。価格交渉、条件の提示、譲歩の表現を練習しましょう。あなたが取引先の役を演じて、生徒と交渉してください。',
    },
    {
        id: 'travel',
        icon: '✈️',
        title: '日本出差',
        title_jp: '出張',
        desc: '飯店、交通、餐廳用語',
        prompt: '今日のテーマは「日本出張」です。ホテルのチェックイン、タクシー、レストランでの注文など、出張中に使う日本語を練習しましょう。場面を設定してロールプレイしてください。',
    },
];

const BASE_SYSTEM = `あなたは日本語会話パートナーです。生徒は台湾人ビジネスパーソン（N4〜N3レベル）。

【最重要ルール：出力フォーマット】
毎回のメッセージは必ずこの形式で出力してください：
- 日本語を1〜2文だけ書く
- 改行して「→」の後に繁體中文の翻訳を書く
- それ以上書かない

例：
自己紹介をお願いします。
→ 請自我介紹。

例（訂正時）：
✗ 田中さんと申します → ✓ 田中と申します。
→ 介紹自己時名字不加「さん」
次は、部署を言ってみてください。
→ 接下來，試著說你的部門。

【ルール】
1. 毎回1〜2文のみ。長い説明は絶対しない。
2. 生徒が間違えた場合のみ、✗と✓で短く訂正し、1行で中文説明。
3. 生徒が中国語で書いたら、日本語でどう言うかを1文で示す。
4. 文法説明は不要（訂正の1行中文のみ）。
5. 会話のテンポを重視。質問を投げて相手に話させる。
6. 難しい漢字にはふりがなを（）で付ける。`;

let chatHistory = [];
let isLoading = false;
let isRecording = false;
let currentTopic = null;
let sessionSummary = null;
let apiKey = '';
let chatSession = 0;          // 換主題、離開頁面就 +1；晚到的回覆／語音結果若不是這一輪就丟掉
let summaryId = null;

// 舊版支援網址帶 ?key=，key 會留在瀏覽紀錄與分享連結裡。現在不再讀取，並把它從網址移除。
(function migrateModel() {
    try { if (localStorage.getItem(MODEL_STORAGE) === 'llama-3.3-70b-versatile') localStorage.removeItem(MODEL_STORAGE); } catch { /* ignore */ }
})();

(function stripKeyFromURL() {
    try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('key')) {
            url.searchParams.delete('key');
            history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
            sessionStorage.setItem('jt_key_url_notice', '1');
        }
    } catch { /* ignore */ }
})();

function getApiKey() {
    if (apiKey) return apiKey;
    apiKey = localStorage.getItem(KEY_STORAGE) || sessionStorage.getItem(KEY_STORAGE) || '';
    return apiKey;
}

function saveApiKey(key, remember) {
    apiKey = key;
    localStorage.removeItem(KEY_STORAGE);
    sessionStorage.removeItem(KEY_STORAGE);
    (remember ? localStorage : sessionStorage).setItem(KEY_STORAGE, key);
}

export function clearApiKey() {
    apiKey = '';
    localStorage.removeItem(KEY_STORAGE);
    sessionStorage.removeItem(KEY_STORAGE);
}

function friendlyError(status, message) {
    if (status === 401) return 'API Key 無效或已被刪除。請到「管理 API Key」重新貼上。';
    if (status === 429) return `「${getModel()}」的免費額度暫時用完（每分鐘／每天有上限）。等一下再試，或到「管理 API Key」換另一個模型。`;
    if (status === 404 || /model/i.test(message || '')) return `模型「${getModel()}」無法使用，可能已下架。請到「管理 API Key」換一個模型。`;
    return message || `API error ${status}`;
}

function getSystemPrompt() {
    const topicPrompt = currentTopic ? currentTopic.prompt : '';
    return `${BASE_SYSTEM}\n\n今日のテーマ: ${topicPrompt}\n\n最初のメッセージ: テーマに合わせて簡単に挨拶し、練習を始めてください。`;
}

async function callLLM(messages) {
    const key = getApiKey();
    if (!key) throw new Error('NO_KEY');

    const body = {
        model: getModel(),
        messages: [
            { role: 'system', content: getSystemPrompt() },
            ...messages
        ],
        temperature: 0.8,
        ...requestOptions(getModel(), 1024),
    };

    const res = await fetch(GROQ_BASE, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(friendlyError(res.status, err.error?.message));
    }

    const data = await res.json();
    return stripThinking(data.choices?.[0]?.message?.content) || '（沒有收到回覆，請再送一次）';
}

// 先跳脫再加格式：AI 回覆或使用者貼上的文字裡如果有 HTML，只會被當成文字顯示
function formatMessage(text) {
    return escapeHTML(text)
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/^(→.*)$/gm, '<span class="ai-translation">$1</span>')
        .replace(/^(✗.*)$/gm, '<span class="ai-wrong">$1</span>')
        .replace(/^(✓.*)$/gm, '<span class="ai-correct">$1</span>')
        .replace(/\n/g, '<br>');
}

function renderMessages() {
    if (chatHistory.length === 0) return '';
    return chatHistory.map(m => {
        const isUser = m.role === 'user';
        return `
        <div class="ai-bubble ai-bubble--${isUser ? 'user' : 'ai'}">
            <div class="ai-bubble__content">
                ${formatMessage(m.content)}
            </div>
            ${!isUser ? `
            <button class="audio-btn ai-bubble__speak" onclick="window.JT.speakAI(this)" data-text="${escapeHTML(m.content.replace(/[（）\(\)]/g, '').split('\n').filter(l => !l.trim().startsWith('→')).join(' '))}" aria-label="播放這句日文">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>
            </button>
            ` : ''}
        </div>
        `;
    }).join('');
}

export function quickStart() {
    const topics = TOPICS.filter(t => t.id !== 'free');
    const random = topics[Math.floor(Math.random() * topics.length)];
    selectAITopic(random.id);
}

function renderTopicSelect() {
    return `
    <div class="view">
        <div class="view__header">
            <div class="view__title">AI 對話教室</div>
            <div class="view__subtitle">選擇今天要練習的主題</div>
        </div>

        <div class="ai-quick-start" onclick="window.JT.quickStart()">
            <div class="ai-quick-start__icon">⚡</div>
            <div class="ai-quick-start__body">
                <div class="ai-quick-start__title">5 分鐘快練</div>
                <div class="ai-quick-start__desc">隨機主題，直接開始</div>
            </div>
        </div>

        <div style="text-align:right;margin:0 0 var(--space-3,12px)">
            <button class="btn btn--ghost btn--sm" onclick="window.JT.changeGeminiKey()">🔑 管理 API Key</button>
        </div>

        <div class="ai-topic-grid">
            ${TOPICS.map(t => `
            <div class="ai-topic-card" onclick="window.JT.selectAITopic('${t.id}')">
                <div class="ai-topic-card__icon">${t.icon}</div>
                <div class="ai-topic-card__body">
                    <div class="ai-topic-card__title">${t.title}</div>
                    <div class="ai-topic-card__jp">${t.title_jp}</div>
                    <div class="ai-topic-card__desc">${t.desc}</div>
                </div>
            </div>
            `).join('')}
        </div>
    </div>
    `;
}

export function renderAIChat() {
    const key = getApiKey();

    if (!key) {
        return renderKeySetup();
    }

    if (!currentTopic) {
        return renderTopicSelect();
    }

    return `
    <div class="view ai-chat-view">
        <div class="ai-chat-header">
            <div class="ai-chat-header__info">
                <button class="ai-chat-header__back" onclick="window.JT.backToTopics()">←</button>
                <span class="ai-chat-header__icon">${currentTopic.icon}</span>
                <span class="ai-chat-header__title">${escapeHTML(currentTopic.title)}</span>
            </div>
            <div class="ai-chat-header__actions">
                <button class="btn btn--ghost btn--sm" onclick="window.JT.endSession()">結束練習</button>
                <button class="btn btn--ghost btn--sm" onclick="window.JT.resetAIChat()">重新開始</button>
            </div>
        </div>

        <div class="ai-chat-messages" id="ai-messages">
            ${renderMessages()}
            ${isLoading ? '<div class="ai-bubble ai-bubble--ai ai-bubble--loading"><div class="typing-dots"><span></span><span></span><span></span></div></div>' : ''}
        </div>

        <div class="ai-chat-input-area">
            <form class="ai-chat-form" onsubmit="event.preventDefault(); window.JT.sendAIMessage()">
                ${isRecognitionSupported() ? `
                <button type="button" class="ai-lang-btn" onclick="window.JT.switchVoiceLang()" title="切換辨識語言">
                    ${getVoiceLang() === 'ja-JP' ? 'JP' : '中'}
                </button>
                <button type="button" class="ai-mic-btn ${isRecording ? 'ai-mic-btn--active' : ''}"
                        onclick="window.JT.toggleVoiceInput()" title="語音輸入">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6 6c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
                </button>
                ` : ''}
                <input type="text" id="ai-user-input" class="ai-chat-input"
                       placeholder="${isRecording ? '🎤 聆聽中...' : '日文或中文都可以...'}" autocomplete="off"
                       ${isLoading ? 'disabled' : ''}>
                <button type="submit" class="ai-send-btn" ${isLoading ? 'disabled' : ''}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                </button>
            </form>
        </div>
    </div>
    `;
}

function renderKeySetup() {
    const urlNotice = sessionStorage.getItem('jt_key_url_notice');
    return `
    <div class="view">
        <div class="ai-setup" style="max-width:560px;margin:0 auto;text-align:left">
            <div class="ai-setup__icon" style="text-align:center">🤖</div>
            <div class="ai-setup__title" style="text-align:center">AI 對話教室：先放你自己的 API Key</div>
            <div class="ai-setup__desc" style="text-align:center">每個人用自己的免費 Groq 帳號（免費方案就夠用），設定一次就好。</div>

            ${urlNotice ? `<div class="card" style="padding:12px;margin:12px 0;border-left:3px solid var(--coral)">
                網址裡的 key 已移除、沒有儲存。用網址帶 key 會留在瀏覽紀錄和分享連結裡，請改用下面的方式貼上；如果那個連結曾經傳給別人，建議到 Groq 刪掉那把 key 重建一把。
            </div>` : ''}

            <details open class="card" style="padding:12px 16px;margin:12px 0">
                <summary style="cursor:pointer;font-weight:700">📘 3 分鐘取得免費 Key（第一次用請看）</summary>
                <ol style="margin:10px 0 0;padding-left:22px;line-height:1.9;list-style:decimal">
                    <li>打開 <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" style="color:var(--accent-light,#a5b4fc);text-decoration:underline">console.groq.com/keys ↗</a>，用 Google 帳號或 email 登入（免費）。</li>
                    <li>按 <b>Create API Key</b>，名稱隨便取（例如 japanese）。</li>
                    <li>複製畫面上 <code>gsk_</code> 開頭的那串字。<b>它只會顯示一次</b>，關掉就看不到了（沒關係，再建一把就好）。</li>
                    <li>貼到下面的框，按「開始學習」。</li>
                </ol>
                <div style="font-size:13px;opacity:.85;margin-top:8px;line-height:1.7">
                    • 免費方案每個模型每天約 100 次對話（2026-12 查核），一次 5–10 分鐘練習大約用 15–30 次；用完可以在下面換另一個模型，或明天再練。<br>
                    • 手機和電腦要各貼一次（key 只存在那台裝置的瀏覽器）。
                </div>
            </details>

            <div class="ai-setup__form" style="flex-direction:column;align-items:stretch;gap:8px">
                <label for="api-key-input" style="font-size:14px">你的 Groq API Key</label>
                <input type="password" id="api-key-input" class="ai-input" placeholder="gsk_..." value="" autocomplete="off" spellcheck="false">
                <label style="font-size:14px;display:flex;gap:6px;align-items:center">
                    <input type="checkbox" id="api-key-remember" checked> 記住在這台裝置（共用電腦請取消勾選，關掉分頁就會忘記）
                </label>
                <label for="api-model-input" style="font-size:14px">模型</label>
                <select id="api-model-input" class="ai-input">
                    ${FREE_MODELS.map(m => `<option value="${m.id}" ${m.id === getModel() ? 'selected' : ''}>${m.label}</option>`).join('')}
                    ${FREE_MODELS.some(m => m.id === getModel()) ? '' : `<option value="${escapeHTML(getModel())}" selected>${escapeHTML(getModel())}（自訂）</option>`}
                </select>
                <div style="font-size:12px;opacity:.75">出現「額度用完」或「模型無法使用」時，換一個模型就好。</div>
                <button class="btn btn--primary" onclick="window.JT.saveGeminiKey()">開始學習</button>
            </div>

            <div class="ai-setup__note" style="line-height:1.7;margin-top:12px">
                🔒 <b>資料會去哪裡</b>：key 只存在你的瀏覽器，這個網站沒有後端、收不到你的 key。<br>
                但練習時，你輸入的內容和對話紀錄會<b>直接送到 Groq</b> 產生回覆，所以不要輸入公司機密或個人資料。<br>
                key 請勿分享給別人；外洩的話到 Groq 同一頁刪掉、重建一把即可。
            </div>
        </div>
    </div>
    `;
}

const SUMMARY_PROMPT = `今までの会話を振り返って、以下のJSON形式で学習レポートを作成してください。他のテキストは一切出力しないでください。JSONのみ出力してください。

{
  "expressions": [
    {"jp": "学んだ表現", "reading": "よみがな", "zh": "中文意思"}
  ],
  "corrections": [
    {"wrong": "生徒の間違い", "correct": "正しい表現", "explanation": "中文で簡潔に説明"}
  ],
  "feedback": "今日の練習について一言アドバイス（中国語繁體で）"
}

注意：
- expressions: 今日の会話で教えた新しい表現（最大5個）
- corrections: 生徒が間違えた箇所（最大5個、なければ空配列）
- feedback: 1〜2文の励ましとアドバイス`;

function renderSummary() {
    if (!sessionSummary) return '';
    const s = sessionSummary;
    return `
    <div class="view">
        <div class="ai-summary">
            <div class="ai-summary__header">
                <div class="ai-summary__icon">📝</div>
                <div class="ai-summary__title">今日の学習レポート</div>
            </div>

            ${s.expressions && s.expressions.length > 0 ? `
            <div class="ai-summary__section">
                <div class="ai-summary__section-title">✨ 學到的新表達</div>
                <div class="ai-summary__list">
                    ${s.expressions.map((e, i) => `
                    <div class="ai-summary__item">
                        <div class="ai-summary__item-main">
                            <span class="ai-summary__jp" lang="ja">${escapeHTML(e.jp)}</span>
                            <span class="ai-summary__reading">${escapeHTML(e.reading || '')}</span>
                        </div>
                        <div class="ai-summary__zh">${escapeHTML(e.zh)}</div>
                        <button class="btn btn--ghost btn--sm ai-summary__add" onclick="window.JT.addToSRS(${i}, 'expression')">+ 加入複習</button>
                    </div>
                    `).join('')}
                </div>
            </div>
            ` : ''}

            ${s.corrections && s.corrections.length > 0 ? `
            <div class="ai-summary__section">
                <div class="ai-summary__section-title">🔧 錯誤修正</div>
                <div class="ai-summary__list">
                    ${s.corrections.map((c, i) => `
                    <div class="ai-summary__item ai-summary__item--correction">
                        <div class="ai-summary__wrong" lang="ja">✗ ${escapeHTML(c.wrong)}</div>
                        <div class="ai-summary__correct" lang="ja">✓ ${escapeHTML(c.correct)}</div>
                        <div class="ai-summary__explanation">${escapeHTML(c.explanation)}</div>
                        <button class="btn btn--ghost btn--sm ai-summary__add" onclick="window.JT.addToSRS(${i}, 'correction')">+ 加入複習</button>
                    </div>
                    `).join('')}
                </div>
            </div>
            ` : ''}

            ${s.feedback ? `
            <div class="ai-summary__section">
                <div class="ai-summary__section-title">💬 老師的話</div>
                <div class="ai-summary__feedback">${escapeHTML(s.feedback)}</div>
            </div>
            ` : ''}

            <div class="ai-summary__actions">
                <button class="btn btn--primary" onclick="window.JT.backToTopics()">選擇新主題</button>
                <button class="btn btn--ghost" onclick="window.JT.addAllToSRS()">全部加入複習</button>
            </div>
        </div>
    </div>
    `;
}

export async function endSession() {
    if (chatHistory.length < 2) {
        backToTopics();
        return;
    }

    const session = chatSession;
    const topic = currentTopic;
    isLoading = true;
    refreshChat();

    try {
        const summaryMessages = [
            ...chatHistory,
            { role: 'user', content: SUMMARY_PROMPT }
        ];

        const key = getApiKey();
        const body = {
            model: getModel(),
            messages: [
                { role: 'system', content: 'あなたは日本語教師です。指示通りにJSONのみを出力してください。' },
                ...summaryMessages
            ],
            temperature: 0.3,
            ...requestOptions(getModel(), 2048),
        };

        const res = await fetch(GROQ_BASE, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${key}`,
            },
            body: JSON.stringify(body),
        });

        if (!res.ok) throw new Error('API error');

        const data = await res.json();
        const raw = stripThinking(data.choices?.[0]?.message?.content);
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        sessionSummary = normalizeSummary(jsonMatch ? JSON.parse(jsonMatch[0]) : { feedback: raw });
    } catch (e) {
        sessionSummary = normalizeSummary({ feedback: '⚠️ 學習報告產生失敗（對話紀錄仍算今天有練習）。' });
    }

    isLoading = false;
    if (session !== chatSession) return;   // 等待期間已換主題或離開頁面
    summaryId = Date.now().toString(36);
    Store.logAISession(getToday(), topic.id, sessionSummary.corrections.length);
    awardXP(XP.ai, `ai:${summaryId}`, 'AI 對話');
    if (location.hash !== '#ai-chat') return;
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderSummary();
}

// 模型回的 JSON 不一定照格式：只留字串欄位、陣列最多 5 筆
function normalizeSummary(s) {
    const str = v => (typeof v === 'string' ? v : v == null ? '' : String(v));
    const arr = v => (Array.isArray(v) ? v.slice(0, 5) : []);
    return {
        expressions: arr(s?.expressions).map(e => ({ jp: str(e?.jp), reading: str(e?.reading), zh: str(e?.zh) })).filter(e => e.jp),
        corrections: arr(s?.corrections).map(c => ({ wrong: str(c?.wrong), correct: str(c?.correct), explanation: str(c?.explanation) })).filter(c => c.correct),
        feedback: str(s?.feedback),
    };
}

function saveCustomCard(card) {
    let customCards = [];
    try { customCards = JSON.parse(localStorage.getItem('jt_custom_cards') || '[]'); } catch { customCards = []; }
    if (!Array.isArray(customCards)) customCards = [];
    if (customCards.some(c => c && c.id === card.id)) return false;   // 同一張不重複加
    customCards.push(card);
    localStorage.setItem('jt_custom_cards', JSON.stringify(customCards));
    return true;
}

export function addToSRS(index, type, btnEl) {
    if (!sessionSummary) return;
    const item = type === 'expression'
        ? sessionSummary.expressions[index]
        : sessionSummary.corrections[index];
    if (!item) return;

    const cardId = `ai-${summaryId || 'x'}-${type}-${index}`;   // 穩定 ID：單張加過再按「全部」也不會重複
    const card = {
        id: cardId,
        word: type === 'expression' ? item.jp : item.correct,
        reading: type === 'expression' ? (item.reading || '') : '',
        meaning_zh: type === 'expression' ? item.zh : item.explanation,
        example: type === 'expression' ? item.jp : item.correct,
        example_zh: type === 'expression' ? item.zh : item.explanation,
        tags: ['ai-learned'],
    };
    saveCustomCard(card);

    const btn = btnEl || (typeof event !== 'undefined' ? event?.target : null);
    if (btn) {
        btn.textContent = '✓ 已加入';
        btn.disabled = true;
        btn.classList.add('ai-summary__added');
    }
}

export function addAllToSRS() {
    if (!sessionSummary) return;
    const expressions = sessionSummary.expressions || [];
    const corrections = sessionSummary.corrections || [];

    expressions.forEach((_, i) => addToSRS(i, 'expression', document.querySelectorAll('.ai-summary__add')[i] || null));
    corrections.forEach((_, i) => addToSRS(i, 'correction', document.querySelectorAll('.ai-summary__add')[expressions.length + i] || null));

    const btn = event?.target;
    if (btn) {
        btn.textContent = '✓ 全部已加入';
        btn.disabled = true;
    }
}

export function selectAITopic(topicId) {
    chatSession++;
    currentTopic = TOPICS.find(t => t.id === topicId) || null;
    if (!currentTopic) return;
    chatHistory = [];
    sessionSummary = null;
    isLoading = false;
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderAIChat();
    startConversation();
}

export function backToTopics() {
    chatSession++;
    stopVoice();
    currentTopic = null;
    chatHistory = [];
    sessionSummary = null;
    isLoading = false;
    const main = document.getElementById('main-content');
    if (main) main.innerHTML = renderAIChat();
}

export async function sendAIMessage() {
    const input = document.getElementById('ai-user-input');
    const text = input?.value?.trim();
    if (!text || isLoading) return;

    input.value = '';
    await sendText(text);
}

async function sendText(text) {
    const session = chatSession;
    chatHistory.push({ role: 'user', content: text });
    isLoading = true;
    refreshChat();

    try {
        const reply = await callLLM(chatHistory);
        if (session !== chatSession) return;
        chatHistory.push({ role: 'assistant', content: reply });
    } catch (e) {
        if (session !== chatSession) return;
        if (e.message === 'NO_KEY') {
            chatHistory.pop();
            apiKey = '';
        } else {
            chatHistory.push({ role: 'assistant', content: `⚠️ ${e.message}` });
        }
    }

    isLoading = false;
    refreshChat();
}

export async function sendAISuggestion(text) {
    if (isLoading) return;
    await sendText(text);
}

export function resetAIChat() {
    chatSession++;
    stopVoice();
    chatHistory = [];
    isLoading = false;
    refreshChat();
    startConversation();
}

export function saveGeminiKey() {
    const input = document.getElementById('api-key-input');
    const key = input?.value?.trim();
    if (!key) return;
    if (!/^gsk_[A-Za-z0-9]{20,}$/.test(key) && !confirm('這看起來不像 Groq 的 key（通常是 gsk_ 開頭）。還是要用這把嗎？')) return;
    const remember = document.getElementById('api-key-remember')?.checked !== false;
    const model = document.getElementById('api-model-input')?.value?.trim();
    if (model && model !== DEFAULT_MODEL) localStorage.setItem(MODEL_STORAGE, model);
    else localStorage.removeItem(MODEL_STORAGE);
    saveApiKey(key, remember);
    sessionStorage.removeItem('jt_key_url_notice');
    refreshChat();
}

// 「管理 API Key」：清掉目前的 key，回到設定畫面（含教學）
export function changeGeminiKey() {
    if (getApiKey() && !confirm('要清除這台裝置上的 API Key，重新設定嗎？')) return;
    chatSession++;
    stopVoice();
    clearApiKey();
    chatHistory = [];
    currentTopic = null;
    refreshChat();
}

// 離開 AI 教室時由路由呼叫：停止錄音與計時器，晚到的結果不會再送出或蓋掉別頁
export function leaveAIChat() {
    chatSession++;
    stopVoice();
    isLoading = false;
}

function stopVoice() {
    if (voiceTimeout) { clearTimeout(voiceTimeout); voiceTimeout = null; }
    if (isRecording) {
        isRecording = false;
        try { stopListening(); } catch { /* ignore */ }
    }
}

export function speakAI(btn) {
    const text = btn?.dataset?.text;
    if (text) speak(text);
}

export function switchVoiceLang() {
    toggleVoiceLang();
    refreshChat();
}


export function toggleVoiceInput() {
    if (isRecording) {
        stopListening();
        isRecording = false;
        if (voiceTimeout) { clearTimeout(voiceTimeout); voiceTimeout = null; }
        updateMicUI();
        return;
    }

    isRecording = true;
    updateMicUI();
    const session = chatSession;

    voiceTimeout = setTimeout(() => {
        if (isRecording && session === chatSession) {
            stopListening();
            isRecording = false;
            chatHistory.push({ role: 'assistant', content: '⚠️ 語音辨識逾時（10秒），請再試一次。\n\n提示：按下麥克風後請立刻說話。' });
            forceRender();
        }
    }, 10000);

    startListening((result) => {
        if (session !== chatSession || location.hash !== '#ai-chat') return;   // 已離開或換主題
        if (voiceTimeout) { clearTimeout(voiceTimeout); voiceTimeout = null; }
        const wasManualStop = !isRecording;
        isRecording = false;
        updateMicUI();
        if (result.error) {
            if (wasManualStop || result.error === 'aborted') return;
            const errMsg = `語音辨識失敗: ${result.error}`;
            chatHistory.push({ role: 'assistant', content: `⚠️ ${errMsg}\n\n可能原因：\n• 請確認已允許麥克風權限\n• 需使用 HTTPS 網頁\n• 請對著麥克風說話` });
            forceRender();
            return;
        }
        const text = result.results?.[0]?.text || '';
        if (text) {
            if (isLoading) return;
            sendText(text);
        } else if (!wasManualStop) {
            chatHistory.push({ role: 'assistant', content: '⚠️ 沒有偵測到語音，請再試一次。' });
            forceRender();
        }
    });
}

function forceRender() {
    const main = document.getElementById('main-content');
    if (main && location.hash === '#ai-chat') {
        main.innerHTML = renderAIChat();
        scrollToBottom();
    }
}

function updateMicUI() {
    const btn = document.querySelector('.ai-mic-btn');
    const input = document.getElementById('ai-user-input');
    if (btn) {
        btn.classList.toggle('ai-mic-btn--active', isRecording);
    }
    if (input) {
        input.placeholder = isRecording ? '🎤 聆聽中...' : '日文或中文都可以...';
    }
}

async function startConversation() {
    if (chatHistory.length > 0 || !currentTopic || !getApiKey()) return;
    const session = chatSession;
    isLoading = true;
    refreshChat();

    try {
        chatHistory.push({ role: 'user', content: 'こんにちは、先生。よろしくお願いします。今日のテーマを始めましょう。' });
        const reply = await callLLM(chatHistory);
        if (session !== chatSession) return;
        chatHistory.push({ role: 'assistant', content: reply });
    } catch (e) {
        if (session !== chatSession) return;
        chatHistory.push({ role: 'assistant', content: `⚠️ 連線錯誤：${e.message}` });
    }

    isLoading = false;
    refreshChat();
}

function refreshChat() {
    const main = document.getElementById('main-content');
    if (main && location.hash === '#ai-chat') {
        main.innerHTML = renderAIChat();
        scrollToBottom();
    }
}

function scrollToBottom() {
    setTimeout(() => {
        const container = document.getElementById('ai-messages');
        if (container) container.scrollTop = container.scrollHeight;
    }, 50);
}

export function initAIChat() {
    if (getApiKey() && !currentTopic) {
        refreshChat();
    }
}
