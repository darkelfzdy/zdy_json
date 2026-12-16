const markdownExample = JSON.stringify({
  简介: '欢迎来到 **云端书房**。\n\n- [x] 选书\n- [ ] 借阅',
  馆藏: [{书名:'山海经',库存:12},{书名:'诗经',库存:8}],
  借阅流程: '```mermaid\nflowchart LR\n  A[选书] --> B{有库存?}\n  B -->|是| C[借阅]\n  B -->|否| D[预约]\n```',
  统计: '总藏书量为 $12 + 8 = 20$ 本。\n\n```js\nconst total = 12 + 8;\n```'
}, null, 2);

// 直接遍历格式化器的行，避免长数字在转换过程中损失精度。
function toMarkdown(rows) {
  function children(i) {
    const result = [];
    for (let j = i+1; j < rows[i].end; j = (rows[j].end ?? j)+1) result.push(j);
    return result;
  }
  function value(i) {
    const token = rows[i].value;
    return token.startsWith('"') ? JSON.parse(token) || '""' : token;
  }
  const key = i => JSON.parse(rows[i].key);
  const label = text => text.replace(/[\r\n]+/g,' ').replace(/[\\`*_{}\[\]<>|#~$&!]/g,'\\$&') || '""';
  const cell = i => value(i).replaceAll('|','\\|');
  const line = cells => `| ${cells.join(' | ')} |`;
  function table(items) {
    if (!items.every(i => rows[i].value === '{')) return;
    const columns = children(items[0]).map(key);
    const records = [];
    for (const item of items) {
      const fields = children(item);
      if (fields.length !== columns.length || fields.some(i => rows[i].end ||
          /^mermaid$/i.test(key(i)) || /[\r\n]/.test(value(i)))) return;
      const byName = new Map(fields.map(i => [key(i),i]));
      if (byName.size !== fields.length || !columns.every(name => byName.has(name))) return;
      records.push(line(columns.map(name => cell(byName.get(name)))));
    }
    return [line(columns.map(label)), line(columns.map(() => '---')),
      ...records].join('\n');
  }
  function block(i, level) {
    const row = rows[i];
    if (!row.end) {
      const text = value(i);
      if (row.key && /^mermaid$/i.test(key(i)) && !/^\s*(```|~~~)/.test(text)) {
        return '```mermaid\n' + text + '\n```';
      }
      return text;
    }
    if (level > 6) return '```json\n' + rows.slice(i,row.end+1).map((r,n) =>
      (n && r.key ? r.key + ':' : '') + r.value + (r === rows[row.end] ? '' : r.comma)).join('') + '\n```';
    const items = children(i);
    const array = row.value === '[';
    if (array) {
      const grid = table(items);
      if (grid) return grid;
      if (items.every(j => !rows[j].end && !/[\r\n]/.test(value(j)))) {
        return items.map(j => '- ' + value(j)).join('\n');
      }
    }
    if (!array && items.length === 1 && rows[items[0]].value.startsWith('"') &&
        /^markdown$/i.test(key(items[0]))) return block(items[0], level);
    return items.map((j,n) => {
      const title = array ? `第 ${n+1} 项` : label(key(j));
      return `${'#'.repeat(level)} ${title}\n\n${block(j,level+1)}`;
    }).join('\n\n');
  }
  return block(0,1);
}

let renderer, mermaidReady, diagramId = 0;
function createRenderer() {
  const md = markdownit({
    html:false, linkify:true,
    highlight(code,language) {
      if (language && hljs.getLanguage(language)) return hljs.highlight(code,{language}).value;
      return '';
    }
  }).use(mdItPluginKatex.katex,{trust:false, maxSize:20});
  return md;
}

function loadMermaid() {
  if (!mermaidReady) mermaidReady = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = 'vendor/mermaid.min.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  return mermaidReady;
}

async function renderDiagrams(blocks,dark) {
  for (const code of blocks) {
    if (!code.isConnected) return;
    try {
      await loadMermaid();
      if (!code.isConnected) return;
      mermaid.initialize({startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,
        theme:dark ? 'dark' : 'base',htmlLabels:false,
        themeVariables:dark ? {} : {primaryColor:'#ffead5',primaryBorderColor:'#c34804',lineColor:'#ac5426'}});
      const {svg} = await mermaid.render(`diagram${++diagramId}`,code.textContent);
      const image = new Image();
      image.className = 'diagram';
      image.alt = 'Mermaid 图表';
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await image.decode();
      code.parentElement.replaceWith(image);
    } catch {
      code.parentElement.before(element('div','error','Mermaid 渲染失败，已保留源码'));
    }
  }
}

function preview(out,text,dark) {
  try {
    renderer ??= createRenderer();
    out.innerHTML = renderer.render(text);
    for (const item of out.querySelectorAll('li')) {
      const first = item.firstChild;
      if (first?.nodeType !== Node.TEXT_NODE || !/^\[[ xX]\] /.test(first.data)) continue;
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.disabled = true;
      box.checked = first.data[1] !== ' ';
      item.classList.add('task-list-item');
      first.deleteData(0,3);
      item.prepend(box);
    }
    renderDiagrams(out.querySelectorAll('pre > code.language-mermaid'),dark);
  } catch {
    out.className = 'raw';
    out.textContent = text;
    $('notice').textContent = '预览失败，已显示源码';
  }
}
