(function(root){
  'use strict';
  const minute=60000, grace=5*minute;
  const choices=[0,1,5,10,20];
  function create(minutes,now=Date.now()){
    if(!choices.includes(minutes))throw Error('Invalid clock');
    return {minutes,remaining:[0,minutes*minute,minutes*minute],anchor:now,offlineUntil:null};
  }
  function valid(c){
    return c&&choices.includes(c.minutes)&&Array.isArray(c.remaining)&&c.remaining.length===3&&
      c.remaining.every(value=>Number.isFinite(value)&&value>=0&&value<=c.minutes*minute)&&
      Number.isFinite(c.anchor)&&(c.offlineUntil===null||Number.isFinite(c.offlineUntil));
  }
  function disconnected(g){return g?.phase==='play'&&g.clock?.offlineUntil!=null;}
  // Persist wall-clock anchors instead of relying on background timer frequency.
  function read(g,now=Date.now()){
    const c=g.clock;
    if(!c)return null;
    const remaining=c.remaining.slice(),pause=disconnected(g)?Math.max(0,c.offlineUntil-now):0;
    if(g.phase==='play'&&c.minutes){
      const elapsed=Math.max(0,now-Math.max(c.anchor,c.offlineUntil??0));
      remaining[g.turn]=Math.max(0,remaining[g.turn]-elapsed);
    }
    return {remaining,pause,expired:g.phase==='play'&&!!c.minutes&&remaining[g.turn]===0};
  }
  // Settle the clock before a move, pass or undo changes the active player.
  function settle(g,now=Date.now()){
    if(!g.clock||g.phase==='finished')return true;
    const c=g.clock,view=read(g,now);
    c.remaining=view.remaining;
    c.anchor=now;
    if(!view.expired)return true;
    g.result={reason:'time',winner:3-g.turn,whileOffline:disconnected(g)};
    g.phase='finished';c.offlineUntil=null;
    return false;
  }
  function disconnect(g,now=Date.now()){
    if(!g.clock||g.phase!=='play'||disconnected(g)||!settle(g,now))return false;
    g.clock.offlineUntil=now+grace;
    return true;
  }
  function skipPause(g,now=Date.now()){
    if(!disconnected(g)||!settle(g,now))return false;
    g.clock.offlineUntil=Math.min(now,g.clock.offlineUntil);
    return true;
  }
  function reconnect(g,now=Date.now()){
    if(!disconnected(g)||!settle(g,now))return false;
    g.clock.offlineUntil=null;
    return true;
  }
  function format(ms){
    const seconds=Math.ceil(Math.max(0,ms)/1000);
    return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  }
  const api={choices,create,valid,disconnected,read,settle,disconnect,skipPause,reconnect,format};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GoClock=api;
})(globalThis);
