/* ==========================================================================
   灵笺 Letterwall · app.js
   架构：单一数据源 state → 全量重绘 render → 事件委托
   分层：CONFIG / 状态 / 工具 / 数据层 / 派生 / 渲染 / 布局 / 动作 / 事件 / 初始化

   设计理念（参照 React Bits）：
   · Prop-First   —— 所有可调项集中在顶部 CONFIG
   · Less Is More —— 动效三档 + 移动端自动降级
   · 零依赖、零构建，双击 index.html 即可运行
   ========================================================================== */
(function () {
  'use strict';

  /* ========================================================================
     CONFIG —— 定制入口
     ======================================================================== */
  var CONFIG = {

    // ---- 动效 ----
    motion: 'auto',
    motionMobile: true,
    cardDelay: 0.03,
    cardDelayCap: 0.5,
    typewriterSpeed: 42,

    // ---- 自由散落布局（scatter）----
    scatter: {
      cardWidth: 200,   // 卡片宽度（px）
      gap: 18,          // 列间距
      overlap: 18,      // 随机水平/垂直偏移量（制造散落与轻微重叠）
      maxRot: 3.5,      // 最大随机旋转（度）
      topPad: 8,        // 顶部留白
      bottomPad: 56     // 底部留白
    },

    // ---- 存储 ----
    storage: {
      cards: 'letterwall_cards_v1',
      settings: 'letterwall_settings_v1',
      seeded: 'letterwall_seeded_v1'
    },

    // ---- 主题循环顺序 ----
    themeOrder: ['dark', 'light', 'auto'],

    // ---- 四大分类 ----
    categories: [
      { key: 'literature', name: '文学', icon: '📖' },
      { key: 'design',     name: '设计', icon: '📐' },
      { key: 'art',        name: '艺术', icon: '🎨' },
      { key: 'life',       name: '生活', icon: '🌿' }
    ],

    // ---- 信封色板 ----
    colors: [
      { key: 'ink',    name: '墨灰' },
      { key: 'teal',   name: '墨绿' },
      { key: 'blue',   name: '雾蓝' },
      { key: 'rose',   name: '暗玫瑰' },
      { key: 'violet', name: '靛紫' },
      { key: 'clay',   name: '陶土' }
    ],

    // ---- 排序方式 ----
    sorts: [
      { key: 'newest', label: '最新在前' },
      { key: 'oldest', label: '最旧在前' },
      { key: 'updated', label: '最近更新' },
      { key: 'color', label: '按颜色' }
    ]
  };

  /* ========================================================================
     DOM 引用
     ======================================================================== */
  var grid = document.getElementById('card-grid');
  var searchInput = document.getElementById('search-input');
  var searchClear = document.getElementById('search-clear');
  var scopeButtons = document.getElementById('scope-buttons');
  var catList = document.getElementById('cat-list');
  var tagList = document.getElementById('tag-chips');
  var tagEmpty = document.getElementById('tag-empty');
  var sortSelect = document.getElementById('sort-select');
  var statusCount = document.getElementById('status-count');

  var newBtn = document.getElementById('new-btn');
  var themeBtn = document.getElementById('theme-btn');
  var themeIcon = themeBtn.querySelector('.theme-icon');
  var themeLabel = document.getElementById('theme-label');
  var statsBtn = document.getElementById('stats-btn');
  var randomBtn = document.getElementById('random-btn');
  var exportBtn = document.getElementById('export-btn');
  var importBtn = document.getElementById('import-btn');
  var importFile = document.getElementById('import-file');

  var editorModal = document.getElementById('editor-modal');
  var editorTitle = document.getElementById('editor-title');
  var editorTitleInput = document.getElementById('editor-title-input');
  var editorContentInput = document.getElementById('editor-content-input');
  var editorCats = document.getElementById('editor-cats');
  var editorTagInput = document.getElementById('editor-tag-input');
  var editorTagsEl = document.getElementById('editor-tags');
  var editorSuggestTags = document.getElementById('editor-suggest-tags');
  var editorColors = document.getElementById('editor-colors');
  var editorSave = document.getElementById('editor-save');

  var detailModal = document.getElementById('detail-modal');
  var detailMeta = document.getElementById('detail-meta');
  var detailTitle = document.getElementById('detail-title');
  var detailTags = document.getElementById('detail-tags');
  var detailContent = document.getElementById('detail-content');
  var detailPin = document.getElementById('detail-pin');
  var detailStar = document.getElementById('detail-star');
  var detailEdit = document.getElementById('detail-edit');
  var detailDelete = document.getElementById('detail-delete');

  var confirmModal = document.getElementById('confirm-modal');
  var confirmTitle = document.getElementById('confirm-title');
  var confirmText = document.getElementById('confirm-text');
  var confirmOk = document.getElementById('confirm-ok');

  var statsModal = document.getElementById('stats-modal');
  var statsGrid = document.getElementById('stats-grid');
  var statsTags = document.getElementById('stats-tags');

  var toastEl = document.getElementById('toast');

  /* ========================================================================
     状态（单一数据源）
     ======================================================================== */
  var state = {
    cards: [],
    settings: { theme: 'dark', sort: 'newest' },
    scope: 'all',          // all | pinned | starred | trash
    category: null,        // 选中的分类 key，null = 全部
    query: '',
    tag: null,             // 选中的标签
    editingId: null,
    detailId: null,
    editorTags: [],
    editorColor: 'ink',
    editorCategory: 'life'
  };

  var pendingConfirm = null;
  var reduceMotion = false;

  /* ========================================================================
     工具函数
     ======================================================================== */
  function uid() {
    return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function escRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function rand(min, max) { return min + Math.random() * (max - min); }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  function fmtTime(ts) {
    var diff = Date.now() - ts;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 86400000 * 7) return Math.floor(diff / 86400000) + ' 天前';
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  }

  function highlight(text, query) {
    var safe = esc(text);
    var q = query ? String(query).trim() : '';
    if (!q) return safe;
    var safeQ = esc(q);
    if (!safeQ) return safe;
    var re = new RegExp(escRegex(safeQ), 'gi');
    return safe.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
  }

  function toast(msg, type) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (type === 'error' ? ' error' : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.className = 'toast'; }, 2200);
  }

  function getCategory(key) {
    for (var i = 0; i < CONFIG.categories.length; i++) {
      if (CONFIG.categories[i].key === key) return CONFIG.categories[i];
    }
    return CONFIG.categories[0];
  }

  /* ========================================================================
     数据层
     ======================================================================== */
  function loadCards() {
    try { return JSON.parse(localStorage.getItem(CONFIG.storage.cards)) || []; }
    catch (e) { return []; }
  }

  function saveCards() {
    try { localStorage.setItem(CONFIG.storage.cards, JSON.stringify(state.cards)); }
    catch (e) { toast('保存失败：' + e.message, 'error'); }
  }

  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(CONFIG.storage.settings)) || {}; }
    catch (e) { return {}; }
  }

  function saveSettings() {
    try { localStorage.setItem(CONFIG.storage.settings, JSON.stringify(state.settings)); }
    catch (e) { /* 忽略 */ }
  }

  function normalizeCard(c) {
    c = c || {};
    var hasColor = CONFIG.colors.some(function (x) { return x.key === c.color; });
    var hasCat = CONFIG.categories.some(function (x) { return x.key === c.category; });
    return {
      id: c.id || uid(),
      title: String(c.title || '未命名灵感'),
      content: String(c.content || ''),
      tags: Array.isArray(c.tags) ? c.tags : [],
      color: hasColor ? c.color : 'ink',
      category: hasCat ? c.category : 'life',
      pinned: !!c.pinned,
      starred: !!c.starred,
      deleted: !!c.deleted,
      createdAt: c.createdAt || Date.now(),
      updatedAt: c.updatedAt || Date.now()
    };
  }

  /* ========================================================================
     展示模板种子数据（首次启动且无数据时预置一次）
     ======================================================================== */
  function seedCards() {
    var now = Date.now();
    var DAY = 86400000;
    var H = 3600000;
    function ago(d, h) { return now - d * DAY - (h || 0) * H; }
    return [
      {
        title: '光应该先于墙存在',
        content: '安藤说，建筑的一半靠光。想做一个清水混凝土的小礼拜堂，唯一的"窗"是屋顶那条十字细缝，让光自己来雕刻空间。弥撒时，落下的光柱就是布道者。',
        tags: ['建筑', '光影', '清水混凝土'], color: 'ink', category: 'design',
        pinned: true, starred: false, createdAt: ago(1), updatedAt: ago(0, 2)
      },
      {
        title: '读完《百年孤独》的那个雨夜',
        content: '马尔克斯开头那句"多年以后，面对行刑队"像一道咒语。想写一个家族三代人的故事——时间在这里不是直线，而是回环。魔幻不在天上，在祖母熬粥的厨房里。',
        tags: ['文学', '小说', '魔幻现实'], color: 'rose', category: 'literature',
        pinned: false, starred: true, createdAt: ago(2), updatedAt: ago(2)
      },
      {
        title: '把庭院"借"进客厅',
        content: '枯山水的留白，是给风留的路。想设计一间会呼吸的茶室：推拉门全开时，内外边界消失，只剩榻榻米上一道光。借景，借的其实是时间。',
        tags: ['庭院', '茶室', '借景'], color: 'teal', category: 'design',
        pinned: false, starred: false, createdAt: ago(4), updatedAt: ago(4)
      },
      {
        title: '一首关于候鸟的诗',
        content: '候鸟在黄昏越过电线，像五线谱上被风吹散的音符。想用"迁徙"写乡愁——不是离开一个地方，而是永远在离开的路上。结尾落在"北方的雪，是南方的信"。',
        tags: ['诗歌', '意象', '乡愁'], color: 'violet', category: 'literature',
        pinned: false, starred: false, createdAt: ago(5), updatedAt: ago(5)
      },
      {
        title: '材质的声音',
        content: '木头会呼吸，钢会冷，混凝土会沉默。想做一个只用三种材质的小屋：杉木墙、清水混凝土地面、一面耐候钢，让它们在雨天各自发出不同的声音。',
        tags: ['材质', '住宅', '极简'], color: 'clay', category: 'art',
        pinned: false, starred: false, createdAt: ago(7), updatedAt: ago(7)
      },
      {
        title: '地铁里的陌生人速写',
        content: '第七次遇见那个总在末班车读《庄子》的老人。想写一组"地铁人物志"——每个人都是没被翻开的书。第一个速写：用粉笔在裤缝写诗的售票员。',
        tags: ['散文', '写作', '人物'], color: 'ink', category: 'literature',
        pinned: false, starred: false, createdAt: ago(9), updatedAt: ago(9)
      },
      {
        title: '为流浪者设计的城市家具',
        content: '一张长椅：扶手是书架，靠背是充电口，脚边藏着雨棚。公共空间不该只是好看，要能"收留"一些人。草图已画三版，还差"尊严"这一版。',
        tags: ['公共空间', '城市', '人文'], color: 'blue', category: 'design',
        pinned: false, starred: true, createdAt: ago(13), updatedAt: ago(13)
      },
      {
        title: '给祖母的一封信（未寄出）',
        content: '她总说"日子是熬出来的"。想写她年轻时的缝纫机、阁楼上的旧樟木箱，和那件补了又补的蓝布衫。写亲情最难，怕写薄了，又怕写重了。',
        tags: ['亲情', '书信', '散文'], color: 'clay', category: 'life',
        pinned: false, starred: false, createdAt: ago(16), updatedAt: ago(16)
      },
      {
        title: '一本还没动笔的悬疑小说',
        content: '暴雨封岛的客栈，七个人，一个凶手，但所有人都"死"过一次。反转埋在第一页的菜单里。书名暂定《第七夜》，或者《雾来》。',
        tags: ['小说', '悬疑', '构思'], color: 'teal', category: 'literature',
        pinned: false, starred: false, createdAt: ago(20), updatedAt: ago(20)
      },
      {
        title: '玻璃盒子与山的对话',
        content: '山脚下那个悬挑的玻璃盒子，晴天时山是它的画，雾天时它消失在山里。想解决的不是立面，而是"透明之后，人该看见什么"。玻璃只是沉默的取景框。',
        tags: ['玻璃幕墙', '极简', '山居'], color: 'violet', category: 'design',
        pinned: false, starred: false, createdAt: ago(24), updatedAt: ago(24)
      }
    ];
  }

  /* ========================================================================
     派生数据
     ======================================================================== */
  function sortCards(list) {
    var s = state.settings.sort;
    if (s === 'oldest') return list.sort(function (a, b) { return a.createdAt - b.createdAt; });
    if (s === 'updated') return list.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    if (s === 'color') return list.sort(function (a, b) { return a.color.localeCompare(b.color); });
    return list.sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function getVisibleCards() {
    var list;
    if (state.scope === 'trash') {
      list = state.cards.filter(function (c) { return c.deleted; });
    } else {
      list = state.cards.filter(function (c) {
        if (c.deleted) return false;
        if (state.scope === 'pinned' && !c.pinned) return false;
        if (state.scope === 'starred' && !c.starred) return false;
        return true;
      });
    }

    if (state.category) {
      list = list.filter(function (c) { return c.category === state.category; });
    }

    if (state.tag) {
      list = list.filter(function (c) { return (c.tags || []).indexOf(state.tag) !== -1; });
    }

    var q = state.query.trim().toLowerCase();
    if (q) {
      list = list.filter(function (c) {
        var hay = ((c.title || '') + ' ' + (c.content || '') + ' ' + (c.tags || []).join(' ')).toLowerCase();
        return hay.indexOf(q) !== -1;
      });
    }

    if (state.scope !== 'trash') {
      var pinned = list.filter(function (c) { return c.pinned; });
      var rest = list.filter(function (c) { return !c.pinned; });
      sortCards(pinned);
      sortCards(rest);
      return pinned.concat(rest);
    }
    sortCards(list);
    return list;
  }

  function getAllTags() {
    var map = {};
    state.cards.forEach(function (c) {
      if (c.deleted) return;
      (c.tags || []).forEach(function (t) { map[t] = (map[t] || 0) + 1; });
    });
    return Object.keys(map).map(function (tag) { return { tag: tag, n: map[tag] }; })
      .sort(function (a, b) { return b.n - a.n; });
  }

  /* ========================================================================
     渲染层
     ======================================================================== */
  function render() {
    applyTheme();
    renderScopeButtons();
    renderCatList();
    renderTagList();
    renderSort();
    renderWall();
    renderStatus();
  }

  function renderScopeButtons() {
    var btns = scopeButtons.querySelectorAll('.scope-btn');
    btns.forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.scope === state.scope);
      b.setAttribute('aria-selected', b.dataset.scope === state.scope ? 'true' : 'false');
    });
  }

  function renderCatList() {
    var active = state.cards.filter(function (c) { return !c.deleted; });
    var html = '<button class="cat-item' + (!state.category ? ' is-active' : '') + '" data-cat="">' +
      '<span class="cat-icon">🗂</span><span>全部</span><span class="cat-count">' + active.length + '</span></button>';

    CONFIG.categories.forEach(function (cat) {
      var n = active.filter(function (c) { return c.category === cat.key; }).length;
      var on = state.category === cat.key ? ' is-active' : '';
      html += '<button class="cat-item' + on + '" data-cat="' + cat.key + '">' +
        '<span class="cat-icon">' + cat.icon + '</span><span>' + cat.name + '</span>' +
        '<span class="cat-count">' + n + '</span></button>';
    });
    catList.innerHTML = html;
  }

  function renderTagList() {
    var tags = getAllTags();
    tagList.innerHTML = tags.map(function (t) {
      var on = state.tag === t.tag ? ' is-active' : '';
      return '<button class="tag-item' + on + '" data-tag="' + esc(t.tag) + '">' +
        '<span class="tag-dot"></span><span class="tag-name">' + esc(t.tag) + '</span>' +
        '<span class="tag-count">' + t.n + '</span></button>';
    }).join('');
    tagEmpty.hidden = tags.length > 0;
  }

  function renderSort() {
    sortSelect.innerHTML = CONFIG.sorts.map(function (s) {
      return '<option value="' + s.key + '"' + (state.settings.sort === s.key ? ' selected' : '') + '>' + s.label + '</option>';
    }).join('');
  }

  function renderWall() {
    var list = getVisibleCards();
    if (list.length === 0) {
      grid.classList.add('is-empty');
      grid.style.height = '';
      grid.innerHTML = renderEmpty();
      return;
    }
    grid.classList.remove('is-empty');
    grid.innerHTML = list.map(function (c, i) {
      return state.scope === 'trash' ? trashCardHTML(c, i) : cardHTML(c, i);
    }).join('');
    layoutScatter();
  }

  function staggerDelay(i) {
    return reduceMotion ? 0 : Math.min(i * CONFIG.cardDelay, CONFIG.cardDelayCap);
  }

  function cardHTML(c, i) {
    var delay = staggerDelay(i);
    var cat = getCategory(c.category);
    var tags = (c.tags || []).map(function (t) {
      return '<span class="seal" data-action="filter-tag" data-tag="' + esc(t) + '">' +
        highlight(t, state.query) + '</span>';
    }).join('');
    var content = c.content ? '<p class="card-content">' + highlight(c.content, state.query) + '</p>' : '';
    var badges = '';
    if (c.pinned) badges += '<span class="card-badge">📌 置顶</span>';
    if (c.starred) badges += '<span class="card-badge">★ 收藏</span>';

    return '' +
      '<article class="card" data-id="' + c.id + '" style="--card-color: var(--card-' + c.color + '); animation-delay: ' + delay + 's">' +
        '<div class="card-top">' +
          '<div class="card-meta">' +
            '<span class="card-cat" title="' + cat.name + '">' + cat.icon + '</span>' +
            '<span class="card-color-dot" style="color: var(--card-' + c.color + ')"></span>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button class="icon-btn' + (c.pinned ? ' is-on' : '') + '" data-action="pin" title="置顶" aria-label="置顶">📌</button>' +
            '<button class="icon-btn' + (c.starred ? ' is-on' : '') + '" data-action="star" title="收藏" aria-label="收藏">' + (c.starred ? '★' : '☆') + '</button>' +
            '<button class="icon-btn" data-action="edit" title="编辑" aria-label="编辑">✎</button>' +
            '<button class="icon-btn" data-action="delete" title="删除" aria-label="删除">🗑</button>' +
          '</div>' +
        '</div>' +
        '<h2 class="card-title">' + highlight(c.title, state.query) + '</h2>' +
        content +
        (tags ? '<div class="card-tags">' + tags + '</div>' : '') +
        '<div class="card-foot">' +
          '<span>' + fmtTime(c.updatedAt) + '</span>' +
          '<span class="card-badges">' + badges + '</span>' +
        '</div>' +
      '</article>';
  }

  function trashCardHTML(c, i) {
    var delay = staggerDelay(i);
    var cat = getCategory(c.category);
    return '' +
      '<article class="card" data-id="' + c.id + '" style="--card-color: var(--card-' + c.color + '); animation-delay: ' + delay + 's">' +
        '<div class="card-top">' +
          '<div class="card-meta">' +
            '<span class="card-cat">' + cat.icon + '</span>' +
            '<span class="card-color-dot" style="color: var(--card-' + c.color + ')"></span>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button class="icon-btn" data-action="restore" title="恢复" aria-label="恢复">↩</button>' +
            '<button class="icon-btn" data-action="purge" title="彻底删除" aria-label="彻底删除">🗑</button>' +
          '</div>' +
        '</div>' +
        '<h2 class="card-title">' + esc(c.title) + '</h2>' +
        (c.content ? '<p class="card-content">' + esc(c.content) + '</p>' : '') +
        '<div class="card-foot"><span>删除于 ' + fmtTime(c.updatedAt) + '</span></div>' +
      '</article>';
  }

  function renderEmpty() {
    if (state.scope === 'trash') {
      return '<div class="empty-state"><div class="empty-seal">🗑</div>' +
        '<p class="empty-title">回收站是空的</p>' +
        '<p class="empty-desc">删除的灵感会在这里暂存，可恢复或彻底清除。</p></div>';
    }
    if (state.query.trim() || state.tag || state.category) {
      return '<div class="empty-state"><div class="empty-seal">🔍</div>' +
        '<p class="empty-title">没有找到这封信</p>' +
        '<p class="empty-desc">换个关键词或分类，或清空筛选再看看。</p>' +
        '<button class="btn btn-ghost" data-action="clear-filters">清空筛选</button></div>';
    }
    return '<div class="empty-state">' +
      '<div class="empty-seal">🕊</div>' +
      '<p class="empty-title">这里还空空如也</p>' +
      '<p class="empty-desc">把灵感写成一封信，贴在墙上，随时拆封回看。</p>' +
      '<div class="guide-card" data-action="new">' +
        '<div class="empty-seal">✒</div>' +
        '<p class="empty-title">写第一封信</p>' +
        '<p class="empty-desc">点击这里，或按键盘 N 键开始记录。</p>' +
      '</div></div>';
  }

  function renderStatus() {
    var active = state.cards.filter(function (c) { return !c.deleted; });
    var trashN = state.cards.length - active.length;
    var txt = '共 ' + active.length + ' 封灵感';
    if (trashN) txt += ' · 回收站 ' + trashN;
    statusCount.textContent = txt;
  }

  /* ----------------------------------------------------------------------
     自由散落布局：卡片绝对定位，按列 + 随机偏移 + 随机旋转
     ---------------------------------------------------------------------- */
  function layoutScatter() {
    var cardEls = grid.querySelectorAll('.card');
    if (!cardEls.length) return;
    var gridW = grid.clientWidth;
    if (!gridW) return;

    var cfg = CONFIG.scatter;
    var cardW = cfg.cardWidth;
    var gap = cfg.gap;
    var narrow = gridW < 640;
    var overlap = narrow ? cfg.overlap * 0.4 : cfg.overlap;
    var maxRot = narrow ? cfg.maxRot * 0.5 : cfg.maxRot;
    if (gridW < cardW + 32) cardW = gridW;

    var cols = Math.max(1, Math.floor((gridW + gap) / (cardW + gap)));
    var colHeights = new Array(cols);
    for (var i = 0; i < cols; i++) colHeights[i] = cfg.topPad;
    var maxBottom = 0;

    cardEls.forEach(function (el) {
      el.style.width = cardW + 'px';
      var h = el.offsetHeight;
      var col = colHeights.indexOf(Math.min.apply(null, colHeights));
      var x = col * (cardW + gap) + rand(-overlap, overlap);
      var y = colHeights[col] + rand(-overlap * 0.4, overlap * 0.4);
      var rot = rand(-maxRot, maxRot);

      el.style.setProperty('--rot', rot.toFixed(1) + 'deg');
      el.style.left = Math.round(x) + 'px';
      el.style.top = Math.round(y) + 'px';

      colHeights[col] = y + h + gap;
      if (y + h > maxBottom) maxBottom = y + h;
    });

    grid.style.height = Math.round(maxBottom + cfg.bottomPad) + 'px';
  }

  /* ----------------------------------------------------------------------
     编辑器内部渲染
     ---------------------------------------------------------------------- */
  function renderEditorTags() {
    editorTagsEl.innerHTML = state.editorTags.map(function (t, i) {
      return '<span class="tag-edit-chip">' + esc(t) +
        '<button data-action="remove-editor-tag" data-index="' + i + '" aria-label="移除标签">×</button></span>';
    }).join('');
  }

  function renderCatPicker() {
    editorCats.innerHTML = CONFIG.categories.map(function (c) {
      var on = state.editorCategory === c.key ? ' is-active' : '';
      return '<button class="cat-opt' + on + '" data-cat="' + c.key + '" role="radio" aria-checked="' + (state.editorCategory === c.key) + '">' +
        c.icon + ' ' + c.name + '</button>';
    }).join('');
  }

  function renderSuggestTags() {
    var all = getAllTags().map(function (t) { return t.tag; });
    editorSuggestTags.innerHTML = all.map(function (t) {
      var added = state.editorTags.indexOf(t) !== -1;
      return '<button class="tag-suggest-btn' + (added ? ' is-added' : '') + '" data-tag="' + esc(t) + '">' +
        esc(t) + '</button>';
    }).join('');
  }

  function renderSwatches() {
    editorColors.innerHTML = CONFIG.colors.map(function (c) {
      var active = state.editorColor === c.key ? ' is-active' : '';
      return '<button class="swatch' + active + '" data-color="' + c.key +
        '" style="--swatch-color: var(--card-' + c.key + ')" title="' + c.name +
        '" aria-label="' + c.name + '" role="radio" aria-checked="' + (state.editorColor === c.key) + '"></button>';
    }).join('');
  }

  /* ========================================================================
     动作
     ======================================================================== */
  function openEditor(id) {
    state.editingId = id;
    if (id) {
      var c = state.cards.find(function (x) { return x.id === id; });
      if (!c) return;
      editorTitleInput.value = c.title;
      editorContentInput.value = c.content;
      state.editorTags = (c.tags || []).slice();
      state.editorColor = c.color;
      state.editorCategory = c.category || 'life';
      editorTitle.textContent = '修改这封信';
    } else {
      editorTitleInput.value = '';
      editorContentInput.value = '';
      state.editorTags = [];
      state.editorColor = 'ink';
      state.editorCategory = 'life';
      editorTitle.textContent = '写一封灵感信笺';
    }
    renderEditorTags();
    renderCatPicker();
    renderSuggestTags();
    renderSwatches();
    editorModal.hidden = false;
    editorTitleInput.focus();
  }

  function saveEditor() {
    var title = editorTitleInput.value.trim();
    if (!title) { toast('请先写下一句话标题', 'error'); editorTitleInput.focus(); return; }
    var content = editorContentInput.value.trim();
    var now = Date.now();

    if (state.editingId) {
      var c = state.cards.find(function (x) { return x.id === state.editingId; });
      if (c) {
        c.title = title;
        c.content = content;
        c.tags = state.editorTags.slice();
        c.color = state.editorColor;
        c.category = state.editorCategory;
        c.updatedAt = now;
      }
    } else {
      state.cards.unshift({
        id: uid(), title: title, content: content,
        tags: state.editorTags.slice(), color: state.editorColor,
        category: state.editorCategory,
        pinned: false, starred: false, deleted: false,
        createdAt: now, updatedAt: now
      });
    }
    saveCards();
    editorModal.hidden = true;
    render();
    toast(state.editingId ? '已更新这封信' : '新灵感已上墙');
  }

  function openDetail(id) {
    var c = state.cards.find(function (x) { return x.id === id; });
    if (!c) return;
    state.detailId = id;
    var cat = getCategory(c.category);
    detailMeta.textContent = '写于 ' + fmtDate(c.createdAt) + ' · ' + cat.icon + ' ' + cat.name;
    detailTags.innerHTML = (c.tags || []).map(function (t) {
      return '<span class="seal">' + esc(t) + '</span>';
    }).join('');
    detailContent.textContent = c.content || '（这封信没有正文）';
    typewriter(detailTitle, c.title);
    refreshDetailButtons();
    detailModal.hidden = false;
  }

  function typewriter(el, text) {
    clearInterval(el._tw);
    if (reduceMotion) { el.textContent = text; return; }
    el.textContent = '';
    var i = 0;
    el._tw = setInterval(function () {
      el.textContent += text.charAt(i) || '';
      i++;
      if (i >= text.length) clearInterval(el._tw);
    }, CONFIG.typewriterSpeed);
  }

  function refreshDetailButtons() {
    var c = state.cards.find(function (x) { return x.id === state.detailId; });
    if (!c) return;
    detailPin.innerHTML = c.pinned ? '📌 已置顶' : '📌 置顶';
    detailPin.classList.toggle('is-on', c.pinned);
    detailStar.innerHTML = c.starred ? '★ 已收藏' : '☆ 收藏';
    detailStar.classList.toggle('is-on', c.starred);
  }

  function toggleDetailFlag(flag) {
    var c = state.cards.find(function (x) { return x.id === state.detailId; });
    if (!c) return;
    c[flag] = !c[flag];
    saveCards();
    render();
    refreshDetailButtons();
  }

  function requestDelete(id) {
    var c = state.cards.find(function (x) { return x.id === id; });
    if (!c) return;
    confirmTitle.textContent = '确认删除这封信？';
    confirmText.textContent = '「' + c.title + '」将移入回收站，可随时恢复。';
    pendingConfirm = { type: 'delete', id: id };
    confirmModal.hidden = false;
  }

  function requestPurge(id) {
    var c = state.cards.find(function (x) { return x.id === id; });
    if (!c) return;
    confirmTitle.textContent = '彻底删除？';
    confirmText.textContent = '「' + c.title + '」将被永久删除，无法恢复。';
    pendingConfirm = { type: 'purge', id: id };
    confirmModal.hidden = false;
  }

  function handleCardAction(action, id, el) {
    var c = state.cards.find(function (x) { return x.id === id; });
    if (!c) return;
    switch (action) {
      case 'pin': c.pinned = !c.pinned; saveCards(); render(); break;
      case 'star': c.starred = !c.starred; saveCards(); render(); break;
      case 'edit': openEditor(id); break;
      case 'delete': requestDelete(id); break;
      case 'restore': c.deleted = false; c.updatedAt = Date.now(); saveCards(); render(); toast('已恢复这封信'); break;
      case 'purge': requestPurge(id); break;
      case 'filter-tag': setTagFilter(el.dataset.tag); break;
    }
  }

  function setCategoryFilter(key) {
    state.category = key || null;
    render();
  }

  function setTagFilter(tag) {
    state.tag = state.tag === tag ? null : tag;
    render();
  }

  function clearFilters() {
    state.query = '';
    state.tag = null;
    state.category = null;
    searchInput.value = '';
    searchClear.hidden = true;
    render();
  }

  function randomCard() {
    var list = state.cards.filter(function (c) { return !c.deleted; });
    if (!list.length) { toast('还没有灵感，先写一封吧'); return; }
    var c = list[Math.floor(Math.random() * list.length)];
    openDetail(c.id);
  }

  function openStats() {
    var active = state.cards.filter(function (c) { return !c.deleted; });
    var stats = [
      { label: '灵感总数', num: active.length },
      { label: '收藏', num: active.filter(function (c) { return c.starred; }).length },
      { label: '置顶', num: active.filter(function (c) { return c.pinned; }).length },
      { label: '标签数', num: getAllTags().length }
    ];
    statsGrid.innerHTML = stats.map(function (s) {
      return '<div class="stat-item"><div class="stat-num">' + s.num + '</div>' +
        '<div class="stat-label">' + s.label + '</div></div>';
    }).join('');

    var tags = getAllTags();
    statsTags.innerHTML = tags.length
      ? tags.map(function (t) {
          return '<span class="tag-suggest-btn is-added">' + esc(t.tag) + '<span class="count"> ' + t.n + '</span></span>';
        }).join('')
      : '<span style="color:var(--text-faint)">暂无标签</span>';
    statsModal.hidden = false;
  }

  function doExport() {
    var active = state.cards.filter(function (c) { return !c.deleted; });
    var blob = new Blob([JSON.stringify(active, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'letterwall-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('已导出 ' + active.length + ' 封灵感');
  }

  function doImport(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var arr = Array.isArray(data) ? data : (data.cards || []);
        if (!Array.isArray(arr)) throw new Error('结构不符');
        var existing = {};
        state.cards.forEach(function (c) { existing[c.id] = true; });
        var added = 0;
        arr.forEach(function (c) {
          if (!c || !c.id || existing[c.id]) return;
          state.cards.unshift(normalizeCard(c));
          existing[c.id] = true;
          added++;
        });
        saveCards();
        render();
        toast(added ? '成功导入 ' + added + ' 封灵感' : '没有新数据可导入');
      } catch (e) {
        toast('导入失败：JSON 格式有误', 'error');
      }
    };
    reader.readAsText(file);
  }

  /* ========================================================================
     主题与动效
     ======================================================================== */
  function applyTheme() {
    var t = state.settings.theme;
    var actual = t === 'auto'
      ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
      : t;
    document.documentElement.setAttribute('data-theme', actual);
    if (t === 'dark') { themeIcon.textContent = '🌙'; themeLabel.textContent = '暗色'; }
    else if (t === 'light') { themeIcon.textContent = '☀️'; themeLabel.textContent = '亮色'; }
    else { themeIcon.textContent = '◐'; themeLabel.textContent = '自动'; }
  }

  function applyMotion() {
    var reduced = false;
    if (CONFIG.motion === 'reduced') {
      reduced = true;
    } else if (CONFIG.motion === 'full') {
      reduced = false;
    } else {
      var sysReduced = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var isMobile = window.matchMedia &&
        window.matchMedia('(max-width: 640px)').matches;
      reduced = sysReduced || (CONFIG.motionMobile && isMobile);
    }
    reduceMotion = reduced;
    document.documentElement.classList.toggle('reduce-motion', reduced);
  }

  function closeTopModal() {
    var modals = [editorModal, detailModal, confirmModal, statsModal];
    for (var i = 0; i < modals.length; i++) {
      if (!modals[i].hidden) { modals[i].hidden = true; return; }
    }
  }

  /* ========================================================================
     事件绑定
     ======================================================================== */
  function bindEvents() {
    newBtn.addEventListener('click', function () { openEditor(null); });
    themeBtn.addEventListener('click', function () {
      var i = CONFIG.themeOrder.indexOf(state.settings.theme);
      state.settings.theme = CONFIG.themeOrder[(i + 1) % CONFIG.themeOrder.length];
      saveSettings();
      applyTheme();
    });
    statsBtn.addEventListener('click', openStats);
    randomBtn.addEventListener('click', randomCard);
    exportBtn.addEventListener('click', doExport);
    importBtn.addEventListener('click', function () { importFile.click(); });
    importFile.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) doImport(e.target.files[0]);
      e.target.value = '';
    });

    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      searchClear.hidden = !state.query;
      renderWall();
    });
    searchClear.addEventListener('click', function () {
      searchInput.value = '';
      state.query = '';
      searchClear.hidden = true;
      renderWall();
      searchInput.focus();
    });

    scopeButtons.addEventListener('click', function (e) {
      var btn = e.target.closest('.scope-btn');
      if (btn) { state.scope = btn.dataset.scope; render(); }
    });

    // 侧边栏分类
    catList.addEventListener('click', function (e) {
      var item = e.target.closest('.cat-item');
      if (item) setCategoryFilter(item.dataset.cat);
    });

    // 侧边栏标签
    tagList.addEventListener('click', function (e) {
      var item = e.target.closest('.tag-item');
      if (item) setTagFilter(item.dataset.tag);
    });

    sortSelect.addEventListener('change', function () {
      state.settings.sort = sortSelect.value;
      saveSettings();
      renderWall();
    });

    grid.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      var actionEl = e.target.closest('[data-action]');

      if (card) {
        var id = card.dataset.id;
        if (actionEl) {
          handleCardAction(actionEl.dataset.action, id, actionEl);
        } else if (state.scope !== 'trash') {
          openDetail(id);
        }
      } else if (actionEl) {
        var a = actionEl.dataset.action;
        if (a === 'new') openEditor(null);
        if (a === 'clear-filters') clearFilters();
      }
    });

    // 编辑器
    editorSave.addEventListener('click', saveEditor);
    editorTagInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        var v = editorTagInput.value.trim().replace(/,$/, '');
        if (v && state.editorTags.indexOf(v) === -1) {
          state.editorTags.push(v);
          renderEditorTags();
          renderSuggestTags();
        }
        editorTagInput.value = '';
      }
    });
    editorTagsEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action="remove-editor-tag"]');
      if (b) {
        state.editorTags.splice(parseInt(b.dataset.index, 10), 1);
        renderEditorTags();
        renderSuggestTags();
      }
    });
    // 分类选择
    editorCats.addEventListener('click', function (e) {
      var o = e.target.closest('.cat-opt');
      if (o) { state.editorCategory = o.dataset.cat; renderCatPicker(); }
    });
    // 已有标签快捷选择（点击切换添加/移除）
    editorSuggestTags.addEventListener('click', function (e) {
      var b = e.target.closest('.tag-suggest-btn');
      if (!b) return;
      var tag = b.dataset.tag;
      var idx = state.editorTags.indexOf(tag);
      if (idx === -1) state.editorTags.push(tag);
      else state.editorTags.splice(idx, 1);
      renderEditorTags();
      renderSuggestTags();
    });
    editorColors.addEventListener('click', function (e) {
      var s = e.target.closest('.swatch');
      if (s) { state.editorColor = s.dataset.color; renderSwatches(); }
    });

    detailPin.addEventListener('click', function () { toggleDetailFlag('pinned'); });
    detailStar.addEventListener('click', function () { toggleDetailFlag('starred'); });
    detailEdit.addEventListener('click', function () {
      detailModal.hidden = true;
      openEditor(state.detailId);
    });
    detailDelete.addEventListener('click', function () {
      detailModal.hidden = true;
      requestDelete(state.detailId);
    });

    confirmOk.addEventListener('click', function () {
      if (!pendingConfirm) return;
      if (pendingConfirm.type === 'delete') {
        var c = state.cards.find(function (x) { return x.id === pendingConfirm.id; });
        if (c) { c.deleted = true; c.updatedAt = Date.now(); saveCards(); render(); toast('已移入回收站'); }
      } else if (pendingConfirm.type === 'purge') {
        state.cards = state.cards.filter(function (x) { return x.id !== pendingConfirm.id; });
        saveCards(); render(); toast('已彻底删除');
      }
      pendingConfirm = null;
      confirmModal.hidden = true;
    });

    document.addEventListener('click', function (e) {
      var closer = e.target.closest('[data-close]');
      if (closer) {
        var modal = closer.closest('.modal');
        if (modal) modal.hidden = true;
      }
    });

    document.addEventListener('keydown', function (e) {
      var typing = e.target.matches('input, textarea, select');
      if (e.key === 'Escape') { closeTopModal(); return; }
      if (typing) return;
      if (e.key === '/') { e.preventDefault(); searchInput.focus(); }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openEditor(null); }
      else if (e.key === '?') { toast('快捷键：/ 搜索 · N 写信 · Esc 关闭'); }
    });

    // 窗口尺寸变化：重新散落布局
    window.addEventListener('resize', debounce(function () { layoutScatter(); }, 150));

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () {
        if (state.settings.theme === 'auto') applyTheme();
      });
    }
  }

  /* ========================================================================
     初始化
     ======================================================================== */
  function init() {
    var cards = loadCards();
    var seeded = null;
    try { seeded = localStorage.getItem(CONFIG.storage.seeded); } catch (e) {}
    if (!cards.length && !seeded) {
      cards = seedCards();
      state.cards = cards.map(normalizeCard);
      saveCards();
      try { localStorage.setItem(CONFIG.storage.seeded, '1'); } catch (e) {}
    } else {
      state.cards = cards.map(normalizeCard);
    }
    state.settings = Object.assign({ theme: 'dark', sort: 'newest' }, loadSettings());

    applyMotion();
    if (window.matchMedia) {
      window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applyMotion);
      window.matchMedia('(max-width: 640px)').addEventListener('change', applyMotion);
    }

    renderSwatches();
    renderCatPicker();
    renderSort();
    bindEvents();
    render();
  }

  init();
})();
