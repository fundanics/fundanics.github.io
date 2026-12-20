/* FUNDANICS public research data client.
   This file intentionally uses only the Supabase publishable key.
   All access is read-only; PostgreSQL RLS remains the authorization boundary. */
(function (global) {
  'use strict';

  var PROJECT_URL = 'https://yxwvtwioyefnvopwbpfk.supabase.co';
  var PUBLISHABLE_KEY = 'sb_publishable_Do2JGEPIuguOniR6CA3twg_CFuBIgUT';
  var API_ROOT = PROJECT_URL + '/rest/v1/';
  var cataloguePromise = null;
  var domainsPromise = null;

  function getJson(resource, params) {
    var url = new URL(API_ROOT + resource);
    Object.keys(params || {}).forEach(function (key) {
      url.searchParams.set(key, params[key]);
    });

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;

    return fetch(url.toString(), {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller ? controller.signal : undefined,
      headers: {
        apikey: PUBLISHABLE_KEY,
        Authorization: 'Bearer ' + PUBLISHABLE_KEY,
        Accept: 'application/json',
        'Accept-Profile': 'public'
      }
    }).then(function (response) {
      if (!response.ok) {
        throw new Error('Research API returned HTTP ' + response.status);
      }
      return response.json();
    }).finally(function () {
      if (timer !== null) clearTimeout(timer);
    });
  }

  function loadCatalogue() {
    if (!cataloguePromise) {
      cataloguePromise = getJson('public_research_catalogue', {
        select: 'id,record_code,slug,title,full_title,summary,abstract,research_question,scientific_status,evidence_class,version_label,record_date,page_path,keywords,sections,open_questions,authors,domains,papers,publications',
        order: 'record_code.asc'
      }).then(function (rows) {
        if (!Array.isArray(rows)) throw new Error('Research API returned an invalid catalogue');
        return rows;
      }).catch(function (error) {
        cataloguePromise = null;
        throw error;
      });
    }
    return cataloguePromise;
  }

  function loadReferences(recordId) {
    if (!/^[0-9a-f-]{36}$/i.test(String(recordId || ''))) {
      return Promise.reject(new Error('Invalid research record identifier'));
    }
    return getJson('research_references', {
      select: 'reference_number,citation_text,doi,source_url',
      record_id: 'eq.' + recordId,
      order: 'reference_number.asc'
    }).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('Research API returned invalid references');
      return rows;
    });
  }

  function loadDomains() {
    if (!domainsPromise) {
      domainsPromise = getJson('domains', {
        select: 'slug,name,description,research_questions',
        order: 'name.asc'
      }).then(function (rows) {
        if (!Array.isArray(rows)) throw new Error('Research API returned invalid domains');
        return rows;
      }).catch(function (error) {
        domainsPromise = null;
        throw error;
      });
    }
    return domainsPromise;
  }

  global.FUNDANICS_DB = Object.freeze({
    projectRef: 'yxwvtwioyefnvopwbpfk',
    loadCatalogue: loadCatalogue,
    loadDomains: loadDomains,
    loadReferences: loadReferences,
    refresh: function () {
      cataloguePromise = null;
      domainsPromise = null;
      return Promise.all([loadCatalogue(), loadDomains()]);
    }
  });
})(window);
