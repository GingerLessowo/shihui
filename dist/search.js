(function (root) {
  'use strict';
  const normalize = text => String(text || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const synonyms = [['过期', '到期'], ['访谈', '采访'], ['周报', '工作总结'], ['续订', '续费']];
  function tokens(text) {
    const cleaned = normalize(text).replace(/帮我找一下|帮我找|帮我|找一下|上次那个|之前那个|之前|那个|怎么|如何|一下|的|了|吗|呢/g, ' ');
    const output = new Set();
    for (const part of cleaned.match(/[a-z0-9_]+|[\u3400-\u9fff]+/g) || []) {
      if (/^[a-z0-9_]+$/.test(part) || part.length < 2) output.add(part);
      else for (let i = 0; i < part.length - 1; i++) output.add(part.slice(i, i + 2));
    }
    const result = [...output];
    return result.some(term => term.length > 1) ? result.filter(term => !/^[\u3400-\u9fff]$/.test(term)) : result;
  }
  function queryTokens(query) {
    const result = new Set(tokens(query));
    for (const group of synonyms) if (group.some(word => normalize(query).includes(word))) {
      for (const word of group) for (const token of tokens(word)) result.add(token);
    }
    return [...result];
  }
  function search(documents, query) {
    const terms = queryTokens(query);
    if (!normalize(query)) return documents.map(doc => ({doc, score: 0, terms: [], titleTerms: [], contentTerms: []}));
    if (!terms.length) return [];
    const scored = documents.map(doc => {
      const title = normalize(doc.title), content = normalize(doc.content);
      const hits = terms.filter(term => title.includes(term) || content.includes(term));
      const titleTerms = hits.filter(term => title.includes(term));
      const contentTerms = hits.filter(term => content.includes(term));
      const exact = title.includes(normalize(query)) || content.includes(normalize(query));
      const score = hits.length / terms.length + titleTerms.length / terms.length * .45 + (exact ? .5 : 0);
      return {doc, score, terms: hits, titleTerms, contentTerms};
    });
    return scored.filter(item => item.terms.length >= (terms.length >= 5 ? 2 : 1) && item.score >= .16).sort((a, b) => b.score - a.score);
  }
  function safeUrl(value) {
    if (!value || !String(value).trim()) return '';
    try {
      const url = new URL(String(value).trim());
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }
  function validateDocument(value) {
    if (!value || typeof value !== 'object' || typeof value.title !== 'string' || typeof value.content !== 'string') throw new Error('资料需要包含标题和正文。');
    const title = value.title.trim(), content = value.content.trim();
    if (!title || !content || title.length > 160 || content.length > 200000) throw new Error('标题或正文为空，或超过长度限制。');
    if (value.source && (typeof value.source !== 'string' || value.source.length > 2000 || !safeUrl(value.source))) throw new Error('来源链接需要以 http:// 或 https:// 开头，且不超过 2000 个字符。');
    return {title, content, source: safeUrl(value.source)};
  }
  // Keep original character offsets while folding width, case and whitespace.
  function foldedOffsets(text) {
    const starts = [], ends = []; let folded = '';
    for (const match of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
      for (const char of match[0].normalize('NFKC').toLowerCase()) {
        if (/\s/u.test(char)) {
          if (!folded || folded.endsWith(' ')) continue;
          folded += ' '; starts.push(match.index); ends.push(match.index + match[0].length);
        } else {
          folded += char;
          for (let i = 0; i < char.length; i++) { starts.push(match.index); ends.push(match.index + match[0].length); }
        }
      }
    }
    return {text:folded.trimEnd(), starts, ends};
  }
  function matchRanges(content, terms) {
    const text = String(content);
    if (!terms?.length) return [];
    const folded = foldedOffsets(text), ranges = [];
    for (const term of new Set(terms.map(normalize).filter(Boolean))) {
      let at = folded.text.indexOf(term);
      while (at >= 0) {
        ranges.push([folded.starts[at],folded.ends[at + term.length - 1]]);
        at = folded.text.indexOf(term,at + 1);
      }
    }
    ranges.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    const merged = [];
    for (const range of ranges) {
      const previous = merged[merged.length - 1];
      if (previous && range[0] <= previous[1]) previous[1] = Math.max(previous[1],range[1]);
      else merged.push([...range]);
    }
    return merged;
  }
  function snippet(content, terms, length = 120) {
    const text = String(content), ranges = matchRanges(text,terms);
    const start = ranges.length ? Math.max(0,ranges[0][0] - 28) : 0;
    return (start > 0 ? '…' : '') + text.slice(start, start + length).replace(/\s+/g, ' ') + (text.length > start + length ? '…' : '');
  }
  const api = {normalize, tokens, queryTokens, search, safeUrl, validateDocument, snippet, matchRanges};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Retrieval = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
