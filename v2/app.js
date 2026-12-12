/* A dependency-free app: open index.html directly, or use the local server. */
(function() {
  'use strict';
  const E=GoEngine, B=GoBoard, app=document.getElementById('app'), modal=document.getElementById('modal');
  const storage={ get(k){try{return localStorage.getItem(k)}catch{return null}}, set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}} };
  let lang=storage.get('interval-language')==='zh'?'zh':'en', screen='menu', game=null, numbers=false, sound=true, toastTimer, focusPoint;
  let config=GoOpenings.preset('classic'), editor=null;
  const copy={
    zh:{rules:'玩法说明',headline:'落子之间，<br>自有天地。',subtitle:'经典围棋，或一张由你定义的棋盘。',classic:'经典围棋',classicDesc:'传承千年的经典，方寸之间见天地。',custom:'自定义棋盘',customDesc:'改变边界，创造一张独一无二的棋盘。',triangle:'三角网格',triangleDesc:'在另一种几何中，遇见新的可能。',size:'棋盘尺寸',customSize:'自选尺寸',cut:'棋盘挖空',none:'完整棋盘',center:'中心挖空',edge:'边缘挖空',both:'中心 + 边缘',cutSize:'挖空宽度',depth:'边缘深度',edgeSide:'挖空位置',top:'上边',bottom:'下边',left:'左边',right:'右边',komi:'白棋贴目',start:'开始对弈',resumeSaved:'继续上次对局',meta:'本机双人 · 中国数子法 · 黑先白后',footer:'一方棋盘，无限可能。',preview:'棋盘预览',activePoints:'可落子交点',betaNote:'Beta · 三角连线相邻，每点最多六口气；实验变体，平衡性尚未验证。',holeNote:'挖空处不可落子，不提供气，也不计入领地。',menu:'返回选单',black:'黑棋',white:'白棋',turn:'落子',move:'手',captures:'提子',pass:'停一手',undo:'悔棋',resign:'认输',lastMoves:'最近落子',emptyMoves:'棋局尚未开始。<br>请黑棋落下第一子。',numbers:'显示手数',sound:'落子音效',playingHint:'点击交点落子 · 方向键移动 / Enter 落子',passHint:'上一手停一手；再次停一手将进入终局确认。',scoringTitle:'确认终局',scoringHint:'点击棋子，按整块标记或取消死子。双方确认后结算；有争议可继续对弈。',confirmBlack:'黑方确认',confirmWhite:'白方确认',accepted:'已确认',continuePlay:'继续对弈',stoneCount:'盘上活子',territory:'围住空点',neutral:'中立点',total:'总分',result:'对局结束',wins:'获胜',draw:'和棋',byResign:'对方认输',byPoints:'目',newGame:'再来一局',close:'关闭',cancel:'取消',resignAsk:'确认认输？',resignBody:'当前行棋方认输后，本局结束。',replaceAsk:'开始新对局？',replaceBody:'新的对局会覆盖自动保存的上次对局。',confirmStart:'开始新局',saved:'对局自动保存在此浏览器',finished:'本局已经结束。',holeError:'挖空区域不可落子。',occupied:'这个交点已有棋子。',suicide:'禁入点：落子后整块棋没有气。',ko:'全局同形禁止：不能重复此前的盘面。',captureNotice:'提子',passNotice:'停一手',helpTitle:'围棋，始于一子。',help1:'黑先白后，在交点上交替落子。同色棋沿棋盘连线相连成块，相邻的空交点称为「气」。',help2:'落子后，先提走没有气的对方棋块。自己的棋块若仍然无气则禁止落子；禁止重复任何曾出现的盘面（位置超级劫）。停一手始终允许。',help3:'双方连续停一手后进入死子确认。点击整块死子，双方分别确认；有争议就继续下。请先填完单官。',help4:'采用中国式面积计分：盘上活子 + 仅由己方围住的空交点。白方加贴目，默认 7.5 目（等于 3¾ 子）；提子数量不另计分。双方均相邻的空区为中立。',help5:'自定义棋盘的挖空部分相当于边界：没有交点、没有气、没有分。三角网格 Beta 沿六个方向的实际连线连接；沿用提子、禁自杀和面积计分，是实验性围棋变体。',source:'规则参考：British Go Association',localNote:'本机双人轮流操作，不含 AI 或联网对战。',drawNote:'双方总分相同',modeLabel:'对局模式',errorLoad:'存档无法读取，已回到开始选单。',passCount:'次连续停一手'},
    en:{rules:'How to play',headline:'A little space.<br>Endless possibility.',subtitle:'The classic game. A board of your own.',classic:'Classic Go',classicDesc:'A timeless game. A world within the lines.',custom:'Custom board',customDesc:'Change the boundaries. Make it your own.',triangle:'Triangular grid',triangleDesc:'Find new possibilities in a new geometry.',size:'Board size',customSize:'Custom size',cut:'Board cutouts',none:'Full board',center:'Center',edge:'Edge',both:'Center + edge',cutSize:'Cutout width',depth:'Edge depth',edgeSide:'Cutout side',top:'Top',bottom:'Bottom',left:'Left',right:'Right',komi:'White komi',start:'Begin a game',resumeSaved:'Continue saved game',meta:'Local two-player · Chinese area scoring · Black first',footer:'A small board. An infinite world.',preview:'Board preview',activePoints:'playable intersections',betaNote:'Beta · Up to six neighbors along triangular grid lines. Experimental rules; balance is unverified.',holeNote:'Cutouts cannot hold stones, provide liberties, or count as territory.',menu:'Back to menu',black:'Black',white:'White',turn:'to play',move:'moves',captures:'Captured',pass:'Pass',undo:'Undo',resign:'Resign',lastMoves:'Recent moves',emptyMoves:'A fresh beginning.<br>Black makes the first move.',numbers:'Move numbers',sound:'Stone sounds',playingHint:'Click to play · Arrow keys to move / Enter to place',passHint:'The last player passed. Another pass begins scoring.',scoringTitle:'Review the position',scoringHint:'Click a group to mark or unmark it as dead. Both players must agree to score; resume play to resolve disputes.',confirmBlack:'Black agrees',confirmWhite:'White agrees',accepted:'Agreed',continuePlay:'Resume play',stoneCount:'Living stones',territory:'Surrounded points',neutral:'Neutral points',total:'Total',result:'Game complete',wins:'wins',draw:'Draw',byResign:'By resignation',byPoints:'points',newGame:'Play again',close:'Close',cancel:'Cancel',resignAsk:'Resign this game?',resignBody:'The current player concedes and the game ends.',replaceAsk:'Start a new game?',replaceBody:'This will replace the game saved in this browser.',confirmStart:'Start new game',saved:'Automatically saved in this browser',finished:'This game has ended.',holeError:'You cannot play in a cutout.',occupied:'This intersection is occupied.',suicide:'Suicide is not allowed: the group would have no liberties.',ko:'Superko: you cannot repeat an earlier board position.',captureNotice:'Captured',passNotice:'passes',helpTitle:'It begins with a stone.',help1:'Black plays first. Take turns placing stones at intersections. Same-color stones connected along grid lines form a group. Adjacent empty intersections are liberties.',help2:'After a move, capture opposing groups with no liberties. Your own group must then have a liberty. Repeating any earlier board position is forbidden (positional superko). Passing is always allowed.',help3:'Two consecutive passes begin scoring. Mark whole dead groups and have both players confirm. Resume play to settle disputes. Fill neutral points before passing.',help4:'Chinese-style area scoring: living stones + empty intersections enclosed only by your color. White adds komi, 7.5 points by default. Captured stones do not add separate points. Empty regions touching both colors are neutral.',help5:'Cutouts are board boundaries: no intersections, liberties, or points. Triangular grid Beta uses up to six neighbors along visible lines. Capture, no-suicide, and area scoring still apply; this is an experimental Go variant.',source:'Rules reference: British Go Association',localNote:'Two players sharing one device. No AI or online matchmaking.',drawNote:'Both players have the same total',modeLabel:'Game mode',errorLoad:'The saved game could not be read.',passCount:'consecutive passes'}
  };
  Object.assign(copy.en,{editor:'Board editor',editorDesc:'Shape the landscape. Choose your colors.',editorReady:'Your board is ready. Begin a game below.',holeNote:'Terrain is out of play: no intersections, liberties or territory.',holeError:'This terrain is out of play.',help5:'Terrain regions are board boundaries: no intersections, liberties or points. Lines cut by terrain do not connect. The editor changes the board for a new game. Triangular grid Beta uses up to six neighbors along visible lines and remains an experimental variant.',customDesc:'Build a landscape. Make it your own.'});
  Object.assign(copy.zh,{editor:'棋盘编辑器',editorDesc:'自由布局山水地形，搭配棋盘与棋子颜色。',editorReady:'棋盘已应用，可以开始对弈。',holeNote:'地形区域不可落子、不提供气，也不计入领地。',holeError:'禁入区域不可落子。',help5:'地形禁入区相当于边界：没有交点、没有气、没有分，被区域截断的连线也不再连接两端。编辑器只修改新开局的棋盘。三角网格 Beta 沿最多六个方向的实际连线连接，是实验性围棋变体。',customDesc:'造一方山水，创造独一无二的棋盘。'});
  const t=k=>copy[lang][k]||k, colorName=c=>t(c===1?'black':'white');
  const arrow='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.5"/></svg>';
  function btn(action,label,cls='',extra='') {return `<button type="button" class="${cls}" data-action="${action}" ${extra}>${label}</button>`;}
  const O=GoOpenings, L=(en,zh)=>lang==='zh'?zh:en;
  const sessions={};
  let feature=null, preset='classic', custom=false, comparePlayed=false, replayAt=0, archive=null, saveOK=true;
  const activeKey='interval-local-game-v2', reviewKey='interval-last-result-v2';
  const resumable=()=>game&&game.phase!=='finished'&&(game.moves.length||game.config.setup?.length||game.clock);
  // Ordinary, randomized and terrain games are exclusive. Retain the last
  // shuffled stones and the edited board when previewing a different option.
  let lastBoard=null, editingSize=false;
  const sizesOffered=[9,13,19];
  const openings=new Map();
  function openingFor(size,shuffle=false){
    if(shuffle||!openings.has(size))openings.set(size,O.random(openings.get(size),size));
    return openings.get(size);
  }
  function setPreset(key) {
    const {komi,size}=config;
    editingSize=false;
    if(custom||preset!=='classic')lastBoard={config,preset,custom};
    if(key==='board'){
      if(lastBoard){
        ({preset,custom}=lastBoard);
        config={...lastBoard.config,komi};
        return;
      }
      key='center';
    }
    const random=key==='random';
    preset=random?'classic':key;
    custom=false;
    const n=preset==='classic'||sizesOffered.includes(size)?size:9;
    editingSize=!sizesOffered.includes(n);
    config={...O.preset(preset,n),komi};
    if(random)config.setup=openingFor(n);
  }
  const glyphs={
    menu:'<circle cx="12" cy="7" r="5"/><circle cx="6.5" cy="16" r="5" fill="var(--panel)"/><circle cx="17.5" cy="16" r="5" fill="currentColor"/>',
    learn:'<path d="M12 6c-3-2-6-2.7-10-1.6v15c4-1.3 7-.6 10 1 3-1.6 6-2.3 10-1v-15C18 3.3 15 4 12 6v14"/>',
    compare:'<path d="M2 21h20M4 19V11h4v8m2 0V4h4v15m2 0V8h4v11"/>',
    tournament:'<path d="M6 3h12v5c0 5-2.8 8-6 8S6 13 6 8ZM6 5H2c0 5 2 7 5 7m11-7h4c0 5-2 7-5 7m-5 4v5m-5 0h10"/>',
    users:'<circle cx="10" cy="7.5" r="4"/><path d="M3 20c0-4 3-6.5 7-6.5S17 16 17 20m-1-16a4 4 0 0 1 .2 7.6M18 14q4 1.8 4 6"/>',
    globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2.5 9h19m-19 6h19"/>',
    rules:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.1"/>',
    write:'<path d="M4 16 17 3l4 4-13 13-5 1Zm10-10 4 4"/>',
    clock:'<circle cx="12" cy="12" r="10"/><path d="M12 5v7l5 3"/>',
    komi:'<path d="M12 2v19M6 21h12M3 6l9-2 9 2M5 6l-4 9a5 5 0 0 0 8 0Zm14 0-4 9a5 5 0 0 0 8 0ZM1 15h8m6 0h8"/>',
    shuffle:'<path d="M3 6h2c6 0 7 12 13 12h3m0 0-3-3m3 3-3 3M3 18h2c2 0 3.5-1 5-3.5m4-5C15.5 7 17 6 19 6h2m0 0-3-3m3 3-3 3"/>',
    check:'<path d="m5 12 5 5 9-10" stroke-width="2.5"/>',down:'<path d="m5 9 7 7 7-7"/>',
    undo:'<path d="m9 3-6 6 6 6M3 9h11a6 6 0 0 1 0 12h-2"/>',
    flag:'<path d="M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>',
    first:'<path d="M5 5v14M19 5l-9 7 9 7"/>',prev:'<path d="m15 5-8 7 8 7"/>',
    last:'<path d="M19 5v14M5 5l9 7-9 7"/>',next:'<path d="m9 5 8 7-8 7"/>',
    play:'<path fill="currentColor" d="M6 4v16l14-8Z"/>',pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
    book:'<path d="M5 3h14v18l-7-4-7 4Z"/>',
    sync:'<path d="M5 5a9 9 0 0 1 15 3l.5 2M21 4v6h-6M19 19a9 9 0 0 1-15-3l-.5-2M3 20v-6h6"/>'
  };
  const glyph=k=>`<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${glyphs[k]}</svg>`;
  function header(){
    const active=screen==='review'&&sampleGame?'compare':['game','review','editor'].includes(screen)?'menu':screen;
    const links=[['menu',L('Play','对弈')],['learn',L('Learn','教学')],['compare',L('Compare','对比')],['tournament',L('Tournaments','赛事')]];
    return `<header class="header">
     <a class="brand" href="#" data-action="menu" aria-label="Interval"><span class="brand-mark">间</span><span>INTERVAL</span></a>
     <nav class="sections" aria-label="${L('Main','主菜单')}">${links.map(([key,label])=>btn(key,label,'section-tab',key===active?'aria-current="page"':'')).join('')}</nav>
     <div class="utilities">${btn('rules',glyph('rules')+'<span>'+L('Rules','规则')+'</span>','guide-link','aria-label="'+t('rules')+'"')}<span class="nav-divider"></span>
     ${btn(L('zh','en'),glyph('globe')+L('中文','EN'),'localize','title="'+L('切换至中文','Switch to English')+'"')}</div></header>`;
  }
  function previewBoard(){return B.render(config,{board:E.create(config).board,lang});}
  function choice(id,title,items,current,ico){
    return `<label class="choice">${glyph(ico)}<span>${title}</span><select id="${id}" aria-label="${title}">${items.map(([n,word])=>`<option value="${n}" ${current===n?'selected':''}>${word}</option>`).join('')}</select>${glyph('down')}</label>`;
  }
  function menu(){
    const random=!!config.setup?.length;
    const terrain=custom||preset!=='classic';
    const center=B.coordinate(Math.floor(config.size**2/2),config.size);
    const mode=terrain?'board':random?'random':'classic';
    const options=[
      ['classic',L('Standard','普通开局'),L('Start with an empty board.','从空棋盘开始。'),'empty'],
      ['random',L('Random opening','随机开局'),L('Shuffle four mirrored stones.','随机摆放黑白各两子，左右对称。'),'classic'],
      ['board',L('Custom board','自定义棋盘'),L('Terrain blocks points and connections.','地形会封住交点、截断连线。'),terrain&&preset==='river'?'river':'center']
    ];
    const rows=options.map(([key,label,detail,art])=>btn('preset',
      `<span class="art ${art}" aria-hidden="true"></span><span class="mode-copy"><strong>${label}</strong><small>${detail}</small></span><span class="mode-radio" aria-hidden="true"></span>`,
      'mode-choice',`data-value="${key}" aria-pressed="${mode===key}"`)).join('');
    const layouts=terrain?`<div class="board-options">
      <div class="segments terrain-options" role="group" aria-label="${L('Board layout','棋盘布局')}">
      ${[['center',L('Mountain','孤峰')],['river',L('River','双溪')]].map(([key,label])=>{
        const selected=!custom&&key===preset;
        return btn('preset',label,selected?'selected':'',`data-value="${key}" aria-pressed="${selected}"`);
      }).join('')}</div>
      <p class="layout-info">${custom?(config.mode==='triangle'?t('betaNote'):L('Use the board editor to draw or move terrain.','用棋盘编辑器绘制或移动地形。')):preset==='center'?L(`The mountain blocks ${center}. It gives no liberties.`,`孤峰封住天元 ${center}，不提供气。`):L('Stones cannot connect across the rivers.','溪流两侧的棋子无法跨河相连。')}</p>
      </div>`:'';
    const other=custom||editingSize;
    const sizes=`<div class="selection"><div class="fieldname">${t('size')}</div>
      <div class="segments sizes" role="group" aria-label="${t('size')}">${sizesOffered.map(n=>btn('size',n+' × '+n,!other&&config.size===n?'selected':'',`data-value="${n}" aria-pressed="${!other&&config.size===n}"`)).join('')}
      ${btn('more',L('Other','其他路数'),other?'selected':'','aria-pressed="'+other+'"')}</div></div>`;
    const advanced=`<div class="variant-row"><div class="segments variant">${['custom','triangle'].map(k=>btn('variant',k==='custom'?L('Square','方形'):L('Triangle','三角形'),(config.mode==='triangle')===(k==='triangle')?'selected':'','data-value="'+k+'"')).join('')}</div>
        <label>${L('Lines','路数')} <input id="custom-size" type="number" min="5" max="25" step="1" value="${config.size}"></label></div>`;
    const reload=resumable();
    return `<main class="quick">
      <section class="preview-area" aria-label="${t('preview')}"><div id="preview-board" class="board-wrap">${previewBoard()}</div>
      <div class="preview-caption">${random?btn('shuffle',glyph('shuffle')+L('Shuffle opening','更换开局'),'shuffle-button'):`<span>${config.size} × ${config.size} · ${E.topology(config).active.filter(Boolean).length} ${t('activePoints')}</span>`}</div></section>
      <section class="setup panel">
       <div class="title-block"><h1>${L('Quick game','快速对弈')}</h1><p>${L('Two players, one device','本机双人对弈')}</p></div>
       <section class="customization" aria-labelledby="customization-title">
         <div class="fieldname"><h2 id="customization-title">${L('Customization','自定义')}</h2>${btn('editor',glyph('write')+t('editor'),'inline-link')}</div>
         <div class="mode-list" role="group" aria-labelledby="customization-title">${rows}</div>
         ${layouts}
       </section>
       ${sizes}${other?advanced:''}
       <div class="preferences">
       ${choice('time-control',L('Time','每方用时'),C.choices.map(n=>[n,n?n+L(' min each',' 分钟'):L('Untimed','不限时')]),minutes,'clock')}
       ${choice('komi',L('Komi','白棋贴目'),[0,5.5,6.5,7.5].map(n=>[n,n+L(' points',' 目')]),config.komi,'komi')}
       </div>
       <div class="start-area ${reload?'has-save':''}">
       ${reload?btn('load',glyph('play')+(C.disconnected(game)?L('Resume offline game','恢复离线对局'):L('Resume game','继续对局'))+remaining(game.turn),'primary resume'):''}
       ${btn('start',reload?L('New game','新对局'):L('Start game','开始对弈')+arrow,reload?'secondary':'primary start')}
       </div>
       ${archive?btn('review',glyph('book')+L('Review last game','复盘上局'),'last-review'):''}
      </section></main>`;
  }
  let replayTimer=null;
  function stopReplay(){clearInterval(replayTimer);replayTimer=null;}
  function playReplay(){
    if(replayTimer){stopReplay();render();return;}
    const end=(sampleGame||reviewGame).moves.length;
    if(!end)return;
    if(replayAt===end)replayAt=0;
    replayTimer=setInterval(()=>{
      replayAt+=1;
      if(replayAt>=end)stopReplay();
      render();clickSound();
    },1100);
    render();
  }
  function resizeBoard(n){
    if(config.size===n)return;
    if(!custom&&preset!=='classic'){
      config={...O.preset(preset,n),komi:config.komi};
    }else{
      config.size=n;
      if(config.setup)config.setup=openingFor(n);
      clamp();
    }
  }
  function compareView(){
    const pair=['classic','center'].map(key=>{
      const position=O.comparison(key);
      if(comparePlayed)E.play(position,48);
      const libs=position.board[39]?E.group(position.board,E.topology(position.config),39).liberties:[];
      const marks=libs.map(p=>{
        const {x,y}=B.geometry(position.config).point(p);
        return `<circle cx="${x}" cy="${y}" r="13" fill="#fdf9e8" stroke="#a34427" stroke-width="4"/>`;
      }).join('');
      const svg=B.render(position.config,{board:position.board,prefix:key,lang,last:comparePlayed?48:null}).replace('</svg>',marks+'</svg>');
      const message=libs.length?L(libs.length===1?'1 liberty':'2 liberties',libs.length+' 口气')+' · '+libs.map(p=>B.coordinate(p,9)).join(', '):L('White captured at D5','白 D5 被提走');
      return `<article><h2>${key==='classic'?t('classic'):L('Mountain pass','孤峰')}</h2>
      <div class="board-wrap">${svg}${!comparePlayed?btn('playD4', '', 'd4-spot','aria-label="'+L('Play D4','下在 D4')+'"'):''}</div><p class="compare-status">${message}</p></article>`;
    }).join('');
    return `<main class="compare">
      <h1>${L('One move, two outcomes','同一手棋，两种结果')}</h1>
      <p>${comparePlayed?L('The mountain blocks E5. White has no liberty left on the right board.','右盘的山峰挡住了 E5，白棋失去最后一口气。'):L('Rings mark White’s liberties at D5. What happens if Black plays D4?','圆圈标出白 D5 的气。黑棋下在 D4，会发生什么？')}</p>
      <div class="pair" aria-live="polite">${pair}</div>
      <div class="compare-actions">${btn('compareMove',comparePlayed?glyph('undo')+L('Try again','再看一次'):L('Play D4 on both boards','两盘同时落子 D4'),'primary')}${comparePlayed?btn('sampleReview',L('Review the capture','回看这次提子'),'secondary'):''}</div>
      <p class="setting-note">${L('Experimental layout · A blocked point provides no liberty or territory.','实验棋盘 · 禁入点不提供气，也不计地。')}</p>
    </main>`;
  }
  function reviewView(){
    const g=sampleGame||reviewGame, end=g.moves.length, i=replayAt;
    const current=i===end?g:g.history[i], move=g.moves[i-1];
    const showScore=i===end&&g.result?.reason==='score';
    const jumps=g.moves.map((m,n)=>m.captured?n+1:0).filter(Boolean);
    const next=jumps.find(n=>n>i)??jumps[0];
    const focus=move?.id!=null?B.coordinate(move.id,g.config.size):t('pass');
    const note=move?.captured?L(`The stone at ${focus} filled the last liberty. Step back to see which group lost its escape.`,`${focus} 堵住了最后一口气。退回一手，看看哪一块棋失去了出路。`):
      showScore?L('Count living stones and surrounded points. White also receives komi.','活子与围住的空点相加，白棋另加贴目。'):
      move?.id===null?L('Two consecutive passes start scoring.','双方连续停一手进入计分。'):
      L('Follow the connected stones and count their adjacent empty points.','沿连线找出同色棋块，数一数它们相邻的空点。');
    const controls=[['first',0,L('First','起始')],['prev',i-1,L('Previous','上一手')],['next',i+1,L('Next','下一手')],['last',end,L('Last','终局')]];
    return `<main class="game-layout replay"><section class="play-area">
      <div class="board-heading">${sampleGame?btn('compare','← '+L('Compare boards','棋盘对比'),'text-button'):btn('menu','← '+t('menu'),'text-button')}<span>${i} / ${end}</span></div>
      <div class="board-wrap">${B.render(g.config,{board:current.board,last:move?.id,dead:showScore?g.dead:[],owner:showScore?g.result.owner:null,lang})}</div>
      <input type="range" min="0" max="${end}" value="${i}" aria-label="${L('Replay position','回放进度')}" id="seek">
      <div class="segments">${controls.map(([symbol,target,label],index)=>(index===2?btn('playback',glyph(replayTimer?'pause':'play'),'run-replay','aria-label="'+(replayTimer?L('Pause','暂停'):L('Play replay','自动回放'))+'" '+(!end?'disabled':'')):'')+btn('seek',glyph(symbol),'',`aria-label="${label}" data-value="${target}" ${target<0||target>end||target===i?'disabled':''}`)).join('')}</div>
      </section><aside class="game-sidebar panel"><div class="game-state" aria-live="polite">
      <span class="small-label">${L('Game review','对局复盘')}</span><h1>${move?colorName(move.color)+' · '+focus:L('Opening','初始局面')}</h1>
      <p>${t('captures')}  ·  ${t('black')} ${current.captures[1]}  /  ${t('white')} ${current.captures[2]}</p></div>
      <p class="review-note">${note}</p>
      ${next?btn('seek',L('Jump to capture','跳到提子')+' · '+next,'secondary wide','data-value="'+next+'"'):''}
      ${sampleGame?btn('seek',L('Before the capture','提子前一手'),'text-button wide','data-value="4"'):i===end?`<h2>${resultTitle(g)}${showScore?'':' · '+timeLabel(g)}</h2>${showScore?scorePanel(g):''}`:btn('seek',L('Show final result','查看结果'),'text-button wide','data-value="'+end+'"')}
      ${btn('help',glyph('rules')+L('Ask about this position','就当前局面提问'),'primary wide')}
      </aside></main>`;
  }
  function resultTitle(g=game){if(!g.result.winner)return t('draw');return colorName(g.result.winner)+' '+t('wins');}
  function player(c){return `<div class="player ${game.phase==='play'&&game.turn===c?'current':''}"><span class="player-stone ${c===1?'black':'white'}"></span><div><strong>${colorName(c)}</strong><span>${t('captures')} ${game.captures[c]}</span></div>${remaining(c)}${game.phase==='play'&&game.turn===c?`<span class="turn-label">${t('turn')}<i></i></span>`:''}</div>`;}
  function scorePanel(g=game){ const s=g.result?.reason==='score'?g.result:E.score(g);return `<div class="score-table"><div class="score-row"><span></span><strong>${t('black')}</strong><strong>${t('white')}</strong></div>${[['stoneCount',s.stones[1],s.stones[2]],['territory',s.territory[1],s.territory[2]],['komi','—',g.config.komi],['total',s.black,s.white]].map(([key,a,b])=>`<div class="score-row ${key==='total'?'score-total':''}"><span>${t(key)}</span><span>${a}</span><span>${b}</span></div>`).join('')}<p class="setting-note">${t('neutral')}: ${s.neutral}</p></div>`; }
  const C=GoClock;
  let minutes=10,connecting=false,connectionTimer;
  function timeLabel(g){
    if(g.result?.reason==='time')return g.result.whileOffline?L('Time ran out while disconnected','断线期间超时'):L('Time ran out','超时');
    return t('byResign');
  }
  function remaining(c){
    if(!game.clock?.minutes)return '';
    return `<span class="player-time" data-clock="${c}">${C.format(C.read(game).remaining[c])}</span>`;
  }
  function connectionPanel(){
    if(!C.disconnected(game))return '';
    const paused=C.read(game).pause>0;
    return `<section class="recovery" role="status">
      <h2>${connecting?L('Reconnecting…','正在重连…'):L('Offline simulation','模拟断线')}</h2>
      <p>${!game.clock.minutes?L('Moves are locked until you reconnect.','重连后才能继续落子。'):paused?
        L('Clock paused. Countdown resumes in ','棋钟已暂停，恢复计时还剩 ')+`<strong id="grace">${C.format(C.read(game).pause)}</strong>`:
        L('The five-minute pause is over. Your clock is running.','五分钟暂停已结束，棋钟已继续走时。')}</p>
      ${btn('reconnect',connecting?L('Restoring game…','恢复中…'):L('Reconnect','重新连接'),'primary',connecting?'disabled':'')}
      ${paused&&!connecting&&game.clock.minutes?btn('skipPause',L('Skip the pause','跳过暂停时间'),'inline-link'):''}
    </section>`;
  }
  function tick(){
    if(!game?.clock||game.phase!=='play')return;
    const view=C.read(game);
    if(view.expired){
      C.settle(game);
      clearTimeout(connectionTimer);connecting=false;
      save();
      if(screen==='game'||screen==='menu'){
        if(screen==='game')modal.close();
        render();
      }
      toast(resultTitle(game)+' · '+timeLabel(game));
      return;
    }
    if(screen==='game'&&C.disconnected(game)&&!view.pause&&document.getElementById('grace')){render();return;}
    for(const el of app.querySelectorAll('[data-clock]')){
      const value=view.remaining[Number(el.dataset.clock)],next=C.format(value);
      if(el.textContent!==next)el.textContent=next;
      el.classList.toggle('low-time',value<=30000);
    }
    const hold=document.getElementById('grace');
    if(hold)hold.textContent=C.format(view.pause);
  }
  function allowMove(){
    if(C.disconnected(game)||game.phase==='finished')return false;
    if(C.settle(game))return true;
    modal.close();update();return false;
  }
  function simulateReconnect(){
    if(connecting||!C.disconnected(game))return;
    connecting=true;render();
    const pending=game;
    connectionTimer=setTimeout(()=>{
      connecting=false;
      if(game!==pending||screen!=='game')return;
      const restored=C.reconnect(game);
      update();
      if(restored&&saveOK)toast(L('Reconnected. Game restored.','已重连，棋局已恢复。'));
    },700);
  }
  function gameView(){
    const g=game,scoring=g.phase==='scoring',finished=g.phase==='finished',last=g.moves.at(-1),moveNumbers={};
    g.moves.forEach((m,i)=>{if(m.id!==null)moveNumbers[m.id]=i+1});
    const scored=scoring||(finished&&g.result.reason==='score'),offline=C.disconnected(g);
    const theme=GoRegions.normalizeTheme(g.config.theme);
    const reason=finished?(g.result.reason!=='score'?timeLabel(g):g.result.winner?`${g.result.margin} ${t('byPoints')}`:t('drawNote')):'';
    const controls=`<div class="game-actions">
      ${btn('pass',t('pass'),'primary')}${btn('undo',glyph('undo')+t('undo'),'secondary',g.history.length?'':'disabled')}
      ${btn('resign',glyph('flag')+t('resign'),'text-button resign')}
    </div>
    ${g.passes?`<p class="pass-hint" role="status">${t('passHint')}</p>`:''}
    <div class="clock-options">${btn('disconnect',glyph('sync')+L('Simulate disconnect','模拟断线'),'inline-link')}
    <span>${g.clock?.minutes?L('Clock keeps running in menus','离开棋盘仍计时'):L('Untimed game','不限时对局')}</span></div>
    <section class="move-log"><h2>${t('lastMoves')}</h2>${g.moves.length?`<ol>${g.moves.slice(-5).map((m,j)=>`<li>
      <span class="move-index">${g.moves.length-Math.min(5,g.moves.length)+j+1}</span><span class="mini-stone ${m.color===1?'black':'white'}"></span>
      <strong>${m.id===null?t('pass'):B.coordinate(m.id,g.config.size)}</strong>${m.captured?`<span>+${m.captured}</span>`:''}</li>`).join('')}</ol>`:`<p class="empty-log">${t('emptyMoves')}</p>`}</section>`;
    return `<main class="game-layout" style="--black-stone:${theme.black};--white-stone:${theme.white}">
      <section class="play-area">
        <div class="board-heading">${btn('menu',`<span aria-hidden="true">←</span> ${t('menu')}`,'text-button')}
          <span>${g.config.setup?.length?L('Random opening','随机开局'):t(g.config.mode)} ${g.config.mode==='triangle'?'<span class="beta">Beta</span>':''}
          <span class="quiet">/ ${g.config.size} × ${g.config.size}</span></span>
        </div>
        <div class="board-wrap ${offline?'offline-board':'interactive-board'} ${scoring?'scoring':''}">
          ${B.render(g.config,{board:g.board,turn:g.turn,dead:g.dead,last:last?.id,numbers,moveNumbers,interactive:!finished&&!offline,owner:scored?E.score(g).owner:null,lang,focus:focusPoint})}
        </div>
        <div class="board-bottom"><span>${offline?L('Moves paused until you reconnect','重连后可落子'):t(scoring?'scoringTitle':finished?'result':'playingHint')}</span>
          <label><input type="checkbox" id="numbers" ${numbers?'checked':''}> ${t('numbers')}</label></div>
      </section>
      <aside class="game-sidebar panel">
        <div class="game-state"><span class="small-label">${finished?t('result'):scoring?L('Both players must agree','双方确认后结算'):L('Local game','本机对弈')}</span>
          <h1>${finished?resultTitle():scoring?t('scoringTitle'):`${colorName(g.turn)} <span>${t('turn')}</span>`}</h1>
          <p>${finished?reason:`${g.moves.length} ${lang==='en'&&g.moves.length===1?'move':t('move')} <span class="dot-separator">·</span> ${t('komi')} ${g.config.komi}`}</p>
        </div>
        ${!finished?`<div class="players">${player(1)}${player(2)}</div>`:''}
        ${g.phase==='play'?(offline?connectionPanel():controls):''}
        ${scoring?`<p class="scoring-hint">${t('scoringHint')}</p>${scorePanel()}<div class="scoring-actions">
          ${[1,2].map(c=>btn('accept',t(c===1?'confirmBlack':'confirmWhite')+(g.accepted.includes(c)?' · '+t('accepted'):''),'primary',`data-value="${c}" ${g.accepted.includes(c)?'disabled':''}`)).join('')}
          ${btn('continue',t('continuePlay'),'secondary')}</div>`:''}
        ${finished?`${g.result.reason==='score'?scorePanel():''}${btn('review',glyph('book')+L('Review game','复盘'),'secondary wide')}
          ${btn('newGame',t('newGame')+' '+arrow,'primary wide')}${btn('menu',t('menu'),'text-button wide')}`:''}
        <div class="sidebar-footer">${g.config.mode==='triangle'?`<p class="setting-note">${t('betaNote')}</p>`:''}
          <label class="sound-toggle"><input id="sound" type="checkbox" ${sound?'checked':''}> ${t('sound')}</label>
          <p class="save-note"><span class="save-dot"></span>${saveOK?t('saved'):L('Game not saved','棋局未保存')}</p>
        </div>
      </aside></main>`;
  }
  let sampleGame=null,reviewGame=null;
  function leave(){
    stopReplay();
    clearTimeout(connectionTimer);connecting=false;
    if(screen==='editor')editor?.destroy();
    feature?.destroy();feature=null;
  }
  function go(next){
    clearTimeout(toastTimer);
    document.getElementById('toast').classList.remove('visible');
    leave();screen=next;
    if(next==='learn'||next==='tournament'){
      feature=sessions[next]??=(next==='learn'?GoLearn:GoTournament).create({home:()=>go('menu'),sound:clickSound,notify:toast});
    }
    if(next==='compare')comparePlayed=false;
    render();window.scrollTo(0,0);
  }
  function render(){
    document.body.dataset.screen=screen;
    document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=lang==='zh'?'间 · INTERVAL — 围棋':'INTERVAL — Go';
    const content=feature?'<div id="feature-host"></div>':screen==='menu'?menu():screen==='editor'?'<div id="editor-host"></div>':screen==='compare'?compareView():screen==='review'?reviewView():gameView();
    app.innerHTML=`<div class="shell ${screen==='editor'?'editor-shell':''}">${header()}${content}</div>`;
    if(screen==='editor')editor.mount(document.getElementById('editor-host'),lang);
    if(feature)feature.mount(document.getElementById('feature-host'),lang);
  }
  function save(){
    if(!game)return;
    saveOK=storage.set(activeKey,JSON.stringify(game));
    if(game.phase==='finished'){
      archive=game;
      saveOK=storage.set(reviewKey,JSON.stringify(game))&&saveOK;
    }
    if(!saveOK)toast(L('Storage unavailable. Keep this tab open.','无法保存，请勿关闭页面。'));
  }
  function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2800);}
  function showDialog(title,body,action,label){modal.innerHTML=`<div class="dialog-header"><h2 id="modal-title">${title}</h2>${btn('close','×','close-button',`aria-label="${t('close')}"`)}</div><div class="dialog-body">${body}</div><div class="dialog-actions">${action?btn('close',t('cancel'),'secondary')+btn(action,label,'primary'):btn('close',t('close'),'primary')}</div>`;modal.showModal();}
  function rules(){showDialog(t('helpTitle'),`<ol class="rules-list">${[1,2,3,4,5].map(i=>`<li>${t('help'+i)}</li>`).join('')}</ol><p class="setting-note">${t('localNote')}</p><a class="source" href="https://www.britgo.org/mso19x19" target="_blank" rel="noopener noreferrer">${t('source')} ↗</a>`);}
  let audio;
  function clickSound(){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(780,audio.currentTime);osc.frequency.exponentialRampToValueAtTime(280,audio.currentTime+.055);gain.gain.setValueAtTime(.12,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.065);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.07);}catch{}}
  function begin(limit=minutes){game=E.create(config);game.clock=C.create(limit);screen='game';focusPoint=undefined;modal.close();save();render();window.scrollTo(0,0);}
  function update(){save();render();}
  function act(action,value){
    if(['pass','undo','resign','confirmResign','continue','disconnect'].includes(action)&&!allowMove())return;
    switch(action){
      case 'zh':case 'en':lang=action;storage.set('interval-language',lang);render();break;
      case 'rules':if(replayTimer){stopReplay();render();}rules();break;
      case 'close':modal.close();break;
      case 'menu':case 'learn':case 'tournament':case 'compare':if(action!==screen)go(action);break;
      case 'playD4':case 'compareMove': comparePlayed=!comparePlayed;if(comparePlayed)clickSound();render();break;
      case 'sampleReview':sampleGame=O.comparison('center');E.play(sampleGame,48);replayAt=5;go('review');break;
      case 'help':if(replayTimer){stopReplay();render();}GoHelp.open({game:sampleGame||reviewGame,index:replayAt,lang,notify:toast});break;
      case 'disconnect':C.disconnect(game);update();break;
      case 'reconnect':simulateReconnect();break;
      case 'skipPause':C.skipPause(game);update();break;
      case 'review':sampleGame=null;reviewGame=archive;replayAt=reviewGame.moves.length;go('review');break;
      case 'playback':playReplay();break;
      case 'seek':stopReplay();replayAt=Number(value);render();break;
      case 'preset':
        setPreset(value);render();
        app.querySelector(`[data-action="preset"][data-value="${value}"]`)?.focus({preventScroll:true});
        break;
      case 'shuffle':config.setup=openingFor(config.size,true);render();break;
      case 'more':
        if(custom)setPreset('classic');
        else if(preset==='classic')editingSize=true;
        else {custom=true;config={...config,mode:'custom',regions:[]};}
        render();break;
      case 'variant':
        if(!custom&&value==='custom')break;
        if(!custom){
          editingSize=false;custom=true;config={...config,regions:[]};delete config.setup;
        }
        config.mode=value;render();break;
      case 'editor':{
        const layout={...config};delete layout.setup;
        editor=GoEditor.create({config:layout,lang,notify:toast,onApply(next){
          editingSize=false;custom=true;config=next;delete config.setup;go('menu');toast(t('editorReady'));
        }});
        screen='editor';render();window.scrollTo(0,0);break;
      }
      case 'size':editingSize=false;resizeBoard(Number(value));render();break;
      case 'hole':config.hole=value;render();break;
      case 'start':if(resumable())showDialog(t('replaceAsk'),`<p>${t('replaceBody')}</p>`,'confirmStart',t('confirmStart'));else begin();break;
      case 'confirmStart':begin();break;
      case 'load':C.settle(game);save();go('game');break;
      case 'newGame':{const pending=config;config={...game.config};if(config.setup)config.setup=O.random(config.setup,config.size);begin(game.clock?.minutes??0);config=pending;}break;
      case 'pass':if(E.pass(game)){toast(`${colorName(3-game.turn)} ${t('passNotice')}`);update();}break;
      case 'undo':E.undo(game);update();break;
      case 'resign':showDialog(t('resignAsk'),`<p>${t('resignBody')}</p>`,'confirmResign',t('resign'));break;
      case 'confirmResign':E.resign(game);modal.close();update();break;
      case 'accept':E.accept(game,Number(value));update();break;
      case 'continue':E.resume(game);update();break;
    }
  }
  function clamp(){config.cutSize=Math.min(config.cutSize||3,config.size-2);config.depth=Math.min(config.depth||2,config.size-2);}
  document.addEventListener('click',ev=>{
    const button=ev.target.closest('[data-action]');if(button){ev.preventDefault();act(button.dataset.action,button.dataset.value);return;}
    const point=ev.target.closest('[data-point]'), svg=ev.target.closest('.interactive-board .go-board');
    if(screen==='game'&&game.phase!=='finished'&&(point||svg)){
      let id=point?Number(point.dataset.point):null, inTerrain=false;
      if(svg&&(!point||ev.detail>0)){
        const matrix=svg.getScreenCTM();
        if(matrix){const position=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse());id=B.hitTest(game.config,position.x,position.y);inTerrain=game.config.mode!=='classic'&&game.config.regions?.some(r=>GoRegions.containsPoint(r,(position.x-22)/636,(position.y-22)/636));}
      }
      if(id===null){if(inTerrain)toast(t('holeError'));return;}
      if(!allowMove())return;
      focusPoint=id;
      if(game.phase==='scoring')E.toggleDead(game,id);
      else {const result=E.play(game,id);if(result.error){toast(t(result.error));return;}clickSound();if(result.captured)toast(`${t('captureNotice')} +${result.captured}`);}
      update();
    }
  });
  document.addEventListener('input',ev=>{
    if(ev.target.id==='seek'){
      stopReplay();
      replayAt=Number(ev.target.value);
      const wrap=document.createElement('div');wrap.innerHTML=reviewView();
      const page=app.querySelector('.replay');
      for(const selector of ['.board-heading','.board-wrap','.segments','.game-sidebar'])page.querySelector(selector).replaceWith(wrap.querySelector(selector));
      return;
    }
    if(ev.target.id!=='custom-size')return;
    const value=Number(ev.target.value);
    if(!Number.isInteger(value)||value<5||value>25)return;
    resizeBoard(value);
    document.getElementById('preview-board').innerHTML=previewBoard();
    if(!config.setup)document.querySelector('.preview-caption').innerHTML=`<span>${config.size} × ${config.size} · ${E.topology(config).active.filter(Boolean).length} ${t('activePoints')}</span>`;
  });
  document.addEventListener('change',ev=>{
    const {id,value,checked}=ev.target;
    if(id==='numbers'){numbers=checked;render();return;}
    if(id==='time-control'){minutes=Number(value);return;}
    if(id==='sound'){sound=checked;return;}
    if(id==='custom-size'){
      ev.target.value=Math.max(5,Math.min(25,Math.round(Number(value)||config.size)));
      ev.target.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
    else if(id==='cut-size')config.cutSize=Number(value);
    else if(id==='cut-depth')config.depth=Number(value);
    else if(id==='edge-side')config.edge=value;
    else if(id==='komi')config.komi=Number(value);
    else return;
    clamp();render();
  });
  document.addEventListener('keydown',ev=>{
    if(screen==='review'&&!document.querySelector('dialog[open]')&&!ev.target.matches('input,select,textarea')&&['ArrowLeft','ArrowRight'].includes(ev.key)){
      ev.preventDefault();stopReplay();replayAt=Math.min((sampleGame||reviewGame).moves.length,Math.max(0,replayAt+(ev.key==='ArrowLeft'?-1:1)));render();return;
    }
    if(screen!=='game')return;
    const point=ev.target.closest('[data-point]');if(!point)return;
    if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();point.dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelector(`[data-point="${focusPoint}"]`)?.focus();}
    if((ev.key==='ArrowLeft'&&Number(point.dataset.point)%game.config.size===0)||(ev.key==='ArrowRight'&&Number(point.dataset.point)%game.config.size===game.config.size-1)){ev.preventDefault();return;}
    const deltas={ArrowLeft:-1,ArrowRight:1,ArrowUp:-game.config.size,ArrowDown:game.config.size};
    if(deltas[ev.key]){ev.preventDefault();let id=Number(point.dataset.point)+deltas[ev.key];const graph=E.topology(game.config);while(id>=0&&id<game.board.length&&!graph.active[id])id+=deltas[ev.key];if(graph.active[id]){focusPoint=id;point.setAttribute('tabindex','-1');const target=document.querySelector(`[data-point="${id}"]`);target.setAttribute('tabindex','0');target.focus();}}
  });
  function restore(key){
    try{
      const g=JSON.parse(storage.get(key));
      if(!g||g.version!==1||!['play','scoring','finished'].includes(g.phase)||!['classic','custom','triangle'].includes(g.config.mode))return null;
      E.create(g.config);
      if(!C.valid(g.clock))g.clock=C.create(0);
      if(![g.board,g.history,g.positions,g.moves,g.dead,g.accepted,g.captures].every(Array.isArray)||
        g.board.length!==g.config.size**2||g.moves.length!==g.history.length||
        g.captures.length!==3||!g.board.every(x=>[0,1,2].includes(x))||
        g.history.some(p=>p.board?.length!==g.board.length||p.captures?.length!==3)||
        g.moves.some(m=>!m||![1,2].includes(m.color)||(m.id!==null&&(!Number.isInteger(m.id)||m.id<0||m.id>=g.board.length))))return null;
      if(g.phase==='finished'&&!['resign','score','time'].includes(g.result?.reason))return null;
      if(g.result?.reason==='score')g.result={...E.score(g),reason:'score'};
      return g;
    }catch{return null;}
  }
  config.setup=openingFor(config.size);
  game=restore(activeKey)??restore('interval-game-v1');
  archive=game?.phase==='finished'?game:restore(reviewKey);
  if(archive?.phase!=='finished')archive=null;
  render();
  tick();
  setInterval(tick,250);
  document.addEventListener('visibilitychange',tick);
})();
