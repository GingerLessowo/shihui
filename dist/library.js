(function (root) {
  'use strict';
  const search = typeof module !== 'undefined' && module.exports ? require('./search.js') : root.Retrieval;
  const MAX_DOCUMENTS = 1000, MAX_STORAGE_BYTES = 3500000, MAX_BACKUP_BYTES = 4000000;
  function timestamp(value, fallback) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : fallback;
  }
  function readBackup(text, now = new Date().toISOString()) {
    if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error('备份超过 4 MB 限制。');
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('备份格式无法读取。'); }
    if (!data || data.app !== 'shihui' || data.version !== 1 || !Array.isArray(data.documents) || data.documents.length > MAX_DOCUMENTS) throw new Error('请选择拾回导出的备份文件。');
    // Validate the entire file before allowing any of its records into the library.
    return data.documents.map(doc => ({
      ...search.validateDocument(doc),
      createdAt:timestamp(doc.createdAt,now),updatedAt:timestamp(doc.updatedAt,now),demo:false
    }));
  }
  function fingerprint(doc) { return JSON.stringify([doc.title,doc.content,doc.source || '']); }
  function mergeDocuments(existing, incoming, makeId, now = new Date().toISOString()) {
    const seen = new Set(existing.map(fingerprint)), usedIds = new Set(existing.map(doc=>doc.id));
    const added = []; let duplicates = 0;
    for (const entry of incoming) {
      const value = search.validateDocument(entry), key = fingerprint(value);
      if (seen.has(key)) { duplicates++; continue; }
      let id = makeId();
      if (usedIds.has(id)) throw new Error('资料编号重复，请重新导入。');
      usedIds.add(id);seen.add(key);
      added.push({...value,id,demo:false,createdAt:timestamp(entry.createdAt,now),updatedAt:timestamp(entry.updatedAt,now)});
    }
    const documents = [...added,...existing];
    if (documents.length > MAX_DOCUMENTS) throw new Error('资料数量超过 1000 份，请先备份并清理不需要的资料。');
    return {documents,added:added.length,duplicates};
  }
  function encodeLibrary(documents) {
    if (documents.length > MAX_DOCUMENTS) throw new Error('资料数量超过 1000 份。');
    const raw = JSON.stringify({version:1,documents});
    if (new TextEncoder().encode(raw).length > MAX_STORAGE_BYTES) throw new Error('资料库空间快满了，请先备份并清理不需要的资料。');
    return raw;
  }
  function createBackup(documents, now = new Date().toISOString()) {
    const raw = JSON.stringify({app:'shihui',version:1,exportedAt:now,documents:documents.filter(doc=>!doc.demo)},null,2);
    if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) throw new Error('备份超过 4 MB 限制，请先分批下载原文。');
    return raw;
  }
  function sourceKey(doc) { return doc.source ? 'site:' + new URL(doc.source).hostname : doc.demo ? 'sample' : 'local'; }
  function filterDocuments(documents, filter, source) {
    return documents.filter(doc => (filter === 'all' || (filter === 'demo' ? doc.demo : !doc.demo)) && (!source || sourceKey(doc) === source));
  }
  function sortResults(results, sort) {
    const copy = [...results];
    if (sort === 'newest') copy.sort((a,b)=>(Date.parse(b.doc.updatedAt)||0)-(Date.parse(a.doc.updatedAt)||0));
    else if (sort === 'oldest') copy.sort((a,b)=>(Date.parse(a.doc.updatedAt)||0)-(Date.parse(b.doc.updatedAt)||0));
    return copy;
  }
  const api = {readBackup,mergeDocuments,encodeLibrary,createBackup,sourceKey,filterDocuments,sortResults,MAX_BACKUP_BYTES};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RetrievalLibrary = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
