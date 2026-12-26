// The rules of Minesweeper, without any drawing.
export function newGame(w, h, mines, random = Math.random) {
  const cells = Array.from({ length: w * h }, () => ({ mine: false, open: false, flag: false, near: 0 }));
  const around = (i) => {
    const x = i % w,
      y = Math.floor(i / w),
      list = [];
    for (let v = y - 1; v <= y + 1; v++)
      for (let u = x - 1; u <= x + 1; u++) if ((u !== x || v !== y) && u >= 0 && v >= 0 && u < w && v < h) list.push(v * w + u);
    return list;
  };
  const game = { w, h, mines, cells, state: 'ready', hit: -1 };
  // Mines are placed after the first click, so it is always safe.
  function plant(first) {
    const safe = new Set([first, ...around(first)]);
    let free = cells.map((_, i) => i).filter((i) => !safe.has(i));
    if (free.length < mines) free = cells.map((_, i) => i).filter((i) => i !== first);
    for (let n = 0; n < mines; n++) cells[free.splice(Math.floor(random() * free.length), 1)[0]].mine = true;
    cells.forEach((c, i) => {
      c.near = around(i).filter((j) => cells[j].mine).length;
    });
    game.state = 'playing';
  }
  function reveal(start) {
    for (const stack = [start]; stack.length;) {
      const i = stack.pop(),
        c = cells[i];
      if (c.open || c.flag) continue;
      c.open = true;
      if (c.mine) {
        game.state = 'lost';
        game.hit = i;
        return;
      }
      if (!c.near) stack.push(...around(i));
    }
    if (cells.every((c) => c.open || c.mine)) game.state = 'won';
  }
  game.dig = (i) => {
    const c = cells[i];
    if (game.state === 'won' || game.state === 'lost' || c.flag) return;
    if (game.state === 'ready') plant(i);
    if (!c.open) return reveal(i);
    // Clicking a number with all its flags placed opens the rest.
    const near = around(i);
    if (c.near && near.filter((j) => cells[j].flag).length === c.near) for (const j of near) if (game.state === 'playing') reveal(j);
  };
  game.mark = (i) => {
    if ((game.state === 'playing' || game.state === 'ready') && !cells[i].open) cells[i].flag = !cells[i].flag;
  };
  game.left = () => mines - cells.filter((c) => c.flag).length;
  return game;
}
