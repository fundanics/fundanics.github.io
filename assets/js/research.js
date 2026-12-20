/* Research Repository: live Supabase catalogue with static JSON fallback.
   Public reads use the project publishable key; RLS controls row visibility. */
(function () {
  'use strict';
  var app = document.getElementById('research-app');
  if (!app || !window.fetch) return;
  var root = app.getAttribute('data-root') || '';
  var entriesNode = document.getElementById('entries');
  var statusNode = document.getElementById('research-db-status');

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeLocalPath(path) {
    if (typeof path !== 'string' || !path || path.charAt(0) === '/' ||
        /[<>"'\\\\]/.test(path)) return root;
    var dynamic = path.match(/^record\\.html\\?slug=([a-z0-9-]+)$/);
    if (dynamic) return root + 'record.html?slug=' + encodeURIComponent(dynamic[1]);
    if (path.split('/').some(function (part) { return part === '..'; })) return root;
    return root + path.split('/').map(encodeURIComponent).join('/');
  }

  function fromDatabase(record, index) {
    var paper = (record.papers || []).find(function (item) { return item.is_primary; }) ||
      (record.papers || []).find(function (item) { return item.repository_path || item.public_url; });
    var publication = (record.publications || [])[0] || null;
    var authors = (record.authors || []).map(function (author) {
      return author.full_name || author.display_name;
    }).filter(Boolean).join(', ');
    return {
      index: String(index + 1).padStart(2, '0'),
      slug: record.slug,
      identifier: record.record_code,
      title: record.title,
      full_title: record.full_title || record.title,
      description: record.summary,
      author: authors,
      page: record.page_path,
      document: paper ? {
        label: 'Read Research Paper',
        path: paper.repository_path || paper.public_url
      } : null,
      publication: publication ? {
        platform: publication.platform,
        doi: publication.doi,
        date: publication.publication_date,
        url: publication.publication_url,
        citation: publication.citation_text
      } : null
    };
  }

  function render(entries, source) {
    var papers = (entries || []).filter(function (entry) {
      return entry.document && entry.document.path;
    });
    papers.sort(function (a, b) {
      return String(a.index).localeCompare(String(b.index));
    });
    entriesNode.innerHTML = papers.length ? papers.map(function (entry) {
      var publication = entry.publication;
      var hasPublication = publication && publication.platform;
      var docPath = safeLocalPath(entry.document.path);
      var pagePath = safeLocalPath(entry.page);
      var doc = '<a class="go" href="' + docPath + '">' +
        esc(entry.document.label || 'Read Research Paper') + ' →</a>';
      var pub = hasPublication
        ? 'Publication: ' + esc(publication.platform) +
          (publication.date ? ' · ' + esc(publication.date) : '')
        : 'Publication: To be updated.';
      var doi = publication && publication.doi
        ? 'DOI: <a href="https://doi.org/' + esc(publication.doi) + '">' +
          esc(publication.doi) + '</a>'
        : 'DOI: To be assigned.';
      return '<article class="entry" id="' + esc(entry.slug) + '"><h2><span class="no">' +
        esc(entry.index) + '</span> — <a href="' + pagePath + '">' + esc(entry.title) +
        '</a></h2><p class="desc">' + esc(entry.description) +
        '</p><p class="doc">' + doc + '</p><p class="pubmeta' +
        (hasPublication ? '' : ' muted') + '">' + pub + '<br>' + doi + '</p></article>';
    }).join('') : '<p class="empty">No research papers have been added yet.</p>';

    if (statusNode) {
      statusNode.textContent = source === 'database'
        ? 'Live catalogue connected · Supabase'
        : 'Static research snapshot · database temporarily unavailable';
      statusNode.setAttribute('data-db-state', source);
    }
  }

  function loadStaticFallback() {
    return fetch(root + 'data/research.json', { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error('Static research index unavailable');
        return response.json();
      }).then(function (json) {
        render(json.entries || [], 'fallback');
      }).catch(function () {
        if (statusNode) statusNode.textContent = 'Research index is temporarily unavailable.';
      });
  }

  if (window.FUNDANICS_DB && typeof window.FUNDANICS_DB.loadCatalogue === 'function') {
    window.FUNDANICS_DB.loadCatalogue().then(function (records) {
      var paperRecords = records.filter(function (record) {
        return (record.papers || []).some(function (paper) { return paper.repository_path || paper.public_url; });
      });
      render(paperRecords.map(fromDatabase), 'database');
    }).catch(loadStaticFallback);
  } else {
    loadStaticFallback();
  }
})();
