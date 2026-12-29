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
