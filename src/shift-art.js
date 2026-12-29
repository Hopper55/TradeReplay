'use strict';
// Original desk props, drawn in the document so the hands can move independently.
function shiftWatch(minute=0){
 const marks=Array.from({length:60},(_,i)=>`<path d="M100 44v${i%5?4:8}" transform="rotate(${i*6} 100 120)" stroke-width="${i%5?1:2.4}"/>`).join('');
 const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].map((s,i)=>`<text x="${100+60*Math.sin(i*Math.PI/6)}" y="${124-60*Math.cos(i*Math.PI/6)}">${s}</text>`).join('');
 return `<svg class="sh-watch" viewBox="0 0 200 218" aria-hidden="true">
 <defs>
 <linearGradient id="sh-brass" x1="0" y1="0" x2=".84" y2=".8"><stop stop-color="#775021"/><stop offset=".16" stop-color="#f1c87a"/><stop offset=".27" stop-color="#91622b"/><stop offset=".45" stop-color="#f8dda1"/><stop offset=".55" stop-color="#9e6c36"/><stop offset=".74" stop-color="#603b16"/><stop offset=".93" stop-color="#d5a667"/><stop offset="1" stop-color="#785522"/></linearGradient>
 <radialGradient id="sh-dial"><stop stop-color="#fff9e1"/><stop offset=".85" stop-color="#f8ebcd"/><stop offset=".99" stop-color="#d4be94"/></radialGradient>
 </defs>
 <g stroke="#755129" fill="url(#sh-brass)">
 <ellipse cx="100" cy="18" rx="18" ry="15" fill="none" stroke-width="5"/>
 <ellipse cx="100" cy="18" rx="18" ry="15" fill="none" stroke="url(#sh-brass)" stroke-width="3"/>
 <rect x="89" y="16" width="22" height="18" rx="5"/>
 <path d="M93 18v9m4-9v8m5-8v8m5-8v9"/>
 <circle cx="100" cy="120" r="94"/><circle cx="100" cy="120" r="90" stroke="#fde6b0"/><circle cx="100" cy="120" r="86" stroke-width="3"/>
 <circle cx="100" cy="120" r="82" fill="url(#sh-dial)" stroke="#533a22"/>
 </g>
 <g stroke="#493b24" fill="none"><circle cx="100" cy="120" r="77.5"/>${marks}<circle cx="100" cy="120" r="49" stroke-width=".45"/></g>
 <g font-family="Georgia,serif" text-anchor="middle" font-weight="bold" font-size="12" fill="#372c1d">${hours}<text x="100" y="95" font-size="7" letter-spacing="1">REPLAY</text></g>
 <g fill="#213c30"><path transform="rotate(${270+minute/2} 100 120)" d="M100 65l-4 17 2 6 -1 42h6l-1-42 2-6z"/>
 <g class="sh-hand"><path transform="rotate(${minute*6} 100 120)" d="M100 49l-3 18 2 5 -1 60h4l-1-60 2-5Z"/></g></g>
 <path class="sh-second" d="M120 101L52 168" stroke="#aa4225" stroke-width="1.5"/><circle cx="100" cy="120" r="5" fill="url(#sh-brass)" stroke="#5e4225"/></svg>`;
}
function shiftSketch(){
 return `<svg class="sh-sketch" viewBox="0 0 162 117" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" aria-hidden="true">
 <g transform="translate(17 3) rotate(-9 60 60)">
 <path d="m43 28 22-8 44 12v68l-23 8-43-13zm0 0 43 12 23-8M86 40v68M55 24l42 12v66M43 32l43 12 23-8M64 33v68M43 85l43 13"/>
 <path d="M64 33c-26-21-20-33-11-22s12 21 12 21c12-34 27-25 21-15Q83 25 64 33Zm0 0L49 17m16 15 17-18M46 87l40 12m-40-9 40 12m-39-9 39 12" />
 </g>
 <g transform="translate(116 5) rotate(7)" fill="#fffdf6">
 <ellipse cx="15" cy="96" rx="20" ry="5"/><path d="M-5 95V32q0-8 5-11V10h30v11q5 4 5 11v63c0 6-40 6-40 0Z"/>
 <path d="M0 10V5q14-6 30 0v8q-14 6-30 0ZM0 6q15 6 30 0M0 19q15 6 30 0M-5 32q18 6 40 0M-5 89q19 5 40 0M2 37v47m3-48v51m22-51v51m3-51v50"/>
 </g><path d="M32 109h120m-102 4h43m10 0h27M0 105h30" opacity=".55"/></svg>`;
}
function shiftBook(){
 return `<button type="button" data-act="shift:book" class="sh-book">
 <span class="sh-cover"><span>远 航 贸 易　 /　出 口 一 部</span><b>订单成本簿</b>
 <em>ORDER COST LEDGER</em>
 <svg viewBox="0 0 264 62" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
 <path d="M0 42h75m115 0h74M17 37h41m145-2h40M47 28h25m131-4h29M5 31h20m215 15h24M79 47l-9-14 15 2h70l19-8h22l-11 20zm0-3h107m-104-3h106M85 35V22h23v13M88 22v-5h14v5m-9-5V6m4 10v-6m14 25V25h18v10m2 0V25h18v10m-38-10V15h18v10m2 0V15h18v10m2 9v-9h17v4m-82-2h20m-20 3h20M111 19h38m-38 10h54M21 51h222m-171 4h122m-92 4h62"/>
 </svg><span class="sh-open-label">翻开查账　→</span></span><i></i></button>`;
}
