// Insights page: which videos worked and where viewers left. Everything here is private data.
window.FactoryInsights = (() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const SHORT_MAX_SEC = 180;
  const PROOF_VIEWS = 100;
  const DASH = '–';
  const count = new Intl.NumberFormat('en-US');
  const dayFormat = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const TRAFFIC = {
    SHORTS: 'Shorts feed',
    YT_SEARCH: 'YouTube search',
    YT_CHANNEL: 'Channel page',
    YT_OTHER_PAGE: 'Other YouTube pages',
    SUBSCRIBER: 'Home and subscriptions',
    EXT_URL: 'Outside YouTube',
    NO_LINK_OTHER: 'Direct or unknown',
    RELATED_VIDEO: 'Suggested videos',
    NOTIFICATION: 'Notifications',
    PLAYLIST: 'Playlists',
  };
  const REVIEW = { held: 'Held viewers', lost: 'Lost viewers', next: 'Change next' };

  // Survives a redraw, so a refresh keeps what the user was looking at.
  const view = { scope: 'factory', video: '', compare: '', sort: 'liveViews', down: true };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svg(tag, attributes, text) {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const known = (value) => typeof value === 'number' && Number.isFinite(value);
  const num = (value) => (known(value) ? count.format(Math.round(value)) : DASH);
  const pct = (value) => (known(value) ? `${Math.round(value)}%` : DASH);
  const sum = (items, read) => items.reduce((total, item) => total + (read(item) || 0), 0);
  const day = (value) => dayFormat.format(new Date(value));

  function median(values) {
    const sorted = values.filter(known).sort((a, b) => a - b);
    if (sorted.length === 0) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  /** Views that count as really watching. Normal videos count every view, so only factory Shorts are used. */
  function engagedShare(videos) {
    const measured = videos.filter((v) => v.metrics?.views && v.factory);
    const views = sum(measured, (v) => v.metrics.views);
    return views ? (sum(measured, (v) => v.metrics.engagedViews) / views) * 100 : null;
  }

  const isShortWithCurve = (v) => v.retention.length > 0 && v.durationSec <= SHORT_MAX_SEC;
  const few = (video) => (video.metrics?.engagedViews ?? 0) < PROOF_VIEWS;

  function mergeNamed(channels, key) {
    const totals = new Map();
    for (const channel of channels) {
      for (const { name, views } of channel[key] || []) {
        if (views) totals.set(name, (totals.get(name) || 0) + views);
      }
    }
    return [...totals].map(([name, views]) => ({ name, views })).sort((a, b) => b.views - a.views);
  }

  function mergeDaily(channels) {
    const days = new Map();
    for (const channel of channels) {
      for (const entry of channel.daily || []) {
        days.set(entry.day, (days.get(entry.day) || 0) + entry.views);
      }
    }
    return [...days]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, views]) => ({ date, views }));
  }

  function card(title, note, className) {
    const section = el('section', `section insight-card ${className || ''}`);
    const head = el('div', 'section-head');
    head.append(el('h2', '', title));
    if (note) head.append(el('span', 'meta', note));
    section.append(head);
    return section;
  }

  function tile(label, value, hint) {
    const box = el('div', 'tile');
    box.append(el('div', 'tile-label', label), el('div', 'tile-value', value));
    if (hint) box.append(el('div', 'tile-hint', hint));
    return box;
  }

  function select(label, options, value, onChange) {
    const wrap = el('label', 'field');
    wrap.append(el('span', 'field-label', label));
    const input = el('select');
    for (const [key, text] of options) {
      const option = el('option', '', text);
      option.value = key;
      input.append(option);
    }
    input.value = value;
    input.addEventListener('change', () => onChange(input.value));
    wrap.append(input);
    return wrap;
  }

  /** Column headers that sort; the caller redraws. */
  function table(columns, rows, sort) {
    const wrap = el('div', 'table-wrap');
    const node = el('table');
    const head = el('tr');
    for (const column of columns) {
      const th = el('th', column.text ? '' : 'num');
      if (sort && column.key) {
        const button = el('button', 'sort', column.label);
        button.type = 'button';
        const current = view.sort === column.key;
        if (current) {
          button.append(` ${view.down ? '↓' : '↑'}`);
          th.setAttribute('aria-sort', view.down ? 'descending' : 'ascending');
        }
        button.addEventListener('click', () => sort(column.key, current));
        th.append(button);
      } else th.textContent = column.label;
      if (column.hint) th.title = column.hint;
      head.append(th);
    }
    const thead = el('thead');
    thead.append(head);
    const body = el('tbody');
    for (const cells of rows) {
      const row = el('tr');
      cells.forEach((cell, i) => {
        const td = el('td', columns[i].text ? '' : 'num');
        td.append(cell instanceof Node ? cell : String(cell));
        row.append(td);
      });
      body.append(row);
    }
    node.append(thead, body);
    wrap.append(node);
    return wrap;
  }

  /** Crosshair with a tooltip; works with the mouse and with the arrow keys. */
  function hover(frame, chart, box, steps, xOf, describe) {
    const line = svg('line', {
      y1: box.top,
      y2: box.bottom,
      class: 'crosshair',
      visibility: 'hidden',
    });
    chart.append(line);
    const tip = el('div', 'chart-tip');
    tip.hidden = true;
    frame.append(tip);
    let index = 0;
    function show(next) {
      index = Math.max(0, Math.min(steps - 1, next));
      const x = xOf(index);
      line.setAttribute('x1', x);
      line.setAttribute('x2', x);
      line.setAttribute('visibility', 'visible');
      tip.replaceChildren(...describe(index));
      tip.hidden = false;
      const scale = chart.getBoundingClientRect().width / box.width;
      const left = x * scale;
      const room = frame.clientWidth - tip.offsetWidth;
      const wanted = left + 14 > room ? left - tip.offsetWidth - 14 : left + 14;
      tip.style.left = `${Math.max(0, Math.min(room, wanted))}px`;
    }
    function hide() {
      tip.hidden = true;
      line.setAttribute('visibility', 'hidden');
    }
    chart.addEventListener('pointermove', (event) => {
      const rect = chart.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * box.width;
      let best = 0;
      for (let i = 1; i < steps; i++) if (Math.abs(xOf(i) - x) < Math.abs(xOf(best) - x)) best = i;
      show(best);
    });
    chart.addEventListener('pointerleave', hide);
    chart.addEventListener('focus', () => show(index));
    chart.addEventListener('blur', hide);
    chart.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!move) return;
      event.preventDefault();
      show(index + move);
    });
  }

  function tipRow(value, label, series) {
    const row = el('div', 'tip-row');
    if (series) row.append(el('span', `line-key line-key--${series}`));
    row.append(el('b', '', value), el('span', '', label));
    return row;
  }

  function niceStep(max) {
    const power = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)));
    return [1, 2, 5, 10].map((n) => n * power).find((step) => max / step <= 5) || power * 10;
  }

  const phone = window.matchMedia('(max-width: 600px)');
  let redrawLast = () => {};
  phone.addEventListener('change', () => redrawLast());

  /** Drawn close to its real size, so the labels stay readable on a phone. */
  function frameSize() {
    const width = phone.matches ? 360 : 900;
    return { width, left: 50, right: width - 16 };
  }

  function dailyChart(points) {
    const frame = el('div', 'chart-frame');
    const box = { ...frameSize(), height: 220, top: 14, bottom: 188 };
    const step = niceStep(Math.max(...points.map((p) => p.views), 1));
    const top = Math.ceil(Math.max(...points.map((p) => p.views), 1) / step) * step;
    const x = (i) => box.left + (i / Math.max(1, points.length - 1)) * (box.right - box.left);
    const y = (v) => box.bottom - (v / top) * (box.bottom - box.top);
    const chart = svg('svg', {
      viewBox: `0 0 ${box.width} ${box.height}`,
      class: 'chart',
      role: 'img',
      tabindex: 0,
      'aria-label': `Views per day from ${day(points[0].date)} to ${day(points.at(-1).date)}`,
    });
    for (let v = 0; v <= top; v += step) {
      chart.append(
        svg('line', { x1: box.left, x2: box.right, y1: y(v), y2: y(v), class: 'grid' }),
        svg('text', { x: box.left - 8, y: y(v) + 4, class: 'axis', 'text-anchor': 'end' }, num(v)),
      );
    }
    const marks = [0, Math.floor((points.length - 1) / 2), points.length - 1];
    for (const i of new Set(marks)) {
      const anchor = i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle';
      chart.append(
        svg('text', { x: x(i), y: 208, class: 'axis', 'text-anchor': anchor }, day(points[i].date)),
      );
    }
    const path = points.map(
      (p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.views).toFixed(1)}`,
    );
    chart.append(svg('path', { d: path.join(''), class: 'line line--a' }));
    frame.append(chart);
    hover(frame, chart, box, points.length, x, (i) => [
      el('div', 'tip-title', day(points[i].date)),
      tipRow(num(points[i].views), 'views', 'a'),
    ]);
    return frame;
  }

  function retentionChart(a, b) {
    const frame = el('div', 'chart-frame');
    const box = { ...frameSize(), height: 330, top: 26, bottom: 288 };
    const shown = b ? [a, b] : [a];
    const seconds = Math.max(...shown.map((v) => v.durationSec));
    const peak = Math.max(1, ...shown.flatMap((v) => v.retention.map((p) => p.watched)));
    const top = Math.ceil(peak * 4) / 4;
    const x = (s) => box.left + (s / seconds) * (box.right - box.left);
    const y = (share) => box.bottom - (share / top) * (box.bottom - box.top);
    const chart = svg('svg', {
      viewBox: `0 0 ${box.width} ${box.height}`,
      class: 'chart',
      role: 'img',
      tabindex: 0,
      'aria-label': `Share of viewers still watching each second of ${a.title}`,
    });
    a.drops.forEach((drop, i) => {
      const width = Math.max(4, x(drop.toSec) - x(drop.fromSec));
      chart.append(
        svg('rect', {
          x: x(drop.fromSec),
          y: box.top,
          width,
          height: box.bottom - box.top,
          class: 'drop-band',
        }),
        svg(
          'text',
          { x: x(drop.fromSec) + width / 2, y: 18, class: 'drop-label', 'text-anchor': 'middle' },
          String(i + 1),
        ),
      );
    });
    for (let share = 0; share <= top + 0.001; share += 0.25) {
      if (share % 0.5 && top > 1.5) continue;
      chart.append(
        svg('line', {
          x1: box.left,
          x2: box.right,
          y1: y(share),
          y2: y(share),
          class: share === 1 ? 'grid grid--all' : 'grid',
        }),
        svg(
          'text',
          { x: box.left - 8, y: y(share) + 4, class: 'axis', 'text-anchor': 'end' },
          pct(share * 100),
        ),
      );
    }
    const step = niceStep(seconds * (phone.matches ? 1.4 : 0.7));
    for (let s = 0; s <= seconds; s += step) {
      chart.append(
        svg('text', { x: x(s), y: 309, class: 'axis', 'text-anchor': 'middle' }, `${s} s`),
      );
    }
    shown.forEach((video, i) => {
      const path = video.retention.map(
        (p, n) =>
          `${n ? 'L' : 'M'}${x(p.ratio * video.durationSec).toFixed(1)} ${y(p.watched).toFixed(1)}`,
      );
      chart.append(svg('path', { d: path.join(''), class: `line line--${i ? 'b' : 'a'}` }));
    });
    frame.append(chart);
    const steps = 100;
    const secondOf = (i) => ((i + 1) / steps) * seconds;
    hover(
      frame,
      chart,
      box,
      steps,
      (i) => x(secondOf(i)),
      (i) => {
        const s = secondOf(i);
        const rows = [el('div', 'tip-title', `Second ${s.toFixed(1)}`)];
        shown.forEach((video, n) => {
          const point = video.retention.find((p) => p.ratio * video.durationSec >= s - 0.001);
          if (!point) return;
          rows.push(tipRow(pct(point.watched * 100), video.title, n ? 'b' : 'a'));
          const said = video.spoken.find((c) => c.startMs <= s * 1000 && c.endMs >= s * 1000);
          if (said) rows.push(el('div', 'tip-said', `“${said.text.trim()}”`));
        });
        return rows;
      },
    );
    return frame;
  }

  function bars(items, total, label) {
    const list = el('ul', 'bars');
    const shown = items.slice(0, 6);
    const rest = total - sum(shown, (item) => item.views);
    if (rest > 0) shown.push({ name: '', views: rest });
    const max = Math.max(...shown.map((item) => item.views));
    for (const item of shown) {
      const row = el('li', 'bar-row');
      const track = el('span', 'bar-track');
      const fill = el('span', item.name ? 'bar-fill' : 'bar-fill bar-fill--rest');
      fill.style.width = `${(item.views / max) * 100}%`;
      track.append(fill);
      const share = Math.round((item.views / total) * 100);
      row.append(
        el('span', 'bar-name', item.name ? label(item.name) : 'Others or not reported'),
        track,
        el('span', 'bar-value', `${num(item.views)} · ${share < 1 ? '<1' : share}%`),
      );
      list.append(row);
    }
    return list;
  }

  function findings(videos, traffic, due) {
    const lines = [];
    const add = (strong, rest) => {
      const item = el('li');
      item.append(el('b', '', strong), ` ${rest}`);
      lines.push(item);
    };
    const best = [...videos].sort((a, b) => b.liveViews - a.liveViews)[0];
    const total = sum(videos, (v) => v.liveViews);
    if (best && total) {
      add(
        `${best.title} brought ${Math.round((best.liveViews / total) * 100)}% of all views.`,
        `${num(best.liveViews)} of ${num(total)}; the middle video has ${num(median(videos.map((v) => v.liveViews)))}.`,
      );
    }
    const curves = videos.filter((v) => isShortWithCurve(v) && v.drops.length > 0);
    if (curves.length > 0) {
      const early = curves.filter((v) => v.drops[0].fromSec >= 4 && v.drops[0].fromSec <= 8);
      add(
        `In ${early.length} of ${curves.length} videos the biggest drop starts between seconds 4 and 8.`,
        'That is right after the hook.',
      );
      const ranked = curves.filter((v) => known(v.rank5s));
      const below = ranked.filter((v) => v.rank5s < 50);
      if (ranked.length > 0) {
        add(
          `${below.length} of ${ranked.length} videos lose viewers faster than similar ones on YouTube.`,
          'Measured at second 5, compared with videos of the same length.',
        );
      }
      const thin = curves.filter(few).length;
      if (thin > 0) {
        add(
          `${thin} of these ${curves.length} curves come from fewer than ${PROOF_VIEWS} engaged views.`,
          'Read them as hints, not proof.',
        );
      }
    }
    const sources = sum(traffic, (t) => t.views);
    if (sources > 0) {
      add(
        `${Math.round((traffic[0].views / sources) * 100)}% of views come from: ${TRAFFIC[traffic[0].name] || traffic[0].name}.`,
        'Last 28 days.',
      );
    }
    const waiting = videos.filter((v) => !v.metrics).length;
    if (waiting > 0) {
      add(
        `${waiting} ${waiting === 1 ? 'video has' : 'videos have'} no Analytics numbers yet.`,
        'YouTube runs a few days behind. A dash means unknown, not zero.',
      );
    }
    if (due.length > 0) {
      add(`${due.length} episodes wait for a review.`, 'Ask Claude to write what we learned.');
    }
    const list = el('ul', 'findings');
    list.append(...lines);
    return list;
  }

  function channelTable(channels, onPick) {
    const max = Math.max(1, ...channels.map((c) => sum(c.videos, (v) => v.liveViews)));
    const rows = [...channels]
      .sort((a, b) => sum(b.videos, (v) => v.liveViews) - sum(a.videos, (v) => v.liveViews))
      .map((channel) => {
        const views = sum(channel.videos, (v) => v.liveViews);
        const name = el('button', 'link-button', channel.title);
        name.type = 'button';
        name.addEventListener('click', () => onPick(channel.channelId));
        const track = el('span', 'bar-track');
        const fill = el('span', 'bar-fill');
        fill.style.width = `${(views / max) * 100}%`;
        track.append(fill);
        return [
          name,
          track,
          num(views),
          num(channel.videos.length),
          num(median(channel.videos.map((v) => v.liveViews))),
          num(channel.subscribers),
          pct(engagedShare(channel.videos)),
          num(median(channel.videos.filter(isShortWithCurve).map((v) => v.rank5s))),
        ];
      });
    return table(
      [
        { label: 'Channel', text: true },
        { label: '', text: true },
        { label: 'Views' },
        { label: 'Videos' },
        { label: 'Middle video', hint: 'Half of the videos have more views, half have fewer' },
        { label: 'Subscribers' },
        { label: 'Engaged', hint: 'Engaged views divided by views, factory Shorts only' },
        { label: 'Rank at 5 s', hint: 'Middle value of the channel; 50 is average on YouTube' },
      ],
      rows,
    );
  }

  const COLUMNS = [
    { label: 'Video', text: true, key: 'title', read: (v) => v.title.toLowerCase() },
    { label: 'Channel', text: true, key: 'channel', read: (v) => v.channel.toLowerCase() },
    { label: 'Published', key: 'publishedAt', read: (v) => v.publishedAt },
    { label: 'Views', key: 'liveViews', read: (v) => v.liveViews },
    { label: 'Engaged', key: 'engagedShare', read: (v) => v.engagedShare },
    { label: 'Watched', key: 'watched', read: (v) => v.metrics?.averageViewPercentage },
    { label: 'Rank at 5 s', key: 'rank5s', read: (v) => v.rank5s },
    { label: 'Biggest drop', key: 'drop', read: (v) => v.drops[0]?.lost },
    { label: 'Likes', key: 'likes', read: (v) => v.metrics?.likes },
    { label: 'Shares', key: 'shares', read: (v) => v.metrics?.shares },
    { label: 'New subs', key: 'subs', read: (v) => v.metrics?.subscribersGained },
  ];

  function sorted(videos) {
    const read = (COLUMNS.find((c) => c.key === view.sort) || COLUMNS[3]).read;
    return [...videos].sort((a, b) => {
      const [x, y] = [read(a), read(b)];
      // Unknown numbers stay at the bottom in both directions.
      if (x === null || x === undefined) return y === null || y === undefined ? 0 : 1;
      if (y === null || y === undefined) return -1;
      const order = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return view.down ? -order : order;
    });
  }

  function videoLink(video) {
    const link = el('a', '', 'Open on YouTube');
    link.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function explorer(videos, redraw) {
    const curves = [...videos]
      .filter((v) => v.retention.length > 0)
      .sort((a, b) => b.liveViews - a.liveViews);
    const box = card(
      'Where viewers left',
      'Hover the curve to see each second and the spoken words',
    );
    box.id = 'retention';
    if (curves.length === 0) {
      box.append(
        el(
          'p',
          'empty',
          'YouTube has no curve for these videos yet. It needs a few days and some views.',
        ),
      );
      return box;
    }
    const a =
      curves.find((v) => v.videoId === view.video) || curves.find((v) => v.drops[0]) || curves[0];
    const b = curves.find((v) => v.videoId === view.compare && v !== a) || null;
    const options = curves.map((v) => [v.videoId, `${v.title} (${v.channel})`]);
    const fields = el('div', 'fields');
    fields.append(
      select('Video', options, a.videoId, (id) => {
        view.video = id;
        redraw();
      }),
      select(
        'Compare with',
        [['', 'Nothing'], ...options.filter(([id]) => id !== a.videoId)],
        b ? b.videoId : '',
        (id) => {
          view.compare = id;
          redraw();
        },
      ),
    );
    box.append(fields);
    if (few(a)) {
      box.append(
        el(
          'p',
          'hint',
          `Only ${num(a.metrics?.engagedViews ?? 0)} engaged views: this curve is a hint, not proof.`,
        ),
      );
    }
    const legend = el('div', 'legend');
    [a, b].filter(Boolean).forEach((video, i) => {
      const item = el('span', 'legend-item');
      item.append(el('span', `line-key line-key--${i ? 'b' : 'a'}`), video.title);
      legend.append(item);
    });
    if (a.drops.length > 0) {
      const item = el('span', 'legend-item');
      item.append(el('span', 'band-key'), 'Biggest drops of the first video');
      legend.append(item);
    }
    box.append(legend, retentionChart(a, b));
    box.append(el('p', 'hint', 'Above 100% means parts were replayed.'));

    const detail = el('div', 'explorer-detail');
    const facts = el('div', 'tiles');
    facts.append(
      tile('Views', num(a.liveViews)),
      tile('Engaged', pct(a.engagedShare), 'of views'),
      tile('Watched', pct(a.metrics?.averageViewPercentage), `of ${a.durationSec} s on average`),
      tile('Rank at 5 s', num(a.rank5s), '50 is average'),
    );
    detail.append(facts);
    if (a.drops.length > 0) {
      const list = el('ol', 'drops');
      for (const drop of a.drops) {
        const item = el('li');
        item.append(
          el('b', '', `−${Math.round(drop.lost)} points`),
          ` at ${drop.fromSec}–${drop.toSec} s`,
        );
        if (drop.said) item.append(el('div', 'said', `“${drop.said}”`));
        list.append(item);
      }
      detail.append(el('h3', '', 'Biggest drops'), list);
    }
    if (a.review) {
      const list = el('dl', 'review');
      for (const [key, label] of Object.entries(REVIEW)) {
        if (a.review[key]) list.append(el('dt', '', label), el('dd', '', a.review[key]));
      }
      detail.append(el('h3', '', 'What we learned'), list);
    }
    detail.append(videoLink(a));
    box.append(detail);
    return box;
  }

  function render(root, data, slug) {
    const redraw = () => render(root, data, slug);
    redrawLast = redraw;
    const all = data.channels.map((channel) => ({
      ...channel,
      videos: channel.videos
        .filter((v) => v.privacy === 'public')
        .map((v) => {
          const factory = Boolean(channel.slug) && v.durationSec <= SHORT_MAX_SEC;
          const engagedShare = factory ? v.engagedShare : null;
          return { ...v, channel: channel.title, factory, engagedShare };
        }),
    }));
    let channels;
    if (slug) channels = all.filter((c) => c.slug === slug);
    else if (view.scope === 'factory') channels = all.filter((c) => c.slug);
    else if (view.scope === 'all') channels = all;
    else channels = all.filter((c) => c.channelId === view.scope);
    root.replaceChildren();

    if (!slug) {
      const fields = el('div', 'fields fields--scope');
      fields.append(
        select(
          'Show',
          [
            ['factory', `Factory channels (${all.filter((c) => c.slug).length})`],
            ['all', `All my channels (${all.length})`],
            ...all.map((c) => [c.channelId, c.title]),
          ],
          view.scope,
          (scope) => {
            view.scope = scope;
            redraw();
          },
        ),
      );
      root.append(fields);
    }
    for (const message of data.failed) {
      root.append(el('p', 'banner', `Could not read a channel: ${message}`));
    }
    if (channels.length === 0) {
      root.append(el('p', 'empty', 'This channel is not connected yet: npm run analytics:connect'));
      return;
    }
    const videos = channels.flatMap((c) => c.videos);
    if (videos.length === 0) {
      root.append(el('p', 'empty', 'No public videos yet.'));
      return;
    }
    const traffic = mergeNamed(channels, 'traffic');
    const countries = mergeNamed(channels, 'countries');
    const daily = mergeDaily(channels);
    const recent = sum(daily, (d) => d.views);
    const until = daily.length > 0 ? day(daily.at(-1).date) : '';

    const tiles = el('div', 'tiles insight-tiles');
    tiles.append(
      tile('Views', num(sum(videos, (v) => v.liveViews)), 'all time, live counter'),
      tile('Videos', num(videos.length), 'public'),
      tile('Subscribers', num(sum(channels, (c) => c.subscribers))),
      tile('Engaged', pct(engagedShare(videos)), 'of factory Shorts views'),
      tile(
        'Rank at 5 s',
        num(median(videos.filter(isShortWithCurve).map((v) => v.rank5s))),
        'middle video; 50 is average',
      ),
    );
    root.append(tiles);

    const dueHere = data.reviewsDue.filter((d) =>
      channels.some((c) => c.slug && d.file.startsWith(`channels/${c.slug}/`)),
    );
    const stands = card('What stands out');
    stands.append(findings(videos, traffic, dueHere));
    root.append(stands);

    if (channels.length > 1) {
      const compare = card('Channels compared', 'Select a name to see only that channel');
      compare.append(
        channelTable(channels, (id) => {
          view.scope = id;
          redraw();
          root.scrollIntoView();
        }),
      );
      root.append(compare);
    }
    root.append(explorer(videos, redraw));

    const listing = card('All videos', 'Select a title to see its curve');
    listing.append(
      table(
        COLUMNS,
        sorted(videos).map((v) => {
          let title = el('span', 'title-link', v.title);
          if (v.retention.length > 0) {
            title = el('button', 'link-button', v.title);
            title.type = 'button';
            title.addEventListener('click', () => {
              view.video = v.videoId;
              redraw();
              document.getElementById('retention').scrollIntoView({ block: 'start' });
            });
          }
          const drop = v.drops[0];
          return [
            title,
            v.channel,
            day(v.publishedAt),
            num(v.liveViews),
            pct(v.engagedShare),
            pct(v.metrics?.averageViewPercentage),
            num(v.rank5s),
            drop ? `−${Math.round(drop.lost)} at ${Math.round(drop.fromSec)} s` : DASH,
            num(v.metrics?.likes),
            num(v.metrics?.shares),
            num(v.metrics?.subscribersGained),
          ];
        }),
        (key, current) => {
          view.down = current ? !view.down : true;
          view.sort = key;
          redraw();
        },
      ),
    );
    root.append(listing);

    if (recent > 0) {
      const time = card('Views per day', `Last 28 days, YouTube has numbers until ${until}`);
      time.append(dailyChart(daily));
      const pair = el('div', 'insight-pair');
      const sources = card('Where views come from', 'Last 28 days');
      const total = sum(traffic, (t) => t.views);
      if (total > 0) sources.append(bars(traffic, total, (name) => TRAFFIC[name] || name));
      else sources.append(el('p', 'empty', 'No numbers yet.'));
      const places = card('Countries', 'Last 28 days');
      const regions = new Intl.DisplayNames(['en'], { type: 'region' });
      if (countries.length > 0) {
        places.append(
          bars(
            countries,
            Math.max(
              recent,
              sum(countries, (c) => c.views),
            ),
            (code) => (/^[A-Z]{2}$/.test(code) ? regions.of(code) : code),
          ),
        );
      } else places.append(el('p', 'empty', 'YouTube reports countries only with more views.'));
      pair.append(sources, places);
      root.append(time, pair);
    }
  }

  return { render };
})();
