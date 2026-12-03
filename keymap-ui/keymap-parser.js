(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SofleKeymapParser = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const SOFLE_ROW_COUNTS = [12, 12, 12, 14, 10];

  function scanCodeAndComments(text) {
    // Returns array marking whether each index is inside comment/string, for safe brace/token scanning
    const n = text.length;
    const masked = new Array(n).fill(false);
    let i = 0;
    while (i < n) {
      const ch = text[i];
      const next = text[i + 1];
      if (ch === '/' && next === '/') {
        masked[i] = true;
        masked[i + 1] = true;
        i += 2;
        while (i < n && text[i] !== '\n') {
          masked[i] = true;
          i++;
        }
        continue;
      }
      if (ch === '/' && next === '*') {
        masked[i] = true;
        masked[i + 1] = true;
        i += 2;
        while (i < n && !(text[i] === '*' && text[i + 1] === '/')) {
          masked[i] = true;
          i++;
        }
        if (i < n) {
          masked[i] = true;
          masked[i + 1] = true;
          i += 2;
        }
        continue;
      }
      if (ch === '"') {
        masked[i] = true;
        i++;
        while (i < n && text[i] !== '"') {
          if (text[i] === '\\' && i + 1 < n) {
            masked[i] = true;
            masked[i + 1] = true;
            i += 2;
            continue;
          }
          masked[i] = true;
          i++;
        }
        if (i < n) {
          masked[i] = true;
          i++;
        }
        continue;
      }
      i++;
    }
    return masked;
  }

  function findMatchingBrace(text, masked, openBraceIdx) {
    let depth = 0;
    for (let i = openBraceIdx; i < text.length; i++) {
      if (masked[i]) continue;
      if (text[i] === '{') depth++;
      else if (text[i] === '}') {
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function findNamedBlock(text, masked, namePattern, start = 0, end = text.length) {
    const slice = text.slice(start, end);
    const regex = new RegExp(namePattern.source, namePattern.flags.includes('g') ? namePattern.flags : namePattern.flags + 'g');
    let m;
    while ((m = regex.exec(slice)) !== null) {
      const absIdx = start + m.index;
      if (masked[absIdx]) continue;
      const braceIdx = start + m.index + m[0].lastIndexOf('{');
      if (braceIdx < start || text[braceIdx] !== '{') continue;
      const closeIdx = findMatchingBrace(text, masked, braceIdx);
      if (closeIdx !== -1 && closeIdx <= end) {
        return {
          matchStart: absIdx,
          header: m[0],
          openBrace: braceIdx,
          closeBrace: closeIdx,
        };
      }
    }
    return null;
  }

  function listChildBlocks(text, masked, parentOpen, parentClose) {
    const children = [];
    let i = parentOpen + 1;
    let stmtStart = i;
    while (i < parentClose) {
      if (masked[i]) {
        i++;
        continue;
      }
      const ch = text[i];
      if (ch === ';') {
        stmtStart = i + 1;
        i++;
        continue;
      }
      if (ch === '{') {
        const closeIdx = findMatchingBrace(text, masked, i);
        if (closeIdx === -1 || closeIdx > parentClose) break;
        const headerRaw = text.slice(stmtStart, i).trim();
        const headerClean = stripComments(headerRaw).trim();
        let label = '';
        let nodeName = headerClean;
        const colonIdx = headerClean.indexOf(':');
        if (colonIdx !== -1) {
          label = headerClean.slice(0, colonIdx).trim();
          nodeName = headerClean.slice(colonIdx + 1).trim();
        }
        // Check trailing semicolon
        let blockEnd = closeIdx + 1;
        while (blockEnd < parentClose && /\s/.test(text[blockEnd])) blockEnd++;
        if (text[blockEnd] === ';') blockEnd++;

        children.push({
          label,
          nodeName,
          start: stmtStart,
          openBrace: i,
          closeBrace: closeIdx,
          end: blockEnd,
        });
        i = blockEnd;
        stmtStart = i;
        continue;
      }
      i++;
    }
    return children;
  }

  function stripComments(str) {
    return str
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ');
  }

  function findPropertyRange(text, masked, start, end, propName) {
    // Finds `propName = ...;` at top brace depth inside [start, end)
    let depth = 0;
    let i = start;
    while (i < end) {
      if (masked[i]) {
        i++;
        continue;
      }
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
      else if (depth === 0) {
        const prevChar = i > start ? text[i - 1] : '\n';
        if ((/[\s;{}]/.test(prevChar) || i === start) && text.startsWith(propName, i)) {
          let after = i + propName.length;
          if (after < end && /[\s=]/.test(text[after])) {
            while (after < end && /\s/.test(text[after])) after++;
            if (text[after] === '=') {
              // Scan until unmasked ';' at depth 0
              let j = after + 1;
              while (j < end) {
                if (!masked[j] && text[j] === ';') {
                  return {
                    propStart: i,
                    eqIdx: after,
                    valueStart: after + 1,
                    semiIdx: j,
                    propEnd: j + 1,
                  };
                }
                j++;
              }
            }
          }
        }
      }
      i++;
    }
    return null;
  }

  function extractAngleGroups(valueText) {
    const clean = stripComments(valueText);
    const groups = [];
    let i = 0;
    while (i < clean.length) {
      if (clean[i] === '<') {
        let j = i + 1;
        while (j < clean.length && clean[j] !== '>') j++;
        if (j < clean.length) {
          groups.push(clean.slice(i + 1, j).trim());
          i = j + 1;
          continue;
        }
      }
      i++;
    }
    return groups;
  }

  function splitBindingsStream(rawStream) {
    // Splits tokens starting with '&' at paren depth 0
    const clean = stripComments(rawStream).replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const tokens = [];
    let current = '';
    let parenDepth = 0;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);

      if (ch === '&' && parenDepth === 0 && current.trim().length > 0) {
        tokens.push(current.trim());
        current = '&';
      } else {
        current += ch;
      }
    }
    if (current.trim().length > 0) tokens.push(current.trim());
    return tokens;
  }

  function parseDefines(text) {
    const defines = [];
    const regex = /^[ \t]*#define[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]+([0-9]+)\b/gm;
    let m;
    while ((m = regex.exec(text)) !== null) {
      defines.push({ name: m[1], value: Number(m[2]) });
    }
    return defines;
  }

  function parseIncludes(text) {
    const includes = [];
    const regex = /^[ \t]*#include[ \t]+[<"]([^>"]+)[>"]/gm;
    let m;
    while ((m = regex.exec(text)) !== null) {
      includes.push(m[1]);
    }
    return includes;
  }

  function parseMacroSteps(valueText) {
    const groups = extractAngleGroups(valueText);
    const steps = [];
    for (const group of groups) {
      const trimmed = group.trim();
      if (!trimmed) continue;
      // Split into macro control directives if multiple appear in one <...>
      const match = trimmed.match(/^(&(macro_[a-zA-Z0-9_]+))\s*([\s\S]*)$/);
      if (match) {
        const directive = match[1];
        const rest = match[3].trim();
        if (directive === '&macro_tap' || directive === '&macro_press' || directive === '&macro_release') {
          const innerBindings = splitBindingsStream(rest);
          if (innerBindings.length > 0) {
            for (const b of innerBindings) {
              steps.push({ directive, arg: b });
            }
          } else {
            steps.push({ directive, arg: rest });
          }
        } else {
          steps.push({ directive, arg: rest });
        }
      } else {
        steps.push({ directive: '&macro_tap', arg: trimmed });
      }
    }
    return steps;
  }

  function parseKeymap(text) {
    const masked = scanCodeAndComments(text);
    const defines = parseDefines(text);
    const includes = parseIncludes(text);

    const rootBlock = findNamedBlock(text, masked, /(?:^|\s)\/\s*\{/m);
    if (!rootBlock) {
      throw new Error('Could not find root devicetree block `/ { ... };`');
    }

    const topChildren = listChildBlocks(text, masked, rootBlock.openBrace, rootBlock.closeBrace);
    const macrosBlock = topChildren.find((c) => c.nodeName === 'macros');
    const keymapBlock = topChildren.find((c) => c.nodeName === 'keymap');

    if (!keymapBlock) {
      throw new Error('Could not find `keymap { ... };` block');
    }

    const macros = [];
    if (macrosBlock) {
      const macroNodes = listChildBlocks(text, masked, macrosBlock.openBrace, macrosBlock.closeBrace);
      for (const node of macroNodes) {
        const waitProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'wait-ms');
        const tapProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'tap-ms');
        const cellsProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, '#binding-cells');
        const bindingsProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'bindings');

        const waitMs = waitProp ? Number(extractAngleGroups(text.slice(waitProp.valueStart, waitProp.semiIdx))[0] || 0) : 10;
        const tapMs = tapProp ? Number(extractAngleGroups(text.slice(tapProp.valueStart, tapProp.semiIdx))[0] || 0) : 10;
        const bindingCells = cellsProp ? Number(extractAngleGroups(text.slice(cellsProp.valueStart, cellsProp.semiIdx))[0] || 0) : 0;
        const steps = bindingsProp ? parseMacroSteps(text.slice(bindingsProp.valueStart, bindingsProp.semiIdx)) : [];

        macros.push({
          id: node.label || node.nodeName,
          label: node.label || node.nodeName,
          nodeName: node.nodeName,
          waitMs: Number.isFinite(waitMs) ? waitMs : 10,
          tapMs: Number.isFinite(tapMs) ? tapMs : 10,
          bindingCells: Number.isFinite(bindingCells) ? bindingCells : 0,
          steps,
        });
      }
    }

    const layerNodes = listChildBlocks(text, masked, keymapBlock.openBrace, keymapBlock.closeBrace);
    const layers = [];
    for (let idx = 0; idx < layerNodes.length; idx++) {
      const node = layerNodes[idx];
      const dispProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'display-name');
      const bindingsProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'bindings');
      const sensorProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'sensor-bindings');

      let displayName = node.nodeName;
      if (dispProp) {
        const rawDisp = text.slice(dispProp.valueStart, dispProp.semiIdx).trim();
        const m = rawDisp.match(/^"([^"]*)"$/);
        if (m) displayName = m[1];
      }

      let bindings = [];
      if (bindingsProp) {
        const groups = extractAngleGroups(text.slice(bindingsProp.valueStart, bindingsProp.semiIdx));
        bindings = splitBindingsStream(groups.join(' '));
      }

      let sensorBindings = [];
      if (sensorProp) {
        const groups = extractAngleGroups(text.slice(sensorProp.valueStart, sensorProp.semiIdx));
        sensorBindings = splitBindingsStream(groups.join(' '));
      }

      layers.push({
        index: idx,
        nodeName: node.nodeName,
        label: node.label,
        displayName,
        bindings,
        sensorBindings,
      });
    }

    return {
      defines,
      includes,
      macros,
      layers,
    };
  }

  function formatSofleBindings(bindings) {
    const padded = bindings.slice(0, 60);
    while (padded.length < 60) padded.push('&none');

    const rows = [];
    let cursor = 0;
    for (const count of SOFLE_ROW_COUNTS) {
      rows.push(padded.slice(cursor, cursor + count));
      cursor += count;
    }

    // Visual 14-column grid matching Sofle's physical rows:
    // rows 0,1,2: cols 0..5, gap(6,7), cols 8..13
    // row 3:      cols 0..5, cols 6,7,   cols 8..13
    // row 4:      cols 2..6 (left thumbs), cols 7..11 (right thumbs)
    const grid = Array.from({ length: 5 }, () => new Array(14).fill(''));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) grid[r][c] = rows[r][c];
      for (let c = 0; c < 6; c++) grid[r][8 + c] = rows[r][6 + c];
    }
    for (let c = 0; c < 14; c++) grid[3][c] = rows[3][c];
    for (let c = 0; c < 5; c++) grid[4][2 + c] = rows[4][c];
    for (let c = 0; c < 5; c++) grid[4][7 + c] = rows[4][5 + c];

    const colWidths = new Array(14).fill(0);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 14; c++) {
        colWidths[c] = Math.max(colWidths[c], grid[r][c].length);
      }
    }

    const lines = grid.map((row) => {
      const parts = [];
      for (let c = 0; c < 14; c++) {
        const cell = row[c];
        const width = colWidths[c];
        const gap = c === 5 || c === 7 ? '    ' : '  ';
        if (cell) {
          parts.push(cell.padEnd(width, ' ') + gap);
        } else {
          parts.push(' '.repeat(width) + gap);
        }
      }
      return parts.join('').replace(/\s+$/, '');
    });

    return `<\n${lines.join('\n')}\n            >`;
  }

  function formatSensorBindings(sensorBindings) {
    const clean = (sensorBindings || []).filter(Boolean);
    if (clean.length === 0) return null;
    if (clean.length === 1) {
      return `<${clean[0]}>`;
    }
    return `\n                <${clean[0]}>,\n                <${clean[1]}>`;
  }

  function formatMacrosBlock(macros, indent = '    ') {
    if (!macros || macros.length === 0) return '';
    const innerIndent = indent + '    ';
    const propIndent = innerIndent + '    ';
    const blocks = macros.map((macro) => {
      const nodeName = (macro.nodeName || macro.label || 'custom_macro').replace(/[^a-zA-Z0-9_]/g, '_');
      const label = (macro.label || nodeName).replace(/[^a-zA-Z0-9_]/g, '_');
      const steps = macro.steps || [];
      let bindingsStr = '<&macro_tap &none>';
      if (steps.length === 1) {
        const s = steps[0];
        const line = s.arg ? `${s.directive} ${s.arg}` : s.directive;
        bindingsStr = `<${line}>`;
      } else if (steps.length > 1) {
        const stepLines = steps.map((s, idx) => {
          const prefix = idx === 0 ? '= ' : ', ';
          const line = s.arg ? `${s.directive} ${s.arg}` : s.directive;
          return `${propIndent}    ${prefix}<${line}>`;
        });
        bindingsStr = `\n${stepLines.join('\n')}\n${propIndent}    `;
      }

      const waitLine = Number.isFinite(Number(macro.waitMs)) ? `${propIndent}wait-ms = <${Number(macro.waitMs)}>;\n` : '';
      const tapLine = Number.isFinite(Number(macro.tapMs)) ? `${propIndent}tap-ms = <${Number(macro.tapMs)}>;\n` : '';
      const cells = Number.isFinite(Number(macro.bindingCells)) ? Number(macro.bindingCells) : 0;

      return `${innerIndent}${label}: ${nodeName} {\n` +
        `${propIndent}compatible = "zmk,behavior-macro";\n` +
        `${propIndent}#binding-cells = <${cells}>;\n` +
        waitLine +
        tapLine +
        `${propIndent}bindings\n` +
        `${propIndent}    ${steps.length <= 1 ? '= ' : ''}${bindingsStr.trimStart()};\n` +
        `${innerIndent}};`;
    });

    return `${indent}macros {\n${blocks.join('\n\n')}\n${indent}};`;
  }

  function formatNewLayerBlock(layer, indent = '        ') {
    const propIndent = indent + '    ';
    const safeNode = (layer.nodeName || `layer_${layer.index}`).replace(/[^a-zA-Z0-9_]/g, '_');
    const disp = (layer.displayName || safeNode).replace(/"/g, '');
    const sensorFormatted = formatSensorBindings(layer.sensorBindings);
    const sensorSection = sensorFormatted ? `\n\n${propIndent}sensor-bindings = ${sensorFormatted};` : '';
    return `${indent}${safeNode} {\n` +
      `${propIndent}display-name = "${disp}";\n` +
      `${propIndent}bindings = ${formatSofleBindings(layer.bindings)};` +
      sensorSection +
      `\n${indent}};`;
  }

  function applyEdits(text, edits) {
    // edits: array of { start, end, replacement } (non-overlapping)
    const sorted = [...edits].sort((a, b) => b.start - a.start);
    let out = text;
    for (const e of sorted) {
      out = out.slice(0, e.start) + e.replacement + out.slice(e.end);
    }
    return out;
  }

  function serializeKeymap(originalText, model) {
    let text = originalText;

    // 1. Update or insert/remove `macros { ... };`
    {
      const masked = scanCodeAndComments(text);
      const rootBlock = findNamedBlock(text, masked, /(?:^|\s)\/\s*\{/m);
      if (!rootBlock) throw new Error('Could not find root block `/ { ... };`');
      const topChildren = listChildBlocks(text, masked, rootBlock.openBrace, rootBlock.closeBrace);
      const macrosBlock = topChildren.find((c) => c.nodeName === 'macros');
      const keymapBlock = topChildren.find((c) => c.nodeName === 'keymap');
      if (!keymapBlock) throw new Error('Could not find `keymap { ... };`');

      const formattedMacros = formatMacrosBlock(model.macros, '    ');
      if (macrosBlock) {
        if (formattedMacros) {
          text = text.slice(0, macrosBlock.start) + '\n' + formattedMacros + text.slice(macrosBlock.end);
        } else {
          text = text.slice(0, macrosBlock.start) + text.slice(macrosBlock.end);
        }
      } else if (formattedMacros) {
        const insertAt = keymapBlock.start;
        text = text.slice(0, insertAt) + '\n' + formattedMacros + '\n' + text.slice(insertAt);
      }
    }

    // 2. Update existing layers & add/remove layers inside `keymap { ... };`
    {
      const masked = scanCodeAndComments(text);
      const rootBlock = findNamedBlock(text, masked, /(?:^|\s)\/\s*\{/m);
      const topChildren = listChildBlocks(text, masked, rootBlock.openBrace, rootBlock.closeBrace);
      const keymapBlock = topChildren.find((c) => c.nodeName === 'keymap');
      const layerNodes = listChildBlocks(text, masked, keymapBlock.openBrace, keymapBlock.closeBrace);

      const edits = [];
      const modelByNode = new Map();
      for (const layer of model.layers) {
        modelByNode.set(layer.nodeName, layer);
      }

      const handledNodeNames = new Set();
      for (const node of layerNodes) {
        const layer = modelByNode.get(node.nodeName);
        if (!layer) {
          // Layer deleted in UI
          edits.push({ start: node.start, end: node.end, replacement: '' });
          continue;
        }
        handledNodeNames.add(node.nodeName);

        const dispProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'display-name');
        const bindingsProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'bindings');
        const sensorProp = findPropertyRange(text, masked, node.openBrace + 1, node.closeBrace, 'sensor-bindings');

        if (dispProp && layer.displayName !== undefined) {
          edits.push({
            start: dispProp.valueStart,
            end: dispProp.semiIdx,
            replacement: ` "${layer.displayName.replace(/"/g, '')}"`,
          });
        }

        if (bindingsProp) {
          edits.push({
            start: bindingsProp.valueStart,
            end: bindingsProp.semiIdx,
            replacement: ` ${formatSofleBindings(layer.bindings)}`,
          });
        }

        const hasSensors = Array.isArray(layer.sensorBindings) && layer.sensorBindings.some(Boolean);
        if (sensorProp) {
          if (hasSensors) {
            edits.push({
              start: sensorProp.valueStart,
              end: sensorProp.semiIdx,
              replacement: ` ${formatSensorBindings(layer.sensorBindings)}`,
            });
          } else {
            edits.push({ start: sensorProp.propStart, end: sensorProp.propEnd, replacement: '' });
          }
        } else if (hasSensors) {
          edits.push({
            start: node.closeBrace,
            end: node.closeBrace,
            replacement: `\n            sensor-bindings = ${formatSensorBindings(layer.sensorBindings)};\n        `,
          });
        }
      }

      // Newly added layers
      const newLayers = model.layers.filter((l) => !handledNodeNames.has(l.nodeName));
      if (newLayers.length > 0) {
        const formattedNew = newLayers.map((l) => '\n' + formatNewLayerBlock(l)).join('\n');
        edits.push({
          start: keymapBlock.closeBrace,
          end: keymapBlock.closeBrace,
          replacement: formattedNew + '\n    ',
        });
      }

      text = applyEdits(text, edits);
    }

    return text;
  }

  function parseBinding(bindingStr) {
    const raw = (bindingStr || '&none').trim();
    if (!raw.startsWith('&')) {
      return { behavior: raw, args: [], raw };
    }
    // Tokenize respecting parentheses
    const parts = [];
    let curr = '';
    let depth = 0;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      if (/\s/.test(ch) && depth === 0) {
        if (curr) {
          parts.push(curr);
          curr = '';
        }
      } else {
        curr += ch;
      }
    }
    if (curr) parts.push(curr);
    return {
      behavior: parts[0] || '&none',
      args: parts.slice(1),
      raw,
    };
  }

  return {
    SOFLE_ROW_COUNTS,
    parseKeymap,
    serializeKeymap,
    parseBinding,
    formatSofleBindings,
  };
}));
