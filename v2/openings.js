(function (root) {
  'use strict';
  const common = typeof module !== 'undefined' && module.exports;
  const E = common ? require('./engine.js') : root.GoEngine;

  function preset(key, size=9) {
    const config = {mode:'custom', size, komi:7.5, hole:'none'};
    // Keep the peak over just one intersection on all standard boards.
    const width=.8/(size-1), edge=(1-width)/2;
    switch (key) {
      case 'classic':
        return {...config, mode:'classic'};
      case 'center':
        return {...config, regions:[
          {id:'peak', appearance:'mountain', shape:'rect', x:edge, y:edge, width, height:width}
        ]};
      case 'river':
        // Two islands of terrain leave an open crossing down the middle.
        return {...config, regions:['west','east'].map((id,i) => ({
          id, appearance:'river', shape:'ellipse',
          x:i ? .544 : .096, y:.38, width:.36, height:.24
        }))};
      default:
        throw new Error('Unknown board preset');
    }
  }

  // Pick one black stone in each half, then mirror both horizontally.
  // Leave the middle line (two lines on even boards) and the edges clear.
  function random(previousSetup, size=9) {
    if(!Number.isInteger(size)||size<5||size>25)throw Error('Invalid size');
    const margin=Math.min(3,Math.floor(size/4));
    const half=Array.from({length:Math.floor((size-1)/2)-margin},(_,i)=>i+margin);
    const opposite=half.map(i=>size-1-i).reverse();
    const columns=half.concat(opposite);
    const targets=rows=>rows.flatMap(r=>columns.map(c=>r*size+c));
    const top=targets(half),bottom=targets(opposite);

    // Sample the Cartesian product directly, skipping the current position.
    const black=Array.isArray(previousSetup)?previousSetup.filter(s=>s.color===1).map(s=>s.id):[];
    const a=top.findIndex(id=>black.includes(id)), b=bottom.findIndex(id=>black.includes(id));
    const skip=a<0||b<0?-1:a*bottom.length+b;
    let index=Math.floor(Math.random()*(top.length*bottom.length-(skip>=0?1:0)));
    if(skip>=0&&index>=skip)index++;
    const pair=[top[Math.floor(index/bottom.length)],bottom[index%bottom.length]];
    return pair.flatMap(id => [
      {id, color:1},
      {id:id + size-1 - 2*(id%size), color:2}
    ]);
  }

  function comparison(key) {
    if (key !== 'classic' && key !== 'center') throw new Error('Unknown comparison board');
    const game = E.create(preset(key));
    // C5, D5, D6, H8. Black plays D4 (48) next on both boards.
    for (const id of [38,39,30,16]) {
      if (E.play(game,id).error) throw new Error('Invalid comparison position');
    }
    return game;
  }

  const api = {preset, random, comparison};
  if (common) module.exports = api;
  else root.GoOpenings = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
