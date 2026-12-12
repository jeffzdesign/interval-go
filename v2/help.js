(function(root){
  'use strict';
  const common = typeof module!=='undefined' && module.exports;
  const R = common ? require('./regions.js') : root.GoRegions;
  const key = 'interval-help-v1';
  const esc = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label = (index,lang) => lang==='zh' ? (index?'第 '+index+' 手':'初始局面') : (index?'Move '+index:'Opening');
  const valid = ok => { if(!ok) throw Error('Invalid question or position'); };

  // Whitelist only the visible position. Never include other moves, hidden answers or user names.
  function position({config,index,board,last,dead,owner}){
    const {mode,size} = config;
    valid(['classic','custom','triangle'].includes(mode) && Number.isInteger(size) && size>=5 && size<=25);
    const colors = arr => Array.isArray(arr) && arr.length===size*size && arr.every(n=>[0,1,2].includes(n));
    const point = id => Number.isInteger(id) && id>=0 && id<size*size;
    valid(Number.isSafeInteger(index) && index>=0 && colors(board) && (last===null || point(last)));
    valid(Array.isArray(dead) && dead.length<=size*size && dead.every(point) && (owner===null || colors(owner)));
    const safe = {mode,size,theme:R.normalizeTheme(config.theme)};
    if(mode!=='classic'){
      if(Array.isArray(config.regions)) safe.regions=R.normalizeLayout({mode,size,regions:config.regions}).config.regions;
      else {
        if(['center','edge','both'].includes(config.hole)) safe.hole=config.hole;
        if(['top','bottom','left','right'].includes(config.edge)) safe.edge=config.edge;
        for(const k of ['cutSize','depth']) if(Number.isInteger(config[k]) && config[k]>0) safe[k]=config[k];
      }
    }
    return {config:safe,index,board:[...board],last,dead:[...dead],owner:owner?[...owner]:null};
  }
  function snapshot(g,i){
    valid(Number.isInteger(i) && i>=0 && i<=g.moves.length);
    const end=i===g.moves.length, score=end && g.result?.reason==='score';
    return position({config:g.config,index:i,board:(end?g:g.history[i]).board,last:g.moves[i-1]?.id??null,
      dead:score?g.dead:[],owner:score?g.result.owner:null});
  }
  function entry(question,attachment,created=Date.now()){
    valid(typeof question==='string' && question.trim().length>0 && question.length<=1000);
    valid(Number.isSafeInteger(created) && created>0 && created<=8640000000000000);
    const q={question:question.trim(),created};
    if(attachment) q.attachment=position(attachment);
    return q;
  }
  function svg(p,lang){
    return root.GoBoard.render(p.config,{prefix:'help-',board:p.board,last:p.last,dead:p.dead,owner:p.owner,lang});
  }
  async function inlinePNG(src){
    const response=await fetch(src);
    if(!response.ok) throw Error('Terrain unavailable');
    const blob=await response.blob();
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onerror=()=>reject(reader.error);
      reader.onload=()=>resolve(reader.result);
      reader.readAsDataURL(blob.slice(0,blob.size,'image/png'));
    });
  }
  async function portable(q,lang,load=inlinePNG){
    const {question,attachment:p}=entry(q.question,q.attachment,q.created);
    let board='';
    if(p){
      board=svg(p,lang);
      // The offline bundle uses blob URLs. Resolve each unique artwork once.
      const urls=new Set([...board.matchAll(/<image href="([^"]+)"/g)].map(m=>m[1]));
      let fallback=false;
      for(const url of urls){
        if(root.location?.protocol==='file:' && !url.startsWith('blob:')){
          fallback=true;
          board=svg({...p,config:{...p.config,regions:p.config.regions.map(r=>({...r,appearance:'plain'}))}},lang);
          break;
        }
        const data=await load(url);
        valid(/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(data));
        board=board.replaceAll('href="'+url+'"','href="'+data+'"');
      }
      board='<h2>'+label(p.index,lang)+' · '+p.config.size+' × '+p.config.size+'</h2>'+board;
      if(fallback)board+='<p>'+(lang==='zh'?'虚线为禁入区。此副本省略了本机地形图片。':'Dashed outlines mark blocked areas. Local terrain artwork is omitted.')+'</p>';
    }
    const title=lang==='zh'?'围棋问题':'Go question';
    return `<!doctype html><html lang="${lang==='zh'?'zh':'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>INTERVAL · ${title}</title>
      <style>body{max-width:640px;margin:5vh auto;padding:0 20px;font:16px/1.6 "Segoe UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif;color:#242923;background:#f5f3ed}h1,h2{font:600 22px "Segoe UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif;color:#53634a}p{white-space:pre-wrap;overflow-wrap:anywhere}svg{width:100%;height:auto}</style>
      <h1>INTERVAL · ${title}</h1><p>${esc(question)}</p>${board}</html>`;
  }
  function open({game,index,lang}){
    const L=(en,zh)=>lang==='zh'?zh:en;
    const d=document.createElement('dialog');
    d.className='go-help';
    d.setAttribute('aria-labelledby','help-title');
    const button=(action,text,cls='')=>`<button type="button" data-help="${action}" class="${cls}">${text}</button>`;
    d.innerHTML=`<div class="dialog-header"><h2 id="help-title">${L('Ask about a move','棋局求助')}</h2><button type="button" data-help="close" aria-label="${L('Close','关闭')}" class="close-button">×</button></div>
      <nav>${button('new',L('New question','新问题'))}${button('saved',L('Saved questions','已保存'))}</nav>
      <div class="gh-compose"><label for="help-question">${L('What would you like to understand?','你想了解什么？')}</label>
      <textarea id="help-question" maxlength="1000" rows="3" autofocus placeholder="${L('Why was this group captured?','这块棋为什么被提走了？')}"></textarea>
      <label class="gh-check"><input id="help-attach" type="checkbox"> ${L('Attach board','附上棋盘')} · ${label(index,lang)}</label></div>
      <div class="gh-library" hidden><label for="help-select">${L('Choose a question','选择问题')}</label><select id="help-select"></select><p></p></div>
      <figure hidden></figure>
      <p class="gh-notice">${L('Saved on this device only. Download a copy to share it yourself.','问题仅保存在本机。如需分享，请下载副本后自行发送。')}</p>
      <div class="gh-status" role="status"></div>
      <div class="gh-actions">${button('delete',L('Delete','删除'))}${button('download',L('Download copy','下载副本'),'secondary')}${button('save',L('Save locally','保存到本机'),'primary')}</div>`;
    const $=s=>d.querySelector(s), control=a=>$('[data-help="'+a+'"]');
    const field=$('textarea'), check=$('#help-attach'), select=$('select'), figure=$('figure');
    let library=false, rows=[], removing=false, readable=true;
    const status=text=>$('.gh-status').textContent=text;
    const storageError=L('Could not save. Check browser storage or download a copy.','保存失败，请检查浏览器存储或下载副本。');
    const invalid=L('Board unavailable. You can still save the question without it.','棋盘不可用。可以取消勾选，单独保存问题。');
    function read(){
      const raw=JSON.parse(localStorage.getItem(key)??'[]');
      valid(Array.isArray(raw));
      return raw.map(q=>entry(q.question,q.attachment,q.created));
    }
    function redraw(){
      status('');
      removing=false;
      control('delete').textContent=L('Delete','删除');
      const saved=rows[select.selectedIndex];
      $('.gh-compose').hidden=library;
      $('.gh-library').hidden=!library || !saved;
      if(library && saved) $('.gh-library p').textContent=saved.question;
      control('new').setAttribute('aria-pressed',String(!library));
      control('saved').setAttribute('aria-pressed',String(library));
      control('save').hidden=library;
      control('delete').hidden=!library || !saved;
      control('download').hidden=library && !saved;
      if(library && !saved) status(readable?L('No questions saved yet.','还没有保存的问题。'):storageError);
      figure.hidden=true;
      figure.replaceChildren();
      try {
        const p=library?saved?.attachment:check.checked?snapshot(game,index):null;
        if(p){
          figure.innerHTML=svg(p,lang)+'<figcaption>'+label(p.index,lang)+' · '+p.config.size+' × '+p.config.size+'</figcaption>';
          figure.hidden=false;
        }
      } catch {status(invalid);}
    }
    function showSaved(){
      library=true;
      try {rows=read(); readable=true;} catch {rows=[];readable=false;}
      select.replaceChildren(...rows.map((q,i)=>new Option(new Date(q.created).toLocaleString(lang)+' · '+q.question.slice(0,36),i)));
      redraw();
    }
    check.onchange=select.onchange=redraw;
    field.oninput=()=>status('');
    d.onclick=async ev=>{
      const action=ev.target.closest('[data-help]')?.dataset.help;
      if(!action)return;
      if(action==='close')return d.close();
      if(action==='new'){library=false; redraw(); field.focus(); return;}
      if(action==='saved')return showSaved();
      let q;
      if(library) q=rows[select.selectedIndex];
      else {
        if(!field.value.trim()){status(L('Write a question first.','请先填写问题。'));field.focus();return;}
        try{q=entry(field.value,check.checked?snapshot(game,index):null);}catch{return status(invalid);}
      }
      if(!q)return;
      if(action==='download'){
        const download=control('download');
        download.disabled=true;
        try{
          const html=await portable(q,lang);
          const a=document.createElement('a');
          a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
          a.download='interval-question-'+q.created+'.html';
          document.body.append(a);a.click();a.remove();
          setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        } catch {status(L('Could not include the terrain. Try the single-file offline edition.','地形图片无法读取，请使用单文件离线版。'));}
        finally {download.disabled=false;}
        return;
      }
      if(action==='delete' && !removing){
        removing=true;
        control('delete').textContent=L('Confirm delete','确认删除');
        return;
      }
      try{
        const current=read();
        if(action==='save')current.unshift(q);
        else {
          const at=current.findIndex(item=>JSON.stringify(item)===JSON.stringify(q));
          if(at<0)return showSaved();
          current.splice(at,1);
        }
        localStorage.setItem(key,JSON.stringify(current));
      }catch{return status(storageError);}
      if(action==='save'){field.value='';check.checked=false;}
      showSaved();
      status(action==='save'?L('Saved on this device. Nothing was sent.','已保存至本机，未对外发送。'):L('Question deleted.','问题已删除。'));
    };
    d.onclose=()=>d.remove();
    document.body.append(d);
    redraw();
    d.showModal();
  }
  if(common) module.exports={snapshot,entry,portable};
  else root.GoHelp={open};
})(globalThis);
