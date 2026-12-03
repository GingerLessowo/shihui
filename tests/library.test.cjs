const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readBackup,mergeDocuments,encodeLibrary,createBackup,filterDocuments,sortResults}=require('../dist/library.js');
const old='2025-03-01T09:00:00.000Z',now='2026-12-03T08:00:00.000Z';
const personal={id:'old-id',title:'旧文章',content:'积分到期前提醒。',source:'https://example.com/notes',createdAt:old,updatedAt:old,demo:false};
test('export and restore preserve original text, source and timestamps',()=>{
 const raw=createBackup([personal,{...personal,id:'demo',demo:true}],now);
 const restored=readBackup(raw,now);
 assert.equal(restored.length,1);assert.equal(restored[0].createdAt,old);assert.equal(restored[0].updatedAt,old);
 assert.equal(restored[0].content,personal.content);assert.equal(restored[0].source,personal.source);
 const merged=mergeDocuments([],restored,()=> 'new-id',now);
 assert.equal(merged.documents[0].id,'new-id');assert.equal(merged.documents[0].createdAt,old);
});
test('restoring the same backup twice does not duplicate articles',()=>{
 const restored=readBackup(createBackup([personal],now),now);
 const merged=mergeDocuments([personal],restored,()=> 'another',now);
 assert.equal(merged.added,0);assert.equal(merged.duplicates,1);assert.equal(merged.documents.length,1);
});
test('duplicate records inside a backup are skipped without modifying existing data',()=>{
 let id=0;
 const existing=[{...personal,id:'other',title:'另一篇',content:'保持原样'}];
 const before=JSON.stringify(existing);
 const merged=mergeDocuments(existing,[personal,personal],()=>String(++id),now);
 assert.equal(merged.added,1);assert.equal(merged.duplicates,1);assert.equal(JSON.stringify(existing),before);
});
test('a bad record rejects its entire backup before any article is imported',()=>{
 const raw=JSON.stringify({app:'shihui',version:1,documents:[personal,{title:'bad',content:'',source:''}]});
 assert.throws(()=>readBackup(raw,now));
 for(const value of ['null','{}','{','{"app":"shihui","version":8,"documents":[]}']) assert.throws(()=>readBackup(value,now));
});
test('large exported backups exceeding the former 2 MB import limit can be restored',()=>{
 const docs=Array.from({length:12},(_,i)=>({...personal,id:'id'+i,title:'文章'+i,content:'中'.repeat(60000)}));
 encodeLibrary(docs);
 const raw=createBackup(docs,now);
 assert.ok(Buffer.byteLength(raw)>2000000);assert.equal(readBackup(raw,now).length,12);
});
test('missing historical timestamps use a valid fallback while old backups remain compatible',()=>{
 const raw=JSON.stringify({app:'shihui',version:1,documents:[{title:'旧版备份',content:'原文',source:'',updatedAt:'invalid'}]});
 const [restored]=readBackup(raw,now);
 assert.equal(restored.createdAt,now);assert.equal(restored.updatedAt,now);
});
test('unsafe URLs in backup files are rejected',()=>{
 const raw=JSON.stringify({app:'shihui',version:1,documents:[{...personal,source:'javascript:alert(1)'}]});
 assert.throws(()=>readBackup(raw,now));
});
test('library size and document count limits never silently discard articles',()=>{
 assert.throws(()=>encodeLibrary(Array.from({length:1001},()=>personal)));
 assert.throws(()=>encodeLibrary([{...personal,content:'中'.repeat(1200000)}]));
 assert.throws(()=>mergeDocuments(Array.from({length:1000},(_,i)=>({...personal,id:String(i),title:'文'+i})),[{...personal,title:'新文章'}],()=> 'new-id',now));
});
test('source filtering combines with the personal library without changing source documents',()=>{
 const docs=[personal,{...personal,id:'demo',source:'',demo:true},{...personal,id:'local',source:'',demo:false}];
 assert.deepEqual(filterDocuments(docs,'personal','site:example.com').map(doc=>doc.id),['old-id']);
 assert.deepEqual(filterDocuments(docs,'personal','local').map(doc=>doc.id),['local']);
 assert.deepEqual(filterDocuments(docs,'demo','').map(doc=>doc.id),['demo']);
 assert.equal(docs.length,3);
});
test('date sorting respects original save dates and does not mutate relevance order',()=>{
 const results=[{doc:personal,score:1},{doc:{...personal,id:'new',updatedAt:now},score:.5}];
 assert.equal(sortResults(results,'newest')[0].doc.id,'new');
 assert.equal(sortResults(results,'oldest')[0].doc.id,'old-id');
 assert.equal(results[0].doc.id,'old-id');
});
