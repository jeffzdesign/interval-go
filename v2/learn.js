(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.GoEngine;
  const lessons = [
    {
      black: ['B9'], white: ['A9'],
      title: ['Capture in the corner', '在角上提子'],
      tip: ['The edge of the board gives White no extra space. B9 was already occupied, so A8 was the last liberty.',
        '棋盘边缘不提供气。黑子已经占据 B9，A8 就成了白子最后一口气。']
    },
    {
      black: ['D9', 'E8', 'G9'], white: ['E9', 'F9'],
      title: ['A pair on the edge', '边上的两颗子'],
      tip: ['E9 and F9 are connected along a line. They share their liberties, so filling F8 removes both stones.',
        'E9 和 F9 沿线相连，共享所有的气。黑棋填住 F8，就能同时提走两颗白子。']
    },
    {
      black: ['C5', 'D6', 'D4', 'E6', 'F5', 'E3'], white: ['D5', 'E5', 'E4'],
      title: ['An L-shaped group', '转弯的棋块'],
      tip: ['F4 closed the last gap. Diagonal spaces do not count, so the whole group came off the board.',
        '黑棋在 F4 填住最后的缺口。斜对角的空点不算气，三颗白子一起被提走。']
    }
  ];
  const idOf = name => (9 - Number(name[1])) * 9 + 'ABCDEFGHJ'.indexOf(name[0]);

  // Each exercise is a single black move. It has no link to the saved match.
  function start(index = 0, puzzle = false) {
    const {black, white} = lessons[index];
    const setup = [black, white].flatMap((names, i) => names.map(name => ({id: idOf(name), color: i + 1})));
    const game = E.create({mode:'classic', size:9, komi:7.5, setup});
    return {game, index, puzzle, focus:idOf(white[0]), hint:false, count:null, error:null, outcome:null};
  }

  function liberties(state) {
    const {game, index} = state;
    const target = idOf(lessons[index].white[0]);
    if (!game.board[target]) return [];
    return E.group(game.board, E.topology(game.config), target).liberties;
  }

  function place(state, id) {
    if (state.outcome) return false;
    const move = E.play(state.game, id);
    state.error = move.error || null;
    if (move.error) return false;
    state.outcome = move.captured ? 'solved' : 'miss';
    return true;
  }

  function create({home, sound = () => {}}) {
    const B = root.GoBoard;
    let host, lang, state = start();
    const tr = (en, zh) => lang === 'zh' ? zh : en;
    const button = (key, name, className, extra='') =>
      `<button type="button" data-learn="${key}" class="${className}" ${extra}>${name}</button>`;

    const completed = new Set();
    const routes = [['Corner','角上'],['Edge','边上'],['Group','棋块']];
    const symbols = {
      guide:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
      puzzle:'M4 4h6a2.5 2.5 0 1 1 5 0h5v6a2.5 2.5 0 1 0 0 5v5h-6a2.5 2.5 0 1 0-5 0H4v-6a2.5 2.5 0 1 1 0-5Z',
      hint:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm0 3h6m-4 2h2',
      retry:'M4 5v6h6M4.6 10A8 8 0 1 1 6 18',
      yes:'m4 12 5 5L20 6',
      no:'M5 5l14 14M5 19 19 5',
      arrow:'M4 12h16m-7-7 7 7-7 7'
    };
    const icon = key => `<svg class="learn-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${symbols[key]}"/></svg>`;
    function nextIndex() {
      if (!state.puzzle) return 0;
      return lessons.findIndex((_, i) => !completed.has(i));
    }

    function view() {
      const {game, puzzle, index, outcome, count, hint, error, focus} = state;
      const item = lessons[index];
      const solved = outcome === 'solved', miss = outcome === 'miss';
      const remaining = liberties(state);
      const answer = remaining.length ? B.coordinate(remaining[0], 9) : '';
      const chosen = game.moves[0]?.id;
      const active = !outcome;
      const correctCount = count === remaining.length;
      const before = state.before && outcome;
      const reveal = hint || miss;
      const board = B.render(game.config, {
        board:before ? game.history[0].board : game.board, turn:1, last:before ? null : chosen, interactive:active, lang, focus, prefix:'learn-'
      });
      const point = B.geometry(game.config).point;
      const marks = before ? [] : solved ? item.white.map(idOf) : reveal ? remaining : [];
      const overlay = marks.map(id => {
        const {x, y} = point(id);
        return `<g transform="translate(${x} ${y})">${solved
          ? '<circle r="26" fill="#f6f4e7" fill-opacity=".22" stroke="#fdfcf5" stroke-width="3" stroke-dasharray="5 4"/>'
          : '<circle r="23" fill="#f7f4e5" fill-opacity=".68" stroke="#295840" stroke-width="4"/><circle r="6" fill="#295840"/>'}</g>`;
      }).join('');
      const badge = puzzle ? tr(`Quick puzzle  ${index+1} / ${lessons.length}`, `快题  ${index+1} / ${lessons.length}`) : '9 × 9';
      const prompt = solved
        ? tr('White has no liberties left. Switch between the two positions to see the capture.', '白棋已经没有气了。切换落子前后的棋盘，看看白子是怎样被提走的。')
        : miss ? tr('Compare the board before and after your move. Can you spot the gap?', '对比落子前后的棋盘，看看还有哪个空点。')
        : puzzle ? tr('Capture all the white stones in one move.', '用一手棋提走所有白子。')
        : tr('Place a black stone on an empty intersection to capture White at A9.', '在空交点上落一颗黑子，提走左上角 A9 的白子。');
      const iconLabel = (symbol, label) => icon(symbol) + label;
      const tabs = `<div class="learn-switch" role="group" aria-label="${tr('Practice mode','练习模式')}">
        ${button('guide',iconLabel('guide',tr('Guided lesson','引导教学')),'',`aria-pressed="${!puzzle}"`)}
        ${button('puzzle',iconLabel('puzzle',tr('Quick puzzles','快速解谜')),'',`aria-pressed="${puzzle}"`)}
      </div>`;
      const progress = !puzzle ? '' : `<div class="learn-progress" role="group" aria-label="${tr('Choose a puzzle','选择题目')}">
        ${routes.map((label,i) => button('step-'+i,
          `<span>${completed.has(i) ? icon('yes') : i+1}</span>${tr(...label)}`, completed.has(i)?'done':'',
          `aria-pressed="${index===i}" aria-label="${tr(...label)}${completed.has(i) ? tr(' solved',' 已完成'):''}"`)).join('')}
      </div>`;
      const playback = !outcome ? '' : `<div class="learn-playback" role="group" aria-label="${tr('Review move','回看落子')}">
        ${button('before',tr('Before','落子前'),'',`aria-pressed="${!!before}"`)}
        ${button('after',tr('After','落子后'),'',`aria-pressed="${!before}"`)}
      </div>`;
      let content;
      if (solved) {
        content = `<h2>${icon('yes')}${tr('Captured', '提子成功')}  +${game.captures[1]}</h2><p>${tr(...item.tip)}</p>`;
      } else if (miss) {
        const move = B.coordinate(chosen, 9);
        content = `<h2>${tr('One liberty left', '还剩一口气')}</h2><p>${tr(
          `${move} is legal, but White can still breathe at ${answer}. Retry and fill that point.`,
          `${move} 可以落子，但白棋在 ${answer} 还有一口气。请重试，填住那个交点。`)}</p>`;
      } else if (hint) {
        content = `<h2>${tr('The last liberty', '最后一口气')}</h2><p>${tr(
          `The green ring marks White’s last liberty. Play at ${answer} to capture.`,
          `绿圈标出了白棋最后一口气。在 ${answer} 落子，就能提走白棋。`)}</p>`;
      } else if (puzzle) {
        const advice = [
          ['In the corner, a stone starts with only two neighbours. Which one is still open?', '角上的棋子只有两个相邻交点。哪一个还空着？'],
          ['The two white stones share their liberties. Follow the edge of the pair to find a gap.', '两颗白子共享所有的气。沿这一对棋子的边缘找找缺口。'],
          ['The three stones bend around the corner. Check all sides of the group, skipping diagonals.', '白棋在这里转了个弯。检查棋块四周相邻的空点，跳过斜对角。']
        ];
        content = `<h2>${tr('Find the last liberty','寻找最后一口气')}</h2><p>${tr(...advice[index])}</p>`;
      } else {
        const detail = count === null ? tr('A liberty is an empty point directly above, below or beside a stone.',
          '紧挨棋子上下左右的空交点，叫作「气」。')
          : correctCount ? tr('Exactly one. Place your stone on that last empty point to capture White.', '答对了。把黑子下在这最后一个空点上，就能提走白子。')
          : tr('Try again. B9 is occupied and diagonal points do not count.', '再想一想。B9 已经有黑子，斜对角的空点也不算。');
        content = `<h2>${tr('How many liberties does White have?', '白子还剩几口气？')}</h2><p>${detail}</p>
          <div class="learn-count" role="group" aria-label="${tr('Count liberties', '数气')}">${[1,2,3].map(n =>
            button('count-'+n, n + (count===n ? icon(correctCount?'yes':'no') : ''), count===n ? (correctCount ? 'is-right' : 'is-off') : '', `aria-pressed="${count===n}"`)).join('')}</div>`;
      }
      const nextLabel = !puzzle ? tr('Try quick puzzles', '试试快题') : nextIndex() < 0 ? tr('Finish practice', '完成练习') : tr('Next puzzle', '下一题');
      const retryLabel = iconLabel('retry',tr('Retry', '重试'));
      const controls = solved ? button('retry', retryLabel, 'secondary') + button('next', nextLabel+icon('arrow'), 'primary')
        : miss ? button('retry', retryLabel, 'primary')
        : button('hint', iconLabel('hint',hint ? tr('Hide hint', '隐藏提示') : tr('Show hint', '查看提示')), 'primary', `aria-pressed="${hint}"`);
      const errorText = error === 'occupied' ? tr('That point is occupied. Try an empty intersection.', '这里已经有棋子，请选择空交点。') : tr('Try another intersection.', '试试其他交点。');
      const label = outcome ? tr('Black played ','黑棋落在 ') + B.coordinate(chosen,9) : tr('Black to play','黑先');
      return `<main class="learn-view">
        <div class="learn-layout">
          <section class="learn-stage" aria-label="${tr('Practice board','练习棋盘')}">
            <div class="board-wrap">${board}<svg viewBox="0 0 680 680" aria-hidden="true" class="learn-marks">${overlay}</svg></div>
          </section>
          <section class="learn-panel">
            ${tabs}
            <div class="learn-intro">
              <h1>${tr(...item.title)}</h1>
              <div class="learn-label"><span class="mini-stone black"></span>${label}<span class="learn-badge">${badge}</span></div>
              ${progress}
              <p>${prompt}</p>
            </div>
            ${playback}
            <div class="learn-feedback ${outcome || ''}" role="status" aria-live="polite">
              ${error ? `<p class="learn-error">${errorText}</p>` : ''}
              ${content}
            </div>
            <div class="learn-actions">${controls}</div>
          </section>
        </div>
      </main>`;
    }

    function draw(selector) {
      host.innerHTML = view();
      if (selector) host.querySelector(selector)?.focus({preventScroll:true});
    }
    const focusPoint = () => `[data-point="${state.focus}"]`;
    function attempt(id, keyboard) {
      state.focus = id;
      if (place(state, id)) {
        sound();
        if (state.puzzle && state.outcome === 'solved') completed.add(state.index);
      }
      draw(keyboard ? (state.outcome ? '.learn-actions .primary' : focusPoint()) : null);
    }
    function click(event) {
      const point = event.target.closest('[data-point]');
      const key = event.target.closest('[data-learn]')?.dataset.learn;
      if (!point && !key) return;
      event.stopPropagation();
      if (point) return attempt(Number(point.dataset.point), !event.detail);
      let selector = `[data-learn="${key}"]`;
      if (key === 'home' || (key === 'next' && nextIndex() < 0)) return home();
      if (key === 'next') {
        state = start(nextIndex(), true);
        selector = focusPoint();
      } else if (key === 'guide' || key === 'puzzle') {
        if (state.puzzle === (key === 'puzzle')) return;
        state = start(0, key === 'puzzle');
      } else if (key.startsWith('step-')) {
        const index = Number(key.slice(5));
        if (index !== state.index) state = start(index, true);
      } else if (key === 'before' || key === 'after') {
        state.before = key === 'before';
      } else if (key === 'retry') {
        state = start(state.index, state.puzzle);
        selector = focusPoint();
      } else if (key === 'hint') {
        state.hint = !state.hint;
        state.error = null;
      } else if (key.startsWith('count-')) {
        state.count = Number(key.slice(6));
        state.error = null;
      }
      draw(!event.detail ? selector : null);
    }
    function keydown(event) {
      const point = event.target.closest('[data-point]');
      if (!point) return;
      event.stopPropagation();
      const id = Number(point.dataset.point);
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) attempt(id, true);
        return;
      }
      const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-9, ArrowDown:9}[event.key];
      if (!delta) return;
      event.preventDefault();
      const next = id + delta;
      if (next < 0 || next >= 81 || (Math.abs(delta)===1 && Math.floor(id/9)!==Math.floor(next/9))) return;
      state.focus = next;
      point.setAttribute('tabindex','-1');
      const target = host.querySelector(focusPoint());
      target.setAttribute('tabindex','0');
      target.focus();
    }
    function destroy() {
      host?.removeEventListener('click',click);
      host?.removeEventListener('keydown',keydown);
      host = null;
    }
    function mount(element, language) {
      destroy();
      host = element;
      lang = language;
      host.addEventListener('click',click);
      host.addEventListener('keydown',keydown);
      draw();
    }
    return {mount, destroy};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {start, liberties, place};
  else root.GoLearn = {create};
})(globalThis);
