(function () {
  const { parseKeymap, serializeKeymap, parseBinding } = window.SofleKeymapParser;

  // Exact 60-key physical layout from ZMK boards/shields/sofle (layouts/josefadamcik/sofle.dtsi)
  // Units: 100 = 1u, rot in hundredths of a degree
  const SOFLE_LAYOUT = [
    [100, 100, 0, 37, 0, 0, 0], [100, 100, 100, 37, 0, 0, 0], [100, 100, 200, 12, 0, 0, 0], [100, 100, 300, 0, 0, 0, 0], [100, 100, 400, 12, 0, 0, 0], [100, 100, 500, 24, 0, 0, 0],
    [100, 100, 900, 24, 0, 0, 0], [100, 100, 1000, 12, 0, 0, 0], [100, 100, 1100, 0, 0, 0, 0], [100, 100, 1200, 12, 0, 0, 0], [100, 100, 1300, 37, 0, 0, 0], [100, 100, 1400, 37, 0, 0, 0],

    [100, 100, 0, 137, 0, 0, 0], [100, 100, 100, 137, 0, 0, 0], [100, 100, 200, 112, 0, 0, 0], [100, 100, 300, 100, 0, 0, 0], [100, 100, 400, 112, 0, 0, 0], [100, 100, 500, 124, 0, 0, 0],
    [100, 100, 900, 124, 0, 0, 0], [100, 100, 1000, 112, 0, 0, 0], [100, 100, 1100, 100, 0, 0, 0], [100, 100, 1200, 112, 0, 0, 0], [100, 100, 1300, 137, 0, 0, 0], [100, 100, 1400, 137, 0, 0, 0],

    [100, 100, 0, 237, 0, 0, 0], [100, 100, 100, 237, 0, 0, 0], [100, 100, 200, 212, 0, 0, 0], [100, 100, 300, 200, 0, 0, 0], [100, 100, 400, 212, 0, 0, 0], [100, 100, 500, 224, 0, 0, 0],
    [100, 100, 900, 224, 0, 0, 0], [100, 100, 1000, 212, 0, 0, 0], [100, 100, 1100, 200, 0, 0, 0], [100, 100, 1200, 212, 0, 0, 0], [100, 100, 1300, 237, 0, 0, 0], [100, 100, 1400, 237, 0, 0, 0],

    [100, 100, 0, 337, 0, 0, 0], [100, 100, 100, 337, 0, 0, 0], [100, 100, 200, 312, 0, 0, 0], [100, 100, 300, 300, 0, 0, 0], [100, 100, 400, 312, 0, 0, 0], [100, 100, 500, 324, 0, 0, 0],
    [100, 100, 600, 274, 0, 0, 0], [100, 100, 800, 274, 0, 0, 0],
    [100, 100, 900, 324, 0, 0, 0], [100, 100, 1000, 312, 0, 0, 0], [100, 100, 1100, 300, 0, 0, 0], [100, 100, 1200, 312, 0, 0, 0], [100, 100, 1300, 337, 0, 0, 0], [100, 100, 1400, 337, 0, 0, 0],

    [100, 100, 175, 437, 0, 0, 0], [100, 100, 275, 412, 0, 0, 0], [100, 100, 375, 412, 0, 0, 0], [100, 100, 490, 412, 1200, 490, 412], [100, 150, 600, 383, 2400, 600, 433],
    [100, 150, 800, 383, -2400, 900, 433], [100, 100, 910, 412, -1200, 1010, 412], [100, 100, 1025, 412, 0, 0, 0], [100, 100, 1125, 412, 0, 0, 0], [100, 100, 1225, 437, 0, 0, 0],
  ];

  const FRIENDLY_KEYS = {
    GRAVE: '`', SEMI: ';', SQT: "'", COMMA: ',', DOT: '.', FSLH: '/', BSLH: '\\',
    MINUS: '-', EQUAL: '=', LBKT: '[', RBKT: ']', LBRC: '{', RBRC: '}',
    LPAR: '(', RPAR: ')', EXCL: '!', AT: '@', HASH: '#', DLLR: '$', PRCNT: '%',
    CARET: '^', AMPS: '&', ASTRK: '*', PLUS: '+', PIPE: '|', COLON: ':',
    BSPC: '⌫', DEL: 'Del', RETURN: '⏎', ENTER: '⏎', RET: '⏎', SPACE: 'Space',
    TAB: 'Tab', ESC: 'Esc', CLCK: 'Caps', CAPS: 'Caps',
    LSHIFT: 'LShift', LSHFT: 'LShift', RSHIFT: 'RShift', RSHFT: 'RShift',
    LGUI: '⌘ GUI', RGUI: '⌘ RGUI', LCTRL: 'Ctrl', RCTRL: 'RCtrl', LALT: '⌥ Alt', RALT: '⌥ RAlt',
    UP: '↑', UP_ARROW: '↑', DOWN: '↓', DOWN_ARROW: '↓', LEFT: '←', LEFT_ARROW: '←', RIGHT: '→', RIGHT_ARROW: '→',
    PG_UP: 'PgUp', PG_DN: 'PgDn', INS: 'Ins', PSCRN: 'PrtSc', K_CMENU: 'Menu',
    C_MUTE: 'Mute', C_VOL_UP: 'Vol+', C_VOL_DN: 'Vol-',
    C_BRIGHTNESS_INC: 'Bri+', C_BRIGHTNESS_DEC: 'Bri-',
    N0: '0', N1: '1', N2: '2', N3: '3', N4: '4', N5: '5', N6: '6', N7: '7', N8: '8', N9: '9',
  };

  const QUICK_KEYCODES = [
    'SPACE', 'RETURN', 'BSPC', 'TAB', 'ESC', 'DEL',
    'LEFT', 'RIGHT', 'UP', 'DOWN',
    'LGUI', 'LCTRL', 'LALT', 'LSHFT',
    'C_MUTE', 'C_VOL_UP', 'C_VOL_DN', 'C_BRIGHTNESS_INC', 'C_BRIGHTNESS_DEC',
    'C_PP', 'C_NEXT', 'C_PREV',
  ];

  const MOD_KEYS = ['LGUI', 'LCTRL', 'LALT', 'LSHFT', 'RGUI', 'RCTRL', 'RALT', 'RSHFT'];

  const STORAGE_KEY = 'sofle_github_repo_v1';

  const state = {
    backendMode: 'github', // 'server' if ./api/repo responds, else 'github' (static hosting)
    repo: null,
    filePath: '',
    originalText: '',
    model: null,
    behaviors: [],
    keycodes: [],
    activeLayerIdx: 0,
    selectedKeyIdx: null,
    activeMacroIdx: null,
    dirty: false,
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function showToast(msg, isError = false) {
    const toast = $('toast');
    toast.textContent = msg;
    toast.style.borderColor = isError ? 'var(--danger)' : 'var(--primary)';
    toast.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  function setDirty(flag) {
    state.dirty = flag;
    const el = $('fileStatus');
    let name = 'No git repository linked';
    if (state.repo?.linked) {
      name = `${state.repo.repoUrl} (${state.repo.branch}) • ${state.repo.keymapRelPath}`;
    } else if (state.filePath) {
      name = state.filePath;
    }
    el.textContent = flag ? `${name} • unsaved changes` : name;
    el.classList.toggle('dirty', flag);
  }

  function updateRepoUi(repoInfo) {
    state.repo = repoInfo && repoInfo.linked ? repoInfo : null;
    const actionsLink = $('btnActionsLink');
    if (state.repo?.actionsUrl) {
      actionsLink.href = state.repo.actionsUrl;
      actionsLink.classList.remove('hidden');
    } else {
      actionsLink.classList.add('hidden');
    }
    setDirty(state.dirty);
  }

  function getGeneratedText() {
    if (!state.originalText || !state.model) return '';
    return serializeKeymap(state.originalText, state.model);
  }

  function resolveLayerName(arg) {
    if (!state.model) return arg;
    const def = state.model.defines.find((d) => d.name === arg);
    const idx = def ? def.value : Number(arg);
    if (Number.isInteger(idx) && state.model.layers[idx]) {
      return state.model.layers[idx].displayName || state.model.layers[idx].nodeName;
    }
    return arg;
  }

  function formatKeyDisplay(rawBinding) {
    const parsed = parseBinding(rawBinding);
    const { behavior, args } = parsed;

    if (behavior === '&trans') return { top: '', main: '▽', cls: 'is-trans' };
    if (behavior === '&none') return { top: '', main: '✕', cls: 'is-none' };

    const macroMatch = state.model?.macros.find((m) => `&${m.nodeName}` === behavior || `&${m.label}` === behavior);
    if (macroMatch) {
      return { top: 'MACRO', main: macroMatch.nodeName, cls: 'is-macro' };
    }

    if (behavior === '&mo' || behavior === '&to' || behavior === '&tog' || behavior === '&sl') {
      return { top: behavior, main: resolveLayerName(args[0] || '0'), cls: 'is-layer' };
    }

    if (behavior === '&lt') {
      return { top: `LT(${resolveLayerName(args[0] || '0')})`, main: formatKeycodeLabel(args[1] || ''), cls: 'is-layer' };
    }

    if (behavior === '&mt') {
      return { top: `MT(${formatKeycodeLabel(args[0] || '')})`, main: formatKeycodeLabel(args[1] || ''), cls: '' };
    }

    if (behavior === '&kp') {
      return { top: '', main: formatKeycodeLabel(args[0] || ''), cls: '' };
    }

    if (behavior === '&bt' || behavior === '&out' || behavior === '&rgb_ug' || behavior === '&ext_power') {
      return { top: behavior, main: args.join(' '), cls: '' };
    }

    return { top: behavior, main: args.join(' ') || behavior, cls: '' };
  }

  function formatKeycodeLabel(code) {
    if (!code) return '';
    // Unwrap LG(LS(X)) style wrappers nicely
    const wrapMatch = code.match(/^(LG|LC|LA|LS|RG|RC|RA|RS)\((.+)\)$/);
    if (wrapMatch) {
      const modMap = { LG: '⌘', LC: '⌃', LA: '⌥', LS: '⇧', RG: '⌘', RC: '⌃', RA: '⌥', RS: '⇧' };
      return `${modMap[wrapMatch[1]]}+${formatKeycodeLabel(wrapMatch[2])}`;
    }
    return FRIENDLY_KEYS[code] || code;
  }

  function unwrapModifiers(code) {
    const mods = [];
    let inner = (code || '').trim();
    while (true) {
      const m = inner.match(/^(LG|LC|LA|LS)\((.+)\)$/);
      if (!m) break;
      mods.push(m[1]);
      inner = m[2];
    }
    return { mods, base: inner };
  }

  function wrapModifiers(base, mods) {
    let out = base;
    for (let i = mods.length - 1; i >= 0; i--) {
      out = `${mods[i]}(${out})`;
    }
    return out;
  }

  function renderAll() {
    renderLayerTabs();
    renderKeyboard();
    renderEncoders();
    renderInspector();
    renderMacrosList();
    renderMacroEditor();
    $('macroCountBadge').textContent = String(state.model?.macros.length || 0);
    if ($('viewRaw').classList.contains('active')) {
      $('rawOutputArea').value = getGeneratedText();
    }
  }

  function renderLayerTabs() {
    const container = $('layerTabs');
    container.innerHTML = '';
    if (!state.model) return;
    state.model.layers.forEach((layer, idx) => {
      const btn = document.createElement('button');
      btn.className = `layer-tab ${idx === state.activeLayerIdx ? 'active' : ''}`;
      btn.textContent = `${idx}: ${layer.displayName || layer.nodeName}`;
      btn.addEventListener('click', () => {
        state.activeLayerIdx = idx;
        renderAll();
      });
      container.appendChild(btn);
    });
  }

  function renderKeyboard() {
    const stage = $('keyboardStage');
    stage.innerHTML = '';
    if (!state.model || !state.model.layers[state.activeLayerIdx]) return;

    const layer = state.model.layers[state.activeLayerIdx];
    const scale = 0.56;
    const maxX = 1500;
    const maxY = 550;
    stage.style.width = `${maxX * scale}px`;
    stage.style.height = `${maxY * scale}px`;

    for (let i = 0; i < SOFLE_LAYOUT.length; i++) {
      const [w, h, x, y, rot, rx, ry] = SOFLE_LAYOUT[i];
      const binding = layer.bindings[i] || '&none';
      const disp = formatKeyDisplay(binding);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `keycap ${disp.cls} ${state.selectedKeyIdx === i ? 'selected' : ''}`;
      btn.style.left = `${x * scale}px`;
      btn.style.top = `${y * scale}px`;
      btn.style.width = `${(w - 6) * scale}px`;
      btn.style.height = `${(h - 6) * scale}px`;

      if (rot !== 0) {
        btn.style.transformOrigin = `${(rx - x) * scale}px ${(ry - y) * scale}px`;
        btn.style.transform = `rotate(${rot / 100}deg)`;
      }

      btn.title = `#${i}: ${binding}`;

      const idxSpan = document.createElement('span');
      idxSpan.className = 'key-index';
      idxSpan.textContent = String(i);
      btn.appendChild(idxSpan);

      if (disp.top) {
        const topSpan = document.createElement('span');
        topSpan.className = 'key-behavior';
        topSpan.textContent = disp.top;
        btn.appendChild(topSpan);
      }

      const mainSpan = document.createElement('span');
      mainSpan.className = 'key-label';
      mainSpan.textContent = disp.main;
      btn.appendChild(mainSpan);

      btn.addEventListener('click', () => {
        state.selectedKeyIdx = i;
        renderKeyboard();
        renderInspector();
      });

      stage.appendChild(btn);
    }
  }

  function parseIncDecArgs(sensorBinding) {
    const parsed = parseBinding(sensorBinding || '&inc_dec_kp C_VOL_UP C_VOL_DN');
    return {
      behavior: parsed.behavior || '&inc_dec_kp',
      cw: parsed.args[0] || '',
      ccw: parsed.args[1] || '',
    };
  }

  function renderEncoders() {
    const layer = state.model?.layers[state.activeLayerIdx];
    const bar = $('encodersBar');
    if (!layer) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');

    const left = parseIncDecArgs(layer.sensorBindings?.[0]);
    const right = parseIncDecArgs(layer.sensorBindings?.[1]);
    $('encLeftCw').value = left.cw;
    $('encLeftCcw').value = left.ccw;
    $('encRightCw').value = right.cw;
    $('encRightCcw').value = right.ccw;
  }

  function updateEncodersFromInputs() {
    const layer = state.model?.layers[state.activeLayerIdx];
    if (!layer) return;
    const lCw = $('encLeftCw').value.trim();
    const lCcw = $('encLeftCcw').value.trim();
    const rCw = $('encRightCw').value.trim();
    const rCcw = $('encRightCcw').value.trim();

    const sensors = [];
    if (lCw && lCcw) sensors.push(`&inc_dec_kp ${lCw} ${lCcw}`);
    if (rCw && rCcw) sensors.push(`&inc_dec_kp ${rCw} ${rCcw}`);
    layer.sensorBindings = sensors;
    setDirty(true);
    if ($('viewRaw').classList.contains('active')) {
      $('rawOutputArea').value = getGeneratedText();
    }
  }

  function getLayerOptions() {
    if (!state.model) return [];
    return state.model.layers.map((layer) => {
      const def = state.model.defines.find((d) => d.value === layer.index);
      return {
        value: def ? def.name : String(layer.index),
        altIndex: String(layer.index),
        label: `${layer.index}: ${layer.displayName || layer.nodeName}${def ? ` (${def.name})` : ''}`,
      };
    });
  }

  function setSelectedKeyBinding(newBinding) {
    const layer = state.model?.layers[state.activeLayerIdx];
    if (!layer || state.selectedKeyIdx === null) return;
    while (layer.bindings.length < 60) layer.bindings.push('&none');
    layer.bindings[state.selectedKeyIdx] = newBinding.trim();
    setDirty(true);
    renderKeyboard();
    renderInspector();
    if ($('viewRaw').classList.contains('active')) {
      $('rawOutputArea').value = getGeneratedText();
    }
  }

  function renderInspector() {
    const body = $('inspectorBody');
    if (!state.model || state.selectedKeyIdx === null) {
      $('inspectorTitle').textContent = 'Select a key';
      $('inspectorMeta').textContent = 'Click any key on the Sofle layout';
      body.classList.add('hidden');
      return;
    }

    const layer = state.model.layers[state.activeLayerIdx];
    const idx = state.selectedKeyIdx;
    const currentRaw = layer.bindings[idx] || '&none';
    const parsed = parseBinding(currentRaw);

    $('inspectorTitle').textContent = `Key #${idx} (${layer.displayName || layer.nodeName})`;
    $('inspectorMeta').textContent = `Current: ${currentRaw}`;
    body.classList.remove('hidden');

    // Populate behavior dropdown
    const behaviorSelect = $('behaviorSelect');
    behaviorSelect.innerHTML = '';

    const standardGroup = document.createElement('optgroup');
    standardGroup.label = 'ZMK Behaviors';
    state.behaviors.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b.code;
      opt.textContent = `${b.code} — ${b.name}`;
      standardGroup.appendChild(opt);
    });
    behaviorSelect.appendChild(standardGroup);

    if (state.model.macros.length > 0) {
      const macroGroup = document.createElement('optgroup');
      macroGroup.label = 'Your Macros';
      state.model.macros.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = `&${m.nodeName}`;
        opt.textContent = `&${m.nodeName} (Macro)`;
        macroGroup.appendChild(opt);
      });
      behaviorSelect.appendChild(macroGroup);
    }

    const hasBehavior = Array.from(behaviorSelect.options).some((o) => o.value === parsed.behavior);
    if (!hasBehavior) {
      const customOpt = document.createElement('option');
      customOpt.value = parsed.behavior;
      customOpt.textContent = `${parsed.behavior} (Custom)`;
      behaviorSelect.appendChild(customOpt);
    }
    behaviorSelect.value = parsed.behavior;

    $('rawBindingInput').value = currentRaw;

    // Render dynamic params for current behavior
    const paramsEl = $('dynamicParams');
    paramsEl.innerHTML = '';

    const behaviorMeta = state.behaviors.find((b) => b.code === parsed.behavior);
    const params = behaviorMeta?.params || [];

    const showKeycodePicker = params.includes('code') || parsed.behavior === '&kp';
    $('keycodePickerGroup').classList.toggle('hidden', !showKeycodePicker);
    $('modWrappersGroup').classList.toggle('hidden', !showKeycodePicker);

    if (showKeycodePicker) {
      const keyArgIdx = params.indexOf('code');
      const codeVal = parsed.args[keyArgIdx >= 0 ? keyArgIdx : 0] || '';
      const { mods } = unwrapModifiers(codeVal);
      document.querySelectorAll('.mod-wrap').forEach((cb) => {
        cb.checked = mods.includes(cb.value);
      });
    }

    params.forEach((paramType, pIdx) => {
      const group = document.createElement('div');
      group.className = 'field-group';
      const label = document.createElement('label');
      label.textContent = paramType.charAt(0).toUpperCase() + paramType.slice(1);
      group.appendChild(label);

      if (paramType === 'layer') {
        const sel = document.createElement('select');
        getLayerOptions().forEach((optInfo) => {
          const opt = document.createElement('option');
          opt.value = optInfo.value;
          opt.textContent = optInfo.label;
          sel.appendChild(opt);
        });
        const currVal = parsed.args[pIdx] || '0';
        const matched = getLayerOptions().find((o) => o.value === currVal || o.altIndex === currVal);
        if (matched) sel.value = matched.value;
        sel.addEventListener('change', () => {
          const nextArgs = [...parsed.args];
          nextArgs[pIdx] = sel.value;
          if (parsed.behavior === '&lt' && !nextArgs[1]) nextArgs[1] = 'SPACE';
          setSelectedKeyBinding(`${parsed.behavior} ${nextArgs.join(' ')}`);
        });
        group.appendChild(sel);
      } else if (paramType === 'command' && behaviorMeta?.commands) {
        const sel = document.createElement('select');
        behaviorMeta.commands.forEach((cmd) => {
          const opt = document.createElement('option');
          opt.value = cmd.code;
          opt.textContent = `${cmd.code} — ${cmd.description}`;
          sel.appendChild(opt);
        });
        const currCmd = parsed.args[0] || behaviorMeta.commands[0]?.code || '';
        sel.value = currCmd;
        sel.addEventListener('change', () => {
          const cmdObj = behaviorMeta.commands.find((c) => c.code === sel.value);
          if (cmdObj?.additionalParams?.length) {
            const defVal = cmdObj.additionalParams[0].enum?.[0] ?? 0;
            setSelectedKeyBinding(`${parsed.behavior} ${sel.value} ${defVal}`);
          } else {
            setSelectedKeyBinding(`${parsed.behavior} ${sel.value}`);
          }
        });
        group.appendChild(sel);

        const activeCmd = behaviorMeta.commands.find((c) => c.code === currCmd);
        if (activeCmd?.additionalParams?.length) {
          const extra = activeCmd.additionalParams[0];
          const extraSel = document.createElement('select');
          (extra.enum || [0, 1, 2, 3, 4]).forEach((v) => {
            const o = document.createElement('option');
            o.value = String(v);
            o.textContent = `${extra.name}: ${v}`;
            extraSel.appendChild(o);
          });
          extraSel.value = parsed.args[1] ?? String(extra.enum?.[0] ?? 0);
          extraSel.addEventListener('change', () => {
            setSelectedKeyBinding(`${parsed.behavior} ${sel.value} ${extraSel.value}`);
          });
          group.appendChild(extraSel);
        }
      } else if (paramType === 'mod') {
        const sel = document.createElement('select');
        MOD_KEYS.forEach((m) => {
          const o = document.createElement('option');
          o.value = m;
          o.textContent = m;
          sel.appendChild(o);
        });
        sel.value = MOD_KEYS.includes(parsed.args[0]) ? parsed.args[0] : 'LCTRL';
        sel.addEventListener('change', () => {
          const nextArgs = [...parsed.args];
          nextArgs[0] = sel.value;
          if (!nextArgs[1]) nextArgs[1] = 'SPACE';
          setSelectedKeyBinding(`${parsed.behavior} ${nextArgs.join(' ')}`);
        });
        group.appendChild(sel);
      } else {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = parsed.args[pIdx] || '';
        inp.addEventListener('change', () => {
          const nextArgs = [...parsed.args];
          nextArgs[pIdx] = inp.value.trim() || 'NONE';
          setSelectedKeyBinding(`${parsed.behavior} ${nextArgs.join(' ')}`);
        });
        group.appendChild(inp);
      }

      paramsEl.appendChild(group);
    });
  }

  function applyKeycodeSelection(baseKeycode) {
    const layer = state.model?.layers[state.activeLayerIdx];
    if (!layer || state.selectedKeyIdx === null) return;
    const parsed = parseBinding(layer.bindings[state.selectedKeyIdx] || '&kp NONE');
    const behaviorMeta = state.behaviors.find((b) => b.code === parsed.behavior);
    const params = behaviorMeta?.params || ['code'];
    const codeParamIdx = Math.max(0, params.indexOf('code'));

    const selectedMods = Array.from(document.querySelectorAll('.mod-wrap:checked')).map((el) => el.value);
    const finalCode = wrapModifiers(baseKeycode, selectedMods);

    const nextArgs = [...parsed.args];
    if (parsed.behavior === '&lt' && !nextArgs[0]) nextArgs[0] = getLayerOptions()[0]?.value || '0';
    if (parsed.behavior === '&mt' && !nextArgs[0]) nextArgs[0] = 'LCTRL';
    nextArgs[codeParamIdx] = finalCode;

    const behavior = params.includes('code') ? parsed.behavior : '&kp';
    setSelectedKeyBinding(`${behavior} ${nextArgs.join(' ')}`);
  }

  function renderKeycodePicker() {
    const quickEl = $('quickKeys');
    quickEl.innerHTML = '';
    QUICK_KEYCODES.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quick-key-btn';
      b.textContent = FRIENDLY_KEYS[k] || k;
      b.title = k;
      b.addEventListener('click', () => {
        if ($('viewMacros').classList.contains('active') && state.activeMacroIdx !== null) {
          addStepToActiveMacro('&macro_tap', `&kp ${k}`);
        } else {
          applyKeycodeSelection(k);
        }
      });
      quickEl.appendChild(b);
    });

    filterAndRenderKeycodes();
  }

  function filterAndRenderKeycodes() {
    const query = $('keycodeSearch').value.trim().toLowerCase();
    const listEl = $('keycodeList');
    listEl.innerHTML = '';

    const matches = [];
    for (const item of state.keycodes) {
      const names = item.names || [];
      const desc = item.description || '';
      const hit = !query ||
        names.some((n) => n.toLowerCase().includes(query)) ||
        desc.toLowerCase().includes(query) ||
        (item.context || '').toLowerCase().includes(query);
      if (hit) {
        matches.push(item);
        if (matches.length >= 120) break;
      }
    }

    matches.forEach((item) => {
      const code = item.names[0];
      const row = document.createElement('div');
      row.className = 'keycode-item';
      row.innerHTML = `<span class="keycode-code">${code}</span><span class="keycode-desc">${escapeHtml(item.description || item.context || '')}</span>`;
      row.addEventListener('click', () => applyKeycodeSelection(code));
      listEl.appendChild(row);
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Macro Editor
  function renderMacrosList() {
    const list = $('macroList');
    list.innerHTML = '';
    if (!state.model) return;
    state.model.macros.forEach((m, idx) => {
      const item = document.createElement('div');
      item.className = `macro-list-item ${idx === state.activeMacroIdx ? 'active' : ''}`;
      item.innerHTML = `<span>&amp;${escapeHtml(m.nodeName)}</span><span class="badge">${m.steps.length}</span>`;
      item.addEventListener('click', () => {
        state.activeMacroIdx = idx;
        renderMacrosList();
        renderMacroEditor();
      });
      list.appendChild(item);
    });
  }

  function renderMacroEditor() {
    const empty = $('macroEmptyState');
    const form = $('macroForm');
    const macro = state.model?.macros[state.activeMacroIdx];
    if (!macro) {
      empty.classList.remove('hidden');
      form.classList.add('hidden');
      return;
    }

    empty.classList.add('hidden');
    form.classList.remove('hidden');

    $('macroNameInput').value = macro.nodeName;
    $('macroWaitInput').value = macro.waitMs ?? 10;
    $('macroTapInput').value = macro.tapMs ?? 10;

    const stepsEl = $('macroStepsList');
    stepsEl.innerHTML = '';
    macro.steps.forEach((step, idx) => {
      const row = document.createElement('div');
      row.className = 'macro-step-row';

      const sel = document.createElement('select');
      ['&macro_tap', '&macro_press', '&macro_release', '&macro_wait_time', '&macro_pause_for_release'].forEach((dir) => {
        const o = document.createElement('option');
        o.value = dir;
        o.textContent = dir;
        sel.appendChild(o);
      });
      sel.value = step.directive;
      sel.addEventListener('change', () => {
        step.directive = sel.value;
        if (sel.value === '&macro_pause_for_release') step.arg = '';
        else if (sel.value === '&macro_wait_time' && !/^\d+$/.test(step.arg || '')) step.arg = '50';
        setDirty(true);
        renderMacroEditor();
      });

      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value = step.arg || '';
      inp.placeholder = step.directive === '&macro_wait_time' ? 'ms (e.g. 50)' : 'e.g. &kp LGUI or &kp C';
      inp.disabled = step.directive === '&macro_pause_for_release';
      inp.addEventListener('change', () => {
        step.arg = inp.value.trim();
        setDirty(true);
      });

      const upBtn = document.createElement('button');
      upBtn.className = 'btn small secondary';
      upBtn.textContent = '↑';
      upBtn.disabled = idx === 0;
      upBtn.addEventListener('click', () => {
        [macro.steps[idx - 1], macro.steps[idx]] = [macro.steps[idx], macro.steps[idx - 1]];
        setDirty(true);
        renderMacroEditor();
      });

      const downBtn = document.createElement('button');
      downBtn.className = 'btn small secondary';
      downBtn.textContent = '↓';
      downBtn.disabled = idx === macro.steps.length - 1;
      downBtn.addEventListener('click', () => {
        [macro.steps[idx + 1], macro.steps[idx]] = [macro.steps[idx], macro.steps[idx + 1]];
        setDirty(true);
        renderMacroEditor();
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn small danger';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        macro.steps.splice(idx, 1);
        setDirty(true);
        renderMacrosList();
        renderMacroEditor();
      });

      row.append(sel, inp, upBtn, downBtn, delBtn);
      stepsEl.appendChild(row);
    });
  }

  function addStepToActiveMacro(directive, arg) {
    const macro = state.model?.macros[state.activeMacroIdx];
    if (!macro) return;
    macro.steps.push({ directive, arg });
    setDirty(true);
    renderMacrosList();
    renderMacroEditor();
  }

  function charToZmkMacroSteps(ch) {
    if (ch >= 'a' && ch <= 'z') return [{ directive: '&macro_tap', arg: `&kp ${ch.toUpperCase()}` }];
    if (ch >= 'A' && ch <= 'Z') return [{ directive: '&macro_tap', arg: `&kp LS(${ch})` }];
    if (ch >= '0' && ch <= '9') return [{ directive: '&macro_tap', arg: `&kp N${ch}` }];
    const map = {
      ' ': '&kp SPACE', '\n': '&kp RETURN', '.': '&kp DOT', ',': '&kp COMMA',
      '-': '&kp MINUS', '_': '&kp UNDER', '=': '&kp EQUAL', '+': '&kp PLUS',
      '/': '&kp FSLH', '\\': '&kp BSLH', ';': '&kp SEMI', ':': '&kp COLON',
      "'": '&kp SQT', '"': '&kp DQT', '@': '&kp AT', '!': '&kp EXCL',
      '?': '&kp QMARK', '#': '&kp HASH', '$': '&kp DLLR', '%': '&kp PRCNT',
      '&': '&kp AMPS', '*': '&kp ASTRK', '(': '&kp LPAR', ')': '&kp RPAR',
      '[': '&kp LBKT', ']': '&kp RBKT', '{': '&kp LBRC', '}': '&kp RBRC',
    };
    if (map[ch]) return [{ directive: '&macro_tap', arg: map[ch] }];
    return [];
  }

  function loadKeymapText(text, filePath = state.filePath) {
    const parsed = parseKeymap(text);
    state.originalText = text;
    state.model = parsed;
    state.filePath = filePath;
    state.activeLayerIdx = 0;
    state.selectedKeyIdx = 0;
    state.activeMacroIdx = parsed.macros.length > 0 ? 0 : null;
    setDirty(false);
    renderAll();
  }

  function parseGitHubRepoInput(input) {
    const raw = (input || '').trim();
    if (!raw) throw new Error('Enter a GitHub repository (owner/repo or URL)');
    let m = raw.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/);
    if (m) return { owner: m[1], repo: m[2], repoUrl: `${m[1]}/${m[2]}` };
    m = raw.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
    if (m) return { owner: m[1], repo: m[2], repoUrl: `${m[1]}/${m[2]}` };
    m = raw.match(/^git@github\.com:([^/]+)\/([^/]+?)(?:\.git)?$/);
    if (m) return { owner: m[1], repo: m[2], repoUrl: `${m[1]}/${m[2]}` };
    throw new Error('Use owner/repo or a GitHub URL (e.g. GramopadhyeMayuresh/sofle)');
  }

  function base64ToUtf8(b64) {
    const clean = (b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function computeLineDiff(oldText, newText) {
    if (oldText === newText) return '';
    const a = oldText.split('\n');
    const b = newText.split('\n');
    const n = a.length;
    const m = b.length;
    if (n * m > 250000) {
      return `Changed file (${n} lines -> ${m} lines)`;
    }
    const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const ops = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        ops.push({ type: ' ', line: a[i], oldLine: i + 1, newLine: j + 1 });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: '-', line: a[i], oldLine: i + 1 });
        i++;
      } else {
        ops.push({ type: '+', line: b[j], newLine: j + 1 });
        j++;
      }
    }
    while (i < n) { ops.push({ type: '-', line: a[i], oldLine: i + 1 }); i++; }
    while (j < m) { ops.push({ type: '+', line: b[j], newLine: j + 1 }); j++; }

    const out = [];
    const ctx = 2;
    let idx = 0;
    while (idx < ops.length) {
      if (ops[idx].type === ' ') {
        idx++;
        continue;
      }
      const start = Math.max(0, idx - ctx);
      let end = idx;
      while (end < ops.length) {
        if (ops[end].type !== ' ') {
          end++;
          continue;
        }
        let nextChange = end;
        while (nextChange < ops.length && nextChange - end <= ctx * 2 && ops[nextChange].type === ' ') {
          nextChange++;
        }
        if (nextChange < ops.length && ops[nextChange].type !== ' ') {
          end = nextChange;
        } else {
          end = Math.min(ops.length, end + ctx);
          break;
        }
      }
      out.push(`@@ line ${ops[start].oldLine || ops[start].newLine || 1} @@`);
      for (let k = start; k < end; k++) {
        out.push(`${ops[k].type}${ops[k].line}`);
      }
      idx = end;
    }
    return out.join('\n');
  }

  async function githubApiFetch(apiPath, opts = {}, token = '') {
    const headers = {
      Accept: 'application/vnd.github+json',
      ...(opts.headers || {}),
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`https://api.github.com${apiPath}`, {
      ...opts,
      headers,
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data.message ? `${data.message} (${res.status})` : `GitHub API error (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function encodeRepoPath(relPath) {
    return relPath.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  }

  function loadGithubConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveGithubConfig(cfg) {
    if (!cfg) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  }

  async function fetchGithubKeymap({ owner, repo, branch, keymapRelPath, token }) {
    const repoMeta = await githubApiFetch(`/repos/${owner}/${repo}`, {}, token);
    const targetBranch = (branch || '').trim() || repoMeta.default_branch || 'main';
    let relPath = (keymapRelPath || 'config/sofle.keymap').replace(/^\/+/, '');

    let fileData;
    try {
      fileData = await githubApiFetch(
        `/repos/${owner}/${repo}/contents/${encodeRepoPath(relPath)}?ref=${encodeURIComponent(targetBranch)}`,
        {},
        token
      );
    } catch (err) {
      if (err.status === 404 && (!keymapRelPath || keymapRelPath === 'config/sofle.keymap')) {
        const dirItems = await githubApiFetch(
          `/repos/${owner}/${repo}/contents/config?ref=${encodeURIComponent(targetBranch)}`,
          {},
          token
        );
        const found = Array.isArray(dirItems) ? dirItems.find((item) => item.name.endsWith('.keymap')) : null;
        if (!found) throw new Error(`No .keymap file found in config/ on branch ${targetBranch}`);
        relPath = found.path;
        fileData = await githubApiFetch(
          `/repos/${owner}/${repo}/contents/${encodeRepoPath(relPath)}?ref=${encodeURIComponent(targetBranch)}`,
          {},
          token
        );
      } else {
        throw err;
      }
    }

    const content = base64ToUtf8(fileData.content);
    return {
      linked: true,
      owner,
      repo,
      repoUrl: `${owner}/${repo}`,
      branch: targetBranch,
      keymapRelPath: relPath,
      sha: fileData.sha,
      token: token || '',
      actionsUrl: `https://github.com/${owner}/${repo}/actions`,
      content,
    };
  }

  function openLinkRepoModal() {
    $('linkRepoError').classList.add('hidden');
    $('linkRepoError').textContent = '';
    $('repoUrlInput').value = state.repo?.repoUrl || '';
    $('repoBranchInput').value = state.repo?.branch || '';
    $('repoKeymapPathInput').value = state.repo?.keymapRelPath || 'config/sofle.keymap';
    $('repoTokenGroup').classList.toggle('hidden', state.backendMode === 'server');
    if (state.backendMode === 'github') {
      $('repoTokenInput').value = state.repo?.token || loadGithubConfig()?.token || '';
    }
    $('btnUnlinkRepo').classList.toggle('hidden', !state.repo?.linked);
    $('linkRepoModal').classList.remove('hidden');
    setTimeout(() => $('repoUrlInput').focus(), 20);
  }

  async function openCommitModal() {
    if (!state.repo?.linked) {
      showToast('Link your git repository first', true);
      openLinkRepoModal();
      return;
    }
    if (!state.model) return;
    $('commitError').classList.add('hidden');
    $('commitError').textContent = '';
    $('commitTargetInfo').textContent =
      `Target: ${state.repo.repoUrl} → branch "${state.repo.branch}" → ${state.repo.keymapRelPath}`;
    $('commitMessageInput').value = '';
    $('commitDiffPreview').textContent = 'Generating diff...';
    $('commitModal').classList.remove('hidden');
    setTimeout(() => $('commitMessageInput').focus(), 20);

    try {
      const content = getGeneratedText();
      if (state.backendMode === 'server') {
        const res = await fetch('./api/keymap/diff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Failed to compute diff');
        $('commitDiffPreview').textContent = data.diff ? data.diff : '(No changes compared to remote HEAD)';
      } else {
        const diff = computeLineDiff(state.originalText, content);
        $('commitDiffPreview').textContent = diff || '(No changes compared to loaded file)';
      }
    } catch (err) {
      $('commitDiffPreview').textContent = `Could not generate diff: ${err.message}`;
    }
  }

  async function detectBackendMode() {
    try {
      const res = await fetch('./api/repo', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        state.backendMode = 'server';
        return;
      }
    } catch {
      // Ignore network/404 and fall back to browser GitHub API mode
    }
    state.backendMode = 'github';
  }

  async function init() {
    try {
      const [behRes, keyRes] = await Promise.all([
        fetch('./data/zmk-behaviors.json'),
        fetch('./data/zmk-keycodes.json'),
        detectBackendMode(),
      ]);
      state.behaviors = await behRes.json();
      state.keycodes = await keyRes.json();
      renderKeycodePicker();

      if (state.backendMode === 'server') {
        const kmRes = await fetch('./api/keymap', { cache: 'no-store' });
        const kmData = await kmRes.json();
        if (kmData.error) throw new Error(kmData.error);
        if (kmData.linked) {
          updateRepoUi(kmData);
          loadKeymapText(kmData.content, kmData.keymapRelPath);
        } else {
          updateRepoUi(null);
          openLinkRepoModal();
        }
      } else {
        const saved = loadGithubConfig();
        if (saved && saved.owner && saved.repo) {
          const loaded = await fetchGithubKeymap(saved);
          saveGithubConfig({
            owner: loaded.owner,
            repo: loaded.repo,
            branch: loaded.branch,
            keymapRelPath: loaded.keymapRelPath,
            token: loaded.token,
          });
          updateRepoUi(loaded);
          loadKeymapText(loaded.content, loaded.keymapRelPath);
        } else {
          updateRepoUi(null);
          openLinkRepoModal();
        }
      }
    } catch (err) {
      updateRepoUi(null);
      showToast(`Load error: ${err.message}`, true);
      openLinkRepoModal();
    }
  }

  // Event wiring
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
      btn.classList.add('active');
      const viewId = btn.dataset.view === 'keymap' ? 'viewKeymap' : btn.dataset.view === 'macros' ? 'viewMacros' : 'viewRaw';
      $(viewId).classList.add('active');
      if (viewId === 'viewRaw') {
        $('rawOutputArea').value = getGeneratedText();
      }
    });
  });

  $('behaviorSelect').addEventListener('change', (e) => {
    const code = e.target.value;
    const meta = state.behaviors.find((b) => b.code === code);
    if (!meta) {
      setSelectedKeyBinding(code);
      return;
    }
    const defaults = {
      layer: getLayerOptions()[0]?.value || '0',
      mod: 'LCTRL',
      code: 'SPACE',
      command: meta.commands?.[0]?.code || '',
    };
    const args = (meta.params || []).map((p) => defaults[p] || '');
    if (meta.commands?.[0]?.additionalParams?.length) {
      args.push(String(meta.commands[0].additionalParams[0].enum?.[0] ?? 0));
    }
    setSelectedKeyBinding([code, ...args].filter(Boolean).join(' '));
  });

  document.querySelectorAll('.mod-wrap').forEach((cb) => {
    cb.addEventListener('change', () => {
      const layer = state.model?.layers[state.activeLayerIdx];
      if (!layer || state.selectedKeyIdx === null) return;
      const parsed = parseBinding(layer.bindings[state.selectedKeyIdx] || '&kp NONE');
      const meta = state.behaviors.find((b) => b.code === parsed.behavior);
      const params = meta?.params || ['code'];
      const codeIdx = Math.max(0, params.indexOf('code'));
      const { base } = unwrapModifiers(parsed.args[codeIdx] || 'SPACE');
      applyKeycodeSelection(base || 'SPACE');
    });
  });

  $('btnApplyRaw').addEventListener('click', () => {
    setSelectedKeyBinding($('rawBindingInput').value);
  });

  $('rawBindingInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') setSelectedKeyBinding($('rawBindingInput').value);
  });

  $('keycodeSearch').addEventListener('input', filterAndRenderKeycodes);

  ['encLeftCw', 'encLeftCcw', 'encRightCw', 'encRightCcw'].forEach((id) => {
    $(id).addEventListener('change', updateEncodersFromInputs);
  });

  $('btnAddLayer').addEventListener('click', () => {
    if (!state.model) return;
    const name = prompt('New layer name:', `layer_${state.model.layers.length}`);
    if (!name) return;
    const safeNode = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    state.model.layers.push({
      index: state.model.layers.length,
      nodeName: `${safeNode}_layer`,
      label: '',
      displayName: name.trim(),
      bindings: new Array(60).fill('&trans'),
      sensorBindings: [],
    });
    state.activeLayerIdx = state.model.layers.length - 1;
    setDirty(true);
    renderAll();
  });

  $('btnRenameLayer').addEventListener('click', () => {
    const layer = state.model?.layers[state.activeLayerIdx];
    if (!layer) return;
    const next = prompt('Layer display name:', layer.displayName || layer.nodeName);
    if (!next) return;
    layer.displayName = next.trim();
    setDirty(true);
    renderAll();
  });

  $('btnDeleteLayer').addEventListener('click', () => {
    if (!state.model || state.model.layers.length <= 1) {
      showToast('Cannot delete the last remaining layer', true);
      return;
    }
    const layer = state.model.layers[state.activeLayerIdx];
    if (!confirm(`Delete layer "${layer.displayName || layer.nodeName}"?`)) return;
    state.model.layers.splice(state.activeLayerIdx, 1);
    state.model.layers.forEach((l, i) => { l.index = i; });
    state.activeLayerIdx = Math.max(0, state.activeLayerIdx - 1);
    setDirty(true);
    renderAll();
  });

  // Macros events
  $('btnNewMacro').addEventListener('click', () => {
    if (!state.model) return;
    const n = state.model.macros.length + 1;
    const name = `macro_${n}`;
    state.model.macros.push({
      id: name,
      label: name,
      nodeName: name,
      waitMs: 10,
      tapMs: 10,
      bindingCells: 0,
      steps: [{ directive: '&macro_tap', arg: '&kp A' }],
    });
    state.activeMacroIdx = state.model.macros.length - 1;
    setDirty(true);
    renderAll();
  });

  $('btnCreateTextMacro').addEventListener('click', () => {
    if (!state.model) return;
    const rawName = $('quickTextName').value.trim() || `text_macro_${state.model.macros.length + 1}`;
    const safeName = rawName.replace(/[^a-zA-Z0-9_]/g, '_');
    const textVal = $('quickTextValue').value;
    if (!textVal) {
      showToast('Enter text to convert into macro steps', true);
      return;
    }
    const steps = [];
    for (const ch of textVal) {
      steps.push(...charToZmkMacroSteps(ch));
    }
    if (steps.length === 0) {
      showToast('No supported characters found in text', true);
      return;
    }
    state.model.macros.push({
      id: safeName,
      label: safeName,
      nodeName: safeName,
      waitMs: 15,
      tapMs: 15,
      bindingCells: 0,
      steps,
    });
    $('quickTextName').value = '';
    $('quickTextValue').value = '';
    state.activeMacroIdx = state.model.macros.length - 1;
    setDirty(true);
    renderAll();
    showToast(`Created &${safeName} (${steps.length} steps)`);
  });

  $('macroNameInput').addEventListener('change', (e) => {
    const macro = state.model?.macros[state.activeMacroIdx];
    if (!macro) return;
    const safe = e.target.value.trim().replace(/[^a-zA-Z0-9_]/g, '_');
    if (!safe) return;
    macro.nodeName = safe;
    macro.label = safe;
    macro.id = safe;
    setDirty(true);
    renderAll();
  });

  $('macroWaitInput').addEventListener('change', (e) => {
    const macro = state.model?.macros[state.activeMacroIdx];
    if (!macro) return;
    macro.waitMs = Number(e.target.value) || 0;
    setDirty(true);
  });

  $('macroTapInput').addEventListener('change', (e) => {
    const macro = state.model?.macros[state.activeMacroIdx];
    if (!macro) return;
    macro.tapMs = Number(e.target.value) || 0;
    setDirty(true);
  });

  $('btnDeleteMacro').addEventListener('click', () => {
    if (!state.model || state.activeMacroIdx === null) return;
    const macro = state.model.macros[state.activeMacroIdx];
    if (!confirm(`Delete macro "&${macro.nodeName}"?`)) return;
    state.model.macros.splice(state.activeMacroIdx, 1);
    state.activeMacroIdx = state.model.macros.length > 0 ? 0 : null;
    setDirty(true);
    renderAll();
  });

  document.querySelectorAll('[data-add-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = btn.dataset.addStep;
      const defaultArg = dir === '&macro_wait_time' ? '50' : dir === '&macro_pause_for_release' ? '' : '&kp A';
      addStepToActiveMacro(dir, defaultArg);
    });
  });

  // Topbar & Git repo actions
  $('btnLinkRepo').addEventListener('click', openLinkRepoModal);
  $('btnCloseLinkRepo').addEventListener('click', () => $('linkRepoModal').classList.add('hidden'));

  $('btnConfirmLinkRepo').addEventListener('click', async () => {
    const btn = $('btnConfirmLinkRepo');
    const errEl = $('linkRepoError');
    errEl.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = state.backendMode === 'server' ? 'Cloning & syncing...' : 'Connecting to GitHub...';
    try {
      if (state.backendMode === 'server') {
        const res = await fetch('./api/repo/link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            repoUrl: $('repoUrlInput').value,
            branch: $('repoBranchInput').value,
            keymapRelPath: $('repoKeymapPathInput').value,
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Failed to link repository');
        updateRepoUi(data);
        loadKeymapText(data.content, data.keymapRelPath);
        $('linkRepoModal').classList.add('hidden');
        showToast(`Linked ${data.repoUrl} (${data.branch})`);
      } else {
        const { owner, repo } = parseGitHubRepoInput($('repoUrlInput').value);
        const token = $('repoTokenInput').value.trim();
        const data = await fetchGithubKeymap({
          owner,
          repo,
          branch: $('repoBranchInput').value.trim(),
          keymapRelPath: $('repoKeymapPathInput').value.trim(),
          token,
        });
        saveGithubConfig({
          owner: data.owner,
          repo: data.repo,
          branch: data.branch,
          keymapRelPath: data.keymapRelPath,
          token: data.token,
        });
        updateRepoUi(data);
        loadKeymapText(data.content, data.keymapRelPath);
        $('linkRepoModal').classList.add('hidden');
        showToast(`Linked ${data.repoUrl} (${data.branch})`);
      }
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Link & Load Keymap';
    }
  });

  $('btnUnlinkRepo').addEventListener('click', async () => {
    try {
      if (state.backendMode === 'server') {
        await fetch('./api/repo/unlink', { method: 'POST' });
      } else {
        saveGithubConfig(null);
      }
      updateRepoUi(null);
      state.originalText = '';
      state.model = null;
      state.filePath = '';
      setDirty(false);
      renderAll();
      $('linkRepoModal').classList.add('hidden');
      showToast('Unlinked git repository');
    } catch (err) {
      showToast(`Unlink failed: ${err.message}`, true);
    }
  });

  $('btnReload').addEventListener('click', async () => {
    if (!state.repo?.linked) {
      openLinkRepoModal();
      return;
    }
    if (state.dirty && !confirm('Discard unsaved changes and pull latest from git?')) return;
    try {
      if (state.backendMode === 'server') {
        const res = await fetch('./api/keymap', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Pull failed');
        updateRepoUi(data);
        loadKeymapText(data.content, data.keymapRelPath);
        showToast(`Pulled latest (${data.commitHash}) from ${data.branch}`);
      } else {
        const data = await fetchGithubKeymap(state.repo);
        updateRepoUi(data);
        loadKeymapText(data.content, data.keymapRelPath);
        showToast(`Pulled latest from ${data.branch}`);
      }
    } catch (err) {
      showToast(`Pull failed: ${err.message}`, true);
    }
  });

  async function copyGeneratedKeymap() {
    const text = getGeneratedText();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    showToast('Copied updated sofle.keymap to clipboard');
  }

  $('btnCopy').addEventListener('click', copyGeneratedKeymap);
  $('btnCopyRawView').addEventListener('click', copyGeneratedKeymap);

  $('btnSave').addEventListener('click', openCommitModal);
  $('btnCloseCommit').addEventListener('click', () => $('commitModal').classList.add('hidden'));
  $('btnCancelCommit').addEventListener('click', () => $('commitModal').classList.add('hidden'));

  async function submitCommitAndPush() {
    const commitMessage = $('commitMessageInput').value.trim();
    const errEl = $('commitError');
    errEl.classList.add('hidden');
    if (!commitMessage) {
      errEl.textContent = 'Please enter a commit message.';
      errEl.classList.remove('hidden');
      $('commitMessageInput').focus();
      return;
    }

    const btn = $('btnConfirmCommit');
    btn.disabled = true;
    btn.textContent = 'Pushing...';
    try {
      const content = getGeneratedText();
      if (state.backendMode === 'server') {
        const res = await fetch('./api/keymap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, commitMessage }),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Commit & push failed');
        state.originalText = content;
        setDirty(false);
        $('commitModal').classList.add('hidden');
        if (data.unchanged) {
          showToast('No changes to commit');
        } else {
          showToast(`Pushed ${data.commitHash} to ${data.branch}`);
        }
      } else {
        if (!state.repo?.token) {
          throw new Error('GitHub Personal Access Token required to push. Click "Link Git Repo" and add a Fine-grained PAT (Contents: Read & Write).');
        }
        if (content === state.originalText) {
          $('commitModal').classList.add('hidden');
          showToast('No changes to commit');
          return;
        }
        const putData = await githubApiFetch(
          `/repos/${state.repo.owner}/${state.repo.repo}/contents/${encodeRepoPath(state.repo.keymapRelPath)}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: commitMessage,
              content: utf8ToBase64(content),
              sha: state.repo.sha,
              branch: state.repo.branch,
            }),
          },
          state.repo.token
        );
        state.repo.sha = putData.content?.sha || state.repo.sha;
        state.originalText = content;
        setDirty(false);
        $('commitModal').classList.add('hidden');
        const shortCommit = (putData.commit?.sha || '').slice(0, 7);
        showToast(`Pushed ${shortCommit} to ${state.repo.branch}`);
      }
    } catch (err) {
      if (err.status === 409) {
        errEl.textContent = 'Remote file changed since you loaded it. Click "Pull Latest" (or copy your keymap first) and retry.';
      } else {
        errEl.textContent = err.message;
      }
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Commit & Push';
    }
  }

  $('btnConfirmCommit').addEventListener('click', submitCommitAndPush);
  $('commitMessageInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitCommitAndPush();
  });

  $('btnPasteModal').addEventListener('click', () => {
    $('pasteInputArea').value = getGeneratedText() || '';
    $('pasteModal').classList.remove('hidden');
  });
  $('btnClosePaste').addEventListener('click', () => $('pasteModal').classList.add('hidden'));
  $('btnLoadPasted').addEventListener('click', () => {
    try {
      loadKeymapText($('pasteInputArea').value, state.filePath || 'Pasted keymap');
      setDirty(true);
      $('pasteModal').classList.add('hidden');
      showToast('Loaded pasted keymap');
    } catch (err) {
      showToast(`Parse error: ${err.message}`, true);
    }
  });

  init();
})();
