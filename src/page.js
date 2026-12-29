const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
// Public Worker origin, never a key. Keep the API target independent of URL parameters.
const cloudOrigin='https://tradereplay-api.2229577125.workers.dev';
// Embed the same type and licenses in the single-file, Pages, and server builds.
function typesetting(){
 const font=(family,file,weight,range='')=>`@font-face{font-family:"${family}";font-weight:${weight};${range}font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname,'fonts',file+'.woff2')).toString('base64')}) format("woff2")}`;
 const notices=['ibm-mono','noto-sans-sc','noto-serif-sc'].map(file=>read('fonts/'+file+'-OFL.txt').trim());
 return ['/* '+notices.join('\n')+' */',font('IBM Plex Mono','ibm-mono-400',400),font('IBM Plex Mono','ibm-mono-600',600),
  font('Trade Digits','ibm-mono-400',400,'unicode-range:U+0024,U+0030-0039,U+2212;'),
  font('Noto Sans SC','noto-sans-sc','100 900'),font('Noto Serif SC','noto-serif-sc',700)].join('\n');
}
function page(offline,origin=cloudOrigin){
 const data=offline?JSON.stringify(require('./private')):'null';
 /* Artwork source · built-in image_gen · src/harbor.png
    Original narrative game asset: ONE full-bleed landscape 3:2 sprite atlas, a precise 2 by 2 grid of FOUR illustrated film stills, each frame is a 3:2 landscape, all EXACT same size. Edges meet directly at the center. Absolutely no gutters, no borders, no written characters, no logos, no UI, no captions, no white space. Each frame will be shown alone in a game. Premium hand-painted narrative graphic novel for adults. Beautifully drawn expressive natural faces, rich fine ink contour, subtle paper grain, soft gouache shadows and cinematic golden light. Tactile sunlit contemporary shipping company in a Chinese harbor. Bottle green, petrol teal, dark emerald, warm ivory, amber sun, vermilion accents. Realistic anatomy and believable eye contact. Original cast. No caricature or chibi.
    TOP LEFT panel: First person across a desk. Manager Lin, a charismatic Chinese woman 42 with chin length dark wavy bob tucked behind one ear, slim brass wire round glasses, ivory button-front shirt with sleeves rolled, bottle-green vest, small gold earrings, looking right at the viewer with an amused friendly welcoming half smile, offering us a dark teal file folder over her desk. Her head centered horizontally at 40 percent from top. Morning sunlight from left illuminating hair. Behind her, wide office window, distant container cranes and blue sea, stacks of shipping binders, desk fan and houseplant.
    TOP RIGHT: SAME Manager Lin as top left, same Chinese woman with chin-length wavy black bob and brass glasses, green vest over ivory shirt. More intimate cinematic closeup in the very same office, has looked up from a paper invoice she was checking, eyebrow raised, looking AT us, serious, empathetic, has a question for us, one hand holding a red pencil. Face centered. Venetian blind shadows on wall and soft out of focus window.
    BOTTOM LEFT: Olivia the buyer in Seattle, DIFFERENT woman, adult in early thirties, auburn hair in a casual bun, light freckles, rust-orange cardigan, slim wireless headset on one ear, thoughtful slightly smiling face centered, engaged in conversation with us over video. Warm modern gift showroom, paper gift boxes, shipping shelves, metallic green insulated bottles and a blue dusk city skyline through the window behind her.
    BOTTOM RIGHT: Dramatic overhead close-up still life with NO PEOPLE, one ornate round brass pocket watch showing nine o'clock, pale dial and dark hands, in the center of a dark green leather ledger, a brass watch chain curling, scattered ivory shipping papers, coffee ring, red pencil. Magical suspended shiny golden dust and a few paper fragments in the air illuminated by low orange sunbeam, deep emerald shadows. A time reversal mystery.
    The single canvas has exactly FOUR separate rectangular illustrations of equal dimensions, aligned at the exact halfway lines. No text whatsoever.
 */
 const illustration=".hs-frame{background-image:url(data:image/png;base64,"+fs.readFileSync(path.join(__dirname,'harbor.png')).toString('base64')+")}";
 const body=read('template.html').replace('/*STYLES*/',()=>typesetting()+'\n'+read('style.css')+'\n'+read('shift.css')+'\n'+illustration);
 return body.replace('/*SCRIPTS*/',()=>['const LOCAL_LIMITS='+data+';','const CLOUD_ORIGIN='+JSON.stringify(origin)+';', ...['cases.js','engine.js','art.js','cloud.js','shift.js','shift-art.js','shift-story.js','shift-ui.js','app.js'].map(read)].join('\n'));
}
module.exports=page;
if(require.main===module){
 const html=page(true),root=path.join(__dirname,'..');
 fs.mkdirSync(path.join(root,'docs'),{recursive:true});
 fs.writeFileSync(path.join(root,'重谈一单.html'),html,'utf8');
 fs.writeFileSync(path.join(root,'docs','index.html'),html,'utf8');
}
