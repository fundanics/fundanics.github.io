/* Live Supabase catalogue hydration for FUNDANICS listing pages.
   Pre-rendered HTML remains in place as an offline/search-engine fallback. */
(function () {
  'use strict';
  var DB = window.FUNDANICS_DB;
  if (!DB) return;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function localPath(path, root) {
    if (typeof path !== 'string' || !path || path.charAt(0) === '/' ||
        /[<>"'\\\\]/.test(path)) return root;
    var dynamic = path.match(/^record\.html\?slug=([a-z0-9-]+)$/);
    if (dynamic) return root + 'record.html?slug=' + encodeURIComponent(dynamic[1]);
    if (path.split('/').some(function (part) { return part === '..'; })) return root;
    return root + path.split('/').map(encodeURIComponent).join('/');
  }

  function statusClass(status) {
    var classes = {
      'VERIFIED': 'verified',
      'THEORETICALLY PLAUSIBLE': 'plausible',
      'HYPOTHESIS': 'hypothesis',
      'UNDER INVESTIGATION': 'investigating',
      'DISPROVEN / INCONSISTENT': 'disproven'
    };
    return classes[status] || 'hypothesis';
  }

  function recordRow(record, root, headingLevel) {
    var heading = headingLevel === 2 ? 'h2' : 'h3';
    var domains = (record.domains || []).map(function (domain) {
      return '<a class="tag" href="' + localPath('domains/' + domain.slug + '/', domainsRoot) + '">' +
        esc(domain.name) + '</a>';
    }).join('');
    return '<article class="row"><div class="id">' + esc(record.record_code) + '<br>' +
      esc(record.record_date || 'Date not set') + '</div><div><' + heading + '><a href="' +
      localPath(record.page_path, root) + '">' + esc(record.title) + '</a></' + heading + '><p>' +
      esc(record.summary) + '</p>' + domains + '<span class="tag">' + esc(record.evidence_class) +
      '</span></div><span class="badge ' + statusClass(record.scientific_status) + '">' +
      esc(record.scientific_status) + '</span></article>';
  }

  function publicationCards(records, root) {
    var published = [];
    records.forEach(function (record) {
      (record.publications || []).forEach(function (publication) {
        if (publication && publication.platform) published.push({ record: record, publication: publication });
      });
    });
    if (!published.length) return '<p class="empty">No formally published documents yet.</p>';
    return published.map(function (item) {
      var record = item.record, publication = item.publication;
      var author = (record.authors || []).map(function (person) {
        return person.full_name || person.display_name;
      }).filter(Boolean).join(', ');
      var paper = (record.papers || []).find(function (file) { return file.is_primary; }) ||
        (record.papers || [])[0];
      var links = '';
      if (paper && paper.storage_path) {
        links += '<a class="go" href="' + localPath(record.page_path, root) + '#record-paper-block">PDF →</a> ';
      } else if (paper && paper.repository_path) {
        links += '<a class="go" href="' + localPath(paper.repository_path, root) + '">PDF →</a> ';
      }
      if (publication.publication_url && /^https:\/\//i.test(publication.publication_url)) {
        links += '<a class="go" href="' + esc(publication.publication_url) +
          '" target="_blank" rel="noopener noreferrer">' + esc(publication.platform) + ' record →</a> ';
      }
      links += '<a class="go" href="' + localPath(record.page_path, root) + '">Research page →</a>';
      var doi = publication.doi && /^[0-9.]+\/.+/.test(publication.doi)
        ? ' · DOI <a href="https://doi.org/' + esc(publication.doi) + '">' + esc(publication.doi) + '</a>' : '';
      var citation = publication.citation_text
        ? '<h3>Citation</h3><pre class="eq" id="cite-' + esc(record.slug) + '">' +
          esc(publication.citation_text) + '</pre><button class="btn ghost" type="button" data-copy="cite-' +
          esc(record.slug) + '">Copy citation</button>' : '';
      return '<article class="entry" id="' + esc(record.slug) + '"><h2>' +
        esc(record.full_title || record.title) + '</h2><p class="desc">' + esc(author) +
        '</p><p class="desc">' + esc(record.summary) + '</p><p class="pubmeta">' +
        esc(publication.platform) + (publication.publication_date ? ' · ' +
        esc(publication.publication_date) : '') + doi + '</p><p class="doc">' + links +
        '</p>' + citation + '</article>';
    }).join('');
  }

  var investigations = document.querySelector('[data-db-list="investigations"]');
  if (investigations) {
    var investigationsRoot = investigations.getAttribute('data-db-root') || '../';
    DB.loadCatalogue().then(function (records) {
      investigations.innerHTML = records.map(function (record) {
        return recordRow(record, investigationsRoot, 2);
      }).join('') || '<p class="empty">No research records have been added yet.</p>';
      investigations.setAttribute('data-db-state', 'live');
    }).catch(function () {
      investigations.setAttribute('data-db-state', 'fallback');
    });
  }

  var publications = document.querySelector('[data-db-list="publications"]');
  if (publications) {
    var publicationsRoot = publications.getAttribute('data-db-root') || '../';
    DB.loadCatalogue().then(function (records) {
      publications.innerHTML = publicationCards(records, publicationsRoot);
      publications.setAttribute('data-db-state', 'live');
    }).catch(function () {
      publications.setAttribute('data-db-state', 'fallback');
    });
  }

  var domainGrid = document.querySelector('[data-db-list="domains"]');
  if (domainGrid) {
    var domainsRoot = domainGrid.getAttribute('data-db-root') || '../';
    Promise.all([DB.loadCatalogue(), DB.loadDomains()]).then(function (result) {
      var records = result[0], domains = result[1];
      domainGrid.innerHTML = domains.map(function (domain) {
        var count = records.filter(function (record) {
          return (record.domains || []).some(function (assigned) { return assigned.slug === domain.slug; });
        }).length;
        return '<a class="cell" href="' + localPath('domains/' + domain.slug + '/', root) +
          '"><h2>' + esc(domain.name) + '</h2><p>' + esc(domain.description) +
          '</p><p style="margin-top:.6rem;color:var(--ink-3)">' + count +
          ' record' + (count === 1 ? '' : 's') + '</p></a>';
      }).join('');
      domainGrid.setAttribute('data-db-state', 'live');
    }).catch(function () {
      domainGrid.setAttribute('data-db-state', 'fallback');
    });
  }

  document.querySelectorAll('[data-db-domain]').forEach(function (list) {
    var slug = list.getAttribute('data-db-domain');
    var domainRoot = list.getAttribute('data-db-root') || '../../';
    DB.loadCatalogue().then(function (records) {
      var matches = records.filter(function (record) {
        return (record.domains || []).some(function (domain) { return domain.slug === slug; });
      });
      list.innerHTML = matches.length ? matches.map(function (record) {
        return recordRow(record, domainRoot, 3);
      }).join('') : '<p class="empty">No public FUNDANICS record is assigned to this domain yet.</p>';
      list.setAttribute('data-db-state', 'live');
    }).catch(function () {
      list.setAttribute('data-db-state', 'fallback');
    });
  });

  document.querySelectorAll('[data-db-record]').forEach(function (node) {
    var slug = node.getAttribute('data-db-record');
    var status = node.querySelector('#db-live-state');
    if (!status) return;
    DB.loadCatalogue().then(function (records) {
      var record = records.find(function (item) { return item.slug === slug; });
      if (!record) throw new Error('Record not found in public catalogue');
      status.textContent = 'Live research catalogue · ' + record.record_code +
        ' · database version ' + record.version_label;
      status.setAttribute('data-db-state', 'live');
    }).catch(function () {
      status.textContent = 'Showing the pre-rendered research record; live catalogue is temporarily unavailable.';
      status.setAttribute('data-db-state', 'fallback');
    });
  });
})();
