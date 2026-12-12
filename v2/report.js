(function(root) {
  'use strict';

  const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const translate = lang => (en,zh) => lang === 'zh' ? zh : en;
  const name = value => `<bdi>${escape(value)}</bdi>`;

  // Results and places come from the tournament, including tied and unassigned ranks.
  function sheet(data, lang) {
    const t = translate(lang);
    const {players, finals, standings} = data;
    const count = [...data.winners, ...(finals?.winners || [])].filter(id => id != null).length;
    const complete = count === 4;
    const rules = data.rules === 'area'
      ? t('Chinese area scoring · White +7.5','中国数子法 · 白棋加 7.5 目')
      : t('Japanese territory scoring · White +6.5','日本数目法 · 白棋加 6.5 目');
    const missing = `<span class="report-pending">${t('Pending','待录入')}</span>`;
    function match(round, table, stage) {
      const winner = round?.winners[table];
      const sides = round
        ? round.order.slice(table*2,table*2+2).map(id => `<td>${name(players[id])}</td>`).join('')
        : `<td class="report-pending" colspan="2">${t('Awaiting pairings','等待配对')}</td>`;
      return `<tr><th scope="row">${stage}</th>${sides}<td>${winner == null ? missing : name(players[winner])}</td></tr>`;
    }
    const format = t('The two semifinal winners play for first place. The other two players play for third.',
      '半决赛胜者争夺冠军，负者参加季军赛。');
    const scoring = !finals
      ? t('One point per win. Tied players share a provisional rank until the medal matches are drawn.',
        '每胜一局得一分。决赛配对前，同分选手暂列相同名次。')
      : t('One point per win. The final and third-place match determine the placings. A dash means the place is undecided.',
        '每胜一局得一分。名次由决赛和季军赛结果决定，横线表示名次尚未确定。');
    const header = cells => `<thead><tr>${cells.map(cell => `<th scope="col">${cell}</th>`).join('')}</tr></thead>`;
    return `<article class="report-sheet" lang="${t('en','zh-CN')}">
      <div class="report-mast">
        <span class="report-brand">间 &nbsp; INTERVAL</span>
        <span>${t('Tournament report','赛事报告')}</span>
      </div>
      <h1>${name(data.name)}</h1>
      <div class="report-meta">
        <time datetime="${escape(data.date)}">${escape(data.date)}</time>
        <span>${escape(data.size)} × ${escape(data.size)}</span><span>${rules}</span>
      </div>
      <p class="report-sub">${format}</p>
      <table class="report-matches">
        <caption>${t('Match results','比赛结果')}<small>${count} / 4 ${t('recorded','已录入')}</small></caption>
        ${header([t('Stage','阶段'),t('Black','黑棋'),t('White','白棋'),t('Winner','胜者')])}
        <tbody>
          ${match(data,0,t('Semifinal 1','半决赛 1'))}
          ${match(data,1,t('Semifinal 2','半决赛 2'))}
          ${match(finals,0,t('Final','决赛'))}
          ${match(finals,1,t('Third place','季军赛'))}
        </tbody>
      </table>
      <table class="report-standings">
        <caption>${complete ? t('Final standings','最终排名') : t('Provisional standings','暂定排名')}
          <small>${t('4 players','4 位选手')}</small></caption>
        ${header([t('Rank','名次'),t('Player','选手'),t('Wins','胜'),t('Losses','负'),t('Pts','积分')])}
        <tbody>${standings.map(row => `<tr>
          <td>${row.rank == null ? '—' : escape(row.rank)}</td><th scope="row">${name(row.name)}</th>
          <td>${escape(row.points)}</td><td>${escape(row.losses)}</td><td>${escape(row.points)}</td>
        </tr>`).join('')}</tbody>
      </table>
      <p class="report-sub">${scoring}</p>
      <div class="report-sign"><span>${t('Organizer signature','组织者签字')}</span><span>${t('Review date','核对日期')}</span></div>
      <div class="report-foot">${t('For organizer review only. This record has not been certified by a Go association.',
        '仅供组织者核对，未经围棋协会认证。')}</div>
    </article>`;
  }

  function open(data, lang='en') {
    const previous = document.getElementById('interval-report');
    if (previous) return;
    const t = translate(lang);
    const dialog = document.createElement('dialog');
    dialog.id = 'interval-report';
    dialog.lang = t('en','zh-CN');
    dialog.setAttribute('aria-label', t('Tournament report preview','赛事报告预览'));
    dialog.innerHTML = `<div class="report-controls">
      <button type="button" autofocus data-report="close" class="text-button">← &nbsp; ${t('Close','关闭')}</button>
      <button type="button" data-report="print" class="primary">${t('Print / Save PDF','打印或另存为 PDF')}</button>
    </div>${sheet(data,lang)}`;
    // A normal-flow print copy avoids truncating a scrolled modal at the viewport edge.
    const printCopy = dialog.querySelector('.report-sheet').cloneNode(true);
    printCopy.classList.add('report-print');
    printCopy.setAttribute('aria-hidden','true');
    document.body.append(dialog,printCopy);
    document.body.classList.add('report-open');
    function cleanup() {
      printCopy.remove();
      dialog.remove();
      document.body.classList.remove('report-open');
    }
    dialog.addEventListener('close',cleanup,{once:true});
    dialog.addEventListener('click', event => {
      const action = event.target.closest('[data-report]')?.dataset.report;
      if (action === 'close') dialog.close();
      if (action === 'print') root.print();
    });
    try {dialog.showModal();}
    catch (err) {cleanup(); throw err;}
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = {sheet};
  else root.GoReport = {open};
})(globalThis);
