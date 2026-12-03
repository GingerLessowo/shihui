/* All document content stays in this browser. No analytics or network requests. */
'use strict';
const $ = id => document.getElementById(id);
const STORE = 'shi-hui-library-v1';
const sampleDate = '2026-12-03T08:00:00.000Z';
const examples = [
  {id:'sample-points',title:'会员积分到期提醒方案',content:'背景\n会员反馈：积分还没有用，过了有效期就失效了。我们准备在积分到期前提醒用户。\n\n提醒时间\n在到期前 7 天发送第一次提醒，到期前 1 天再提醒一次。同一个用户一天最多收到一次消息。\n\n提醒内容\n写清楚即将到期的积分数量、到期日期，以及可以兑换的商品。入口直接打开积分兑换页，减少寻找步骤。\n\n如何判断有效\n观察提醒后的兑换人数、消息点击率和用户投诉。先做小范围比较，再决定是否扩大。\n\n这是一份演示资料，不代表真实项目结果。',source:'',demo:true},
  {id:'sample-interview',title:'用户访谈：少问想不想，多问上一次',content:'做用户访谈时，先了解已经发生的事情。\n\n可以这样问\n上一次遇到这个问题是什么时候？当时具体要完成什么任务？你用了什么办法？中间最麻烦的一步是什么？最后解决了吗？\n\n尽量避免\n不要一开始就问“如果有这个功能，你会不会用”。用户说喜欢，并不等于会真正使用。\n\n记录方式\n分别记下用户的原有做法、实际困难、发生频率和替代成本。没有测到的时间或费用留空，不凭印象填数。\n\n这是一份用于搜索演示的虚构工作笔记。',source:'',demo:true},
  {id:'sample-weekly',title:'一份让同事看得懂的周报',content:'周报不需要把每天做的事情流水账列一遍。先写结果，再写问题和下一步。\n\n本周完成\n本周交付了什么？帮助谁解决了哪个具体问题？有实际数字就附上，没有就用具体事实说明。\n\n遇到的问题\n说清楚阻碍、影响和需要谁协助。不要只写“持续跟进”。\n\n下周安排\n列出最重要的两三件事，每件事写明预期交付。对仍不确定的时间，说明依赖条件。\n\n这是一份用于演示搜索的示例资料。',source:'',demo:true},
  {id:'sample-landing',title:'注册页优化观察笔记',content:'观察用户首次注册的过程，记录哪些步骤出现停顿。\n\n本轮待验证的想法\n减少注册表单字段，把非必要信息放到注册完成后再填写。解释为什么需要手机号，并给出清晰的错误提示。\n\n准备记录的指标\n注册完成率：完成注册的人数除以开始注册的人数。\n完成耗时：从开始填写到注册成功的时间。\n\n注意\n不能只看按钮点击次数增加，还要看用户是否真的完成了注册。\n\n这是虚构的示例，不包含真实测试数据。',source:'',demo:true},
  {id:'sample-meeting',title:'会议纪要里最值得留下的三件事',content:'会议结束后，最容易丢的是为什么这么决定，以及谁来完成下一步。\n\n决策\n记下最终选择和关键原因。如果还没有结论，就明确标记待定。\n\n行动\n每项行动有负责人、交付物和约定时间。避免写成“大家一起研究”。\n\n参考资料\n保留讨论中真正用到的资料标题和来源，方便下次核对。\n\n这是一份用于搜索演示的示例笔记。',source:'',demo:true},
  {id:'sample-pricing',title:'给新产品定价前，先看替代办法',content:'用户不一定会拿你的产品和同类应用比较。也可能继续用表格、请同事帮忙，或者干脆不解决。\n\n先问清楚\n现在怎么完成这项任务？需要花多少时间？是否真的付过钱？\n\n再验证价格\n“愿意付费”只是一条线索，不能当成成交。先看用户是否重复遇到问题、是否愿意继续使用，再做具体购买验证。\n\n这是一份用于演示搜索的虚构工作资料。',source:'',demo:true}
].map(doc => ({...doc,createdAt:sampleDate,updatedAt:sampleDate}));
let documents = [], filter = 'all', sourceFilter = '', activeId = null, editingId = null, editingVersion = null, blockedStorage = false, rawBackup = null, toastTimer;
function notify(message, error = false, persistent = false) {
  clearTimeout(toastTimer); $('toast').textContent = message; $('toast').className = 'toast' + (error ? ' error' : ''); $('toast').hidden = false;
  if (!persistent) toastTimer = setTimeout(() => {$('toast').hidden = true;}, error ? 16000 : 5000);
}
function id() { return globalThis.crypto?.randomUUID?.() || 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2); }
function load() {
  try {
    const raw = localStorage.getItem(STORE);
    rawBackup = raw;
    if (raw === null) { documents = examples; blockedStorage = false; return true; }
    rawBackup = raw;
    const data = JSON.parse(raw);
    if (data.version !== 1 || !Array.isArray(data.documents) || data.documents.length > 1000) throw new Error('格式异常');
    const ids = new Set();
    documents = data.documents.map(doc => {
      const value = Retrieval.validateDocument(doc);
      if (typeof doc.id !== 'string' || ids.has(doc.id)) throw new Error('编号异常');
      ids.add(doc.id);
      return {...value,id:doc.id,demo:doc.demo === true,createdAt:doc.createdAt || sampleDate,updatedAt:doc.updatedAt || sampleDate};
    });
    blockedStorage = false;
    return true;
  } catch {
    documents = examples;
    blockedStorage = true;
    notify('浏览器存储暂不可用。原有数据未改动，请先点“备份我的资料”保存副本，再检查浏览器设置。', true, true);
    return false;
  }
}
function persist(next) {
  if (blockedStorage) { notify('暂时无法保存。请先备份原有资料，并检查浏览器是否允许本地存储。', true); return false; }
  let raw;
  try { raw = RetrievalLibrary.encodeLibrary(next); } catch(error) { notify(error.message,true); return false; }
  try {
    if (localStorage.getItem(STORE) !== rawBackup) {
      load();render();notify('另一页刚修改了资料，已刷新列表。本次内容尚未保存，请核对后再保存。',true);return false;
    }
    localStorage.setItem(STORE, raw); documents = next; rawBackup = raw; return true;
  }
  catch { notify('保存失败，可能是浏览器存储空间不足或被禁用。输入内容仍保留在窗口里。', true); return false; }
}
function element(tag, text, className) { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; }
function highlighted(text, terms) {
  const fragment = document.createDocumentFragment();
  if (!terms.length) { fragment.append(document.createTextNode(text)); return fragment; }
  let last = 0;
  for (const [start,end] of Retrieval.matchRanges(text,terms)) {
    fragment.append(document.createTextNode(text.slice(last,start)),element('mark',text.slice(start,end))); last = end;
  }
  fragment.append(document.createTextNode(text.slice(last))); return fragment;
}
function dateLabel(value) { const date = new Date(value); return Number.isNaN(date.valueOf()) ? '刚刚保存' : date.toLocaleDateString('zh-CN',{month:'short',day:'numeric'}); }
function sourceLabel(doc) { return doc.source ? new URL(doc.source).hostname : doc.demo ? '拾回示例 · 虚构内容' : '保存在当前浏览器'; }
function matchReason(result) {
  const location = result.titleTerms.length && result.contentTerms.length ? '标题和正文' : result.titleTerms.length ? '标题' : '正文';
  return `匹配${location}：${result.terms.slice(0,4).join('、')}${result.terms.length>4?'等':''}`;
}
function renderSources() {
  const scope=RetrievalLibrary.filterDocuments(documents,filter,''), sources=new Map();
  for(const doc of scope) {
    const key=RetrievalLibrary.sourceKey(doc), current=sources.get(key);
    sources.set(key,{label:key==='sample'?'示例资料':key==='local'?'手动添加与文件导入':new URL(doc.source).hostname,count:(current?.count||0)+1});
  }
  if(sourceFilter&&!sources.has(sourceFilter))sourceFilter='';
  const all=element('option','全部来源');all.value='';$('source-filter').replaceChildren(all);
  for(const [key,value] of sources) {const option=element('option',`${value.label}（${value.count}）`);option.value=key;$('source-filter').append(option);}
  $('source-filter').value=sourceFilter;
  $('reset-filters').hidden=!sourceFilter&&$('sort-order').value==='relevance';
}
function render() {
  $('all-count').textContent = documents.length;
  $('personal-count').textContent = documents.filter(d => !d.demo).length;
  $('demo-count').textContent = documents.filter(d => d.demo).length;
  document.querySelectorAll('[data-filter]').forEach(button => { const active = button.dataset.filter === filter; button.classList.toggle('active',active); button.setAttribute('aria-pressed',String(active)); });
  const query = $('query').value.trim();
  renderSources();
  const scoped = RetrievalLibrary.filterDocuments(documents,filter,sourceFilter);
  $('sort-order').options[0].textContent=query?'相关程度':'默认顺序';
  const results = RetrievalLibrary.sortResults(Retrieval.search(scoped,query),$('sort-order').value);
  $('results-title').textContent = query ? '搜索结果' : {all:'全部资料',personal:'我添加的资料',demo:'示例资料'}[filter];
  $('result-summary').textContent = query ? `找到 ${results.length} 份相关资料 · 搜索范围：${scoped.length} 份` : `${scoped.length} 份资料 · 点击卡片查看完整正文`;
  $('results').replaceChildren();
  if (!results.length) {
    const empty = element('div',undefined,'empty'); empty.append(element('div','⌕'),element('h3',query ? '这次还没找到' : '这里还没有资料'),element('p',query ? '试试更短的关键词，或确认正文已经保存。也可以切换到“全部资料”再找。' : '把文章或笔记粘贴进来，之后就能按内容找回。'));
    const action = element('button',query ? '查看全部资料' : '添加第一份资料','primary');
    action.addEventListener('click',() => {if (query) {filter='all';sourceFilter='';$('query').value='';render();} else openEditor();});
    empty.append(action); $('results').append(empty); return;
  }
  for (const result of results) {
    const {doc,terms}=result;
    const card = element('article',undefined,'card'); card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','查看原文：'+doc.title);
    const top = element('div',undefined,'card-top'); top.append(element('span','▤','doc-icon'),element('span',doc.demo?'示例资料':'我的资料','pill'));
    const title = element('h3');title.append(highlighted(doc.title,terms));
    const excerpt = element('p',undefined,'excerpt');excerpt.append(highlighted(Retrieval.snippet(doc.content,terms),terms));
    const bottom = element('div',undefined,'card-bottom'); bottom.append(element('span',sourceLabel(doc)),element('span',dateLabel(doc.updatedAt)));
    card.append(top,title,excerpt,bottom);
    if(query)card.insertBefore(element('p',matchReason(result),'match-reason'),bottom);
    card.addEventListener('click',()=>openReader(doc.id));card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openReader(doc.id);}});
    $('results').append(card);
  }
}
function openEditor(docId = null) {
  editingId=docId; const doc=documents.find(d=>d.id===docId);editingVersion=doc?JSON.stringify(doc):null;$('document-form').reset();
  $('editor-title').textContent=doc?'编辑资料':'添加资料';
  if(doc){$('doc-title').value=doc.title;$('doc-source').value=doc.source;$('doc-content').value=doc.content;}
  $('editor').showModal(); $('doc-title').focus();
}
function openReader(docId) {
  const doc=documents.find(d=>d.id===docId);if(!doc)return;activeId=docId;
  $('reader-title').textContent=doc.title;$('reader-meta').textContent=sourceLabel(doc)+' · '+doc.content.length.toLocaleString('zh-CN')+' 字符 · '+dateLabel(doc.updatedAt);
  const matches=Retrieval.search([doc],$('query').value)[0];
  $('reader-match').hidden=!matches?.terms.length;
  $('reader-match').textContent=matches?.terms.length?matchReason(matches):'';
  $('reader-content').replaceChildren(highlighted(doc.content,matches?.terms||[]));
  $('source-link').hidden=!doc.source;$('source-link').removeAttribute('href');if(doc.source)$('source-link').href=doc.source;
  $('delete-button').textContent=doc.demo?'移除此示例':'删除资料';$('reader').showModal();
}
$('document-form').addEventListener('submit',event=>{
  event.preventDefault();let value;
  try {value=Retrieval.validateDocument({title:$('doc-title').value,source:$('doc-source').value,content:$('doc-content').value});}
  catch(error){notify(error.message,true);return;}
  const now=new Date().toISOString(),previous=documents.find(d=>d.id===editingId);
  if(editingId&&(!previous||JSON.stringify(previous)!==editingVersion)){notify('这份资料在另一页发生了变化。本次输入已保留，请先复制内容，再重新打开资料核对。',true);return;}
  const doc={...value,id:previous?.id||id(),demo:false,createdAt:previous?.createdAt||now,updatedAt:now};
  const next=previous?documents.map(d=>d.id===previous.id?doc:d):[doc,...documents];
  if(!persist(next))return;
  $('editor').close();filter='personal';sourceFilter='';$('query').value='';render();notify('已保存，之后可以按内容找到它。');
});
$('add-button').addEventListener('click',()=>openEditor());
$('edit-button').addEventListener('click',()=>{$('reader').close();openEditor(activeId);});
$('delete-button').addEventListener('click',()=>{$('delete-confirm').showModal();});
$('confirm-delete').addEventListener('click',()=>{if(!persist(documents.filter(d=>d.id!==activeId)))return;$('delete-confirm').close();$('reader').close();activeId=null;render();notify('资料已移除。');});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;sourceFilter='';render();}));
$('source-filter').addEventListener('change',()=>{sourceFilter=$('source-filter').value;render();});
$('sort-order').addEventListener('change',render);
$('reset-filters').addEventListener('click',()=>{sourceFilter='';$('sort-order').value='relevance';render();});
$('search-form').addEventListener('submit',event=>{event.preventDefault();render();});
let debounce;$('query').addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(render,180);});
document.querySelectorAll('[data-query]').forEach(button=>button.addEventListener('click',()=>{$('query').value=button.dataset.query;filter='all';sourceFilter='';$('sort-order').value='relevance';render();}));
function download(text,name,type='application/json') {const url=URL.createObjectURL(new Blob([text],{type}));const a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function exportBackup() {
  if(blockedStorage&&rawBackup){download(rawBackup,'拾回-原始数据备份.json');return;}
  const personal=documents.filter(d=>!d.demo);
  if(!personal.length){notify('还没有个人资料。先添加一份，再下载备份。');return;}
  try {download(RetrievalLibrary.createBackup(documents),'拾回备份-'+new Date().toISOString().slice(0,10)+'.json');notify('已请求下载备份。请确认浏览器已保存文件，下次可通过“导入文件”恢复。');}
  catch(error){notify(error.message,true);}
}
$('export-button').addEventListener('click',exportBackup);
$('mobile-export-button').addEventListener('click',exportBackup);
$('download-button').addEventListener('click',()=>{
  const doc=documents.find(d=>d.id===activeId);if(!doc)return;
  const filename=(doc.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').replace(/[. ]+$/g,'')||'拾回资料').slice(0,100)+'.txt';
  const text='\uFEFF'+doc.title+'\n'+(doc.source?'原文来源：'+doc.source+'\n':'')+'\n'+doc.content;
  download(text,filename,'text/plain;charset=utf-8');notify('已请求下载原文，请在浏览器下载列表中查看。');
});
$('import-button').addEventListener('click',()=>$('file-input').click());
$('file-input').addEventListener('change',async event=>{
  const files=[...event.target.files];event.target.value='';if(!files.length)return;
  if(files.length>25){notify('一次最多导入 25 个文件，请分批添加。',true);return;}
  $('import-button').disabled=true;const pending=[],failures=[];
  try{
    let totalBytes=0;
    for(const file of files){
      try{
        totalBytes+=file.size;
        const extension=file.name.split('.').pop().toLowerCase();
        if(file.size>(extension==='json'?4000000:2000000)||totalBytes>8000000)throw new Error('文件过大（文字文件最多 2 MB、备份最多 4 MB，每批最多 8 MB）');
        const text=await file.text();let entries;
        if(extension==='json'){
          entries=RetrievalLibrary.readBackup(text);
        }else{
          if(!['txt','md','markdown','html','htm'].includes(extension))throw new Error('暂不支持这种文件');
          let content=text,title=file.name.replace(/\.[^.]+$/,'').slice(0,160),source='';
          if(['html','htm'].includes(extension)){
            const parsed=new DOMParser().parseFromString(text,'text/html');
            parsed.querySelectorAll('script,style,noscript,iframe,object,embed,template').forEach(node=>node.remove());
            source=Retrieval.safeUrl(parsed.querySelector('link[rel~="canonical"]')?.getAttribute('href'))||Retrieval.safeUrl(parsed.querySelector('meta[property="og:url"]')?.getAttribute('content'));
            parsed.querySelectorAll('br,p,div,h1,h2,h3,h4,h5,h6,li,section,article,tr').forEach(node=>node.append(parsed.createTextNode('\n')));
            title=(parsed.title.trim()||title).slice(0,160);content=(parsed.body.textContent||'').replace(/\n[\t ]*\n(?:[\t ]*\n)+/g,'\n\n');
          }
          if(content.includes('\u0000'))throw new Error('文件不是可读取的文字');
          entries=[Retrieval.validateDocument({title,content,source})];
        }
        pending.push(...entries);
      }catch(error){failures.push(file.name+'：'+(error instanceof SyntaxError?'备份格式无法读取':error.message));}
    }
    let merged;
    try {merged=RetrievalLibrary.mergeDocuments(documents,pending,id);} catch(error){notify(error.message+' 本批未保存。',true);return;}
    if(merged.added&&!persist(merged.documents))return;
    if(merged.added){filter='personal';sourceFilter='';$('query').value='';render();}
    const summary=`已导入 ${merged.added} 份资料${merged.duplicates?'，跳过 '+merged.duplicates+' 份重复资料':''}。`;
    notify(summary+(failures.length?' 未导入：'+failures.join('；'):''),failures.length>0);
  }finally{$('import-button').disabled=false;}
});
window.addEventListener('storage',event=>{if(event.key===STORE||event.key===null){const loaded=load();render();if(loaded)notify('已同步这个浏览器其他标签页的改动。');}});
load();render();
