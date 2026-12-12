(function(root) {
  'use strict';
  const letters='ABCDEFGHJKLMNOPQRSTUVWXYZ';
  const defaultTheme={board:'#e6c38b',grid:'#5d5138',black:'#20251e',white:'#f3f1e9'};
  const themeFor=config=>Object.fromEntries(Object.entries(defaultTheme).map(([key,fallback])=>[key,/^#[0-9a-f]{6}$/i.test(config.theme?.[key]||'')?config.theme[key]:fallback]));
  const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const shade=(color,amount)=>'#'+rgb(color).map(v=>Math.round(amount<0?v*(1+amount):v+(255-v)*amount).toString(16).padStart(2,'0')).join('');
  function contrast(color){const c=rgb(color).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2]>.3?'#20251e':'#ffffff';}
  function regionsFor(config){return config.mode!=='classic'&&Array.isArray(config.regions)?config.regions:[];}
  function regionShape(region,attrs='') {
    const x=22+region.x*636,y=22+region.y*636,w=region.width*636,h=region.height*636;
    return region.shape==='ellipse'?`<ellipse cx="${x+w/2}" cy="${y+h/2}" rx="${w/2}" ry="${h/2}" ${attrs}/>`:`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
  }
  function regionPath(region) {
    const x=22+region.x*636,y=22+region.y*636,w=region.width*636,h=region.height*636;
    return region.shape==='ellipse'?`M${x} ${y+h/2}a${w/2} ${h/2} 0 1 0 ${w} 0a${w/2} ${h/2} 0 1 0 ${-w} 0Z`:`M${x} ${y}h${w}v${h}h${-w}Z`;
  }
  function coordinate(id,n) { return letters[id%n]+(n-Math.floor(id/n)); }
  function geometry(config) {
    const n=config.size, tri=config.mode==='triangle';
    const step=568/(n-1+(tri?.5:0)), h=tri?step*Math.sqrt(3)/2:step, y0=(680-h*(n-1))/2;
    return {step,h,y0,point:id=>({x:56+(id%n+(tri?Math.floor(id/n)%2*.5:0))*step,y:y0+Math.floor(id/n)*h})};
  }
  function hitTest(config,x,y) {
    if(!Number.isFinite(x)||!Number.isFinite(y))return null;
    if(root.GoRegions&&regionsFor(config).some(r=>root.GoRegions.containsPoint(r,(x-22)/636,(y-22)/636)))return null;
    const {step,point}=geometry(config), graph=GoEngine.topology(config);
    let closest=null, distance=step*.5;
    for(let id=0;id<graph.active.length;id++) {
      const p=point(id), d=Math.hypot(x-p.x,y-p.y);
      if(d<distance){distance=d;closest=id;}
    }
    return closest!==null&&graph.active[closest]?closest:null;
  }
  // Keep expensive grain in a small repeating tile. Long, slightly wandering
  // fibres overlay the noise, with the end rails cut across the grain.
  function woodDefs(ref,base) {
    const honey=base===defaultTheme.board;
    const tone=(warm,amount)=>honey?warm:shade(base,amount);
    // Correlate the colour channels so the texture follows the selected wood tone.
    const matrix=rgb(tone('#f4b76c',0)).map(channel=>'1.32 0 0 0 '+(channel/255-.66).toFixed(3)).join(' ');
    return `
      <linearGradient id="${ref('wood')}" x2=".8" y2="1">
        <stop stop-color="${tone('#f6d295',.16)}"/><stop offset=".18" stop-color="${base}"/>
        <stop offset=".5" stop-color="${tone('#f6c783',.06)}"/><stop offset=".82" stop-color="${tone('#eeb673',-.02)}"/>
        <stop offset="1" stop-color="${tone('#e2a75e',-.09)}"/>
      </linearGradient>
      <linearGradient id="${ref('lip')}" x2="0" y2="1">
        <stop stop-color="${tone('#91511f',-.5)}"/><stop offset=".62" stop-color="${tone('#be864b',-.29)}"/>
        <stop offset="1" stop-color="${tone('#75441f',-.58)}"/>
      </linearGradient>
      <filter id="${ref('fibres')}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".028 .43" numOctaves="3" seed="21" stitchTiles="stitch"/>
        <feColorMatrix values="${matrix} 0 0 0 0 1"/>
      </filter>
      <pattern id="${ref('grain')}" width="337" height="139" patternUnits="userSpaceOnUse">
        <rect width="337" height="139" filter="url(#${ref('fibres')})" opacity=".14"/>
        <path fill="none" stroke="${tone('#8a4508',-.5)}" stroke-opacity=".14" stroke-width=".85"
          d="M0 3c68 0 79 3 153 1S285 3 337 3M0 17q76 4 165 0t172 0M0 19q84 4 176 0t161 0M0 42c73 0 92-5 156-2s135 2 181 2M0 75c37 0 105 4 160 2s141-2 177-2M0 107q41 0 115-1t222 1M0 121q76-4 192 0t145 0"/>
        <path fill="none" stroke="#fff" stroke-opacity=".19" stroke-width=".8"
          d="M0 4c68 0 79 3 153 1S285 4 337 4M0 34q30-3 162 0t175 0M0 45c73 0 92-5 156-2s135 2 181 2M0 74c37 0 105 4 160 2s141-2 177-2M0 123q76-4 192 0t145 0"/>
      </pattern>
      <pattern id="${ref('rails')}" href="#${ref('grain')}" patternTransform="rotate(90)"/>`;
  }
  function woodSurface(ref,base,cuts) {
    const edge=base===defaultTheme.board?'#9d6024':shade(base,-.38);
    return `
      ${cuts?'':`<rect x="22" y="651" width="636" height="12" rx="4" fill="url(#${ref('lip')})"/>`}
      <rect x="22" y="22" width="636" height="636" rx="4" fill="url(#${ref('wood')})"/>
      <rect x="56" y="22" width="568" height="636" fill="url(#${ref('grain')})"/>
      <path d="M22 26q0-4 4-4h30v636H26q-4 0-4-4ZM658 26q0-4-4-4h-30v636h30q4 0 4-4Z" fill="url(#${ref('rails')})"/>
      <path d="M56 22v636M624 22v636" stroke="${edge}" stroke-opacity=".32"/>
      <rect x="22.5" y="22.5" width="635" height="635" rx="4" fill="none" stroke="${edge}" stroke-width="1"/>
      <path d="M24 653V27q0-3 3-3H653" stroke="#fff6da" stroke-opacity=".7" stroke-width="2" fill="none"/>
      <path d="M25 656H653q3 0 3-3V25" stroke="${edge}" stroke-opacity=".45" stroke-width="2.5" fill="none"/>`;
  }
  // Share two polished stone symbols and a soft contact shadow across the board.
  function stoneDefs(ref,theme,r) {
    const stone=(id,base)=>{
      const light=contrast(base)==='#20251e';
      const stops=light?[[0,.95],[.36,.32],[.65,0],[.86,-.1],[.98,-.24],[1,-.16]]:
        [[0,.26],[.3,.055],[.57,0],[.86,-.59],[.96,-.36],[1,-.52]];
      return `<radialGradient id="${ref(id)}" cx=".5" cy=".5" r=".505" fx=".29" fy=".18">
          ${stops.map(([offset,v])=>`<stop offset="${offset}" stop-color="${shade(base,v)}"/>`).join('')}
        </radialGradient>
        <g id="${ref(id+'Shape')}">
          <ellipse cx="${r*.10}" cy="${r*.22}" rx="${r*1.32}" ry="${r*1.23}" fill="url(#${ref('stoneShadow')})"/>
          <circle r="${r}" fill="url(#${ref(id)})" stroke="${shade(base,-.24)}" stroke-width=".65"/>
          <ellipse transform="translate(${-r*.28} ${-r*.52}) rotate(-24)" rx="${r*.4}" ry="${r*.29}" fill="url(#${ref('gloss')})" opacity="${light?.95:.62}"/>
        </g>`;
    };
    return `<radialGradient id="${ref('stoneShadow')}"><stop offset="0" stop-color="#281505"/><stop offset=".62" stop-color="#2f1702" stop-opacity=".72"/><stop offset=".8" stop-color="#502c0a" stop-opacity=".4"/><stop offset="1" stop-color="#532903" stop-opacity="0"/></radialGradient>
      <radialGradient id="${ref('gloss')}"><stop stop-color="white"/><stop offset=".55" stop-color="#fffaff" stop-opacity=".53"/><stop offset="1" stop-color="#fffaff" stop-opacity="0"/></radialGradient>
      ${stone('blackStone',theme.black)}${stone('whiteStone',theme.white)}`;
  }
  function render(config, options={}) {
    const n=config.size, tri=config.mode==='triangle', graph=GoEngine.topology(config);
    const regions=regionsFor(config),modern=config.mode!=='classic'&&Array.isArray(config.regions),theme=themeFor(config);
    const prefix=String(options.prefix||'').replace(/[^a-z0-9_-]/gi,'').slice(0,64),ref=id=>prefix+id;
    const {step,h,y0,point}=geometry(config);
    const radius=Math.min(32,step*(n<=9?.416:.45)), board=options.board||Array(n*n).fill(0), dead=new Set(options.dead||[]);
    const grid=theme.grid===defaultTheme.grid?'#322516':theme.grid;
    let cuts='',lines='',stars='',stones='',labels='',hits='',territory='',waypoints='',terrain='',regionDefs='',hitOpen='',hitClose='';
    regions.forEach((region,i)=>{
      const clip=ref('terrainClip'+i),hitClip=ref('terrainHit'+i),x=22+region.x*636,y=22+region.y*636,w=region.width*636,h=region.height*636;
      regionDefs+=`<clipPath id="${clip}">${regionShape(region)}</clipPath><clipPath id="${hitClip}"><path clip-rule="evenodd" d="M0 0H680V680H0Z${regionPath(region)}"/></clipPath>`;
      const appearance=['mountain','river','pavilion'].includes(region.appearance)?region.appearance:'plain';
      terrain+=`<g class="terrain terrain-${appearance}" pointer-events="none">${regionShape(region,`fill="none" stroke="${theme.grid}" stroke-opacity="${appearance==='plain'?'.18':'.08'}" stroke-width=".7"${appearance==='plain'?' stroke-dasharray="3 4"':''}`)}${appearance==='plain'?'':`<image href="assets/${appearance}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clip})"/>`}</g>`;
      hitOpen+=`<g clip-path="url(#${hitClip})">`;hitClose+='</g>';
    });
    graph.active.forEach((on,id)=>{
      const {x,y}=point(id);
      if(!on) {
        if(modern)return;
        if(tri) {
          const a=step/2+.4,b=step/(2*Math.sqrt(3))+.4;
          cuts+=`<polygon points="${x-a},${y-b} ${x},${y-2*b} ${x+a},${y-b} ${x+a},${y+b} ${x},${y+2*b} ${x-a},${y+b}" fill="black"/>`;
          if(Math.floor(id/n)===0) cuts+=`<rect x="${x-a}" y="22" width="${2*a}" height="${y-22}" fill="black"/>`;
          if(Math.floor(id/n)===n-1) cuts+=`<rect x="${x-a}" y="${y}" width="${2*a}" height="${658-y}" fill="black"/>`;
          if(id%n===0) cuts+=`<rect x="22" y="${y-b}" width="${x-22}" height="${2*b}" fill="black"/>`;
          if(id%n===n-1) cuts+=`<rect x="${x}" y="${y-b}" width="${658-x}" height="${2*b}" fill="black"/>`;
        }
        else cuts+=`<rect x="${id%n===0?22:x-step/2}" y="${Math.floor(id/n)===0?22:y-step/2}" width="${id%n===0||id%n===n-1?step/2+35:step+.3}" height="${Math.floor(id/n)===0||Math.floor(id/n)===n-1?step/2+35:step+.3}" fill="black"/>`;
        return;
      }
      for(const neighbor of graph.neighbors[id]) if(neighbor>id) { const p=point(neighbor); lines+=`M${x} ${y}L${p.x} ${p.y}`; }
      if(!tri&&graph.neighbors[id].every(p=>Math.floor(p/n)===Math.floor(id/n))) {
        waypoints+=`<g class="bridge-point" pointer-events="none"><circle cx="${x}" cy="${y}" r="${step*.07}" fill="${theme.board}" stroke="${theme.grid}" stroke-width="1.3"/><text x="${x}" y="${y+step*.3}" text-anchor="middle" font-size="${Math.min(11,step*.19)}" fill="${theme.grid}">${coordinate(id,n)}</text></g>`;
      }
      if(!tri && [9,13,19].includes(n)) {
        const star=n===9?[2,4,6]:n===13?[3,6,9]:[3,9,15];
        const col=id%n,row=Math.floor(id/n);
        if(star.includes(col)&&star.includes(row)&&(n!==9 || (row===4)===(col===4))) stars+=`<circle cx="${x}" cy="${y}" r="${n===19?3:n===13?4:5.1}"/>`;
      }
      if(options.owner && !board[id] && options.owner[id]) territory+=`<rect x="${x-step*.11}" y="${y-step*.11}" width="${step*.22}" height="${step*.22}" fill="${options.owner[id]===1?theme.black:theme.white}" stroke="${theme.grid}" stroke-width=".5"/>`;
      if(board[id]) {
        const color=board[id], dim=dead.has(id),base=color===1?theme.black:theme.white,ink=contrast(base);
        stones+=`<g class="stone ${dim?'dead':''}"><use href="#${ref(color===1?'blackStoneShape':'whiteStoneShape')}" x="${x}" y="${y}"/>`;
        if(options.numbers && options.moveNumbers?.[id]) stones+=`<text class="move-number" x="${x}" y="${y}" font-size="${radius*.8}" fill="${ink}">${options.moveNumbers[id]}</text>`;
        else if(id===options.last) stones+=`<circle cx="${x}" cy="${y}" r="${radius*.24}" fill="none" stroke="${ink}" stroke-width="1.5"/>`;
        if(dim) stones+=`<path d="M${x-radius*.35} ${y-radius*.35}l${radius*.7} ${radius*.7}m0 ${-radius*.7}l${-radius*.7} ${radius*.7}" stroke="#a04235" stroke-width="2.5"/>`;
        stones+='</g>';
      }
      if(options.interactive) {
        const label=coordinate(id,n)+(board[id]?(options.lang==='en'?(board[id]===1?' Black':' White'):(board[id]===1?' 黑子':' 白子')):'');
        hits+=`<g class="point ${board[id]?'occupied':''}" role="button" tabindex="${id===(options.focus??graph.active.indexOf(true))?'0':'-1'}" aria-label="${label}" data-point="${id}"><circle cx="${x}" cy="${y}" r="${step*.49}" fill="transparent" pointer-events="all"/><circle class="ghost" cx="${x}" cy="${y}" r="${radius}" fill="${options.turn===1?theme.black:theme.white}"/></g>`;
      }
    });
    for(let c=0;c<n;c++) {
      const bottom=n*(n-1)+c;
      if(modern||graph.active[c]) labels+=`<text x="${point(c).x}" y="9">${letters[c]}</text>`;
      if(modern||graph.active[bottom]) labels+=`<text x="${point(bottom).x}" y="674">${letters[c]}</text>`;
    }
    for(let r=0;r<n;r++){
      const y=point(r*n).y;
      if(modern||graph.active[r*n]) labels+=`<text x="9" y="${y}">${n-r}</text>`;
      if(modern||graph.active[r*n+n-1]) labels+=`<text x="671" y="${y}">${n-r}</text>`;
    }
    return `<svg class="go-board" role="${options.interactive?'group':'img'}" viewBox="0 0 680 680" xmlns="http://www.w3.org/2000/svg" aria-label="${options.lang==='en'?'Go board':'围棋棋盘'}">
      <defs>
        ${woodDefs(ref,theme.board)}
        ${stones?stoneDefs(ref,theme,radius):''}
        <mask id="${ref('cutout')}"><rect x="22" y="22" width="636" height="641" rx="4" fill="white"/>${cuts}</mask>
        <mask id="${ref('gridMask')}" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="680"><rect width="680" height="680" fill="white"/>${regions.map(r=>regionShape(r,'fill="black"')).join('')}</mask>${regionDefs}
      </defs>
      <g class="wood-surface"${modern?'':` mask="url(#${ref('cutout')})"`}>${woodSurface(ref,theme.board,cuts)}</g>
      <g class="grid-layer" mask="url(#${ref('gridMask')})">
        <path fill="none" stroke="${grid}" stroke-width="${n<=9?1.55:n<=13?1.3:1.05}" stroke-linecap="square" d="${lines}"/>
        ${!tri&&!cuts&&!regions.length?`<rect x="56" y="56" width="568" height="568" stroke="${grid}" stroke-width="${n<=9?2.15:1.65}" fill="none"/>`:''}
        <g fill="${grid}">${stars}</g>${waypoints}${territory}
      </g>
      ${terrain}<g class="coordinates" fill="#182118" font-size="${n<=9?21:n<=13?18:16}" text-anchor="middle" dominant-baseline="central" pointer-events="none">${labels}</g>${stones}${hitOpen}${hits}${hitClose}
    </svg>`;
  }
  root.GoBoard={render,coordinate,hitTest,geometry,regionShape};
})(globalThis);
