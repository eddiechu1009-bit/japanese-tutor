// 圖示與站舍插畫（來自 design/mockup.html，內嵌 SVG，不連外）
const SPRITE = `<svg class="defs" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs><symbol id="i-train" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M8 21l2-3m6 3-2-3M9 6h6"/><path d="M8.5 14h1m5 0h1"/></symbol>
<symbol id="i-book" viewBox="0 0 24 24"><path d="M4 4.5h6c1.2 0 2 .7 2 1.6 0-.9.9-1.6 2-1.6h6v14h-6c-1.1 0-2 .6-2 1.5 0-.9-.9-1.5-2-1.5H4zM12 6v14"/></symbol>
<symbol id="i-route" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.4 6H16a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h7.6"/></symbol>
<symbol id="i-cards" viewBox="0 0 24 24"><path d="m6 6-2 1a2 2 0 0 0-1 2l2 10a2 2 0 0 0 2 1l8-1"/><rect x="8" y="3" width="12" height="15" rx="2"/><path d="M11 8h6m-6 4h4"/></symbol>
<symbol id="i-pencil" viewBox="0 0 24 24"><path d="M13 5H5v15h14v-8m-9 2 1-4 7-7 3 3-7 7-4 1Zm6-9 3 3M8 17h6"/></symbol>
<symbol id="i-stamp" viewBox="0 0 24 24"><path d="M7 13h10l1.5 3.6H5.5L7 13Zm2.5 0c.4-2.4.1-3.9-.9-5.1a4.2 4.2 0 1 1 6.8 0c-1 1.2-1.3 2.7-.9 5.1M5 20h14"/></symbol>
<symbol id="i-soundoff" viewBox="0 0 24 24"><path d="m11 5-5 4H3v6h3l5 4V5ZM16 9l5 6m0-6-5 6"/></symbol>
<symbol id="i-soundon" viewBox="0 0 24 24"><path d="m11 5-5 4H3v6h3l5 4V5ZM15 8c2.3 1.9 2.3 6.1 0 8m3-11c4.3 3.8 4.3 10.2 0 14"/></symbol>
<symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4m9-4v4m-13 3h17m-13 4H10m3.5 0H16"/></symbol>
<symbol id="i-lantern" viewBox="0 0 24 24"><path d="M9 3h6m-6 2h6m-6 13h6m-5 2h4m-2 0v2"/><rect x="5" y="6" width="14" height="11" rx="4.5"/><path d="M9 7c-1 2-1 7 0 9m6-9c1 2 1 7 0 9"/></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6"/></symbol>
<symbol id="i-turn" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="m4.5 12 4.8 4.8L19.5 6.6"/></symbol>
<symbol id="i-talk" viewBox="0 0 24 24"><path d="M5 15.5 3.5 20l5-2h6a6 6 0 0 0 6-6V9a5 5 0 0 0-5-5h-8a5 5 0 0 0-5 5v2c0 2 .9 3.6 2.5 4.5Z"/><path d="M7 9h9m-9 4h6"/></symbol>
<symbol id="i-id" viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="8" cy="11" r="1.6"/><path d="M5.5 15c.8-2.2 4.2-2.2 5 0m3-5h5m-5 4h4"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></symbol>
<symbol id="i-flag" viewBox="0 0 24 24"><path d="M5 21V3m0 1c5-3 9 3 14 0v9c-5 3-9-3-14 0"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="m5.5 3 4 1 1 4-2 1.5c1 2.8 3.1 5 6 6l1.5-2 4 1 1 4c-1.2 4.3-7.2 2.5-12.1-2.4S2 4.1 5.5 3Z"/></symbol>
<symbol id="i-case" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="13" rx="2"/><path d="M8 7V4h8v3M2 12c6 3 14 3 20 0m-11 1h2v3h-2z"/></symbol>
<symbol id="i-mail" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></symbol>
<symbol id="i-star" viewBox="0 0 24 24"><path d="m12 2 2.8 6.8 7.2.8-5.4 4.8 1.5 7-6.1-3.7-6.1 3.7 1.5-7L2 9.6l7.2-.8Z"/></symbol>
<symbol id="i-ticket" viewBox="0 0 24 24"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2"/></symbol>
<symbol id="i-chart" viewBox="0 0 24 24"><path d="M4 20h17M6 16v-4m5 4V8m5 8V4"/></symbol>
<symbol id="i-mic" viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8"/></symbol>
<symbol id="i-repeat" viewBox="0 0 24 24"><path d="M4 11a8 8 0 1 1 1.5 7M4 4v7h7"/></symbol>
<symbol id="i-bookmark" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M19 9c0 4.8-7 12-7 12S5 13.8 5 9a7 7 0 0 1 14 0Z"/><circle cx="12" cy="9" r="2"/></symbol></defs><defs>
  <pattern id="halftone" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.4" cy="1.4" r=".8" fill="#194a3f"/></pattern>
  <pattern id="bricks" width="11" height="6" patternUnits="userSpaceOnUse"><path d="M0 1h6m2 3h3" fill="none" stroke="#235344" stroke-width="1" opacity=".56"/></pattern>
  <pattern id="roof-lines" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M-1 7 7-1" stroke="#8fa894" stroke-width=".9"/></pattern>
  <g id="window"><path d="M0 13V5a4 4 0 0 1 8 0v8z" fill="#244f42"/><path d="M4 2v11m-4-7h8" fill="none" stroke="#dfc29b" stroke-width="1.1"/></g>
  <g id="wing">
    <path d="M0 144h108l7 15H-4Z" fill="#324f44" stroke="#c2c5a6" stroke-width="1.2"/><path d="M0 144h108l7 15H-4Z" fill="url(#roof-lines)"/>
    <path d="M0 159h109v43H0Z" fill="#c89a75"/><path d="M0 159h109v43H0Z" fill="url(#bricks)"/>
    <path d="M0 160h109m-109 20h109m-109 19h109" stroke="#e8d2aa" stroke-width="2.8"/>
    <g fill="#e3c6a0"><path d="M3 160h3v38H3zm24 0h3v38h-3zm26 0h3v38h-3zm26 0h3v38h-3zm24 0h3v38h-3z"/></g>
    <use href="#window" x="11" y="164"/><use href="#window" x="11" y="183"/><use href="#window" x="36" y="164"/><use href="#window" x="36" y="183"/><use href="#window" x="62" y="164"/><use href="#window" x="62" y="183"/><use href="#window" x="88" y="164"/><use href="#window" x="88" y="183"/>
    <g stroke="#d1c8aa" stroke-width="1.2" fill="#324f44"><path d="M9 151l5-6 5 6v5h-10z"/><path d="M37 151l5-6 5 6v5h-10z"/><path d="M64 151l5-6 5 6v5h-10z"/><path d="M91 151l5-6 5 6v5h-10z"/></g>
  </g>
  <g id="dome">
    <path d="M-33 202v-54l5-6h56l5 6v54" fill="#d6aa83" stroke="#ead3ac" stroke-width="1.8"/><path d="M-33 202v-54l5-6h56l5 6v54" fill="url(#bricks)"/>
    <path d="M-34 145h68l-5-6h-58zM-30 138l4-13h52l5 13z" fill="#e5cba3" stroke="#304f41" stroke-width="1.3"/>
    <path d="M-33 126c8-6 12-14 13-20 2-12 8-17 16-21l4-6 4 6c8 4 14 9 16 21 1 6 5 14 13 20z" fill="#344f45" stroke="#dad3b4" stroke-width="2"/>
    <path d="M-23 123c8-9 10-21 12-27m34 27c-8-9-10-21-12-27M0 82v42m-10-2 4-30m16 30L6 92" fill="none" stroke="#a8b5a0" stroke-width="1.4"/>
    <path d="M-6 82h12l-3-5v-5l-3-4-3 4v5z" fill="#e1c7a1"/><path d="M0 68v-7" stroke="#e8cd9f" stroke-width="1.4"/>
    <path d="M-29 178h58m-60 20h62m-63-46h64" stroke="#ecd8b7" stroke-width="3"/>
    <path d="M-26 153v43m12-43v43m28-43v43m12-43v43" stroke="#edd8b4" stroke-width="2.2"/>
    <use href="#window" x="-24" y="159"/><use href="#window" x="16" y="159"/><use href="#window" x="-24" y="182"/><use href="#window" x="16" y="182"/>
    <path d="M-10 176v-13a10 10 0 0 1 20 0v13zM-10 198v-9a10 10 0 0 1 20 0v9z" fill="#315348" stroke="#f1d8ae" stroke-width="2.8"/>
    <path d="M0 154v22m-9-12H9m-9 17v17" stroke="#d0b894" stroke-width="1.5"/>
    <path d="M-22 135h44m-42-4h40" stroke="#596b59" stroke-width="1.4"/>
  </g>
  <g id="tree"><path d="M0 0v20m0-8-5-5m5 3 5-6" fill="none" stroke="#98aa8f" stroke-width="1.3"/><path d="M-8 8c-8-6-2-12 1-12-2-8 12-11 13-3 7 0 10 13 1 15" fill="#577968" stroke="#a1b29b" stroke-width="1.2"/></g>
  <symbol id="station-print" viewBox="0 0 616 240">
    <circle cx="378" cy="89" r="61" fill="#f0b880"/>
    <path d="M317 89a61 61 0 0 0 122 0z" fill="url(#halftone)" opacity=".38"/>
    <g fill="none" stroke="#a6bda4" opacity=".57" stroke-width="1.4">
      <path d="M53 63h43m-52 5h26m53-34h39m-28-5h18m300 17h57m-39 5h24m19 34h39M238 65l6-2 5 2m4-5 5-2 4 2"/>
    </g>
    <g fill="#456d5b" stroke="#769482" stroke-width="1.2">
      <path d="M8 179v-45h20v-15h24v63m8-6v-65h23v-7h24v73m8-10V89h39v86m6-13v-46h22v-9h15v73m8-11V82h27v-8h16v103m6-9V99h18v-8h26v88m55-1V88h29v-8h12v103m25-11v-56h30v64m10-5V85h39v97m9-6v-72h23v77m6-5v-43h22v56"/>
    </g>
    <g fill="none" stroke="#7e9984" stroke-width="2" opacity=".8"><path d="M122 97v50m7-50v50m7-50v50m7-50v50m67-59v37m7-37v37m7-37v37m236-35v46m8-46v46m8-46v46m37-23v24m6-24v24"/></g>
    <use href="#wing" x="116"/><use href="#wing" x="220"/><use href="#wing" x="324"/><use href="#wing" x="412"/>
    <use href="#dome" x="110"/><use href="#dome" x="514"/>
    <path d="M258 201v-47h13v-14l43-30 44 30v14h13v47z" fill="#d0a17c" stroke="#ead3ac" stroke-width="2"/>
    <path d="M258 201v-47h13v-14l43-30 44 30v14h13v47z" fill="url(#bricks)"/>
    <path d="m266 142 48-36 49 36-5 2-44-30-44 30z" fill="#6e7d69" stroke="#ead3ac" stroke-width="1.5"/>
    <path d="m279 141 35-24 35 24z" fill="#e6cfaa" stroke="#8d8069"/><circle cx="314" cy="133" r="4.5" fill="#526658"/>
    <path d="M256 154h116m-114 23h112m-115 23h117" stroke="#ebd5b0" stroke-width="3"/>
    <use href="#window" x="270" y="158"/><use href="#window" x="270" y="182"/><use href="#window" x="286" y="158"/><use href="#window" x="286" y="182"/><use href="#window" x="302" y="158"/><use href="#window" x="302" y="182"/><use href="#window" x="318" y="158"/><use href="#window" x="318" y="182"/><use href="#window" x="334" y="158"/><use href="#window" x="334" y="182"/><use href="#window" x="350" y="158"/><use href="#window" x="350" y="182"/>
    <path d="M287 201v-20l27-12 28 12v20" fill="#ead3ad" stroke="#6f7761" stroke-width="1.5"/>
    <path d="M292 200v-10a5 5 0 0 1 10 0v10m6 0v-12a6 6 0 0 1 12 0v12m6 0v-10a5 5 0 0 1 10 0v10" fill="#345445"/>
    <use href="#tree" x="58" y="188"/><use href="#tree" x="42" y="192"/><use href="#tree" x="558" y="187"/><use href="#tree" x="578" y="191"/>
    <g fill="none" stroke="#98ac92"><path d="M21 205h564M54 209h508m-451 5h142m80 0h213m-271 5h100" stroke-width="1.5"/><path d="M71 197v-24m-3 1h6m-3-7v5m478 25v-24m-3 1h6m-3-7v5"/></g>
  </symbol>
  <symbol id="bridge-print" viewBox="0 0 616 240">
    <circle cx="394" cy="84" r="58" fill="#efb97d"/><g fill="#486e5d" stroke="#8ca38c" stroke-width="2"><path d="M32 169v-63h31v63m6-12V90h43v75m14 0V70h35v90m13 0v-55h44v53m255 9V94h35v73m11 0v-42h52v52"/><path d="M242 165V72h65v93m14 0V96h44v70m25-10v-44h59v47"/></g>
    <g fill="none" stroke="#95aa93"><path d="M139 78v61m9-61v61m112-61v62m9-62v62m12-62v62m12-62v62m192-32v35m9-35v35M50 52h55m-40 7h20m138-23h32"/></g>
    <path d="M20 162q288-23 571 0v32l-36-1q-68-47-135-2h-25q-85-53-164-3h-28q-74-46-146 4H19Z" fill="#c29c7a" stroke="#e7d0a8" stroke-width="3"/>
    <path d="M20 155q286-20 571 0m-571-8q286-20 571 0" stroke="#ead2ab" fill="none" stroke-width="3"/>
    <path d="M27 146v10" stroke="#dfc9a7" stroke-width="2"/><path d="M50 145v10" stroke="#dfc9a7" stroke-width="2"/><path d="M73 143v10" stroke="#dfc9a7" stroke-width="2"/><path d="M96 142v10" stroke="#dfc9a7" stroke-width="2"/><path d="M119 141v10" stroke="#dfc9a7" stroke-width="2"/><path d="M142 140v10" stroke="#dfc9a7" stroke-width="2"/><path d="M165 139v10" stroke="#dfc9a7" stroke-width="2"/><path d="M188 138v10" stroke="#dfc9a7" stroke-width="2"/><path d="M211 137v10" stroke="#dfc9a7" stroke-width="2"/><path d="M234 137v10" stroke="#dfc9a7" stroke-width="2"/><path d="M257 136v10" stroke="#dfc9a7" stroke-width="2"/><path d="M280 136v10" stroke="#dfc9a7" stroke-width="2"/><path d="M303 136v10" stroke="#dfc9a7" stroke-width="2"/><path d="M326 136v10" stroke="#dfc9a7" stroke-width="2"/><path d="M349 136v10" stroke="#dfc9a7" stroke-width="2"/><path d="M372 137v10" stroke="#dfc9a7" stroke-width="2"/><path d="M395 137v10" stroke="#dfc9a7" stroke-width="2"/><path d="M418 138v10" stroke="#dfc9a7" stroke-width="2"/><path d="M441 139v10" stroke="#dfc9a7" stroke-width="2"/><path d="M464 140v10" stroke="#dfc9a7" stroke-width="2"/><path d="M487 141v10" stroke="#dfc9a7" stroke-width="2"/><path d="M510 142v10" stroke="#dfc9a7" stroke-width="2"/><path d="M533 143v10" stroke="#dfc9a7" stroke-width="2"/><path d="M556 145v10" stroke="#dfc9a7" stroke-width="2"/><path d="M579 146v10" stroke="#dfc9a7" stroke-width="2"/>
    <g transform="translate(101 0)" stroke="#e4cdab" fill="#2c5545"><path d="M-4 141v-17h8v17m-4-17v-20m-8 1 2-13h12l2 13zM-8 92 0 86l8 6Zm8-6v-5"/></g><g transform="translate(304 0)" stroke="#e4cdab" fill="#2c5545"><path d="M-4 141v-17h8v17m-4-17v-20m-8 1 2-13h12l2 13zM-8 92 0 86l8 6Zm8-6v-5"/></g><g transform="translate(508 0)" stroke="#e4cdab" fill="#2c5545"><path d="M-4 141v-17h8v17m-4-17v-20m-8 1 2-13h12l2 13zM-8 92 0 86l8 6Zm8-6v-5"/></g>
    <g stroke="#a1b69b" stroke-width="1.5"><path d="M35 201h113m10-2h37m39 8h193m14-8h111m-190 16h87m-368-3h119"/></g>
  </symbol>
</defs></svg>`;

export function injectSprite() {
    if (typeof document === 'undefined' || document.getElementById('jt-sprite')) return;
    const wrap = document.createElement('div');
    wrap.id = 'jt-sprite';
    wrap.innerHTML = SPRITE;
    document.body.prepend(wrap);
}
