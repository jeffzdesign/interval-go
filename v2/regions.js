/* Shared, dependency-free board-editor geometry and portable layout validation. */
(function(root) {
  'use strict';
  const DEFAULT_THEME=Object.freeze({board:'#e6c38b',grid:'#5d5138',black:'#20251e',white:'#f3f1e9'});
  const SHAPES=['rect','ellipse'], APPEARANCES=['mountain','river','pavilion','plain'];
  const MIN_EXTENT=.02, MAX_REGIONS=40;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const finite=(v,fallback)=>typeof v==='number'&&Number.isFinite(v)?v:fallback;
  function normalizeTheme(raw={}, {strict=false}={}) {
    if(strict&&(!raw||typeof raw!=='object'||Array.isArray(raw)))throw new Error('Invalid theme');
    const result={};
    for(const [key,fallback] of Object.entries(DEFAULT_THEME)) {
      const value=raw?.[key];
      if(strict&&value!==undefined&&(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))) throw new Error('Invalid theme color');
      result[key]=typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():fallback;
    }
    return result;
  }
  function normalizeRegion(raw={}, {strict=false}={}) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw)) throw new Error('Invalid region');
    const validNumber=key=>typeof raw[key]==='number'&&Number.isFinite(raw[key]);
    if(strict&&(!['x','y','width','height'].every(validNumber)||raw.x<0||raw.y<0||raw.width<MIN_EXTENT||raw.height<MIN_EXTENT||raw.x+raw.width>1.000001||raw.y+raw.height>1.000001)) throw new Error('Invalid region bounds');
    if(strict&&raw.shape!==undefined&&!SHAPES.includes(raw.shape)) throw new Error('Invalid region shape');
    if(strict&&raw.appearance!==undefined&&!APPEARANCES.includes(raw.appearance)) throw new Error('Invalid region appearance');
    if(strict&&raw.id!==undefined&&(typeof raw.id!=='string'||!/^[-a-z0-9_]{1,64}$/i.test(raw.id))) throw new Error('Invalid region id');
    const width=clamp(finite(raw.width,.25),MIN_EXTENT,1),height=clamp(finite(raw.height,.25),MIN_EXTENT,1);
    return {
      id:typeof raw.id==='string'&&/^[-a-z0-9_]{1,64}$/i.test(raw.id)?raw.id:'region',
      x:clamp(finite(raw.x,.375),0,1-width),y:clamp(finite(raw.y,.375),0,1-height),width,height,
      shape:SHAPES.includes(raw.shape)?raw.shape:'rect',appearance:APPEARANCES.includes(raw.appearance)?raw.appearance:'mountain'
    };
  }
  function normalizeLayout(raw) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw)) throw new Error('Invalid board layout');
    if(raw.version!==undefined&&raw.version!==1) throw new Error('Unsupported layout version');
    const source=raw.config??raw;
    if(!source||typeof source!=='object'||!Number.isInteger(source.size)||source.size<5||source.size>25) throw new Error('Invalid board size');
    if(!['custom','triangle'].includes(source.mode)) throw new Error('Invalid board mode');
    if(!Array.isArray(source.regions)||source.regions.length>MAX_REGIONS) throw new Error('Invalid regions');
    if(source.komi!==undefined&&(typeof source.komi!=='number'||!Number.isFinite(source.komi)||Math.abs(source.komi)>100)) throw new Error('Invalid komi');
    const ids=new Set();
    const regions=source.regions.map((r,index)=>{
      const region=normalizeRegion(r,{strict:true});
      if(ids.has(region.id)||r.id===undefined) region.id='region-'+index;
      while(ids.has(region.id)) region.id+='x';
      ids.add(region.id);return region;
    });
    const name=(typeof raw.name==='string'?raw.name:'Untitled board').replace(/[<>"'&\u0000-\u001f\u007f]/g,'').trim().slice(0,80)||'Untitled board';
    return {version:1,name,config:{mode:source.mode,size:source.size,komi:source.komi??7.5,hole:'none',regions,theme:normalizeTheme(source.theme,{strict:true})}};
  }
  function point(config,id) {
    const n=config.size,tri=config.mode==='triangle',row=Math.floor(id/n),col=id%n;
    const step=568/(n-1+(tri?.5:0)),height=tri?step*Math.sqrt(3)/2:step,y0=(680-height*(n-1))/2;
    return {x:(56+(col+(tri?row%2*.5:0))*step-22)/636,y:(y0+row*height-22)/636};
  }
  function containsPoint(region,x,y) {
    if(!Number.isFinite(x)||!Number.isFinite(y)) return false;
    const dx=(x-region.x)/region.width,dy=(y-region.y)/region.height;
    if(dx<0||dx>1||dy<0||dy>1) return false;
    return region.shape!=='ellipse'||(dx-.5)**2+(dy-.5)**2<=.25+1e-12;
  }
  function explicitRegions(config) {return config.mode!=='classic'&&Array.isArray(config.regions)?config.regions:[];}
  function isBlocked(config,id) {
    const p=point(config,id);
    return explicitRegions(config).some(r=>containsPoint(r,p.x,p.y));
  }
  function crosses(region,a,b) {
    if(containsPoint(region,a.x,a.y)||containsPoint(region,b.x,b.y)) return true;
    if(region.shape==='ellipse') {
      const ax=(a.x-region.x-region.width/2)/(region.width/2),ay=(a.y-region.y-region.height/2)/(region.height/2);
      const dx=(b.x-a.x)/(region.width/2),dy=(b.y-a.y)/(region.height/2),den=dx*dx+dy*dy;
      if(!den) return false;
      const t=clamp(-(ax*dx+ay*dy)/den,0,1);
      return (ax+t*dx)**2+(ay+t*dy)**2<=1+1e-12;
    }
    let lo=0,hi=1;
    for(const axis of ['x','y']) {
      const d=b[axis]-a[axis],min=region[axis],max=min+(axis==='x'?region.width:region.height);
      if(Math.abs(d)<1e-12) {if(a[axis]<min||a[axis]>max)return false;}
      else {const t1=(min-a[axis])/d,t2=(max-a[axis])/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;}
    }
    return true;
  }
  function segmentBlocked(config,from,to) {
    const regions=explicitRegions(config);
    if(!regions.length) return false;
    const a=point(config,from),b=point(config,to);
    return regions.some(r=>crosses(r,a,b));
  }
  function legacyRegions(config) {
    if(config.mode==='classic') return [];
    if(Array.isArray(config.regions)) return config.regions.map(r=>normalizeRegion(r));
    const n=config.size,w=Math.min(config.cutSize||3,n-2),start=Math.floor((n-w)/2),depth=Math.min(config.depth||2,n-2),regions=[];
    const rect=(id,row,col,rows,cols)=>{
      const points=[];for(let r=row;r<row+rows;r++)for(let c=col;c<col+cols;c++)points.push(point(config,r*n+c));
      const tri=config.mode==='triangle',step=568/(n-1+(tri?.5:0))/636,h=tri?step*Math.sqrt(3)/2:step;
      const padX=step*(tri?.24:.5),padY=h*.5;
      const x=col===0?0:Math.max(0,Math.min(...points.map(p=>p.x))-padX),y=row===0?0:Math.max(0,Math.min(...points.map(p=>p.y))-padY);
      const right=col+cols===n?1:Math.min(1,Math.max(...points.map(p=>p.x))+padX),bottom=row+rows===n?1:Math.min(1,Math.max(...points.map(p=>p.y))+padY);
      regions.push(normalizeRegion({id,x,y,width:right-x,height:bottom-y,shape:'rect',appearance:'mountain'}));
    };
    if(['center','both'].includes(config.hole))rect('legacy-center',start,start,w,w);
    if(['edge','both'].includes(config.hole)) {
      if(config.edge==='top')rect('legacy-edge',0,start,depth,w);
      if(config.edge==='bottom')rect('legacy-edge',n-depth,start,depth,w);
      if(config.edge==='left')rect('legacy-edge',start,0,w,depth);
      if(config.edge==='right')rect('legacy-edge',start,n-depth,w,depth);
    }
    return regions;
  }
  const api={DEFAULT_THEME,SHAPES,APPEARANCES,MIN_EXTENT,MAX_REGIONS,normalizeRegion,normalizeTheme,normalizeLayout,containsPoint,point,isBlocked,segmentBlocked,legacyRegions};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GoRegions=api;
})(typeof globalThis!=='undefined'?globalThis:this);
