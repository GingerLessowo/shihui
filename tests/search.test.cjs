const {test}=require('node:test');
const assert=require('node:assert/strict');
const {search,safeUrl,validateDocument,snippet,matchRanges}=require('../dist/search.js');
const docs=[
 {id:'points',title:'会员运营讨论',content:'积分到期前七天发送消息提醒，减少用户的积分损失。'},
 {id:'weekly',title:'周报写作',content:'先写完成结果，再写问题和下周安排。'},
 {id:'english',title:'Incident review',content:'Investigate nginx upstream timeout and HTTP 502 errors.'},
];
test('finds a remembered fragment in body without a title match',()=>{
 assert.equal(search(docs,'之前那个积分到期前提醒的')[0].doc.id,'points');
 assert.equal(search(docs,'周报怎么写')[0].doc.id,'weekly');
});
test('unrelated and punctuation-only queries return no fabricated result',()=>{
 assert.deepEqual(search(docs,'火星种土豆'),[]);assert.deepEqual(search(docs,'???'),[]);
});
test('supports case-insensitive English search and preserves all items for an empty query',()=>{
 assert.equal(search(docs,'NGINX timeout')[0].doc.id,'english');assert.equal(search(docs,'').length,3);
});
test('an explicit synonym expands expired to due without inventing an answer',()=>{
 assert.equal(search(docs,'积分过期提醒')[0].doc.id,'points');
});
test('only HTTP links are accepted; unsafe imported links are rejected',()=>{
 for(const value of ['javascript:alert(1)','data:text/html,test','file:///etc/passwd','not a url'])assert.equal(safeUrl(value),'');
 assert.equal(safeUrl('https://example.com/a'),'https://example.com/a');
 assert.throws(()=>validateDocument({title:'x',content:'y',source:'javascript:alert(1)'}));
});
test('rejects missing or oversized data and retains literal markup as plain content',()=>{
 for(const doc of [null,{title:' ',content:'x'},{title:'x',content:''},{title:'x',content:'y'.repeat(200001)}])assert.throws(()=>validateDocument(doc));
 assert.equal(validateDocument({title:' <img src=x> ',content:' <script>alert(1)</script> '}).content,'<script>alert(1)</script>');
});
test('excerpt finds the matching part deep inside a long document',()=>{
 const content='背景介绍。'.repeat(200)+'积分到期提醒是关键。';
 const result=snippet(content,['积分']);assert.ok(result.includes('积分到期'));assert.ok(result.startsWith('…'));
});
test('shows whether a real match came from title or body',()=>{
 const result=search(docs,'积分提醒')[0];
 assert.deepEqual(result.titleTerms,[]);assert.ok(result.contentTerms.includes('积分'));
 assert.ok(search(docs,'周报')[0].titleTerms.includes('周报'));
});
test('does not return many unrelated articles because a question contains a single common character',()=>{
 const result=search([{id:'interview',title:'用户访谈',content:'访谈准备'},{id:'unrelated',title:'其他资料',content:'这是一个问题'}],'访谈怎么问');
 assert.deepEqual(result.map(item=>item.doc.id),['interview']);
});
test('requires more than an incidental fragment for a longer query',()=>{
 assert.deepEqual(search([{title:'无关资料',content:'用户可以保存资料'}],'天气预报城市用户通知'),[]);
});
test('excerpt offsets stay correct after many newlines and spaces',()=>{
 const content='背景\n\n    '.repeat(200)+'重要结论：积分到期提醒。';
 assert.ok(snippet(content,['积分']).includes('积分到期'));
});
test('full-width text and combining characters are highlighted at original offsets',()=>{
 const text='资料：ＮＧＩＮＸ，Cafe\u0301';
 const ranges=matchRanges(text,['nginx','café']);
 assert.deepEqual(ranges.map(([start,end])=>text.slice(start,end)),['ＮＧＩＮＸ','Cafe\u0301']);
});
test('overlapping matches merge without losing the original text',()=>{
 const text='积分到期提醒';
 assert.deepEqual(matchRanges(text,['积分','分到','到期']),[[0,4]]);
});
