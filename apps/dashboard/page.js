(() => {
  var numberFormat = new Intl.NumberFormat('de-DE');
  var dateFormat = new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  var dateTimeFormat = new Intl.DateTimeFormat('de-DE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  var DASH = '–';
  // Not a valid channel folder name, so it cannot clash with a channel slug.
  var ALL = '*';
  var INSIGHTS = '+';

  var updatedEl = document.getElementById('updated');
  var refreshBtn = document.getElementById('refresh');
  var fatalEl = document.getElementById('fatal');
  var costEl = document.getElementById('comments-cost');
  var hasRendered = false;
  var channels = [];
  var active = null;
  var loadSeq = 0;

  function postJson(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify(body || {}),
    }).then((response) =>
      response
        .json()
        .catch(() => null)
        .then((parsed) => {
          if (!response.ok) {
            throw new Error(parsed?.error ? parsed.error : `HTTP ${response.status}`);
          }
          return parsed || {};
        }),
    );
  }

  function errorMessage(error) {
    return error?.message ? error.message : String(error);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function isSafeUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url);
  }

  function externalLink(href, text, className) {
    var a = el('a', className || '', text);
    a.href = isSafeUrl(href) ? href : '#';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function num(value) {
    return typeof value === 'number' && Number.isFinite(value) ? numberFormat.format(value) : DASH;
  }

  function formatDate(value) {
    if (!value) return DASH;
    var parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? DASH : dateFormat.format(parsed);
  }

  function firstLine(text) {
    if (!text) return '';
    return String(text).split('\n')[0];
  }

  function banner(message, kind) {
    var div = el('div', `banner banner--${kind === 'error' ? 'error' : 'warning'}`);
    if (kind === 'error') div.setAttribute('role', 'alert');
    var icon = el('span', 'banner-icon', kind === 'error' ? '⚠' : '!');
    icon.setAttribute('aria-hidden', 'true');
    var body = el('span', 'banner-body');
    body.append(el('span', 'banner-title', kind === 'error' ? 'Error: ' : 'Warning: '));
    body.append(document.createTextNode(String(message)));
    div.append(icon, body);
    return div;
  }

  function tile(label, value) {
    var div = el('div', 'tile');
    div.append(el('div', 'tile-label', label), el('div', 'tile-value', value));
    return div;
  }

  function metric(value, label) {
    var span = el('span', 'metric');
    span.append(el('b', '', num(value)), document.createTextNode(` ${label}`));
    return span;
  }

  function thumbnail(url, alt, placeholder) {
    if (isSafeUrl(url)) {
      var img = el('img', 'thumb');
      img.src = url;
      img.alt = alt;
      img.loading = 'lazy';
      return img;
    }
    var empty = el('div', 'thumb thumb--empty', placeholder);
    empty.setAttribute('aria-hidden', 'true');
    return empty;
  }

  function videoCard(options) {
    var card = el('article', 'video-card');
    var main = externalLink(options.href, '', 'video-main');
    main.append(thumbnail(options.thumbnailUrl, options.thumbnailAlt, options.placeholder || '▶'));
    var text = el('div', 'video-text');
    text.append(el('div', 'video-title', options.title), el('div', 'video-date', options.dateText));
    main.append(text);
    if (options.tooltip) main.title = options.tooltip;
    card.append(main);
    var metrics = el('div', 'metrics');
    options.metrics.forEach((entry) => {
      metrics.append(metric(entry.value, entry.label));
    });
    card.append(metrics);
    return card;
  }

  function videoList(nodes, items, emptyText) {
    if (!items || items.length === 0) {
      nodes.body.append(el('p', 'empty', emptyText));
      return;
    }
    var list = el('div', 'video-list');
    items.forEach((item) => {
      list.append(item);
    });
    nodes.body.append(list);
  }

  function buildTable(columns, rows) {
    var wrap = el('div', 'table-wrap');
    var table = el('table');
    var thead = el('thead');
    var headRow = el('tr');
    columns.forEach((column) => {
      headRow.append(el('th', column.numeric ? 'num' : '', column.label));
    });
    thead.append(headRow);
    table.append(thead);
    var tbody = el('tbody');
    rows.forEach((cells) => {
      var row = el('tr');
      cells.forEach((cell, index) => {
        var td = el('td', columns[index]?.numeric ? 'num' : '');
        if (cell instanceof Node) td.append(cell);
        else td.textContent = cell === undefined || cell === null ? DASH : String(cell);
        row.append(td);
      });
      tbody.append(row);
    });
    table.append(tbody);
    wrap.append(table);
    return wrap;
  }

  function sectionNodes(id) {
    var section = document.getElementById(id);
    return {
      body: section.querySelector('.section-body'),
      meta: document.getElementById(`${id}-meta`),
    };
  }

  function renderSectionError(nodes, message) {
    nodes.meta.textContent = '';
    clear(nodes.body);
    nodes.body.append(banner(message || 'Stats unavailable', 'error'));
  }

  /** The system prompt of the drafts. Saving it drafts every open comment again, so the change is seen at once. */
  function personaBox() {
    var slug = active;
    var box = el('details', 'persona');
    var area = el('textarea', 'reply-input persona-input');
    var save = el('button', 'reply-send', 'Save and draft again');
    var status = el('span', 'reply-status');
    area.rows = 14;
    area.setAttribute('aria-label', 'Persona');
    save.type = 'button';
    save.disabled = true;
    status.setAttribute('aria-live', 'polite');
    var actions = el('div', 'reply-actions');
    actions.append(save, status);
    box.append(el('summary', '', 'Persona: how replies are written'), area, actions);
    box.addEventListener('toggle', () => {
      if (!box.open || area.value) return;
      fetch(`/api/comments/persona?channel=${encodeURIComponent(slug)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then((res) => {
          area.value = res.text;
          area.maxLength = res.max;
          save.disabled = false;
        })
        .catch((err) => {
          status.textContent = `Could not load it: ${errorMessage(err)}`;
        });
    });
    save.addEventListener('click', () => {
      save.disabled = true;
      status.textContent = 'Saving…';
      postJson('/api/comments/persona', { channel: slug, text: area.value })
        .then(() => {
          status.textContent = 'Saved.';
          if (slug === active)
            box.dispatchEvent(new CustomEvent('persona-saved', { bubbles: true }));
        })
        .catch((err) => {
          status.textContent = errorMessage(err);
        })
        .finally(() => {
          save.disabled = false;
        });
    });
    return box;
  }

  function renderComments(data, error, caps, channel) {
    var nodes = sectionNodes('comments');
    if (!data) {
      renderSectionError(nodes, error);
      return;
    }
    clear(nodes.body);
    costEl.textContent = '';
    var ytEnabled = Boolean(caps?.youtube);
    var igEnabled = Boolean(caps?.instagram);
    var ttEnabled = Boolean(caps?.tiktok);
    var youtubeComments = data.youtube?.comments || [];
    var instagramComments = data.instagram?.comments || [];
    var tiktokComments = data.tiktok?.comments || [];
    var ytWarning = ytEnabled && data.youtube ? data.youtube.warning : null;
    var igWarning = igEnabled && data.instagram ? data.instagram.warning : null;
    var tiktokWarning = ttEnabled && data.tiktok ? data.tiktok.warning : null;
    var total = youtubeComments.length + instagramComments.length + tiktokComments.length;
    nodes.meta.textContent =
      total > 0
        ? `${total} waiting for a reply`
        : 'No open comments on YouTube, Instagram or TikTok';

    if (ytWarning) nodes.body.append(banner(`YouTube: ${ytWarning}`, 'warning'));
    if (igWarning) nodes.body.append(banner(`Instagram: ${igWarning}`, 'warning'));
    if (tiktokWarning) nodes.body.append(banner(tiktokWarning, 'warning'));

    var summary = el('div', 'comment-summary');
    function chip(platform, label, count, warning, disabled) {
      var div = el(
        'div',
        'summary-chip' +
          (disabled
            ? ' summary-chip--disabled'
            : warning
              ? ' summary-chip--warn'
              : count === 0
                ? ' summary-chip--clear'
                : ''),
      );
      div.setAttribute('data-platform', platform);
      div.setAttribute('data-warning', warning || disabled ? '1' : '0');
      div.append(el('span', `dot dot--${platform}`));
      div.append(document.createTextNode(`${label}: `));
      div.append(
        el(
          'span',
          'chip-count',
          disabled ? 'not connected' : warning ? 'not checked' : `${count} open`,
        ),
      );
      return div;
    }
    summary.append(
      chip('youtube', 'YouTube', youtubeComments.length, Boolean(ytWarning), !ytEnabled),
      chip('instagram', 'Instagram', instagramComments.length, Boolean(igWarning), !igEnabled),
      chip('tiktok', 'TikTok', tiktokComments.length, Boolean(tiktokWarning), !ttEnabled),
    );
    nodes.body.append(summary);
    nodes.body.append(personaBox());

    var comments = youtubeComments
      .concat(instagramComments, tiktokComments)
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
    if (comments.length === 0) {
      nodes.body.append(
        el('p', 'empty', 'No unanswered comments on YouTube, Instagram or TikTok.'),
      );
      return;
    }
    var list = el('div', 'comment-list');
    var cards = [];

    function setStatus(state, text, kind) {
      state.statusEl.textContent = text || '';
      state.statusEl.className = `reply-status${kind ? ` reply-status--${kind}` : ''}`;
    }

    function setBusy(state, busy) {
      state.busy = busy;
      state.sendBtn.disabled = busy || state.sendLocked;
      state.newBtn.disabled = busy;
    }

    function updateOpenCounts() {
      var remaining = 0;
      var byPlatform = { youtube: 0, instagram: 0, tiktok: 0 };
      cards.forEach((state) => {
        if (state.replied) return;
        remaining += 1;
        if (byPlatform[state.comment.platform] !== undefined) {
          byPlatform[state.comment.platform] += 1;
        }
      });
      nodes.meta.textContent =
        remaining > 0 ? `${remaining} waiting for a reply` : 'No open comments waiting for a reply';
      summary.querySelectorAll('.summary-chip').forEach((chipEl) => {
        if (chipEl.getAttribute('data-warning') === '1') return;
        var platform = chipEl.getAttribute('data-platform');
        if (byPlatform[platform] === undefined) return;
        var countEl = chipEl.querySelector('.chip-count');
        if (countEl) countEl.textContent = `${byPlatform[platform]} open`;
      });
    }

    function updateCost(totalUsd) {
      if (typeof totalUsd === 'number' && totalUsd > 0) {
        costEl.textContent = `Suggestions: $${totalUsd.toFixed(4)} total`;
      }
    }

    comments.forEach((comment) => {
      var key = `${comment.platform}:${comment.id}`;
      var sendLocked = comment.platform === 'youtube' && !caps?.youtubeReplies;
      var state = {
        key: key,
        comment: comment,
        suggestion: '',
        touched: false,
        replied: false,
        busy: false,
        requestSeq: 0,
        sendLocked: sendLocked,
        lockedHint: sendLocked
          ? `YouTube replies for ${channel.name} need a sign-in first. Run: npm run comments:connect -- ${channel.slug}`
          : '',
      };

      var card = el('article', 'comment-card');
      var main = el('div', 'comment-main');
      var head = el('div', 'comment-head');
      head.append(
        el('span', `platform-badge platform-badge--${comment.platform}`, comment.platform),
        el('span', 'comment-author', comment.author || 'Unknown'),
        el(
          'span',
          'comment-meta',
          formatDate(comment.publishedAt) +
            (comment.likeCount ? ` · ${numberFormat.format(comment.likeCount)} likes` : ''),
        ),
      );
      main.append(head);
      main.append(el('p', 'comment-text', comment.text || ''));
      var links = el('div', 'comment-links');
      links.append(
        externalLink(comment.commentUrl, 'Open comment', ''),
        externalLink(comment.videoUrl, firstLine(comment.videoTitle) || 'Video', ''),
      );
      main.append(links);

      var panel = el('div', 'reply-panel');
      var statusEl = el('div', 'reply-status');
      var textarea = el('textarea', 'reply-input');
      textarea.rows = 3;
      textarea.placeholder = 'Reply…';
      textarea.maxLength = comment.platform === 'tiktok' ? 150 : 200;
      textarea.setAttribute('aria-label', `Reply to ${comment.author || 'comment'}`);
      textarea.addEventListener('input', () => {
        state.touched = true;
      });
      var actions = el('div', 'reply-actions');
      var sendBtn = el('button', 'reply-send', 'Send');
      var newBtn = el('button', 'reply-new', 'New suggestion');
      var copyBtn = el('button', 'reply-copy', 'Copy');
      sendBtn.type = 'button';
      newBtn.type = 'button';
      copyBtn.type = 'button';
      actions.append(sendBtn, newBtn, copyBtn);
      panel.append(statusEl, textarea, actions);
      card.append(main, panel);

      state.card = card;
      state.statusEl = statusEl;
      state.textarea = textarea;
      state.sendBtn = sendBtn;
      state.newBtn = newBtn;
      state.copyBtn = copyBtn;

      if (sendLocked) {
        sendBtn.disabled = true;
        setStatus(state, state.lockedHint, 'warning');
      }

      sendBtn.addEventListener('click', () => {
        if (state.replied || state.busy || state.sendLocked) return;
        var text = textarea.value.trim();
        if (!text) {
          setStatus(state, 'Write a reply first.', 'error');
          return;
        }
        var platformLabel =
          { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok' }[comment.platform] ||
          comment.platform;
        if (!window.confirm(`Post this reply to ${platformLabel}?`)) return;
        state.touched = true;
        var slug = active;
        setBusy(state, true);
        setStatus(state, 'Posting…');
        postJson('/api/comments/reply', {
          channel: active,
          platform: comment.platform,
          id: comment.id,
          text: text,
          suggestion: state.suggestion || '',
        })
          .then(() => {
            if (slug !== active) return;
            state.replied = true;
            card.classList.add('comment-card--replied');
            textarea.disabled = true;
            sendBtn.disabled = true;
            newBtn.disabled = true;
            copyBtn.disabled = true;
            setStatus(state, 'Replied ✓', 'ok');
            updateOpenCounts();
          })
          .catch((err) => {
            if (slug !== active) return;
            setStatus(state, `Reply failed: ${errorMessage(err)}`, 'error');
            setBusy(state, false);
          });
      });

      newBtn.addEventListener('click', () => {
        if (state.replied || state.busy) return;
        var slug = active;
        var payload = { channel: active, regenerate: {} };
        payload.regenerate[key] = textarea.value;
        var seq = ++state.requestSeq;
        setBusy(state, true);
        setStatus(state, 'Drafting new suggestion…');
        postJson('/api/comments/suggest', payload)
          .then((res) => {
            if (state.replied || seq !== state.requestSeq || slug !== active) return;
            var err = res.errors?.[key];
            var text = res.suggestions?.[key];
            if (err) {
              setStatus(state, err, 'warning');
            } else if (text) {
              textarea.value = text;
              state.suggestion = text;
              state.touched = false;
              if (state.lockedHint) setStatus(state, state.lockedHint, 'warning');
              else setStatus(state, '');
            } else {
              setStatus(state, 'Suggestion failed: No suggestion returned', 'error');
            }
            updateCost(res.costTotalUsd);
            setBusy(state, false);
          })
          .catch((err) => {
            if (state.replied || seq !== state.requestSeq || slug !== active) return;
            setStatus(state, `Suggestion failed: ${errorMessage(err)}`, 'error');
            setBusy(state, false);
          });
      });

      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(textarea.value).then(
            () => {
              setStatus(state, 'Copied');
            },
            (err) => {
              setStatus(state, `Copy failed: ${errorMessage(err)}`, 'error');
            },
          );
        } else {
          setStatus(state, 'Copy not available', 'error');
        }
      });

      cards.push(state);
      list.append(card);
    });
    nodes.body.append(list);

    function draftAll(again) {
      var waiting = cards.filter(
        (state) => !state.replied && !state.busy && !(again && state.touched),
      );
      var regenerate = {};
      var turns = new Map();
      waiting.forEach((state) => {
        if (again) regenerate[state.key] = '';
        turns.set(state, ++state.requestSeq);
        setBusy(state, true);
        setStatus(state, 'Drafting reply…');
      });
      var slug = active;
      var each = (fn) => {
        if (slug !== active) return;
        turns.forEach((turn, state) => {
          if (!state.replied && state.requestSeq === turn) fn(state);
        });
      };
      postJson('/api/comments/suggest', { channel: slug, regenerate: regenerate })
        .then((res) => {
          each((state) => {
            var text = res.suggestions?.[state.key];
            var err = res.errors?.[state.key];
            if (text && !state.touched) {
              state.textarea.value = text;
              state.suggestion = text;
            } else if (again && !text) {
              state.textarea.value = '';
              state.suggestion = '';
            }
            if (state.lockedHint) setStatus(state, state.lockedHint, 'warning');
            else if (err) setStatus(state, err, 'warning');
            else setStatus(state, text ? '' : 'No suggestion. Write your own reply.');
            setBusy(state, false);
          });
          if (slug === active) updateCost(res.costTotalUsd);
        })
        .catch((err) => {
          each((state) => {
            setStatus(state, `Suggestion failed: ${errorMessage(err)}`, 'error');
            setBusy(state, false);
          });
        });
    }

    nodes.body.querySelector('.persona').addEventListener('persona-saved', () => draftAll(true));
    draftAll(false);
  }

  function renderYoutube(data, error, caps) {
    var nodes = sectionNodes('youtube');
    if (!caps?.youtube) {
      nodes.meta.textContent = '';
      clear(nodes.body);
      nodes.body.append(el('p', 'empty', 'Not connected yet'));
      return;
    }
    if (!data) {
      renderSectionError(nodes, error);
      return;
    }
    nodes.meta.textContent = data.channel ? data.channel.title : '';
    clear(nodes.body);
    (data.warnings || []).forEach((warning) => {
      nodes.body.append(banner(warning, 'warning'));
    });
    var tiles = el('div', 'tiles');
    tiles.append(
      tile('Subscribers', num(data.channel.subscribers)),
      tile('Total views', num(data.channel.views)),
      tile('Videos', num(data.channel.videos)),
    );
    nodes.body.append(tiles);
    var cards = (data.videos || []).map((video) =>
      videoCard({
        href: `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(video.videoId)}/mqdefault.jpg`,
        thumbnailAlt: '',
        placeholder: '▶',
        title: video.title || video.videoId,
        tooltip: video.title,
        dateText: formatDate(video.publishedAt),
        metrics: [
          { label: 'Views', value: video.views },
          { label: 'Likes', value: video.likes },
          { label: 'Comments', value: video.comments },
        ],
      }),
    );
    videoList(nodes, cards, 'No videos yet');
  }

  function renderInstagram(data, error, caps) {
    var nodes = sectionNodes('instagram');
    if (!caps?.instagram) {
      nodes.meta.textContent = '';
      clear(nodes.body);
      nodes.body.append(el('p', 'empty', 'Not connected yet'));
      return;
    }
    if (!data) {
      renderSectionError(nodes, error);
      return;
    }
    var profile = data.profile || {};
    nodes.meta.textContent = profile.username ? `@${profile.username}` : '';
    clear(nodes.body);
    (data.warnings || []).forEach((warning) => {
      nodes.body.append(banner(warning, 'warning'));
    });
    var tiles = el('div', 'tiles');
    tiles.append(
      tile('Followers', num(profile.followers)),
      tile('Following', num(profile.following)),
      tile('Posts', num(profile.posts)),
    );
    nodes.body.append(tiles);
    var cards = (data.reels || []).map((reel) =>
      videoCard({
        href: reel.permalink,
        thumbnailUrl: reel.thumbnailUrl,
        thumbnailAlt: 'Reel thumbnail',
        placeholder: '▶',
        title: firstLine(reel.caption) || 'Reel',
        tooltip: reel.caption,
        dateText: formatDate(reel.publishedAt),
        metrics: [
          { label: 'Views', value: reel.views },
          { label: 'Reach', value: reel.reach },
          { label: 'Likes', value: reel.likes },
          { label: 'Comments', value: reel.comments },
          { label: 'Shares', value: reel.shares },
          { label: 'Saves', value: reel.saved },
          { label: 'Interactions', value: reel.interactions },
        ],
      }),
    );
    videoList(nodes, cards, 'No Reels yet');
  }

  function renderTikTok(data, error, caps) {
    var nodes = sectionNodes('tiktok');
    if (!caps?.tiktok) {
      nodes.meta.textContent = '';
      clear(nodes.body);
      nodes.body.append(el('p', 'empty', 'Not connected yet'));
      return;
    }
    if (!data) {
      renderSectionError(nodes, error);
      return;
    }
    var profile = data.profile || {};
    nodes.meta.textContent = profile.username ? `@${profile.username}` : '';
    clear(nodes.body);
    (data.warnings || []).forEach((warning) => {
      nodes.body.append(banner(warning, 'warning'));
    });
    var tiles = el('div', 'tiles');
    tiles.append(
      tile('Followers', num(profile.followers)),
      tile('Following', num(profile.following)),
      tile('Likes', num(profile.likes)),
      tile('Videos', num(profile.videos)),
    );
    nodes.body.append(tiles);
    var cards = (data.videos || []).map((video) =>
      videoCard({
        href: video.permalink,
        thumbnailUrl: video.thumbnailUrl,
        thumbnailAlt: 'TikTok thumbnail',
        placeholder: '♪',
        title: firstLine(video.caption) || 'TikTok',
        tooltip: video.caption,
        dateText: formatDate(video.publishedAt),
        metrics: [
          { label: 'Views', value: video.views },
          { label: 'Likes', value: video.likes },
          { label: 'Comments', value: video.comments },
          { label: 'Shares', value: video.shares },
          { label: 'Saves', value: video.saves },
        ],
      }),
    );
    videoList(nodes, cards, 'No TikToks yet');
  }

  function renderPromo(data, error, caps) {
    var section = document.getElementById('promo');
    if (!caps?.promo) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    var nodes = sectionNodes('promo');
    if (!data) {
      renderSectionError(nodes, error);
      return;
    }
    nodes.meta.textContent = '';
    clear(nodes.body);
    (data.warnings || []).forEach((warning) => {
      nodes.body.append(banner(warning, 'warning'));
    });
    if (!data.comments || data.comments.length === 0) {
      nodes.body.append(el('p', 'empty', 'No promo comments posted yet'));
      return;
    }
    var rows = data.comments.map((comment) => {
      var badge = el(
        'span',
        `badge ${comment.live ? 'badge--live' : ''}`,
        comment.live ? 'Live' : 'Last known',
      );
      return [
        el('div', 'promo-text', comment.text),
        externalLink(comment.videoUrl, comment.videoTitle || comment.videoId, 'title-link'),
        num(comment.likes),
        num(comment.replies),
        badge,
      ];
    });
    nodes.body.append(
      buildTable(
        [
          { label: 'Comment' },
          { label: 'Target video' },
          { label: 'Likes', numeric: true },
          { label: 'Replies', numeric: true },
          { label: 'Status' },
        ],
        rows,
      ),
    );
  }

  function findChannel(slug) {
    var found = null;
    channels.forEach((channel) => {
      if (channel.slug === slug) found = channel;
    });
    return found;
  }

  function render(data, slug) {
    var channel = findChannel(slug) || { slug: slug, name: slug, platforms: {} };
    var caps = channel.platforms || {};
    hasRendered = true;
    fatalEl.hidden = true;
    updatedEl.textContent =
      'Updated ' +
      dateTimeFormat.format(new Date(data.generatedAt)) +
      (data.cached ? ' · cached' : '');
    var errors = data.errors || {};
    renderComments(data.comments, errors.comments, caps, channel);
    renderYoutube(data.youtube, errors.youtube, caps, channel);
    renderTikTok(data.tiktok, errors.tiktok, caps, channel);
    renderInstagram(data.instagram, errors.instagram, caps, channel);
    renderPromo(data.promo, errors.promo, caps, channel);
  }

  function renderAllVideos(data) {
    var nodes = sectionNodes('all-videos');
    var videos = data.videos || [];
    hasRendered = true;
    fatalEl.hidden = true;
    updatedEl.textContent =
      'Updated ' +
      dateTimeFormat.format(new Date(data.generatedAt)) +
      (data.cached ? ' · cached' : '');
    nodes.meta.textContent = `${num(videos.length)} public videos`;
    clear(nodes.body);
    (data.errors || []).forEach((message) => {
      nodes.body.append(banner(message, 'warning'));
    });
    if (videos.length === 0) {
      nodes.body.append(el('p', 'empty', 'No public videos yet.'));
      return;
    }
    nodes.body.append(
      buildTable(
        [
          { label: '#', numeric: true },
          { label: 'Video' },
          { label: 'Channel' },
          { label: 'Views', numeric: true },
          { label: 'Likes', numeric: true },
          { label: 'Comments', numeric: true },
          { label: 'Published', numeric: true },
        ],
        videos.map((video, index) => [
          index + 1,
          externalLink(
            `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`,
            video.title || video.videoId,
            'title-link',
          ),
          video.channelName,
          el('b', '', num(video.views)),
          num(video.likes),
          num(video.comments),
          formatDate(video.publishedAt),
        ]),
      ),
    );
  }

  function showFatal(message) {
    fatalEl.hidden = false;
    clear(fatalEl);
    fatalEl.append(banner(`Could not load dashboard data: ${message}`, 'error'));
    updatedEl.textContent = 'Update failed';
    if (!hasRendered) {
      ['all-videos', 'comments', 'youtube', 'tiktok', 'instagram', 'promo'].forEach((id) => {
        renderSectionError(sectionNodes(id), message);
      });
    }
  }

  /** The private Analytics numbers: their own page, and on top of every channel page. */
  function loadInsights(refresh) {
    var slug = active;
    var seq = loadSeq;
    var root = document.getElementById('insights');
    if (slug === ALL) return Promise.resolve();
    return fetch(`/api/insights${refresh ? '?refresh=1' : ''}`, { cache: 'no-store' })
      .then((response) =>
        response.json().then((body) => {
          if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`);
          return body;
        }),
      )
      .then((data) => {
        if (seq !== loadSeq || slug !== active) return;
        window.FactoryInsights.render(root, data, slug === INSIGHTS ? null : slug);
        if (slug === INSIGHTS) {
          updatedEl.textContent = `Updated ${dateTimeFormat.format(new Date(data.checkedAt))}`;
        }
      })
      .catch((error) => {
        if (seq !== loadSeq || slug !== active) return;
        clear(root);
        root.append(banner(`Insights: ${errorMessage(error)}`, 'error'));
        if (slug === INSIGHTS) updatedEl.textContent = 'Update failed';
      });
  }

  function load(refresh) {
    if (!active) return;
    var seq = ++loadSeq;
    var slug = active;
    refreshBtn.disabled = true;
    refreshBtn.textContent = 'Loading…';
    var insights = loadInsights(refresh);
    if (slug === INSIGHTS) {
      insights.finally(() => {
        if (seq !== loadSeq) return;
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'Refresh';
      });
      return;
    }
    var url =
      slug === ALL
        ? `/api/videos${refresh ? '?refresh=1' : ''}`
        : `/api/stats?channel=${encodeURIComponent(slug)}${refresh ? '&refresh=1' : ''}`;
    fetch(url, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) {
          return response
            .json()
            .catch(() => null)
            .then((body) => {
              throw new Error(body?.error ? body.error : `HTTP ${response.status}`);
            });
        }
        return response.json();
      })
      .then((data) => {
        if (seq !== loadSeq || slug !== active) return;
        if (slug === ALL) renderAllVideos(data);
        else render(data, slug);
      })
      .catch((error) => {
        if (seq !== loadSeq || slug !== active) return;
        showFatal(error?.message ? error.message : String(error));
      })
      .finally(() => {
        if (seq !== loadSeq || slug !== active) return;
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'Refresh';
      });
  }

  function resetSections() {
    hasRendered = false;
    fatalEl.hidden = true;
    costEl.textContent = '';
    updatedEl.textContent = 'Loading…';
    document.getElementById('promo').hidden = false;
    var insightsRoot = document.getElementById('insights');
    clear(insightsRoot);
    insightsRoot.append(el('p', 'loading', 'Loading insights…'));
    ['all-videos', 'comments', 'youtube', 'tiktok', 'instagram', 'promo'].forEach((id) => {
      var nodes = sectionNodes(id);
      nodes.meta.textContent = '';
      clear(nodes.body);
      nodes.body.append(el('p', 'loading', 'Loading…'));
    });
  }

  function buildTabs() {
    var nav = document.getElementById('channel-tabs');
    clear(nav);
    [
      { slug: INSIGHTS, name: 'Insights' },
      { slug: ALL, name: 'All channels' },
    ]
      .concat(channels)
      .forEach((channel) => {
        var btn = el('button', 'channel-tab', channel.name);
        btn.type = 'button';
        btn.setAttribute('data-slug', channel.slug);
        btn.addEventListener('click', () => {
          if (channel.slug !== active) selectChannel(channel.slug);
        });
        nav.append(btn);
      });
    nav.hidden = false;
  }

  function selectChannel(slug) {
    var channel =
      slug === ALL
        ? { name: 'All channels' }
        : slug === INSIGHTS
          ? { name: 'Insights' }
          : findChannel(slug);
    if (!channel) return;
    active = slug;
    document.getElementById('all-videos').hidden = slug !== ALL;
    document.getElementById('channel-sections').hidden = slug === ALL || slug === INSIGHTS;
    document.getElementById('insights').hidden = slug === ALL;
    var nav = document.getElementById('channel-tabs');
    nav.querySelectorAll('.channel-tab').forEach((btn) => {
      var isActive = btn.getAttribute('data-slug') === slug;
      btn.classList.toggle('is-active', isActive);
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    document.getElementById('channel-title').textContent = `${channel.name} Dashboard`;
    document.title = `${channel.name} Dashboard`;
    history.replaceState(
      null,
      '',
      slug === INSIGHTS
        ? '/'
        : slug === ALL
          ? '?channel=all'
          : `?channel=${encodeURIComponent(slug)}`,
    );
    resetSections();
    load(false);
  }

  refreshBtn.addEventListener('click', () => {
    if (active) load(true);
  });

  fetch('/api/channels', { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((body) => {
      channels = body?.channels || [];
      var discoveryErrors = body?.errors || [];
      if (channels.length === 0) {
        showFatal(
          discoveryErrors.length > 0
            ? `No readable channels: ${discoveryErrors.join('; ')}`
            : 'No channels configured under channels/',
        );
        refreshBtn.disabled = true;
        return;
      }
      if (discoveryErrors.length > 0) {
        console.warn('Channel discovery errors:', discoveryErrors);
      }
      buildTabs();
      var requested = new URLSearchParams(location.search).get('channel');
      var initial = findChannel(requested) ? requested : requested === 'all' ? ALL : INSIGHTS;
      selectChannel(initial);
    })
    .catch((error) => {
      showFatal(`Could not load channels: ${errorMessage(error)}`);
      refreshBtn.disabled = true;
    });
})();
