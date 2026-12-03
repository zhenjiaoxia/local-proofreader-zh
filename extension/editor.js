(() => {
  const host = document.createElement('div');
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important';
  const ui = host.attachShadow({mode:'open'});
  ui.innerHTML = `<style>
    aside{position:absolute;right:12px;bottom:12px;box-sizing:border-box;width:min(248px,calc(100vw - 24px));max-height:min(42vh,320px);overflow:auto;overscroll-behavior:contain;background:#fffefa;color:#253b35;border:1px solid #cddbd3;border-radius:16px;padding:12px;box-shadow:0 8px 32px #142f251f,0 2px 6px #142f2510;pointer-events:auto;font:14px/1.5 system-ui,"Microsoft YaHei",sans-serif;text-align:left;color-scheme:light}
    aside{cursor:grab;user-select:none} header{cursor:inherit;touch-action:none;user-select:none;display:flex;align-items:center;gap:8px}
    .grip{width:8px;height:12px;flex:none;color:#a5b5ac;background:radial-gradient(circle,currentColor 1px,transparent 1.2px) 0 0/4px 4px} header:hover .grip{color:#708d7c} [role=status]{touch-action:none}
    .seal{display:grid;place-items:center;width:29px;height:29px;border-radius:9px;background:#205949;color:white;font:600 17px/1 "Songti SC",SimSun,serif}
    strong{font-size:14px;letter-spacing:.04em}
    button{font:inherit;cursor:pointer;color:inherit}
    #check{margin-left:auto;background:transparent;border:0;color:#3e6556;border-radius:7px;padding:5px 6px;font-size:12px}
    #check:hover{background:#eaf2ec}
    button:focus-visible{outline:2px solid #31735a;outline-offset:2px}
    [role=status]:not(:empty){display:block;margin-top:10px;padding-top:9px;border-top:1px solid #e4e9e2;color:#53665a;font-size:12px}
    #list:not(:empty){display:grid;gap:5px;margin-top:7px}
    #list button{display:flex;align-items:baseline;gap:9px;width:100%;padding:7px 10px;background:#f2f6f0;border:1px solid transparent;border-radius:8px;text-align:left}
    #list button:hover{background:#e7f1e6;border-color:#b7cbb9}
    del{color:#924746;text-decoration-color:#c99e9a}
    ins{color:#215e42;text-decoration:none;font-weight:650}
    .arrow{color:#738276}
    small{margin-left:auto;color:#4c6958;font-size:11px}
    i{position:absolute;border-bottom:2px dotted #ce1d36;pointer-events:none}
    </style><section></section><aside hidden aria-label="中文校对"><header><span class="seal" aria-hidden="true">校</span><strong>中文校对</strong><span class="grip" aria-hidden="true"></span><button id="check">重新检查</button></header><span role="status"></span><div id="list"></div></aside>`;
  document.documentElement.append(host);
  const panel = ui.querySelector('aside'), status = ui.querySelector('[role=status]');
  const list = ui.querySelector('#list'), marks = ui.querySelector('section');
  const handle = panel;

  let position = null;
  let drag = null;
  function fitPanel() {
    if (!position || panel.hidden) return;
    const x = Math.max(0, Math.min(position.x, innerWidth - panel.offsetWidth));
    const y = Math.max(0, Math.min(position.y, innerHeight - panel.offsetHeight));
    Object.assign(panel.style, {left:x+'px', top:y+'px', right:'auto', bottom:'auto'});
  }
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || e.target.closest('button')) return;
    const rect = panel.getBoundingClientRect();
    drag = {id:e.pointerId, dx:e.clientX-rect.left, dy:e.clientY-rect.top};
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    handle.style.cursor = 'grabbing';
  });
  handle.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    position = {x:e.clientX-drag.dx, y:e.clientY-drag.dy};
    fitPanel();
  });
  handle.addEventListener('lostpointercapture', () => {
    drag = null;
    handle.style.cursor = '';
  });
  new ResizeObserver(fitPanel).observe(panel);
  window.addEventListener('resize', fitPanel);
  let field, timer, generation = 0, composing = false, results = [], checked = '';
  function editable(event) {
    const el = event.composedPath()[0];
    if (!(el instanceof HTMLElement) || el === host || el.closest('[inert]')) return null;
    if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && ['text','search','url','email','tel'].includes(el.type)))
      return el.disabled || el.readOnly ? null : el;
    if (!el.isContentEditable) return null;
    let root = el;
    while (root.parentElement?.isContentEditable) root = root.parentElement;
    return root;
  }
  function snapshot() {
    if (!field.isContentEditable) return {text:field.value};
    let text = '';
    const nodes = [];
    function walk(el) {
      if (el.nodeType === Node.TEXT_NODE) {
        nodes.push({node:el, start:text.length});
        text += el.data;
      } else if (el.nodeType === Node.ELEMENT_NODE) {
        if (el.contentEditable === 'false') {text += '\n'; return;}
        const block = /^(DIV|P|LI|BR|H[1-6])$/.test(el.tagName);
        if (block && text && !text.endsWith('\n')) text += '\n';
        el.childNodes.forEach(walk);
        if (block && text && !text.endsWith('\n')) text += '\n';
      }
    }
    field.childNodes.forEach(walk);
    return {text,nodes};
  }
  function rangeFor(nodes, issue) {
    const first = nodes.find(n => issue.start >= n.start && issue.start < n.start+n.node.length);
    const last = nodes.find(n => issue.end > n.start && issue.end <= n.start+n.node.length);
    if (!first || !last) return;
    const range = new Range();
    range.setStart(first.node, issue.start-first.start);
    range.setEnd(last.node, issue.end-last.start);
    return range;
  }
  function paint() {
    marks.replaceChildren();
    if (!field?.isConnected || !results.length || composing) return;
    const {text,nodes} = snapshot();
    if (text !== checked) return;
    const box = field.getBoundingClientRect();
    let mirror, points = nodes;
    if (!points) {
      mirror = document.createElement('div');
      const style = getComputedStyle(field);
      for (const prop of ['font','line-height','letter-spacing','text-align','direction','text-indent','padding','border','tab-size','word-spacing','word-break'])
        mirror.style.setProperty(prop,style.getPropertyValue(prop));
      Object.assign(mirror.style,{position:'fixed',left:box.left+'px',top:box.top+'px',boxSizing:'border-box',
        width:(field.clientWidth + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth))+'px',
        height:box.height+'px',overflow:'hidden',visibility:'hidden',
        whiteSpace:field.tagName==='INPUT'?'pre':'pre-wrap',overflowWrap:'break-word'});
      const node = document.createTextNode(text);
      mirror.append(node);
      ui.append(mirror);
      mirror.scrollTop = field.scrollTop;
      mirror.scrollLeft = field.scrollLeft;
      points = [{node,start:0}];
    }
    for (const issue of results) {
      for (const rect of rangeFor(points,issue)?.getClientRects() || []) {
        const left=Math.max(rect.left,box.left), right=Math.min(rect.right,box.right);
        if (right<=left || rect.bottom<box.top || rect.bottom>box.bottom) continue;
        const mark = document.createElement('i');
        Object.assign(mark.style,{left:left+'px',top:(rect.bottom-1)+'px',width:(right-left)+'px'});
        marks.append(mark);
      }
    }
    mirror?.remove();
  }
  function apply(issue) {
    if (!field?.isConnected || composing || snapshot().text !== checked) return schedule();
    const {nodes} = snapshot();
    field.focus();
    if (nodes) {
      const range = rangeFor(nodes,issue);
      if (!range || range.toString() !== issue.found) return;
      const selection = field.ownerDocument.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } else if (['text','search','url','tel'].includes(field.type) || field.tagName==='TEXTAREA') {
      field.setSelectionRange(issue.start,issue.end);
    } else {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
      setter.call(field,checked.slice(0,issue.start)+issue.fix+checked.slice(issue.end));
      field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertReplacementText',data:issue.fix}));
      return schedule();
    }
    document.execCommand('insertText',false,issue.fix);
    schedule();
  }
  async function check() {
    clearTimeout(timer);
    if (!field?.isConnected || composing) return;
    const id = ++generation, {text} = snapshot();
    results = []; marks.replaceChildren(); list.replaceChildren();
    if (!/\p{Script=Han}/u.test(text)) {status.textContent='';return;}
    status.textContent='检查中…';
    let reply;
    try { reply = await chrome.runtime.sendMessage({text}); } catch {}
    if (id !== generation || !field?.isConnected || snapshot().text !== text) return;
    if (!reply?.issues) {status.textContent=reply?.error || '请刷新页面后重试';return;}
    checked=text; results=reply.issues;
    status.textContent=results.length ? results.length+' 处建议' : '未发现疑似错字';
    for (const issue of results) {
      const button=document.createElement('button');
      button.innerHTML='<del></del><span class="arrow" aria-hidden="true">→</span><ins></ins><small>替换</small>';
      button.querySelector('del').textContent=issue.found;
      button.querySelector('ins').textContent=issue.fix;
      button.setAttribute('aria-label','将“'+issue.found+'”替换为“'+issue.fix+'”');
      button.onclick=()=>apply(issue);
      list.append(button);
    }
    paint();
  }
  function schedule() {
    clearTimeout(timer); generation++; results=[]; marks.replaceChildren(); list.replaceChildren(); status.textContent='';
    if (!composing) timer=setTimeout(check,550);
  }
  document.addEventListener('focusin',e=>{
    if (e.target===host) return;
    const next=editable(e);
    if (field===next) return;
    field=next; composing=false; panel.hidden=!field; schedule();
  },true);
  document.addEventListener('input',e=>{if (field && editable(e)===field && !e.isComposing) schedule();},true);
  document.addEventListener('compositionstart',e=>{if (field && editable(e)===field) {composing=true;schedule();}},true);
  document.addEventListener('compositionend',e=>{if (field && editable(e)===field) {composing=false;schedule();}},true);
  ui.querySelector('#check').onclick=check;
  ui.addEventListener('mousedown',e=>e.preventDefault());
  document.addEventListener('scroll',paint,true);
  window.addEventListener('resize',paint);
})();

