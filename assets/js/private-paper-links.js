/* Replace repository PDF fallback links with short-lived URLs for
   papers stored in the private research-papers bucket. Public catalogue RLS
   decides which published papers can receive a signed URL. */
(function () {
  'use strict';

  var links = Array.from(document.querySelectorAll('[data-private-paper-record]'));
  if (!links.length) return;

  var PROJECT_URL = 'https://yxwvtwioyefnvopwbpfk.supabase.co';
  var PUBLISHABLE_KEY = 'sb_publishable_Do2JGEPIuguOniR6CA3twg_CFuBIgUT';
  var BUCKET = 'research-papers';
  var EXPIRY_SECONDS = 3600;

  async function updateLinks() {
    if (!window.FUNDANICS_DB || !window.supabase ||
        typeof window.supabase.createClient !== 'function') return;

    var records = await window.FUNDANICS_DB.loadCatalogue();
    var client = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });

    var slugs = Array.from(new Set(links.map(function (link) {
      return link.getAttribute('data-private-paper-record');
    }).filter(Boolean)));

    await Promise.all(slugs.map(async function (slug) {
      var record = records.find(function (item) { return item.slug === slug; });
      if (!record) return;

      var paper = (record.papers || []).find(function (item) {
        return item.is_primary && item.storage_path;
      }) || (record.papers || []).find(function (item) {
        return item.storage_path;
      });
      if (!paper) return;

      var result = await client.storage.from(BUCKET)
        .createSignedUrl(paper.storage_path, EXPIRY_SECONDS);
      if (result.error || !result.data || !result.data.signedUrl) {
        throw result.error || new Error('Storage did not return a signed PDF URL.');
      }

      links.filter(function (link) {
        return link.getAttribute('data-private-paper-record') === slug;
      }).forEach(function (link) {
        link.href = result.data.signedUrl;
        link.setAttribute('data-private-paper-status', 'ready');
        link.setAttribute('rel', 'noopener noreferrer');
      });
    }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    updateLinks().catch(function (error) {
      // Keep the existing repository PDF link as a fallback if signing fails.
      console.warn('FUNDANICS private PDF link unavailable; using fallback.', error);
    });
  });
})();
