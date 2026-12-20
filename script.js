/* ==========================================================================
   Open Square Convert 0.1: script.js
   Vanilla JavaScript. No frameworks, no external libraries.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Unit definitions
     Ordinary categories store a `factor`: how many base units one unit holds.
     Base units: metre, kilogram, second, ampere, mole, candela.
     Temperature uses its own conversion functions (via kelvin).
     ------------------------------------------------------------------------ */

  const makeUnits = (rows) =>
    rows.map(([id, symbol, name, factor]) => ({ id, symbol, name, factor }));

  const CATEGORIES = [
    {
      id: 'length',
      name: 'Length',
      baseUnit: 'metre (m)',
      allowNegative: true,
      defaults: ['m', 'cm'],
      units: makeUnits([
        ['km', 'km', 'Kilometre', 1e3],
        ['hm', 'hm', 'Hectometre', 1e2],
        ['dam', 'dam', 'Decametre', 1e1],
        ['m', 'm', 'Metre', 1],
        ['dm', 'dm', 'Decimetre', 1e-1],
        ['cm', 'cm', 'Centimetre', 1e-2],
        ['mm', 'mm', 'Millimetre', 1e-3],
        ['um', '\u00b5m', 'Micrometre', 1e-6],
        ['nm', 'nm', 'Nanometre', 1e-9]
      ])
    },
    {
      id: 'mass',
      name: 'Mass',
      baseUnit: 'kilogram (kg)',
      allowNegative: false,
      defaults: ['kg', 'g'],
      units: makeUnits([
        ['t', 't', 'Tonne', 1e3],
        ['kg', 'kg', 'Kilogram', 1],
        ['hg', 'hg', 'Hectogram', 1e-1],
        ['dag', 'dag', 'Decagram', 1e-2],
        ['g', 'g', 'Gram', 1e-3],
        ['dg', 'dg', 'Decigram', 1e-4],
        ['cg', 'cg', 'Centigram', 1e-5],
        ['mg', 'mg', 'Milligram', 1e-6],
        ['ug', '\u00b5g', 'Microgram', 1e-9]
      ])
    },
    {
      id: 'time',
      name: 'Time',
      baseUnit: 'second (s)',
      allowNegative: true,
      defaults: ['h', 'min'],
      units: makeUnits([
        ['d', 'd', 'Day', 86400],
        ['h', 'h', 'Hour', 3600],
        ['min', 'min', 'Minute', 60],
        ['s', 's', 'Second', 1],
        ['ms', 'ms', 'Millisecond', 1e-3],
        ['us', '\u00b5s', 'Microsecond', 1e-6],
        ['ns', 'ns', 'Nanosecond', 1e-9]
      ])
    },
    {
      id: 'current',
      name: 'Electric Current',
      baseUnit: 'ampere (A)',
      allowNegative: true,
      defaults: ['A', 'mA'],
      units: makeUnits([
        ['kA', 'kA', 'Kiloampere', 1e3],
        ['A', 'A', 'Ampere', 1],
        ['mA', 'mA', 'Milliampere', 1e-3],
        ['uA', '\u00b5A', 'Microampere', 1e-6],
        ['nA', 'nA', 'Nanoampere', 1e-9]
      ])
    },
    {
      id: 'temperature',
      name: 'Thermodynamic Temperature',
      baseUnit: 'kelvin (K)',
      kind: 'temperature',
      allowNegative: true,
      defaults: ['C', 'F'],
      units: [
        {
          id: 'K',
          symbol: 'K',
          name: 'Kelvin',
          absoluteZero: '0 K',
          toKelvin: (v) => v,
          fromKelvin: (k) => k
        },
        {
          id: 'C',
          symbol: '\u00b0C',
          name: 'Degree Celsius',
          absoluteZero: '\u2212273.15 \u00b0C',
          toKelvin: (c) => c + 273.15,
          fromKelvin: (k) => k - 273.15
        },
        {
          id: 'F',
          symbol: '\u00b0F',
          name: 'Degree Fahrenheit',
          absoluteZero: '\u2212459.67 \u00b0F',
          toKelvin: (f) => ((f - 32) * 5) / 9 + 273.15,
          fromKelvin: (k) => ((k - 273.15) * 9) / 5 + 32
        }
      ]
    },
    {
      id: 'amount',
      name: 'Amount of Substance',
      baseUnit: 'mole (mol)',
      allowNegative: false,
      defaults: ['mol', 'mmol'],
      units: makeUnits([
        ['kmol', 'kmol', 'Kilomole', 1e3],
        ['mol', 'mol', 'Mole', 1],
        ['mmol', 'mmol', 'Millimole', 1e-3],
        ['umol', '\u00b5mol', 'Micromole', 1e-6],
        ['nmol', 'nmol', 'Nanomole', 1e-9]
      ])
    },
    {
      id: 'luminous',
      name: 'Luminous Intensity',
      baseUnit: 'candela (cd)',
      allowNegative: false,
      defaults: ['cd', 'mcd'],
      units: makeUnits([
        ['kcd', 'kcd', 'Kilocandela', 1e3],
        ['cd', 'cd', 'Candela', 1],
        ['mcd', 'mcd', 'Millicandela', 1e-3],
        ['ucd', '\u00b5cd', 'Microcandela', 1e-6]
      ])
    }
  ];

  const TEMPERATURE_FORMULAS = {
    'C>F': '\u00b0F = (\u00b0C \u00d7 9/5) + 32',
    'F>C': '\u00b0C = (\u00b0F \u2212 32) \u00d7 5/9',
    'C>K': 'K = \u00b0C + 273.15',
    'K>C': '\u00b0C = K \u2212 273.15',
    'F>K': 'K = (\u00b0F \u2212 32) \u00d7 5/9 + 273.15',
    'K>F': '\u00b0F = (K \u2212 273.15) \u00d7 9/5 + 32'
  };

  const CATEGORY_MAP = new Map(CATEGORIES.map((category) => [category.id, category]));
  const getCategory = (id) => CATEGORY_MAP.get(id);
  const getUnit = (category, id) => category.units.find((unit) => unit.id === id);

  /* ------------------------------------------------------------------------
     2. Settings
     ------------------------------------------------------------------------ */

  const STORAGE_KEYS = {
    history: 'opensquare.convert.history.v1',
    favourites: 'opensquare.convert.favourites.v1'
  };
  const MAX_HISTORY = 100;
  const MAX_FAVOURITES = 30;
  const HISTORY_DELAY_MS = 1000; // wait for the user to stop typing before saving
  const DEFAULT_CATEGORY = 'length';
  const DEFAULT_VALUE = '1';
  const DEFAULT_PRECISION = 'auto';

  /* ------------------------------------------------------------------------
     3. Number formatting
     ------------------------------------------------------------------------ */

  const SUPERSCRIPTS = {
    '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3',
    '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079'
  };

  // Removes floating-point noise (for example 0.30000000000000004 becomes 0.3).
  function cleanFloat(n) {
    return n === 0 ? 0 : Number(n.toPrecision(15));
  }

  // Removes trailing zeros from a fixed or exponential number string.
  function stripZeros(text) {
    const exponentAt = text.indexOf('e');
    if (exponentAt !== -1) {
      const mantissa = stripZeros(text.slice(0, exponentAt));
      return mantissa + 'e' + text.slice(exponentAt + 1).replace('+', '');
    }
    return text.indexOf('.') === -1 ? text : text.replace(/\.?0+$/, '');
  }

  // Returns a plain, copy-friendly string (for example "1500", "0.25", "1.5e-9").
  function formatNumber(n, precision) {
    if (!Number.isFinite(n)) return '';
    if (n === 0) return '0';

    const abs = Math.abs(n);
    const useScientific = abs >= 1e15 || abs < 1e-6;

    if (precision === 'auto') {
      if (useScientific) return stripZeros(n.toExponential(11));
      const integerDigits = Math.max(1, Math.floor(Math.log10(abs)) + 1);
      const significant = Math.max(12, integerDigits);
      return Number(n.toPrecision(significant)).toString();
    }

    const decimals = Number(precision);
    if (useScientific) return stripZeros(n.toExponential(decimals));

    const fixed = n.toFixed(decimals);
    // A tiny non-zero value that would round to zero is shown in scientific form.
    if (Number(fixed) === 0) return stripZeros(n.toExponential(decimals));
    return stripZeros(fixed);
  }

  // Turns "1.5e-9" into "1.5 × 10⁻⁹" for display. Plain numbers are unchanged.
  function displayNumber(plain) {
    const match = /^(-?[\d.]+)e(-?\d+)$/.exec(plain);
    if (!match) return plain;
    const exponent = match[2].split('').map((ch) => SUPERSCRIPTS[ch]).join('');
    return match[1] + ' \u00d7 10' + exponent;
  }

  /* ------------------------------------------------------------------------
     4. Input parsing and conversion
     ------------------------------------------------------------------------ */

  const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
  const INCOMPLETE_RE = /^(?:[+-]?\.?|[+-]?(?:\d+\.?\d*|\.\d+)e[+-]?)$/i;
  const THOUSANDS_RE = /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/;

  // Accepts Bengali and Arabic-Indic digits as well as ASCII digits.
  function normaliseDigits(text) {
    return text.replace(/[\u09E6-\u09EF\u0660-\u0669]/g, (ch) => {
      const code = ch.charCodeAt(0);
      return String(code >= 0x09e6 && code <= 0x09ef ? code - 0x09e6 : code - 0x0660);
    });
  }

  function parseInput(raw, category) {
    let text = normaliseDigits(raw).replace(/[\s\u00a0\u202f]/g, '').replace(/\u2212/g, '-');

    if (text === '') return { status: 'empty' };
    if (THOUSANDS_RE.test(text)) text = text.replace(/,/g, '');
    if (INCOMPLETE_RE.test(text)) return { status: 'incomplete' };

    if (!NUMBER_RE.test(text)) {
      return { status: 'invalid', message: 'Enter a valid number, such as 25, -3.5 or 1.2e-6.' };
    }

    const value = Number(text);
    if (!Number.isFinite(value)) {
      return { status: 'invalid', message: 'That number is too large to convert.' };
    }
    if (value === 0 && /[1-9]/.test(text.split(/e/i)[0])) {
      return { status: 'invalid', message: 'That number is too small to represent.' };
    }
    if (value < 0 && !category.allowNegative) {
      return { status: 'invalid', message: category.name + ' cannot be negative.' };
    }
    return { status: 'ok', value: value === 0 ? 0 : value };
  }

  // Converts a valid number. Returns { ok: true, value } or { ok: false, message }.
  function convert(category, value, from, to) {
    let result;

    if (category.kind === 'temperature') {
      const kelvin = cleanFloat(from.toKelvin(value));
      if (kelvin < -1e-9) {
        return {
          ok: false,
          message: 'Temperature cannot be below absolute zero (' + from.absoluteZero + ').'
        };
      }
      result = from === to ? value : to.fromKelvin(Math.max(kelvin, 0));
    } else {
      // Dividing the factors first avoids overflow for very large inputs.
      result = from === to ? value : value * (from.factor / to.factor);
    }

    result = cleanFloat(result);
    if (!Number.isFinite(result)) {
      return { ok: false, message: 'The result is too large to display.' };
    }
    return { ok: true, value: result === 0 ? 0 : result };
  }

  /* ------------------------------------------------------------------------
     5. Storage (localStorage with graceful fallback)
     ------------------------------------------------------------------------ */

  const storage = (function () {
    let available = true;
    try {
      const probe = '__opensquare_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
    } catch (error) {
      available = false;
    }

    return {
      read(key, fallback) {
        if (!available) return fallback;
        try {
          const raw = window.localStorage.getItem(key);
          return raw === null ? fallback : JSON.parse(raw);
        } catch (error) {
          return fallback;
        }
      },
      write(key, value) {
        if (!available) return false;
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (error) {
          return false;
        }
      }
    };
  })();

  const pairKey = (categoryId, fromId, toId) => categoryId + '|' + fromId + '|' + toId;
  const historyKey = (entry) => pairKey(entry.category, entry.from, entry.to) + '|' + entry.input;

  function isValidPair(categoryId, fromId, toId) {
    const category = getCategory(categoryId);
    return Boolean(
      category &&
      fromId !== toId &&
      getUnit(category, fromId) &&
      getUnit(category, toId)
    );
  }

  function sanitiseHistory(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const clean = [];
    list.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      if (!isValidPair(entry.category, entry.from, entry.to)) return;
      if (typeof entry.input !== 'string' || !Number.isFinite(Number(entry.input))) return;
      if (typeof entry.result !== 'string' || entry.result === '') return;
      if (!Number.isFinite(entry.timestamp)) return;
      const key = historyKey(entry);
      if (seen.has(key)) return;
      seen.add(key);
      clean.push({
        id: typeof entry.id === 'string' ? entry.id : uid(),
        category: entry.category,
        from: entry.from,
        to: entry.to,
        input: entry.input,
        result: entry.result,
        timestamp: entry.timestamp
      });
    });
    return clean.slice(0, MAX_HISTORY);
  }

  function sanitiseFavourites(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const clean = [];
    list.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      if (!isValidPair(item.category, item.from, item.to)) return;
      const key = pairKey(item.category, item.from, item.to);
      if (seen.has(key)) return;
      seen.add(key);
      clean.push({
        id: typeof item.id === 'string' ? item.id : uid(),
        category: item.category,
        from: item.from,
        to: item.to
      });
    });
    return clean.slice(0, MAX_FAVOURITES);
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ------------------------------------------------------------------------
     6. Icons
     ------------------------------------------------------------------------ */

  const ICONS = {
    swap: '<svg viewBox="0 0 24 24"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    star: '<svg viewBox="0 0 24 24"><polygon points="12,2.5 14.9,8.7 21.7,9.6 16.8,14.3 18,21 12,17.8 6,21 7.2,14.3 2.3,9.6 9.1,8.7"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    history: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>'
  };

  function setIcon(element, name) {
    element.innerHTML = ICONS[name]; // constant, trusted markup only
  }

  /* ------------------------------------------------------------------------
     7. DOM references and application state
     ------------------------------------------------------------------------ */

  const $ = (id) => document.getElementById(id);

  const els = {
    converter: $('converter'),
    category: $('category'),
    categoryNote: $('category-note'),
    from: $('from-unit'),
    to: $('to-unit'),
    fromBlock: $('from-block'),
    swap: $('swap-btn'),
    value: $('value-input'),
    sign: $('sign-btn'),
    precision: $('precision'),
    message: $('input-message'),
    resultValue: $('result-value'),
    resultRate: $('result-rate'),
    openFavourites: $('open-favourites'),
    openHistory: $('open-history'),
    favCount: $('fav-count'),
    historyCount: $('history-count'),
    scrim: $('scrim'),
    copy: $('copy-btn'),
    fav: $('fav-btn'),
    favLabel: $('fav-label'),
    reset: $('reset-btn'),
    favList: $('fav-list'),
    favEmpty: $('fav-empty'),
    historyList: $('history-list'),
    historyEmpty: $('history-empty'),
    clearHistory: $('clear-history-btn'),
    dialog: $('confirm-dialog'),
    toasts: $('toast-region')
  };

  const state = {
    category: DEFAULT_CATEGORY,
    from: getCategory(DEFAULT_CATEGORY).defaults[0],
    to: getCategory(DEFAULT_CATEGORY).defaults[1],
    raw: DEFAULT_VALUE,
    precision: DEFAULT_PRECISION
  };

  let history = sanitiseHistory(storage.read(STORAGE_KEYS.history, []));
  let favourites = sanitiseFavourites(storage.read(STORAGE_KEYS.favourites, []));
  let currentPlain = null; // plain result string of the current valid conversion
  let storageWarningShown = false;

  /* ------------------------------------------------------------------------
     8. Notifications
     ------------------------------------------------------------------------ */

  function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = 'toast toast--' + (type || 'info');
    toast.textContent = message;
    els.toasts.appendChild(toast);

    while (els.toasts.children.length > 3) {
      els.toasts.removeChild(els.toasts.firstChild);
    }

    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 220);
    }, 2600);
  }

  function persist(key, value) {
    if (storage.write(key, value) || storageWarningShown) return;
    storageWarningShown = true;
    showToast('Could not save to this browser. Your changes will last until you close this page.', 'error');
  }

  /* ------------------------------------------------------------------------
     9. Evaluation and rendering of the converter
     ------------------------------------------------------------------------ */

  function evaluate() {
    const category = getCategory(state.category);
    const from = getUnit(category, state.from);
    const to = getUnit(category, state.to);
    const parsed = parseInput(state.raw, category);
    const base = { category, from, to, status: parsed.status, message: parsed.message || '' };

    if (parsed.status !== 'ok') return base;

    const converted = convert(category, parsed.value, from, to);
    if (!converted.ok) {
      return Object.assign({}, base, { status: 'invalid', message: converted.message });
    }
    return Object.assign({}, base, { status: 'ok', value: parsed.value, result: converted.value });
  }

  function describeRate(category, from, to) {
    if (category.kind === 'temperature') {
      return TEMPERATURE_FORMULAS[from.id + '>' + to.id] || '';
    }
    const converted = convert(category, 1, from, to);
    if (!converted.ok) return '';
    return '1 ' + from.symbol + ' = ' + displayNumber(formatNumber(converted.value, 'auto')) + ' ' + to.symbol;
  }

  function render() {
    const ev = evaluate();
    const { category, from, to } = ev;
    const ok = ev.status === 'ok';

    els.categoryNote.textContent = 'SI base unit: ' + category.baseUnit;
    els.sign.disabled = !category.allowNegative;

    // Message under the input
    let message = '';
    let isError = false;
    if (ev.status === 'empty') message = 'Enter a value to convert.';
    else if (ev.status === 'incomplete') message = 'Keep typing\u2026';
    else if (ev.status === 'invalid') { message = ev.message; isError = true; }
    els.message.textContent = message;
    els.message.classList.toggle('is-error', isError);
    els.fromBlock.classList.toggle('is-invalid', isError);
    if (isError) els.value.setAttribute('aria-invalid', 'true');
    else els.value.removeAttribute('aria-invalid');

    // Result
    if (ok) {
      currentPlain = formatNumber(ev.result, state.precision);
      const shown = displayNumber(currentPlain);
      els.resultValue.textContent = shown;
      els.resultValue.classList.remove('is-empty');
      els.resultValue.classList.toggle('is-long', shown.length > 12 && shown.length <= 20);
      els.resultValue.classList.toggle('is-xlong', shown.length > 20);
    } else {
      currentPlain = null;
      els.resultValue.textContent = '\u2014';
      els.resultValue.classList.add('is-empty');
      els.resultValue.classList.remove('is-long', 'is-xlong');
    }
    els.copy.disabled = !ok;

    els.resultRate.textContent = describeRate(category, from, to);

    renderFavouriteButton();
    renderFavourites();
  }

  function fillSelect(select, items, selectedId) {
    select.textContent = '';
    items.forEach((item) => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.label;
      select.appendChild(option);
    });
    select.value = selectedId;
  }

  function populateUnitSelects() {
    const category = getCategory(state.category);
    const items = category.units.map((unit) => ({ id: unit.id, label: unit.name + ' (' + unit.symbol + ')' }));
    fillSelect(els.from, items, state.from);
    fillSelect(els.to, items, state.to);
  }

  // Pushes the current state into every control. Used after programmatic changes.
  function syncControls() {
    els.category.value = state.category;
    populateUnitSelects();
    els.value.value = state.raw;
    els.precision.value = state.precision;
  }

  function setCategory(categoryId) {
    const category = getCategory(categoryId);
    state.category = category.id;
    state.from = category.defaults[0];
    state.to = category.defaults[1];
  }

  /* ------------------------------------------------------------------------
     10. History
     ------------------------------------------------------------------------ */

  let historyTimer = null;
  let historyPending = false;

  function queueHistory() {
    historyPending = true;
    window.clearTimeout(historyTimer);
    historyTimer = window.setTimeout(flushHistory, HISTORY_DELAY_MS);
  }

  function cancelHistory() {
    window.clearTimeout(historyTimer);
    historyPending = false;
  }

  function flushHistory() {
    window.clearTimeout(historyTimer);
    if (!historyPending) return;
    historyPending = false;
    commitHistory();
  }

  function commitHistory() {
    const ev = evaluate();
    if (ev.status !== 'ok') return;

    const entry = {
      id: uid(),
      category: ev.category.id,
      from: ev.from.id,
      to: ev.to.id,
      input: String(ev.value),
      result: formatNumber(ev.result, state.precision),
      timestamp: Date.now()
    };

    const key = historyKey(entry);
    if (history.length > 0 && historyKey(history[0]) === key) return; // unchanged conversion

    history = history.filter((existing) => historyKey(existing) !== key);
    history.unshift(entry);
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;

    persist(STORAGE_KEYS.history, history);
    renderHistory();
  }

  const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

  function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return dateFormat.format(date) + ', ' + timeFormat.format(date);
  }

  // Builds a list row: a main button plus a small remove button.
  function buildEntry(options) {
    const item = document.createElement('li');
    item.className = 'entry' + (options.active ? ' is-active' : '');
    item.dataset.id = options.id;

    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'entry-main';
    main.dataset.action = 'apply';
    main.setAttribute('aria-label', options.mainLabel);
    main.appendChild(options.content);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'entry-remove';
    remove.dataset.action = 'remove';
    remove.setAttribute('aria-label', options.removeLabel);
    remove.title = options.removeLabel;
    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.setAttribute('aria-hidden', 'true');
    setIcon(icon, 'close');
    remove.appendChild(icon);

    item.appendChild(main);
    item.appendChild(remove);
    return item;
  }

  function makeSpan(className, text) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  }

  function renderHistory() {
    const fragment = document.createDocumentFragment();

    history.forEach((entry) => {
      const category = getCategory(entry.category);
      const from = getUnit(category, entry.from);
      const to = getUnit(category, entry.to);
      const original = displayNumber(formatNumber(Number(entry.input), 'auto')) + ' ' + from.symbol;
      const converted = displayNumber(entry.result) + ' ' + to.symbol;

      const content = document.createDocumentFragment();
      const title = makeSpan('entry-title', original);
      title.appendChild(makeSpan('arrow', '\u2192'));
      title.appendChild(document.createTextNode(converted));
      const meta = makeSpan('entry-meta', category.name);
      meta.appendChild(makeSpan('sep', '|'));
      meta.appendChild(document.createTextNode(formatTimestamp(entry.timestamp)));
      content.appendChild(title);
      content.appendChild(meta);

      fragment.appendChild(buildEntry({
        id: entry.id,
        content,
        mainLabel: 'Restore ' + original + ' to ' + converted + ' (' + category.name + ')',
        removeLabel: 'Delete this history entry'
      }));
    });

    els.historyList.textContent = '';
    els.historyList.appendChild(fragment);
    els.historyEmpty.hidden = history.length > 0;
    els.historyList.hidden = history.length === 0;
    els.clearHistory.disabled = history.length === 0;
    updateBadge(els.historyCount, history.length);
  }

  function updateBadge(badge, count) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  function restoreHistoryEntry(entry) {
    flushHistory(); // keep whatever the user was just typing
    state.category = entry.category;
    state.from = entry.from;
    state.to = entry.to;
    state.raw = entry.input;
    cancelHistory(); // restoring must not create a new history entry
    syncControls();
    render();
    closePanel();
    showToast('Conversion restored', 'success');
  }

  function deleteHistoryEntry(id) {
    history = history.filter((entry) => entry.id !== id);
    persist(STORAGE_KEYS.history, history);
    renderHistory();
    showToast('History entry deleted');
  }

  function clearHistory() {
    history = [];
    persist(STORAGE_KEYS.history, history);
    renderHistory();
    showToast('History cleared', 'success');
  }

  function requestClearHistory() {
    flushHistory();
    if (typeof els.dialog.showModal === 'function') {
      els.dialog.returnValue = '';
      els.dialog.showModal();
    } else if (window.confirm('Clear all conversion history? This cannot be undone.')) {
      clearHistory();
    }
  }

  /* ------------------------------------------------------------------------
     11. Favourites
     ------------------------------------------------------------------------ */

  function currentFavouriteIndex() {
    const key = pairKey(state.category, state.from, state.to);
    return favourites.findIndex((item) => pairKey(item.category, item.from, item.to) === key);
  }

  function renderFavouriteButton() {
    const saved = currentFavouriteIndex() !== -1;
    els.fav.setAttribute('aria-pressed', String(saved));
    els.favLabel.textContent = saved ? 'Remove favourite' : 'Add favourite';
  }

  function renderFavourites() {
    const activeKey = pairKey(state.category, state.from, state.to);
    const fragment = document.createDocumentFragment();

    favourites.forEach((item) => {
      const category = getCategory(item.category);
      const from = getUnit(category, item.from);
      const to = getUnit(category, item.to);

      const content = document.createDocumentFragment();
      const title = makeSpan('entry-title entry-title--text', from.name);
      title.appendChild(makeSpan('arrow', '\u2192'));
      title.appendChild(document.createTextNode(to.name));
      const meta = makeSpan('entry-meta', category.name);
      meta.appendChild(makeSpan('sep', '|'));
      meta.appendChild(document.createTextNode(from.symbol + ' \u2192 ' + to.symbol));
      content.appendChild(title);
      content.appendChild(meta);

      fragment.appendChild(buildEntry({
        id: item.id,
        content,
        active: pairKey(item.category, item.from, item.to) === activeKey,
        mainLabel: 'Use favourite: ' + from.name + ' to ' + to.name,
        removeLabel: 'Remove favourite'
      }));
    });

    els.favList.textContent = '';
    els.favList.appendChild(fragment);
    els.favEmpty.hidden = favourites.length > 0;
    els.favList.hidden = favourites.length === 0;
    updateBadge(els.favCount, favourites.length);
  }

  function toggleFavourite() {
    const index = currentFavouriteIndex();
    if (index !== -1) {
      favourites.splice(index, 1);
      showToast('Removed from favourites');
    } else {
      if (favourites.length >= MAX_FAVOURITES) {
        showToast('You can save up to ' + MAX_FAVOURITES + ' favourites. Remove one first.', 'error');
        return;
      }
      favourites.push({ id: uid(), category: state.category, from: state.from, to: state.to });
      showToast('Saved to favourites', 'success');
    }
    persist(STORAGE_KEYS.favourites, favourites);
    render();
  }

  function applyFavourite(item) {
    flushHistory();
    state.category = item.category;
    state.from = item.from;
    state.to = item.to;
    syncControls();
    queueHistory();
    render();
    closePanel();
  }

  function removeFavourite(id) {
    favourites = favourites.filter((item) => item.id !== id);
    persist(STORAGE_KEYS.favourites, favourites);
    render();
    showToast('Removed from favourites');
  }

  /* ------------------------------------------------------------------------
     11b. Slide-in panels (Favourites and History)
     ------------------------------------------------------------------------ */

  const panels = {
    favourites: { element: $('favourites-drawer'), trigger: els.openFavourites },
    history: { element: $('history-drawer'), trigger: els.openHistory }
  };
  const PANEL_CLOSE_MS = 280;
  const pageSections = [
    document.querySelector('.site-header'),
    document.querySelector('main'),
    document.querySelector('.site-footer')
  ];

  let openPanelName = null;
  let panelCloseTimer = null;

  function finishPanelClose() {
    window.clearTimeout(panelCloseTimer);
    panelCloseTimer = null;
    Object.keys(panels).forEach((name) => {
      if (name !== openPanelName) panels[name].element.hidden = true;
    });
    if (openPanelName === null) els.scrim.hidden = true;
  }

  function openPanel(name) {
    if (openPanelName) return;
    flushHistory(); // make sure the latest conversion is listed
    finishPanelClose();

    const panel = panels[name];
    openPanelName = name;
    els.scrim.hidden = false;
    panel.element.hidden = false;
    void panel.element.offsetWidth; // let the browser register the start position
    els.scrim.classList.add('is-open');
    panel.element.classList.add('is-open');

    pageSections.forEach((section) => { section.inert = true; });
    panel.trigger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    panel.element.querySelector('[data-close-drawer]').focus();
  }

  function closePanel() {
    if (!openPanelName) return;
    const panel = panels[openPanelName];
    openPanelName = null;

    els.scrim.classList.remove('is-open');
    panel.element.classList.remove('is-open');
    pageSections.forEach((section) => { section.inert = false; });
    panel.trigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
    panel.trigger.focus({ preventScroll: true });

    window.clearTimeout(panelCloseTimer);
    panelCloseTimer = window.setTimeout(finishPanelClose, PANEL_CLOSE_MS);
  }

  /* ------------------------------------------------------------------------
     12. Copy to clipboard
     ------------------------------------------------------------------------ */

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* fall through to the legacy method */
      }
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    area.remove();
    return copied;
  }

  let copyResetTimer = null;

  async function copyResult() {
    if (currentPlain === null) return;
    const copied = await copyText(currentPlain);
    if (!copied) {
      showToast('Could not copy. Select the result and copy it manually.', 'error');
      return;
    }
    showToast('Copied ' + currentPlain, 'success');
    els.copy.classList.add('is-copied');
    setIcon(els.copy.firstElementChild, 'check');
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      els.copy.classList.remove('is-copied');
      setIcon(els.copy.firstElementChild, 'copy');
    }, 1500);
  }

  /* ------------------------------------------------------------------------
     13. Event handlers
     ------------------------------------------------------------------------ */

  function onUserChange() {
    queueHistory();
    render();
  }

  function onCategoryChange() {
    flushHistory();
    setCategory(els.category.value);
    populateUnitSelects();
    onUserChange();
  }

  function onFromChange() {
    const next = els.from.value;
    if (next === state.to) state.to = state.from; // never allow identical units
    state.from = next;
    populateUnitSelects();
    onUserChange();
  }

  function onToChange() {
    const next = els.to.value;
    if (next === state.from) state.from = state.to;
    state.to = next;
    populateUnitSelects();
    onUserChange();
  }

  function onSwap() {
    const previousFrom = state.from;
    state.from = state.to;
    state.to = previousFrom;
    populateUnitSelects();
    els.swap.classList.toggle('is-flipped');
    onUserChange();
  }

  function onValueInput() {
    state.raw = els.value.value;
    onUserChange();
  }

  function onSignToggle() {
    let text = els.value.value.trim();
    if (text.startsWith('-')) text = text.slice(1);
    else if (text.startsWith('+')) text = '-' + text.slice(1);
    else text = '-' + text;
    els.value.value = text;
    state.raw = text;
    onUserChange();
  }

  function onPrecisionChange() {
    state.precision = els.precision.value;
    render();
  }

  function onReset() {
    cancelHistory();
    state.category = DEFAULT_CATEGORY;
    setCategory(DEFAULT_CATEGORY);
    state.raw = DEFAULT_VALUE;
    state.precision = DEFAULT_PRECISION;
    els.swap.classList.remove('is-flipped');
    syncControls();
    render();
    showToast('Converter reset');
  }

  function onListClick(event, list, handlers) {
    const button = event.target.closest('button[data-action]');
    if (!button || !list.contains(button)) return;
    const item = button.closest('li[data-id]');
    if (!item) return;
    handlers[button.dataset.action](item.dataset.id);
  }

  function bindEvents() {
    els.category.addEventListener('change', onCategoryChange);
    els.from.addEventListener('change', onFromChange);
    els.to.addEventListener('change', onToChange);
    els.swap.addEventListener('click', onSwap);
    els.value.addEventListener('input', onValueInput);
    els.value.addEventListener('blur', flushHistory);
    els.value.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') flushHistory();
    });
    els.sign.addEventListener('click', onSignToggle);
    els.precision.addEventListener('change', onPrecisionChange);
    els.copy.addEventListener('click', copyResult);
    els.fav.addEventListener('click', toggleFavourite);
    els.reset.addEventListener('click', onReset);
    els.clearHistory.addEventListener('click', requestClearHistory);

    els.openFavourites.addEventListener('click', () => openPanel('favourites'));
    els.openHistory.addEventListener('click', () => openPanel('history'));
    els.scrim.addEventListener('click', closePanel);
    document.querySelectorAll('[data-close-drawer]').forEach((button) => {
      button.addEventListener('click', closePanel);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && openPanelName && !els.dialog.open) closePanel();
    });

    els.historyList.addEventListener('click', (event) => {
      onListClick(event, els.historyList, {
        apply: (id) => {
          const entry = history.find((item) => item.id === id);
          if (entry) restoreHistoryEntry(entry);
        },
        remove: deleteHistoryEntry
      });
    });

    els.favList.addEventListener('click', (event) => {
      onListClick(event, els.favList, {
        apply: (id) => {
          const item = favourites.find((fav) => fav.id === id);
          if (item) applyFavourite(item);
        },
        remove: removeFavourite
      });
    });

    els.dialog.addEventListener('close', () => {
      const confirmed = els.dialog.returnValue === 'confirm';
      els.dialog.returnValue = '';
      if (confirmed) {
        cancelHistory();
        clearHistory();
      }
    });

    // Clicking the dimmed backdrop closes the dialog without clearing anything.
    els.dialog.addEventListener('click', (event) => {
      const box = els.dialog.getBoundingClientRect();
      const inside =
        event.clientX >= box.left && event.clientX <= box.right &&
        event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) els.dialog.close();
    });

    // Save a conversion that is still waiting when the user leaves the page.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushHistory();
    });
    window.addEventListener('pagehide', flushHistory);
  }

  /* ------------------------------------------------------------------------
     14. Start-up
     ------------------------------------------------------------------------ */

  function init() {
    document.querySelectorAll('[data-icon]').forEach((element) => {
      setIcon(element, element.dataset.icon);
    });

    fillSelect(
      els.category,
      CATEGORIES.map((category) => ({ id: category.id, label: category.name })),
      state.category
    );

    syncControls();
    bindEvents();
    renderHistory();
    render();

    // On desktop, start with the cursor in the value field. Skipped on touch
    // devices so the on-screen keyboard does not cover the page.
    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      els.value.focus();
      els.value.select();
    }
  }

  init();
})();
