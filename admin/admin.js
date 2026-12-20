/* FUNDANICS administrator console.
   Browser code uses only the publishable key. Database writes are protected by
   the signed Auth email claim and PostgreSQL Row Level Security. */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://yxwvtwioyefnvopwbpfk.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Do2JGEPIuguOniR6CA3twg_CFuBIgUT';
  var ADMIN_EMAIL = 'thefundanics@gmail.com';
  var supabaseClient;
  var currentUser = null;
  var records = [];
  var authors = [];
  var domains = [];
  var selectedRecordId = null;
  var loading = false;

  function byId(id) { return document.getElementById(id); }
  function value(id) { return byId(id).value.trim(); }
  function checked(id) { return byId(id).checked; }
  function esc(input) {
    return String(input == null ? '' : input)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function setStatus(id, message, kind) {
    var node = byId(id);
    if (!node) return;
    node.textContent = message || '';
    node.dataset.kind = kind || 'info';
  }
  function setLoginVisible(visible) {
    byId('login-view').hidden = !visible;
    byId('dashboard-view').hidden = visible;
    if (byId('mfa-view')) byId('mfa-view').hidden = true;
  }
  function setEditorEnabled(enabled) {
    ['save-draft','publish-record','save-bottom','publish-bottom'].forEach(function (id) {
      byId(id).disabled = !enabled;
    });
  }
  function selectedValues(selectId) {
    return Array.from(byId(selectId).selectedOptions).map(function (option) { return option.value; });
  }
  function setSelected(selectId, ids) {
    var selected = new Set((ids || []).map(String));
    Array.from(byId(selectId).options).forEach(function (option) {
      option.selected = selected.has(option.value);
    });
  }
  function parseJsonField(id, fallback, label) {
    var raw = value(id);
    if (!raw) return fallback;
    try { return JSON.parse(raw); }
    catch (error) { throw new Error(label + ' must contain valid JSON: ' + error.message); }
  }
  function slugify(text) {
    return String(text || '').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '').slice(0, 90);
  }
  function today() {
    var now = new Date();
    return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
  }
  function showScreenMessage(message) {
    setStatus('editor-status', message, 'error');
    setStatus('login-status', message, 'error');
  }

  async function authorizeSession(session) {
    if (!session || !session.user) {
      currentUser = null;
      pendingMfaFactorId = null;
      pendingMfaChallengeId = null;
      setLoginVisible(true);
      setEditorEnabled(false);
      return;
    }
    var email = String(session.user.email || '').toLowerCase();
    if (email !== ADMIN_EMAIL) {
      await supabaseClient.auth.signOut();
      currentUser = null;
      setLoginVisible(true);
      setStatus('login-status', 'This account is not authorized for FUNDANICS administration.', 'error');
      return;
    }

    var assurance = await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error) throw assurance.error;
    if (!assurance.data || assurance.data.currentLevel !== 'aal2') {
      var factorResult = await supabaseClient.auth.mfa.listFactors();
      if (factorResult.error) throw factorResult.error;
      var verifiedFactors = (factorResult.data.totp || []).filter(function (factor) {
        return factor.status === 'verified';
      });
      if (verifiedFactors.length) {
        await showMfaChallenge(verifiedFactors[0]);
      } else {
        await showMfaEnrollment();
      }
      return;
    }

    var probe = await supabaseClient.rpc('is_fundanics_admin');
    if (probe.error || probe.data !== true) {
      await supabaseClient.auth.signOut();
      currentUser = null;
      setLoginVisible(true);
      setStatus('login-status', 'The database did not authorize this account. No admin session was opened.', 'error');
      return;
    }

    currentUser = session.user;
    byId('signed-in-email').textContent = email;
    setLoginVisible(false);
    await loadDashboard();
  }

  async function sendMagicLink() {
    var button = byId('send-link');
    button.disabled = true;
    button.textContent = 'Sending secure link…';
    setStatus('login-status', 'Requesting a one-time sign-in link…', 'info');
    try {
      var redirectTo = window.location.origin + '/admin/';
      var result = await supabaseClient.auth.signInWithOtp({
        email: ADMIN_EMAIL,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: redirectTo
        }
      });
      if (result.error) throw result.error;
      setStatus('login-status', 'Sign-in link requested. Check the FUNDANICS mailbox and open the link on this device.', 'success');
    } catch (error) {
      setStatus('login-status', error.message || 'Could not send the sign-in link.', 'error');
    } finally {
      button.disabled = false;
      button.innerHTML = 'Send secure sign-in link <span>↗</span>';
    }
  }

  var pendingMfaFactorId = null;
  var pendingMfaChallengeId = null;
  var pendingMfaMode = null;

  function setMfaVisible() {
    byId('login-view').hidden = true;
    byId('dashboard-view').hidden = true;
    byId('mfa-view').hidden = false;
  }

  async function showMfaEnrollment() {
    pendingMfaMode = 'enroll';
    setMfaVisible();
    byId('mfa-enroll-panel').hidden = false;
    byId('mfa-challenge-panel').hidden = true;
    byId('mfa-qr-image').hidden = true;
    byId('mfa-secret').textContent = '';
    setStatus('mfa-status','Creating your private authenticator setup…','info');
    try {
      var enrolled = await supabaseClient.auth.mfa.enroll({
        factorType:'totp',
        friendlyName:'FUNDANICS administrator authenticator'
      });
      if (enrolled.error) throw enrolled.error;
      pendingMfaFactorId = enrolled.data.id;
      var totp = enrolled.data.totp || {};
      if (!totp.qr_code || !totp.secret) throw new Error('Supabase did not return the authenticator QR code and secret.');
      byId('mfa-qr-image').src = totp.qr_code;
      byId('mfa-qr-image').hidden = false;
      byId('mfa-secret').textContent = totp.secret;
      var challenge = await supabaseClient.auth.mfa.challenge({factorId:pendingMfaFactorId});
      if (challenge.error) throw challenge.error;
      pendingMfaChallengeId = challenge.data.id;
      byId('mfa-heading').textContent = 'Set up your authenticator.';
      byId('mfa-copy').textContent = 'Scan this QR code with an authenticator app, such as Google Authenticator, Microsoft Authenticator or 1Password. Then enter the current six-digit code.';
      setStatus('mfa-status','Authenticator setup created. Keep the secret private and do not share screenshots of this screen.','info');
    } catch (error) {
      setStatus('mfa-status','Could not start authenticator setup: ' + (error.message || error) + '. Use Retry setup after resolving the issue.','error');
    }
  }

  async function showMfaChallenge(factor) {
    pendingMfaMode = 'challenge';
    pendingMfaFactorId = factor.id;
    setMfaVisible();
    byId('mfa-enroll-panel').hidden = true;
    byId('mfa-challenge-panel').hidden = false;
    byId('mfa-heading').textContent = 'Verify your identity.';
    byId('mfa-copy').textContent = 'Enter the current six-digit code from your registered FUNDANICS authenticator app.';
    setStatus('mfa-status','Preparing a secure verification challenge…','info');
    try {
      var challenge = await supabaseClient.auth.mfa.challenge({factorId:pendingMfaFactorId});
      if (challenge.error) throw challenge.error;
      pendingMfaChallengeId = challenge.data.id;
      setStatus('mfa-status','Enter the code from your authenticator app.','info');
      byId('mfa-code').focus();
    } catch (error) {
      setStatus('mfa-status','Could not prepare verification: ' + (error.message || error),'error');
    }
  }

  async function verifyMfaCode() {
    var code = byId('mfa-code').value.replace(/\s/g,'');
    if (!/^\d{6}$/.test(code)) {
      setStatus('mfa-status','Enter the six-digit code shown by your authenticator app.','error');
      return;
    }
    if (!pendingMfaFactorId || !pendingMfaChallengeId) {
      setStatus('mfa-status','The verification challenge is missing. Reload the page and sign in again.','error');
      return;
    }
    var button = byId('mfa-verify');
    button.disabled = true;
    setStatus('mfa-status','Verifying authenticator code…','info');
    try {
      var verified = await supabaseClient.auth.mfa.verify({
        factorId:pendingMfaFactorId,
        challengeId:pendingMfaChallengeId,
        code:code
      });
      if (verified.error) throw verified.error;
      byId('mfa-code').value = '';
      setStatus('mfa-status','Second factor verified. Opening the administration workspace…','success');
      var session = await supabaseClient.auth.getSession();
      if (session.error) throw session.error;
      await authorizeSession(session.data.session);
    } catch (error) {
      setStatus('mfa-status','Verification failed: ' + (error.message || error) + '. Check your device time and use the newest code.','error');
    } finally {
      button.disabled = false;
    }
  }

  async function signInWithPassword() {
    var button = byId('password-login');
    var password = byId('admin-password').value;
    if (!password) {
      setStatus('login-status','Enter your administrator password.','error');
      return;
    }
    button.disabled = true;
    button.textContent = 'Verifying credentials…';
    setStatus('login-status','Checking administrator credentials…','info');
    try {
      var result = await supabaseClient.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password: password
      });
      if (result.error) throw result.error;
      byId('admin-password').value = '';
      await authorizeSession(result.data.session);
    } catch (error) {
      setStatus('login-status',error.message || 'Password sign-in failed.','error');
    } finally {
      button.disabled = false;
      button.innerHTML = 'Sign in securely <span>↗</span>';
    }
  }

  async function setAdminPassword() {
    if (!currentUser) return;
    var password = window.prompt('Choose a new administrator password (at least 12 characters).');
    if (password === null) return;
    if (password.length < 12) {
      window.alert('Use at least 12 characters.');
      return;
    }
    var confirmation = window.prompt('Enter the same password again to confirm.');
    if (confirmation === null) return;
    if (password !== confirmation) {
      window.alert('The passwords do not match. Nothing was changed.');
      return;
    }
    try {
      var result = await supabaseClient.auth.updateUser({ password: password });
      if (result.error) throw result.error;
      setStatus('editor-status','Administrator password updated. You can now sign in directly with your email and password.','success');
      window.alert('Administrator password updated. Keep it private.');
    } catch (error) {
      setStatus('editor-status','Password update failed: ' + (error.message || error),'error');
    }
  }

  async function loadDashboard() {
    if (loading) return;
    loading = true;
    setStatus('editor-status', 'Loading research records…', 'info');
    try {
      var results = await Promise.all([
        supabaseClient.from('research_records').select('*').order('record_code', {ascending:true}),
        supabaseClient.from('authors').select('*').order('full_name', {ascending:true}),
        supabaseClient.from('domains').select('*').order('name', {ascending:true})
      ]);
      results.forEach(function (result) { if (result.error) throw result.error; });
      records = results[0].data || [];
      authors = results[1].data || [];
      domains = results[2].data || [];
      renderMetrics();
      loadOperationsPanel().catch(function(error){
        byId('ops-checks').textContent = 'Operational checks unavailable: ' + (error.message || error);
      });
      renderRecordList();
      renderSelectOptions();
      byId('catalogue-state').textContent = 'Connected · Supabase';
      if (selectedRecordId && records.some(function (item) { return item.id === selectedRecordId; })) {
        await selectRecord(selectedRecordId);
      } else {
        selectedRecordId = null;
        resetEditor();
      }
    } catch (error) {
      setStatus('editor-status', 'Could not load the catalogue: ' + (error.message || error), 'error');
      byId('catalogue-state').textContent = 'Database error';
    } finally {
      loading = false;
    }
  }

  function renderOpsChecks(checks) {
    byId('ops-checks').innerHTML = checks.map(function(item){
      return '<div class="ops-check"><span class="ops-indicator ' +
        (item.ok ? 'ok' : 'warn') + '"></span><div><b>' + esc(item.label) +
        '</b><small>' + esc(item.detail) + '</small></div></div>';
    }).join('');
  }

  function renderAuditEvents(events) {
    var node = byId('ops-audit');
    if (!events.length) {
      node.innerHTML = '<p class="ops-empty">No administrative changes have been recorded yet.</p>';
      return;
    }
    node.innerHTML = events.map(function(item){
      var label = item.operation + ' · ' + item.table_name;
      if (item.record_slug) label += ' · ' + item.record_slug;
      return '<article class="audit-event"><b>' + esc(label) + '</b><small>' +
        esc(new Date(item.occurred_at).toLocaleString()) + '</small></article>';
    }).join('');
  }

  async function loadOperationsPanel() {
    var checks = [];

    try {
      var assurance = await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error) throw assurance.error;
      var aal2 = assurance.data && assurance.data.currentLevel === 'aal2';
      checks.push({
        label:'Administrator MFA',
        detail:aal2 ? 'AAL2 verified for this session.' : 'Session is not at AAL2.',
        ok:aal2
      });
    } catch (error) {
      checks.push({label:'Administrator MFA',detail:error.message || 'Could not verify MFA.',ok:false});
    }

    try {
      var bucket = await supabaseClient.storage.from('research-papers').list('',{limit:10});
      if (bucket.error) throw bucket.error;
      checks.push({
        label:'Private PDF Storage',
        detail:'research-papers bucket reachable; private access policies in place.',
        ok:true
      });
    } catch (error) {
      checks.push({label:'Private PDF Storage',detail:error.message || 'Bucket check failed.',ok:false});
    }

    try {
      var paperResult = await supabaseClient.from('papers')
        .select('id',{count:'exact',head:true})
        .not('storage_path','is',null);
      if (paperResult.error) throw paperResult.error;
      checks.push({
        label:'Stored research PDFs',
        detail:String(paperResult.count || 0) + ' PDF metadata record(s) point to Storage.',
        ok:true
      });
    } catch (error) {
      checks.push({label:'Stored research PDFs',detail:error.message || 'Could not count stored PDFs.',ok:false});
    }

    try {
      var catalogue = await supabaseClient.from('public_research_catalogue')
        .select('id',{count:'exact',head:true});
      if (catalogue.error) throw catalogue.error;
      checks.push({
        label:'Public catalogue',
        detail:String(catalogue.count || 0) + ' public record(s) available through the catalogue view.',
        ok:true
      });
    } catch (error) {
      checks.push({label:'Public catalogue',detail:error.message || 'Catalogue check failed.',ok:false});
    }

    renderOpsChecks(checks);

    try {
      var audit = await supabaseClient.from('admin_audit_events')
        .select('id,occurred_at,operation,table_name,record_slug,row_id')
        .order('occurred_at',{ascending:false})
        .limit(12);
      if (audit.error) throw audit.error;
      renderAuditEvents(audit.data || []);
      byId('ops-audit-state').textContent = 'Audit log connected';
    } catch (error) {
      byId('ops-audit').textContent = 'Audit log unavailable: ' + (error.message || error);
      byId('ops-audit-state').textContent = 'Audit log error';
    }
  }

  function renderMetrics() {
    byId('metric-total').textContent = records.length;
    byId('metric-public').textContent = records.filter(function (record) { return record.is_public; }).length;
    byId('metric-drafts').textContent = records.filter(function (record) { return !record.is_public; }).length;
    byId('metric-domains').textContent = domains.length;
  }

  function renderRecordList() {
    var filter = value('record-search').toLowerCase();
    var visible = records.filter(function (record) {
      return [record.record_code, record.slug, record.title, record.full_title, record.scientific_status]
        .join(' ').toLowerCase().includes(filter);
    });
    var node = byId('record-list');
    if (!visible.length) {
      node.innerHTML = '<p class="muted">No matching research records.</p>';
      return;
    }
    node.innerHTML = visible.map(function (record) {
      var active = record.id === selectedRecordId;
      return '<button class="record-item" type="button" data-record-id="' + esc(record.id) +
        '" aria-current="' + (active ? 'true' : 'false') + '">' +
        '<span class="record-code">' + esc(record.record_code) +
        '<span class="state-pill ' + (record.is_public ? 'public' : 'draft') + '">' +
        (record.is_public ? 'PUBLIC' : 'DRAFT') + '</span></span>' +
        '<span class="record-title">' + esc(record.title) + '</span>' +
        '<span class="record-meta">' + esc(record.slug) + ' · ' + esc(record.scientific_status) +
        '</span></button>';
    }).join('');
  }

  function renderSelectOptions() {
    byId('record-authors').innerHTML = authors.map(function (author) {
      return '<option value="' + esc(author.id) + '">' + esc(author.display_name || author.full_name) + '</option>';
    }).join('');
    byId('record-domains').innerHTML = domains.map(function (domain) {
      return '<option value="' + esc(domain.id) + '">' + esc(domain.name) + '</option>';
    }).join('');
  }

  function resetEditor() {
    byId('record-form').hidden = true;
    byId('empty-editor').hidden = false;
    byId('editor-heading').textContent = 'Select a record';
    byId('record-form').reset();
    setEditorEnabled(false);
    setStatus('editor-status', 'Choose a record from the left or create a new one.', 'info');
    byId('last-saved').textContent = 'Unsaved changes';
    renderRecordList();
  }

  function newRecord() {
    selectedRecordId = null;
    renderRecordList();
    byId('record-form').reset();
    byId('record-form').hidden = false;
    byId('empty-editor').hidden = true;
    byId('editor-heading').textContent = 'New research record';
    byId('record-code').value = nextRecordCode();
    byId('record-date').value = today();
    byId('record-status').value = 'HYPOTHESIS';
    byId('record-evidence').value = 'Independent theoretical work';
    byId('record-version').value = '0.1';
    byId('record-public').checked = false;
    byId('record-page').value = '';
    byId('record-sections').value = '{}';
    byId('record-references').value = '[]';
    byId('paper-mime').value = 'application/pdf';
    byId('paper-upload').value = '';
    byId('paper-storage-status').textContent = 'No PDF uploaded to private storage yet.';
    setEditorEnabled(true);
    setStatus('editor-status', 'New draft. Save it to create a database record.', 'info');
    byId('last-saved').textContent = 'Not saved yet';
    byId('record-title').focus();
  }

  function nextRecordCode() {
    var year = new Date().getFullYear();
    var max = records.reduce(function (highest, record) {
      var match = String(record.record_code || '').match(/^FND-\d{4}-(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    return 'FND-' + year + '-' + String(max + 1).padStart(3, '0');
  }

  async function selectRecord(id) {
    selectedRecordId = id;
    renderRecordList();
    setEditorEnabled(false);
    byId('record-form').hidden = true;
    byId('empty-editor').hidden = false;
    setStatus('editor-status', 'Loading selected record…', 'info');
    try {
      var record = records.find(function (item) { return item.id === id; });
      if (!record) throw new Error('Record not found in the loaded catalogue.');
      var relations = await Promise.all([
        supabaseClient.from('record_authors').select('author_id,author_order').eq('record_id', id).order('author_order'),
        supabaseClient.from('record_domains').select('domain_id').eq('record_id', id),
        supabaseClient.from('papers').select('*').eq('record_id', id).order('created_at'),
        supabaseClient.from('publications').select('*').eq('record_id', id).order('created_at'),
        supabaseClient.from('research_references').select('*').eq('record_id', id).order('reference_number'),
        supabaseClient.from('record_versions').select('version_label,change_summary,created_at').eq('record_id', id).order('created_at', {ascending:false}).limit(12)
      ]);
      relations.forEach(function (result) { if (result.error) throw result.error; });
      fillForm(record, relations);
      byId('record-form').hidden = false;
      byId('empty-editor').hidden = true;
      byId('editor-heading').textContent = record.record_code + ' · ' + record.title;
      setEditorEnabled(true);
      setStatus('editor-status', record.is_public ? 'This record is public. Edits save to the live catalogue.' : 'This record is a private draft.', 'info');
      renderRecordList();
    } catch (error) {
      setStatus('editor-status', 'Could not load this record: ' + (error.message || error), 'error');
    }
  }

  function fillForm(record, relations) {
    byId('record-form').reset();
    byId('record-code').value = record.record_code || '';
    byId('record-slug').value = record.slug || '';
    byId('record-title').value = record.title || '';
    byId('record-full-title').value = record.full_title || '';
    byId('record-summary').value = record.summary || '';
    byId('record-abstract').value = record.abstract || '';
    byId('record-question').value = record.research_question || '';
    byId('record-status').value = record.scientific_status || 'HYPOTHESIS';
    byId('record-evidence').value = record.evidence_class || '';
    byId('record-version').value = record.version_label || '';
    byId('record-date').value = record.record_date || '';
    byId('record-page').value = record.page_path || '';
    byId('record-keywords').value = (record.keywords || []).join(', ');
    byId('record-open-questions').value = record.open_questions || '';
    byId('record-public').checked = Boolean(record.is_public);
    byId('record-sections').value = JSON.stringify(record.sections || {}, null, 2);
    var authorIds = (relations[0].data || []).map(function (row) { return row.author_id; });
    var domainIds = (relations[1].data || []).map(function (row) { return row.domain_id; });
    setSelected('record-authors', authorIds);
    setSelected('record-domains', domainIds);

    var papers = relations[2].data || [];
    var paper = papers.find(function (item) { return item.is_primary; }) || papers[0] || {};
    byId('paper-title').value = paper.title || '';
    byId('paper-version').value = paper.version_label || '';
    byId('paper-filename').value = paper.file_name || '';
    byId('paper-path').value = paper.repository_path || '';
    byId('paper-url').value = paper.public_url || '';
    byId('paper-mime').value = paper.mime_type || 'application/pdf';
    byId('paper-upload').value = '';
    byId('paper-storage-status').textContent = paper.storage_path
      ? 'Stored privately in Supabase Storage: ' + paper.storage_path
      : (paper.repository_path ? 'Using existing repository-hosted PDF.' : 'No PDF uploaded to private storage yet.');

    var publication = (relations[3].data || [])[0] || {};
    byId('publication-platform').value = publication.platform || '';
    byId('publication-doi').value = publication.doi || '';
    byId('publication-url').value = publication.publication_url || '';
    byId('publication-date').value = publication.publication_date || '';
    byId('publication-citation').value = publication.citation_text || '';

    byId('record-references').value = JSON.stringify((relations[4].data || []).map(function (item) {
      return {reference_number:item.reference_number,citation_text:item.citation_text,doi:item.doi,source_url:item.source_url};
    }), null, 2);

    var versions = relations[5].data || [];
    byId('last-saved').textContent = versions.length
      ? 'Version history: ' + versions.map(function (v) { return v.version_label; }).join(' · ')
      : 'No version snapshots yet';
  }

  function buildRecordPayload() {
    var sections = parseJsonField('record-sections', {}, 'Sections');
    var references = parseJsonField('record-references', [], 'References');
    if (!sections || Array.isArray(sections) || typeof sections !== 'object') {
      throw new Error('Sections must be a JSON object.');
    }
    if (!Array.isArray(references)) throw new Error('References must be a JSON array.');
    references.forEach(function (item, index) {
      if (!item || typeof item.citation_text !== 'string' || !item.citation_text.trim()) {
        throw new Error('Reference ' + (index + 1) + ' needs citation_text.');
      }
    });
    var title = value('record-title');
    var slug = value('record-slug') || slugify(title);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Slug must contain lowercase letters, numbers and hyphens only.');
    var keywords = value('record-keywords').split(',').map(function (item) { return item.trim(); }).filter(Boolean);
    var pagePath = value('record-page') || ('record.html?slug=' + encodeURIComponent(slug));
    return {
      record_code:value('record-code'),
      slug:slug,
      title:title,
      full_title:value('record-full-title') || null,
      summary:value('record-summary'),
      abstract:value('record-abstract') || null,
      research_question:value('record-question') || null,
      scientific_status:value('record-status'),
      evidence_class:value('record-evidence') || 'Independent theoretical work',
      version_label:value('record-version') || '0.1',
      record_date:value('record-date') || null,
      page_path:pagePath,
      keywords:keywords,
      sections:sections,
      open_questions:value('record-open-questions') || null,
      is_public:checked('record-public'),
      updated_at:new Date().toISOString()
    };
  }

  function hasPaperData() {
    return ['paper-title','paper-filename','paper-path','paper-url'].some(function (id) { return value(id); }) ||
      Boolean(byId('paper-upload') && byId('paper-upload').files && byId('paper-upload').files.length);
  }

  async function saveRecord(makePublic) {
    if (!currentUser) throw new Error('Administrator session is missing. Sign in again.');
    var saveButtons = ['save-draft','publish-record','save-bottom','publish-bottom'];
    saveButtons.forEach(function (id) { byId(id).disabled = true; });
    setStatus('editor-status', 'Saving record and metadata…', 'info');
    try {
      if (makePublic === true) byId('record-public').checked = true;
      var payload = buildRecordPayload();
      if (!payload.record_code || !payload.title || !payload.summary) {
        throw new Error('Record code, title and public summary are required.');
      }
      var previousRecord = selectedRecordId
        ? records.find(function(item){ return item.id === selectedRecordId; })
        : null;
      var firstPublication = payload.is_public === true && (!previousRecord || previousRecord.is_public !== true);
      if (firstPublication) {
        var publicationErrors = [];
        if (!payload.abstract || !payload.abstract.trim()) publicationErrors.push('Add an abstract.');
        if (!payload.research_question || !payload.research_question.trim()) publicationErrors.push('Add a clear research question.');
        if (!selectedValues('record-authors').length) publicationErrors.push('Assign at least one author.');
        if (!selectedValues('record-domains').length) publicationErrors.push('Assign at least one research domain.');
        var publishReferences = parseJsonField('record-references', [], 'References');
        if (!Array.isArray(publishReferences) || !publishReferences.some(function(item){
          return item && typeof item.citation_text === 'string' && item.citation_text.trim().length > 0;
        })) publicationErrors.push('Add at least one reference with a citation.');
        if (publicationErrors.length) {
          throw new Error('First publication checks failed: ' + publicationErrors.join(' '));
        }
      }
      var row = Object.assign({}, payload);
      if (selectedRecordId) row.id = selectedRecordId;
      var savedResult = await supabaseClient.from('research_records')
        .upsert(row, {onConflict:'id'}).select('*').single();
      if (savedResult.error) throw savedResult.error;
      var saved = savedResult.data;

      var authorIds = selectedValues('record-authors');
      var domainIds = selectedValues('record-domains');
      await replaceRelation('record_authors', saved.id, authorIds.map(function (id, index) {
        return {record_id:saved.id,author_id:id,author_order:index+1,contribution:null};
      }));
      await replaceRelation('record_domains', saved.id, domainIds.map(function (id) {
        return {record_id:saved.id,domain_id:id};
      }));

      await savePaper(saved.id);
      await savePublication(saved.id);
      var references = parseJsonField('record-references', [], 'References');
      await replaceRelation('research_references', saved.id, references.map(function (item, index) {
        return {
          record_id:saved.id,
          reference_number:Number(item.reference_number) || index+1,
          citation_text:String(item.citation_text).trim(),
          doi:item.doi ? String(item.doi).trim() : null,
          source_url:item.source_url ? String(item.source_url).trim() : null
        };
      }));

      var versionRow = {
        record_id:saved.id,
        version_label:saved.version_label,
        change_summary:value('change-summary') || 'Record saved from the administration console.',
        snapshot:{
          record_code:saved.record_code,slug:saved.slug,title:saved.title,full_title:saved.full_title,
          summary:saved.summary,abstract:saved.abstract,research_question:saved.research_question,
          scientific_status:saved.scientific_status,evidence_class:saved.evidence_class,
          version_label:saved.version_label,record_date:saved.record_date,page_path:saved.page_path,
          keywords:saved.keywords,sections:saved.sections,open_questions:saved.open_questions,is_public:saved.is_public,
          authors:authorIds,domains:domainIds
        },
        created_by:currentUser.id
      };
      var versionResult = await supabaseClient.from('record_versions')
        .upsert(versionRow, {onConflict:'record_id,version_label'});
      if (versionResult.error) throw versionResult.error;

      selectedRecordId = saved.id;
      byId('change-summary').value = '';
      setStatus('editor-status', saved.is_public
        ? 'Published to the live research catalogue. Static page fallbacks remain available.'
        : 'Draft saved privately. It is not included in the public catalogue.', 'success');
      byId('last-saved').textContent = 'Saved ' + new Date().toLocaleString();
      await loadDashboard();
    } catch (error) {
      setStatus('editor-status', 'Save failed: ' + (error.message || error), 'error');
      throw error;
    } finally {
      saveButtons.forEach(function (id) { byId(id).disabled = false; });
    }
  }

  async function replaceRelation(table, recordId, rows) {
    var deleted = await supabaseClient.from(table).delete().eq('record_id', recordId);
    if (deleted.error) throw new Error('Could not update ' + table + ': ' + deleted.error.message);
    if (rows.length) {
      var inserted = await supabaseClient.from(table).insert(rows);
      if (inserted.error) throw new Error('Could not insert ' + table + ': ' + inserted.error.message);
    }
  }

  async function savePaper(recordId) {
    var existing = await supabaseClient.from('papers')
      .select('id,is_primary,storage_path')
      .eq('record_id', recordId);
    if (existing.error) throw existing.error;
    var primary = (existing.data || []).find(function (item) { return item.is_primary; });
    var pickedFile = byId('paper-upload').files && byId('paper-upload').files[0];
    var previousStoragePath = primary && primary.storage_path ? primary.storage_path : null;

    if (!hasPaperData()) {
      if (primary) {
        if (previousStoragePath) {
          var oldRemoved = await supabaseClient.storage.from('research-papers').remove([previousStoragePath]);
          if (oldRemoved.error) throw new Error('Could not remove the old stored PDF: ' + oldRemoved.error.message);
        }
        var removed = await supabaseClient.from('papers').delete().eq('id', primary.id);
        if (removed.error) throw removed.error;
      }
      return;
    }

    var newStoragePath = previousStoragePath;
    var uploadedPath = null;
    if (pickedFile) {
      if (pickedFile.size > 52428800) {
        throw new Error('PDF exceeds the 50 MB upload limit.');
      }
      if (pickedFile.type && pickedFile.type !== 'application/pdf') {
        throw new Error('Only PDF documents can be uploaded.');
      }
      var signature = new Uint8Array(await pickedFile.slice(0, 5).arrayBuffer());
      if (String.fromCharCode.apply(null, Array.from(signature)) !== '%PDF-') {
        throw new Error('The selected file does not have a valid PDF signature.');
      }
      var recordForPath = records.find(function (item) { return item.id === recordId; });
      var slugForPath = recordForPath ? recordForPath.slug : (value('record-slug') || slugify(value('record-title')));
      if (!slugForPath || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slugForPath)) {
        throw new Error('Save a valid record slug before uploading its PDF.');
      }
      if (!window.crypto || typeof window.crypto.randomUUID !== 'function') {
        throw new Error('This browser does not support secure file identifiers. Update your browser and retry.');
      }
      uploadedPath = 'records/' + slugForPath + '/' + window.crypto.randomUUID() + '.pdf';
      var uploadResult = await supabaseClient.storage.from('research-papers').upload(
        uploadedPath,
        pickedFile,
        {cacheControl:'3600',contentType:'application/pdf',upsert:false}
      );
      if (uploadResult.error) {
        throw new Error('PDF upload failed: ' + uploadResult.error.message + '. Check that the private research-papers bucket has been created.');
      }
      newStoragePath = uploadedPath;
    }

    var paper = {
      record_id:recordId,
      title:value('paper-title') || value('record-full-title') || value('record-title'),
      version_label:value('paper-version') || value('record-version'),
      file_name:pickedFile ? pickedFile.name : (value('paper-filename') || 'research-document.pdf'),
      repository_path:value('paper-path') || null,
      public_url:value('paper-url') || null,
      mime_type:pickedFile ? 'application/pdf' : (value('paper-mime') || 'application/pdf'),
      storage_path:newStoragePath,
      is_primary:true
    };
    if (primary) paper.id = primary.id;
    var saved = await supabaseClient.from('papers').upsert(paper,{onConflict:'id'});
    if (saved.error) {
      if (uploadedPath) await supabaseClient.storage.from('research-papers').remove([uploadedPath]);
      throw saved.error;
    }

    if (previousStoragePath && newStoragePath !== previousStoragePath) {
      var cleanup = await supabaseClient.storage.from('research-papers').remove([previousStoragePath]);
      if (cleanup.error) {
        byId('paper-storage-status').textContent = 'New PDF saved. Old file cleanup needs attention: ' + cleanup.error.message;
      }
    }
    byId('paper-upload').value = '';
    byId('paper-storage-status').textContent = newStoragePath
      ? 'PDF saved privately in Supabase Storage: ' + newStoragePath
      : 'Paper metadata saved. No private storage PDF is attached.';
  }

  async function savePublication(recordId) {
    var platform = value('publication-platform');
    var existing = await supabaseClient.from('publications').select('id').eq('record_id',recordId).limit(1).maybeSingle();
    if (existing.error) throw existing.error;
    if (!platform) {
      var removed = await supabaseClient.from('publications').delete().eq('record_id',recordId);
      if (removed.error) throw removed.error;
      return;
    }
    var publication = {
      record_id:recordId,
      platform:platform,
      doi:value('publication-doi') || null,
      publication_url:value('publication-url') || null,
      citation_text:value('publication-citation') || null,
      publication_date:value('publication-date') || null
    };
    if (existing.data) publication.id = existing.data.id;
    var saved = await supabaseClient.from('publications').upsert(publication,{onConflict:'id'});
    if (saved.error) throw saved.error;
  }

  async function addAuthor() {
    if(!currentUser)return;
    var fullName=window.prompt('Author full name');
    if(!fullName||!fullName.trim())return;
    var displayName=window.prompt('Display name',fullName.trim())||fullName.trim();
    var slug=slugify(displayName);
    try{
      var result=await supabaseClient.from('authors').insert({
        full_name:fullName.trim(),display_name:displayName.trim(),slug:slug
      }).select('*').single();
      if(result.error)throw result.error;
      authors.push(result.data);
      authors.sort(function(a,b){return String(a.full_name).localeCompare(String(b.full_name));});
      var selected=selectedValues('record-authors');
      selected.push(result.data.id);
      renderSelectOptions();
      setSelected('record-authors',selected);
      setStatus('editor-status','Author added to the catalogue. Save the record to link this author.','success');
    }catch(error){
      setStatus('editor-status','Could not add author: '+(error.message||error),'error');
    }
  }

  async function addDomain() {
    if(!currentUser)return;
    var name=window.prompt('Domain name');
    if(!name||!name.trim())return;
    var description=window.prompt('Short domain description')||'';
    if(!description.trim()){
      setStatus('editor-status','A domain description is required.','error');
      return;
    }
    var slug=slugify(name);
    try{
      var result=await supabaseClient.from('domains').insert({
        name:name.trim(),slug:slug,description:description.trim(),research_questions:[]
      }).select('*').single();
      if(result.error)throw result.error;
      domains.push(result.data);
      domains.sort(function(a,b){return String(a.name).localeCompare(String(b.name));});
      var selected=selectedValues('record-domains');
      selected.push(result.data.id);
      renderSelectOptions();
      setSelected('record-domains',selected);
      renderMetrics();
      setStatus('editor-status','Domain added to the catalogue. Save the record to assign it.','success');
    }catch(error){
      setStatus('editor-status','Could not add domain: '+(error.message||error),'error');
    }
  }

  async function saveAndReport(makePublic) {
    try { await saveRecord(makePublic); }
    catch (_) { /* Detailed error is already shown in the editor. */ }
  }

  function wireEvents() {
    byId('send-link').addEventListener('click',sendMagicLink);
    byId('refresh-ops').addEventListener('click',function(){
      byId('refresh-ops').disabled = true;
      loadOperationsPanel().finally(function(){byId('refresh-ops').disabled=false;});
    });
    byId('password-login').addEventListener('click',signInWithPassword);
    byId('mfa-verify').addEventListener('click',verifyMfaCode);
    byId('mfa-code').addEventListener('keydown',function(event){
      if(event.key==='Enter'){event.preventDefault();verifyMfaCode();}
    });
    byId('mfa-retry').addEventListener('click',async function(){
      if(pendingMfaMode==='enroll' && pendingMfaFactorId){
        try{
          var challenge=await supabaseClient.auth.mfa.challenge({factorId:pendingMfaFactorId});
          if(challenge.error)throw challenge.error;
          pendingMfaChallengeId=challenge.data.id;
          setStatus('mfa-status','A fresh verification challenge is ready. Use the current six-digit code.','info');
        }catch(error){setStatus('mfa-status',error.message||'Could not refresh the enrollment challenge.','error');}
      }else if(pendingMfaMode==='enroll'){
        showMfaEnrollment();
      }else{
        var factors=await supabaseClient.auth.mfa.listFactors();
        if(factors.error){setStatus('mfa-status',factors.error.message,'error');return;}
        var factor=(factors.data.totp||[]).find(function(item){return item.status==='verified';});
        if(factor) await showMfaChallenge(factor);
        else await showMfaEnrollment();
      }
    });
    byId('admin-password').addEventListener('keydown',function(event){
      if(event.key==='Enter'){event.preventDefault();signInWithPassword();}
    });
    byId('set-password').addEventListener('click',setAdminPassword);
    byId('sign-out').addEventListener('click',async function () {
      await supabaseClient.auth.signOut();
      currentUser=null;
      setLoginVisible(true);
      setStatus('login-status','Signed out.','success');
      resetEditor();
    });
    byId('new-record').addEventListener('click',newRecord);
    byId('add-author').addEventListener('click',addAuthor);
    byId('add-domain').addEventListener('click',addDomain);
    byId('record-search').addEventListener('input',renderRecordList);
    byId('record-list').addEventListener('click',function (event) {
      var button=event.target.closest('[data-record-id]');
      if (button) selectRecord(button.getAttribute('data-record-id'));
    });
    byId('record-title').addEventListener('input',function () {
      if (!selectedRecordId && !value('record-slug')) byId('record-slug').value=slugify(value('record-title'));
    });
    byId('record-slug').addEventListener('blur',function () {
      if (!value('record-page') || value('record-page').indexOf('record.html?slug=')===0) {
        byId('record-page').value='record.html?slug='+encodeURIComponent(value('record-slug'));
      }
    });
    byId('save-draft').addEventListener('click',function () { saveAndReport(false); });
    byId('save-bottom').addEventListener('click',function () { saveAndReport(false); });
    byId('publish-record').addEventListener('click',function () { saveAndReport(true); });
    byId('publish-bottom').addEventListener('click',function () { saveAndReport(true); });
    byId('record-form').addEventListener('submit',function(event){event.preventDefault();});
  }

  async function init() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      setStatus('login-status','Supabase client library did not load. Refresh the page and try again.','error');
      return;
    }
    supabaseClient = window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
      auth:{
        flowType:'pkce',
        autoRefreshToken:true,
        persistSession:true,
        detectSessionInUrl:false,
        // Gmail commonly opens sign-in links in a new tab. localStorage shares
        // the PKCE verifier between tabs in the same browser.
        storage:window.localStorage
      }
    });
    wireEvents();

    // Handle the PKCE callback explicitly and sequentially. This avoids a race
    // between automatic URL detection and getSession(), and surfaces expired
    // or invalid links instead of silently leaving the login panel visible.
    var callbackUrl = new URL(window.location.href);
    var callbackError = callbackUrl.searchParams.get('error_description') ||
      callbackUrl.searchParams.get('error');
    if (callbackError) {
      var friendlyError = callbackUrl.searchParams.get('error_description') ||
        (callbackUrl.searchParams.get('error_code') || callbackError);
      setStatus('login-status', decodeURIComponent(String(friendlyError).replace(/\+/g,' ')), 'error');
      callbackUrl.searchParams.delete('error');
      callbackUrl.searchParams.delete('error_code');
      callbackUrl.searchParams.delete('error_description');
      window.history.replaceState({}, document.title, callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
    }

    var authCode = callbackUrl.searchParams.get('code');
    if (authCode) {
      setStatus('login-status','Verifying secure sign-in link…','info');
      var exchange = await supabaseClient.auth.exchangeCodeForSession(authCode);
      callbackUrl.searchParams.delete('code');
      window.history.replaceState({}, document.title, callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
      if (exchange.error) {
        setLoginVisible(true);
        setStatus('login-status','Sign-in link could not be verified: ' + exchange.error.message + '. Request a fresh link and open it in this browser.','error');
        return;
      }
    }

    var result = await supabaseClient.auth.getSession();
    if (result.error) {
      setLoginVisible(true);
      setStatus('login-status','Could not read the administrator session: ' + result.error.message,'error');
      return;
    }
    await authorizeSession(result.data.session);

    // Subscribe after callback processing so INITIAL_SESSION cannot race the
    // explicit PKCE exchange above.
    supabaseClient.auth.onAuthStateChange(function (event) {
      if (event === 'SIGNED_OUT') {
        currentUser = null;
        pendingMfaFactorId = null;
        pendingMfaChallengeId = null;
        setLoginVisible(true);
        setEditorEnabled(false);
      }
    });
  }

  document.addEventListener('DOMContentLoaded',function () {
    init().catch(function (error) {
      setStatus('login-status',error.message || 'Admin initialization failed.','error');
    });
  });
})();
