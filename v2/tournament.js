(function(root) {
  'use strict';
  const KEY='interval-cafe-round-v1';
  const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const clean=s=>typeof s==='string'?s.trim().replace(/\s+/g,' '):'';
  function sample() {
    const now=new Date();
    const date=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    return {name:'Café Indigo Open',date,size:9,rules:'area',players:['Qi Wei','George Goer','Giorgiana Gou','Kai Wu']};
  }
  function details(data) {
    const name=clean(data.name);
    if(!name||name.length>60) throw Error('event');
    const date=data.date;
    if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||date.startsWith('0000')||
      !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date) throw Error('date');
    if(![9,13,19].includes(data.size)||!['area','territory'].includes(data.rules)) throw Error('rules');
    if(!Array.isArray(data.players)||data.players.length!==4) throw Error('players');
    const players=Array.from(data.players,clean);
    if(players.some(p=>!p||p.length>28)) throw Error('players');
    if(new Set(players.map(p=>p.normalize('NFKC').toLowerCase())).size!==4) throw Error('duplicates');
    return {name,date,size:data.size,rules:data.rules,players};
  }
  function pair(data,rng=Math.random) {
    const ids=[0,1,2,3];
    for(let n=3;n>0;n--){
      const j=Math.floor(rng()*(n+1));
      [ids[j],ids[n]]=[ids[n],ids[j]];
    }
    return {...details(data),order:ids,winners:[null,null],finals:null};
  }
  function matches({order,winners}) {
    if(!Array.isArray(order)||order.length!==4||![0,1,2,3].every(i=>order.includes(i))||
       !Array.isArray(winners)||winners.length!==2||![0,1].every(i=>winners[i]===null||order.slice(i*2,i*2+2).includes(winners[i])))
      throw Error('invalid');
    return {order:[...order],winners:[...winners]};
  }
  function nextOrder({order,winners}) {
    if(winners.includes(null)) throw Error('incomplete');
    return [...winners,...order.filter(id=>!winners.includes(id))];
  }
  function restore(data) {
    const state={...details(data),...matches(data),finals:null};
    // Older saves contain only the opening round. Advancing is always explicit.
    if(data.finals!=null) {
      const finals=matches(data.finals);
      if(nextOrder(state).some((id,i)=>id!==finals.order[i]))throw Error('invalid');
      state.finals=finals;
    }
    return state;
  }
  function advance(data) {
    const state=restore(data);
    if(!state.finals)state.finals={order:nextOrder(state),winners:[null,null]};
    return state;
  }
  function record(data,table,winner,{finals=false,confirmed=false}={}) {
    if(table!==0&&table!==1)throw Error('invalid');
    const state=restore(data),stage=finals?state.finals:state;
    if(!stage)throw Error('invalid');
    if(stage.winners[table]===winner)return state;
    if(!finals&&state.finals) {
      if(!confirmed)throw Error('confirm');
      state.finals=null;
    }
    stage.winners[table]=winner;
    return restore(state);
  }
  function standings(data) {
    const rows=data.players.map((name,id)=>({name,id,points:0,losses:0,rank:null}));
    for(const stage of [data,data.finals]) {
      if(!stage)continue;
      stage.winners.forEach((winner,table)=>{
        if(winner===null)return;
        const loser=stage.order.slice(2*table,2*table+2).find(id=>id!==winner);
        rows[winner].points++;
        rows[loser].losses++;
        if(stage===data.finals){
          rows[winner].rank=2*table+1;
          rows[loser].rank=2*table+2;
        }
      });
    }
    if(data.finals) {
      // The runner-up and third place each win one game. The bracket resolves the tie.
      const position=r=>r.rank??data.finals.order.indexOf(r.id)+1;
      return rows.sort((a,b)=>position(a)-position(b));
    }
    rows.sort((a,b)=>b.points-a.points);
    if(data.winners.some(w=>w!==null))for(const row of rows)row.rank=rows.findIndex(r=>r.points===row.points)+1;
    return rows;
  }
  const words={
    home:['Home','首页'],setup:['Host a tournament','举办赛事'],editTitle:['Edit tournament','编辑赛事'],
    intro:['Enter four names or use the sample players.','填写四位选手的姓名，也可直接使用示例名单。'],
    localOnly:['On this device','本机赛事'],draw:['Random pairings','随机配对'],
    provisional:['Live standings','实时排行榜'],finalTable:['Final standings','最终排行榜'],
    progress:['Next match','下一场'],record:['Wins – losses','胜 – 负'],finalSeat:['Final','冠军赛'],bronzeSeat:['Third place','季军赛'],
    stageCount:['recorded','已录入'],switchWinner:['Choose another player to change the winner.','选择另一名选手即可改判。'],
    advancing:['Winners play for the title. The other two play for third.','胜者争夺冠军，另外两位争夺季军。'],
    placeHint:['Placings depend on the medal matches, even when win totals are tied.','胜场相同时，最终名次由冠军赛和季军赛的结果决定。'],
    resetting:['Reset event','重置赛事'],
    editing:['Names can be corrected. Table assignments and results stay with each seat.','可修正选手姓名，桌次与已录入的结果将留在原席位。'],
    eventInfo:['Event details','赛事信息'],eventName:['Tournament name','赛事名称'],dateLabel:['Date','日期'],grid:['Board','棋盘'],format:['Scoring rules','计分规则'],
    area:['Chinese area · 7.5 komi','中国数子法 · 贴 7.5 目'],territory:['Japanese territory · 6.5 komi','日本数目法 · 贴 6.5 目'],
    participants:['Players','参赛选手'],person:['Player','选手'],create:['Pair players','生成半决赛对阵'],reset:['Reset sample','重置示例'],
    local:['Stored in this browser','保存在本浏览器中'],failed:['Storage unavailable. Changes last only for this visit.','无法访问本地存储，更改仅本次有效。'],
    invalid:['The saved event could not be read.','无法读取已保存的赛事。'],event:['Enter an event name.','请输入赛事名称。'],date:['Choose a valid date.','请选择有效日期。'],
    rules:['Choose a board and scoring rules.','请选择棋盘和计分规则。'],players:['Enter all four player names.','请填写全部四位选手的姓名。'],duplicates:['Give each player a different name.','选手姓名不能重复。'],
    save:['Save changes','保存更改'],edit:['Edit details','编辑信息'],cancel:['Cancel','取消'],clear:['Clear result','清除结果'],
    round:['Semifinals','半决赛'],table:['Table','棋桌'],winner:['Winner','胜者'],win:['Won','胜'],waiting:['Pending','待录入'],finished:['Complete','已结束'],
    finals:['Finals','决赛轮'],title:['Championship final','冠军赛'],bronze:['Third place','季军赛'],champion:['Champion','冠军'],
    next:['Create final & third-place match','生成冠军赛与季军赛'],nextHint:['Record both winners to create the finals.','录入两桌胜者后，可生成冠军赛与季军赛。'],
    invalidate:['Changing this semifinal removes both finals pairings and their results. You can create new pairings after the change.','改动这场半决赛将清除冠军赛和季军赛的配对及成绩。修改后可以重新生成对阵。'],
    apply:['Change & clear finals','确认修改并清除决赛轮'],preview:['Print preview','打印预览'],
    positions:['The final decides first and second. The third-place match decides third and fourth.','冠军赛决定第一、二名，季军赛决定第三、四名。'],
    select:['Select the winner at each table.','点击每桌的获胜选手。'],
    rank:['Rank','名次'],points:['Pts','积分'],wins:['W','胜'],losses:['L','负'],board:['Leaderboard','排行榜'],
    scoring:['One point per win. Ties share a rank.','每胜一局积一分，积分相同则并列。'],live:['Updates on this device','本设备实时更新'],
    export:['Download results','下载赛事成绩'],confirm:['Reset this event and clear all results?','重置赛事并清除全部比赛结果？'],
    black:['Black','黑棋'],white:['White','白棋'],matches:['Match results','对局结果'],new:['New tournament','新建赛事'],
    resetConfirm:['Clear results & reset','清除结果并重置']
  };
  const translate=lang=>key=>words[key][lang==='zh'?1:0];
  const meta=(d,t)=>`${d.date}  ·  ${d.size} × ${d.size}  ·  ${t(d.rules)}`;
  function summary(d,lang) {
    const t=translate(lang);
    const lines=[d.name,meta(d,t),'',t('matches')];
    for(const stage of [d,d.finals]) {
      if(!stage)continue;
      lines.push(t(stage===d?'round':'finals'));
      stage.winners.forEach((w,i)=>{
        const label=stage===d?`${t('table')} ${i+1}`:t(i?'bronze':'title');
        lines.push(`${label}    ${t('black')}  ${d.players[stage.order[2*i]]}    ${t('white')}  ${d.players[stage.order[2*i+1]]}    ${w===null?t('waiting'):t('winner')+'  '+d.players[w]}`);
      });
    }
    lines.push('',t('board'),['rank','person','wins','losses','points'].map(t).join('\t'));
    standings(d).forEach(r=>lines.push([r.rank??'–',r.name,r.points,r.losses,r.points].join('\t')));
    return [...lines,'',t(d.finals?'positions':'scoring')].join('\r\n');
  }
  function create({home,notify=()=>{}}) {
    let host,lang,t,round=null,draft=sample(),ask=false,issue='',failed=false;
    try {
      const raw=root.localStorage.getItem(KEY);
      if(raw) {
        try {
          round=restore(JSON.parse(raw));
          // Only update the original demo lineup. Keep seat IDs and all results.
          if(round.name===draft.name && round.players[0]==='Mina Lee' &&
             round.players.slice(1).every((name,i)=>name===draft.players[i+1])){
            round.players[0]=draft.players[0];
          }
          draft=null;
        }
        catch { issue='invalid'; }
      }
    } catch { failed=true; }
    let inFinals=!!round?.finals,pending=null;
    function persist() {
      try {
        if(round)root.localStorage.setItem(KEY,JSON.stringify(round));
        else root.localStorage.removeItem(KEY);
        failed=false;
      } catch { failed=true; notify(t('failed')); }
    }
    function button(cmd,title,cls='text-button') {
      return `<button type="button" class="${cls}" data-tourney="${cmd}">${title}</button>`;
    }
    function icon(key) {
      const paths={
        trophy:'M6 3h12v6a6 6 0 1 1-12 0z M6 5H2v1a6 6 0 0 0 5 6 M18 5h4v1a6 6 0 0 1-5 6 M12 15v5 M8 21h8',
        printer:'M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z M17 11.5h1',
        download:'M12 3v12 M6 9l6 6 6-6 M4 15v5h16v-5',
        arrow:'M3 12h18 M14 5l7 7-7 7',
        check:'M4 12l5 5L20 6',
        reset:'M4 5v6h6 M4 11a8 8 0 1 1 1.6 6',
        edit:'M4 15l12-12 5 5-12 12H4z M13 6l5 5'
      };
      return `<svg aria-hidden="true" class="tour-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
    }
    function heading(title,sub) {
      return `<div class="tour-heading">
        <div><h1>${title}</h1><p class="tour-sub">${sub}</p></div>
        <div class="tour-state ${failed?'tour-error':''}">${failed?t('failed'):round?icon('check')+t('local'):t('localOnly')}</div>
      </div>`;
    }
    function setup() {
      const fields=draft.players.map((p,i)=>`<label class="tour-seat"><span aria-hidden="true">0${i+1}</span><input type="text" name="p${i}" autocomplete="off" maxlength="28" value="${esc(p)}" aria-label="${t('person')} ${i+1}" placeholder="${t('person')} ${i+1}"></label>`).join('');
      return `${heading(t(round?'editTitle':'setup'),t(round?'editing':'intro'))}
        <form novalidate>
          <div class="tour-grid">
            <section class="tour-fields">
              <h2>${t('eventInfo')}</h2>
              <label>${t('eventName')}<input name="name" type="text" value="${esc(draft.name)}" maxlength="60" autocomplete="off"></label>
              <div class="tour-pair">
                <label>${t('dateLabel')}<input type="date" min="0001-01-01" max="9999-12-31" name="date" value="${esc(draft.date)}"></label>
                <label>${t('grid')}<select name="size">${[9,13,19].map(n=>`<option value="${n}" ${n===draft.size?'selected':''}>${n} × ${n}</option>`).join('')}</select></label>
              </div>
              <label>${t('format')}<select name="rules">${['area','territory'].map(x=>`<option value="${x}" ${x===draft.rules?'selected':''}>${t(x)}</option>`).join('')}</select></label>
            </section>
            <section class="tour-roster">
              <div class="tour-bar"><h2>${t('participants')}</h2>${round?'':`<span>${t('draw')}</span>`}</div>${fields}
            </section>
          </div>
          <p class="tour-error" role="alert">${issue?t(issue):''}</p>
          <div class="tour-toolbar">
            ${round?button('cancel',t('cancel')):button('reset',icon('reset')+t('reset'))}
            <button type="submit" class="primary" data-tourney="submit">${t(round?'save':'create')} ${icon('arrow')}</button>
          </div>
        </form>`;
    }
    function table(i,stage) {
      const winner=stage.winners[i];
      const name=inFinals?t(i?'bronze':'title'):t('table')+' '+(i+1);
      return `<div class="tour-match">
        <div class="tour-bar"><strong>${name}</strong>${winner===null?`<span>${t('waiting')}</span>`:button('clear-'+i,t('clear'))}</div>
        <div class="tour-pair">${stage.order.slice(i*2,i*2+2).map((id,c)=>{
          const side=c?'white':'black',won=winner===id;
          return `<button type="button" data-tourney="win-${i}-${id}" class="tour-contender" aria-pressed="${won}">
            <i class="mini-stone ${side}" aria-hidden="true"></i>
            <span><small>${t(side)}${won?' · '+t('winner'):''}</small>${esc(round.players[id])}</span>${won?icon('check'):''}
          </button>`;
        }).join('')}</div>
        ${pending?.table===i?`<div class="tour-correction" role="alert">
          <p>${t('invalidate')}</p><div>${button('cancel',t('cancel'))}${button('confirm-change',t('apply'),'primary')}</div>
        </div>`:''}
      </div>`;
    }
    function ranking() {
      const finals=round.finals,champion=finals?.winners[0];
      const complete=finals&&!finals.winners.includes(null);
      const rows=standings(round).map(r=>{
        const status=r.points?t('finalSeat'):r.losses?t('bronzeSeat'):'–';
        return `<tr class="${r.rank===1?'tour-leader':''}">
          <td>${r.rank??'–'}</td><th scope="row">${esc(r.name)}</th>
          <td>${r.points} – ${r.losses}</td>${finals?'':`<td>${status}</td>`}
        </tr>`;
      }).join('');
      return `<section aria-live="polite" class="tour-ranking">
        <h2>${t(complete?'finalTable':'provisional')}</h2>
        <table><thead><tr>${(finals?['rank','person','record']:['rank','person','record','progress']).map(k=>`<th scope="col">${t(k)}</th>`).join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${champion!=null?`<p class="tour-champion">${icon('trophy')}<span>${t('champion')} · ${esc(round.players[champion])}</span></p>`:''}
        <p class="tour-explain">${t(finals?'placeHint':'advancing')}</p>
      </section>`;
    }
    function results() {
      const stage=inFinals?round.finals:round;
      const count=stage.winners.filter(w=>w!==null).length;
      const complete=round.finals&&!round.finals.winners.includes(null);
      return `${heading(esc(round.name),meta(round,t))}
        <div class="tour-grid">
          <section class="tour-draw">
            <div class="tour-bar">
              <div class="tour-stages">
                <button type="button" data-tourney="semis" aria-pressed="${!inFinals}"><span>1</span>${t('round')}</button>
                <button type="button" data-tourney="finals" aria-pressed="${inFinals}" ${round.finals?'':'disabled'}><span>2</span>${t('finals')}</button>
              </div>
              <span>${lang==='zh'?t('stageCount')+' ':''}${count} / 2${lang==='zh'?'':' '+t('stageCount')}</span>
            </div>
            <p class="tour-explain">${t(count===2?'switchWinner':'select')}</p>
            ${table(0,stage)}${table(1,stage)}
            ${round.finals?'':count===2?button('next',t('next')+icon('arrow'),'primary tour-next'):`<p class="tour-explain">${t('nextHint')}</p>`}
          </section>
          ${ranking()}
        </div>
        <div class="tour-toolbar">
          ${ask?`<strong>${t('confirm')}</strong>${button('cancel',t('cancel'))}${button('reset',t('resetConfirm'),'primary')}`:
            `${button('ask',icon('reset')+t('resetting'))}${button('edit',icon('edit')+t('edit'))}${button('report',icon('printer')+t('preview'),'secondary')}${button('download',icon('download')+t('export'),complete?'primary':'secondary')}`}
        </div>`;
    }
    function render() {
      host.innerHTML=`<main class="tour"><div class="tour-surface">${draft?setup():results()}</div>
        <div class="tour-home">${button('home','← &nbsp;'+t('home'))}</div></main>`;
    }
    function capture() {
      const form=host.querySelector('form');
      if(!form)return;
      const fields=new FormData(form);
      draft={name:fields.get('name'),date:fields.get('date'),size:Number(fields.get('size')),rules:fields.get('rules'),players:[0,1,2,3].map(i=>fields.get('p'+i))};
    }
    function submit(ev) {
      ev.preventDefault();
      capture();
      try { round=round?{...round,...details(draft)}:pair(draft); }
      catch(e) {
        issue=e.message;
        host.querySelector('.tour-error[role="alert"]').textContent=t(issue);
        return;
      }
      draft=null;issue='';persist();render();
      host.scrollIntoView({block:'start'});
    }
    function click(ev) {
      const target=ev.target.closest('[data-tourney]');
      const cmd=target?.dataset.tourney;
      if(!cmd||cmd==='submit'||target.disabled)return;
      if(cmd==='home')return home();
      if(cmd==='report')return root.GoReport.open({...restore(round),standings:standings(round)},lang);
      if(cmd==='download') {
        const link=document.createElement('a');
        const url=URL.createObjectURL(new Blob(['\ufeff',summary(round,lang)],{type:'text/plain;charset=utf-8'}));
        link.href=url;link.download='Interval-Go-'+round.date+'.txt';
        link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
        return;
      }
      issue='';ask=cmd==='ask';
      if(cmd==='confirm-change'&&pending){
        round=record(round,pending.table,pending.winner,{confirmed:true});
        persist();
      }
      pending=null;
      if(cmd==='edit')draft=details(round);
      if(cmd==='cancel')draft=null;
      if(cmd==='reset'){round=null;inFinals=false;draft=sample();persist();}
      if(cmd==='next'){round=advance(round);inFinals=true;persist();}
      if(cmd==='semis'||cmd==='finals')inFinals=cmd==='finals';
      const [action,i,id]=cmd.split('-');
      if(action==='win'||action==='clear'){
        const table=Number(i),winner=action==='win'?Number(id):null;
        if(!inFinals&&round.finals&&winner!==round.winners[table])pending={table,winner};
        else {round=record(round,table,winner,{finals:inFinals});persist();}
      }
      render();
      if(['edit','reset','cancel','next','confirm-change'].includes(cmd))host.scrollIntoView({block:'start'});
      if(pending)host.querySelector('[data-tourney="cancel"]')?.focus();
      else if(action==='win')host.querySelector(`[data-tourney="${cmd}"]`)?.focus({preventScroll:true});
    }
    const events={click,submit,input:capture,change:capture};
    function destroy() {
      if(host)for(const [type,fn] of Object.entries(events))host.removeEventListener(type,fn);
      host=null;
    }
    function mount(el,language) {
      destroy();host=el;lang=language;t=translate(lang);
      for(const [type,fn] of Object.entries(events))host.addEventListener(type,fn);
      render();
    }
    return {mount,destroy};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={sample,details,pair,advance,record,standings,restore,summary,create};
  else root.GoTournament={create};
})(globalThis);
