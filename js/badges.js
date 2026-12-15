import { BADGES, getEarnedBadges, icon } from './game.js';
import { escapeHTML } from './utils.js';

const SHAPES = {
    circle: '<circle cx="48" cy="48" r="41"/><circle cx="48" cy="48" r="35" stroke-dasharray="2 3"/>',
    octagon: '<path d="M29 7h38l22 23v36L67 89H29L7 66V30Z"/><path d="M32 13h32l19 19v32L64 83H32L13 64V32Z" stroke-dasharray="3 2"/>',
    shield: '<path d="m48 5 37 17v34c0 15-19 29-37 36-18-7-37-21-37-36V22Z"/><path d="m48 12 31 14v29c0 12-17 25-31 31-14-6-31-19-31-31V26Z" stroke-dasharray="3 2"/>',
};

function seal(b) {
    return `<svg class="seal-art" viewBox="0 0 96 96" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4">${SHAPES[b.shape]}</g><use href="#i-${b.icon}" x="31" y="22" width="34" height="34" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M31 62h34m-30 3h26" stroke="currentColor"/><text x="48" y="77" font-family="monospace" font-size="9" text-anchor="middle" fill="currentColor">JT・${String(b.no).padStart(2, '0')}</text></svg>`;
}

export function renderBadges() {
    const earned = getEarnedBadges();
    const count = BADGES.filter(b => earned[b.id]).length;
    return `
    <div class="view">
        <header class="page-heading"><div><div class="overline">${icon('stamp')} 東京出差線</div><h1>車站集章冊</h1><p class="page-sub">每一枚印章都記下一次真正用過日語的經驗。</p></div></header>
        <div class="slab collection">${icon('stamp')}<div class="meter"><strong>已收集的印章</strong><progress value="${count}" max="${BADGES.length}" aria-label="印章收集進度"></progress></div><span class="mono">${count} / ${BADGES.length}</span></div>
        <ul class="badges">
            ${BADGES.map(b => {
                const got = earned[b.id];
                return `<li class="slab badge-card ${got ? 'earned' : ''}">${seal(b)}<h2>${escapeHTML(b.name)}</h2><p>${escapeHTML(b.desc)}</p><span class="badge-state">${icon(got ? 'check' : 'lock')}${got ? `已蓋章 · ${escapeHTML(got.slice(5).replace('-', '/'))}` : '待收集'}</span></li>`;
            }).join('')}
        </ul>
    </div>`;
}
