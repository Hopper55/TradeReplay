const paths={
 mail:'M3 5h18v14H3zM3 6l9 7 9-7M3 18l6-7m12 7-6-7',
 back:'M21 12H3m7-7-7 7 7 7',
 file:'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h5',
 ledger:'M3 3h18v18H3zM3 8h18M3 13h18M3 17h18M14 8v13',
 chat:'M21 11a8.5 8.5 0 0 1-9 8.6 11 11 0 0 1-4-.75L3 21l1.3-5A8.5 8.5 0 0 1 3 11a9 8.5 0 0 1 18 0ZM8 11h.1m3.9 0h.1m3.9 0h.1',
 history:'M3 5v6h6M3 11A9 9 0 1 1 5.5 18M12 7v5l3 2',school:'m2 9 10-5 10 5-10 5-10-5m4 2v6q6 5 12 0v-6m4-2v7',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9 9a3 3 0 1 1 5 2.3c-2 1.3-2 1.7-2 2.7M12 17h.01',
 down:'m6 9 6 6 6-6',close:'M6 6l12 12M18 6 6 18',right:'M9 5l7 7-7 7',arrow:'M3 12h18m-7-7 7 7-7 7',
 box:'m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10v10M3 7l9 5 9-5m-13.5-2.5 9 5',
 run:'M5 4l15 8-15 8V4Z',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
 ship:'M2 19q3 3 5 1 3-2 5 0t5 0q2-2 5 0M5 16l-2-4 9-3 9 3-2 4M6 11V6h12v5M10 6V3h4v3',
 target:'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5m-5 0 8-8M19 2l-4 4v3h3l4-4h-3V2Z',
 undo:'M3 5v7h7M3 12l4-4c6-6 15-1 14 6q-1 6-9 6',
 translate:'M2 5h12M8 2v3m4 0q-2 8-9 11M5 8q1 4 6 7m1 6 5-12 5 12m-8-4h6',
 send:'m3 3 19 9-19 9 3-9-3-9Zm3 9h15',check:'m4.5 12 5 5 10-10',
 tune:'M3 7h5m4 0h9m-18 10h9m4 0h5M8 4h4v6H8zm4 10h4v6h-4z',spark:'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9Zm9-2v6m-3-3h6',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',switch:'M3 7h18l-4-4m4 14H3l4 4',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 list:'M9 4H5v17h14V4h-4m0 2H9V2h6v4ZM9 11h6m-6 5h4',
 bulb:'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9Zm1 3h4',
 plus:'M12 4v16M4 12h16',edit:'m4 16 13-13 4 4L8 20l-5 1 1-5Zm10-10 4 4',eye:'M2 12Q12-4 22 12 12 28 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 key:'M14 3a6 6 0 1 1-1 11L6 21H3v-4l6-6a6 6 0 0 1 5-8Zm2 4v1',
 flag:'M5 22V4q4-3 8-1t7 0v11q-4 2-7 0t-8 1'
};
function ic(k,size=18){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]||paths.help}"/></svg>`}

// A postmark for the destination. All illustrations are inline so the printed and offline sheets match.
function postmark(c){
 const usa=c.id==='cup';
 return `<svg class="postmark" viewBox="0 0 192 88" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
  <g transform="rotate(3 140 44)" color="var(--red)">
   <path d="M96 8H185V79H96Z" stroke-width="4" stroke-dasharray="3 2"/>
   <path d="M100 12H181V75H100Z M104 27H177 M104 62H177"/>
   <g fill="currentColor" stroke="none" font-size="8" text-anchor="middle" font-weight="600" letter-spacing="1.4">
    <text x="141" y="23">AIR MAIL</text><text x="141" y="71">TR • 0${c.no}</text>
   </g>
   <path d="M106 48H151L158 44H175L165 56H116Z" fill="currentColor"/>
   <path d="M114 48V38H127V48M116 38V34H125V38M120 34V29M114 42H127M130 48V36H151V48M130 42H165V45M140 36V48M153 42V37H162V42M110 38V48M135 37V41M145 43V47"/>
   <path d="M104 59h22m3 0h31m3 0h13m-70-26h6m42 0h21m-6 4h6M128 30h11"/>
  </g>
  <g stroke="var(--muted)" transform="rotate(-12 64 43)">
   <path d="M4 30q10-5 19 0t11 1M4 36q10-5 19 0t9 1M4 42q10-5 19 0t9 1M4 48q10-5 19 0t9 1M4 54q10-5 19 0t11 1"/>
   <circle cx="65" cy="43" r="33"/><circle cx="65" cy="43" r="29.5"/>
   <path d="M37 35h56M37 51h56M60 27h10m-10 31h10"/>
   <g fill="var(--muted)" stroke="none" text-anchor="middle" letter-spacing="1">
    <text x="65" y="46.5" font-size="10" font-weight="600">${usa?'SEATTLE':'LONDON'}</text>
    <text x="65" y="24" font-size="8">${usa?'U.S.A.':'U.K.'}</text>
    <text x="65" y="67" font-size="8">POST</text>
   </g>
  </g>
 </svg>`;
}
const penCircle=`<svg class="pen-circle" viewBox="0 0 164 44" preserveAspectRatio="none" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><path d="M135 5C79-4 4 6 3 24S95 46 143 34C180 24 159 2 95 4" stroke-linecap="round"/></svg>`;
function flow(current){
 return `<div class="steps" aria-label="谈判进度">${['读信','成交','复盘'].map((s,i)=>`${i?ic('arrow',16):''}<b${i===current?' class="chop" aria-current="step"':''} title="${['读信与还盘','确认成交','复盘重谈'][i]}">${s}</b>`).join('')}</div>`;
}
