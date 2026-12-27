const paths={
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
 flag:'M5 22V4q4-3 8-1t7 0v11q-4 2-7 0t-8 1',
};
function ic(k,size=18){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`}
const logo='<svg width="38" height="38" viewBox="0 0 40 40" fill="none"><rect width="40" height="40" rx="12" fill="#086a61"/><path d="M8 20a12 12 0 0 1 21-7l2-4v10h-10l4-3a7 7 0 0 0-12 4Z" fill="white"/><path d="M32 21a12 12 0 0 1-21 6l-2 4V21h10l-4 3a7 7 0 0 0 12-3Z" fill="#8be6c3"/></svg>';
function portrait(c){
 const female=c.id==='cup';
 return `<svg class="portrait" viewBox="0 0 80 80" aria-hidden="true">
 <rect width="80" height="80" fill="${female?'#f7dcb8':'#c5dfed'}"/>
 ${female?'<path d="M13 70C16 54 12 13 34 9Q62 2 65 39L70 68Z" fill="#66372e"/><path d="M17 54Q9 12 39 8Q54 8 58 18Q31 10 17 54" fill="#98583d"/>':''}
 <path d="M6 81Q7 66 31 60h18Q73 65 74 81" fill="${female?'#245967':'#2e4a73'}"/>
 <path d="M32 48h16l2 14-10 12-10-12Z" fill="#eb9c70"/>
 <path d="M21 32Q22 14 40 14T59 32L56 46Q52 59 40 59T24 46Z" fill="#ffcb9d"/>
 <path d="M22 34q-6-6-4 4t6 5m34-9q6-6 4 4t-6 5" fill="#ffc397"/>
 <path d="${female?'M18 37Q16 11 38 10Q60 8 61 35Q52 35 43 19Q37 30 18 37':'M19 33Q13 7 37 10Q54 9 60 5Q67 18 59 33L54 24Q30 25 27 21L22 35Z'}" fill="${female?'#713c30':'#312a30'}"/>
 <path d="M27 32q4-2 8 0m10 0q5-2 8 0" stroke="#6c3d29" fill="none" stroke-width="2" stroke-linecap="round"/>
 <ellipse cx="31" cy="37" rx="1.7" ry="2.2" fill="#29232b"/><ellipse cx="49" cy="37" rx="1.7" ry="2.2" fill="#29232b"/>
 <path d="m40 38-2 5 4 1" stroke="#d58862" fill="none"/><path d="M33 47q7 3 14 0-6 10-14 0" fill="#a44c3e"/><path d="M35 48h10q-5 3-10 0" fill="white"/>
 <path d="M30 59l10 14-10-2-6-8ZM50 59 40 73l10-2 6-8Z" fill="#fff5e7"/>
 </svg>`
}
function art(c,prefix='v'){
 const cup=c.id==='cup';
 let skyline='',containers='',waves='';
 for(let i=0;i<34;i++){const h=(i*83)%36+7;skyline+=`<path d="M${i*16-5} 151v-${h}h14v${h}" fill="${i%3?'#99c9c9':'#b6d9d4'}"/>`}
 for(let j=0;j<3;j++)for(let i=0;i<(j===2?4:6);i++){
 const x=19+30*i,y=151-14*j;
 containers+=`<g transform="translate(${x} ${y})"><rect width="29" height="13" rx="1" fill="${['#ee8148','#faf1d3','#42767a','#cb573b','#448d91'][(j*3+i)%5]}"/><path d="M4 2v9m4-9v9m4-9v9m4-9v9m4-9v9m4-9v9" stroke="#183f52" stroke-opacity=".22" stroke-width="2"/></g>`
 }
 for(let i=0;i<48;i++)waves+=`<rect x="${i*83%480}" y="${177+i*31%55}" width="${i*21%53+4}" height="2" rx="1" opacity="${i%2?.33:.66}" fill="#e4ffff"/>`;
 return `<svg viewBox="0 0 480 230" preserveAspectRatio="xMidYMid slice" class="scene" aria-hidden="true"><defs>
 <linearGradient id="sky" x2=".1" y2="1"><stop stop-color="#9ddedc"/><stop offset="1" stop-color="#f4f6dc"/></linearGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#5baaaa"/><stop offset="1" stop-color="#a0d9cb"/></linearGradient>
 <linearGradient id="steel"><stop stop-color="#38545b"/><stop offset=".18" stop-color="#dfefed"/><stop offset=".32" stop-color="#faf9dc"/><stop offset=".65" stop-color="#8198a2"/><stop offset=".9" stop-color="#365359"/><stop offset="1" stop-color="#acc8c3"/></linearGradient>
 <linearGradient id="paint"><stop stop-color="#275f60"/><stop offset=".1" stop-color="#388f87"/><stop offset=".28" stop-color="#62b5a7"/><stop offset=".54" stop-color="#32867d"/><stop offset=".8" stop-color="#175754"/><stop offset=".95" stop-color="#174848"/><stop offset="1" stop-color="#347471"/></linearGradient>
 <linearGradient id="lid"><stop stop-color="#0b292e"/><stop offset=".29" stop-color="#365659"/><stop offset=".8" stop-color="#132a2d"/><stop offset="1" stop-color="#0e2229"/></linearGradient>
 <linearGradient id="canvas"><stop stop-color="#e2c6a0"/><stop offset=".26" stop-color="#ffeed0"/><stop offset=".6" stop-color="#f3dfbf"/><stop offset=".95" stop-color="#d1ae81"/></linearGradient>
 </defs>
 <rect width="480" height="230" fill="url(#sky)"/><circle cx="145" cy="80" r="41" fill="#fee7ab"/><circle cx="145" cy="80" r="34" fill="#ffc56e"/>
 <path fill="#fffef3" opacity=".84" d="M-10 69q15-18 33-9 16-20 32-5 23-5 26 9h26q12 0 15 6H-10M167 93q7-12 34-10 18-26 42 0 26-4 36 10Zm190-38q17-16 29-10 11-21 31-6 30-8 54 16Z"/>
 <path d="M0 138Q27 90 53 99L99 124 163 110 204 128 273 84 332 103 422 90 480 130V172H0" fill="#97cdc7" opacity=".6"/>${skyline}
 <g fill="none" stroke="#559999" stroke-width="4" stroke-linejoin="round"><path d="M198 163l25-67v65m-38-66h102l-64-36v36l29 68m-54-68 25-36m33 37v26M11 139l21-58h65L30 55v80M5 81h27V55M80 81v21"/></g>
 <g stroke="#2c565b" opacity=".96" fill="none" stroke-width="2" stroke-linecap="round"><path d="M58 34q6-1 10 4 3-7 10-8m87 0q5-1 8 3 2-6 8-6m5 16q3-1 5 2 3-5 7-5"/></g>
 <path fill="url(#sea)" d="M0 150H480V230H0Z"/>${containers}
 <path d="M1 142h34v-14h-5v-13h28v12h-4v32H1Z" fill="#f6f2d7"/><path d="M32 118h23v4H32Zm10-14h2v12h-2Z" fill="#21525a"/>
 <path d="M0 155h169l14-9h58l-30 34H17Z" fill="#1c4857"/><path d="M13 173h204l-6 8H17Z" fill="#ca6144"/>
 <path d="M200 153h22m-28 7h17" stroke="#fff3c1" stroke-width="2"/>${waves}
 <path d="m144 230 131-50h205v50" fill="#dbac79"/><path d="M176 226h304m-248-26h248m-223-12h223m-170-7-88 49m135-49-29 49m92-49 21 49" stroke="#986238" stroke-width="2" opacity=".5"/>
 <path d="m389 129 40-12 68 16-52 14Z" fill="#f6cb86"/><path d="M389 129l56 13v66l-56-14Z" fill="#d79a62"/><path d="M445 142l52-10v63l-52 13" fill="#ae714b"/><path d="m411 134 38-12 14 3-37 13v19l-15-4Z" fill="#ffe0a6"/><path d="m392 179 34 8v-16l-34-7" fill="#fff2d7"/>
 <ellipse cx="330" cy="204" rx="103" ry="10" fill="#674930" opacity=".27"/>
 ${cup?`<g transform="rotate(6 324 124)">
 <path d="M287 58Q246 49 262 25T300 37" fill="none" stroke="#18383a" stroke-width="10"/>
 <rect x="283" y="23" width="78" height="38" rx="9" fill="url(#lid)"/><ellipse cx="322" cy="26" rx="36" ry="4" fill="#3c5657"/>
 <path d="M287 52q33 5 70 0v18h-70" fill="url(#steel)"/>
 <path d="M286 61q36 5 72 0c1 13 11 11 11 29v101q-1 17-47 17t-47-17V90c0-18 10-16 11-29" fill="url(#paint)"/>
 <path d="M275 188q44 11 94 0v8q-1 10-47 10t-47-10Z" fill="url(#steel)"/>
 <path d="M285 83q0-6 11-15m-12 22v83" stroke="#d6ffeb" stroke-width="4" stroke-linecap="round" opacity=".27"/>
 <path d="M302 134l16-23 8 12 6-8 13 19Zm-3 5q10-4 21 0t21-1" fill="none" stroke="#d3f0df" stroke-width="2.5" stroke-linejoin="round"/>
 </g>`:`<g transform="rotate(-6 319 129)"><path d="M289 116V60c0-60 62-60 62 0v56" fill="none" stroke="#a68256" stroke-width="14"/><path d="M277 116V60c0-60 62-60 62 0v56" fill="none" stroke="#edce9e" stroke-width="13"/>
 <path d="M231 79h166l-10 116-26 15H245Z" fill="url(#canvas)"/><path d="M372 79h25l-10 116-26 15Z" fill="#bd976c"/><path d="M235 93h135M247 197h114" fill="none" stroke="#ac8152" stroke-dasharray="3"/><circle cx="304" cy="147" r="29" fill="#16796d"/><path d="M280 155q15-22 27-7t22-10" stroke="#f3dfbf" stroke-width="5" fill="none"/></g>`}
 </svg>`.replace(/id="(\w+)"/g,'id="'+prefix+'$1"').replace(/url\(#/g,'url(#'+prefix);
}
