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
 flag:'M5 22V4q4-3 8-1t7 0v11q-4 2-7 0t-8 1'
};
function ic(k,size=18){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]||paths.help}"/></svg>`}
