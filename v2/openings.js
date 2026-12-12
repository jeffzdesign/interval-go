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

  // Choose one black stone in each half. Reflect through column E for white.
  // Rows and columns are zero-based, with spacing for a liberty in every direction.
  const columns = [2,3,5,6];
  const targets = rows => rows.flatMap(row => columns.map(col => row*9 + col));
  const pairs = targets([2,3]).flatMap(a => targets([5,6]).map(b => [a,b]));

  function random(previousSetup) {
    const options = Array.isArray(previousSetup)
      ? pairs.filter(pair => !pair.every(id => previousSetup.some(s => s.id === id && s.color === 1)))
      : pairs;
    const pool = options.length ? options : pairs;
    const pair = pool[Math.floor(Math.random() * pool.length)];
    return pair.flatMap(id => [
      {id, color:1},
      {id:id + 8 - 2*(id%9), color:2}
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
