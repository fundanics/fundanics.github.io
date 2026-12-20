/* Public dynamic research record route. Database records are read through the
   public catalogue view and public reference policy; content is sanitized. */
(function () {
  'use strict';
  function byId(id){return document.getElementById(id);}
  function esc(value){
    return String(value==null?'':value).replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function safeExternal(url){
    try{
      var parsed=new URL(url,window.location.origin);
      return ['https:','http:'].includes(parsed.protocol)?parsed.href:null;
    }catch(_){return null;}
  }
  function safeLocal(path){
    if(typeof path!=='string'||!path||path.charAt(0)==='/'||path.split('/').includes('..'))return null;
    return './'+path.split('/').map(encodeURIComponent).join('/');
  }
  function safeRich(value){
    var template=document.createElement('template');
    template.innerHTML=String(value||'');
    var allowed=new Set(['P','BR','HR','STRONG','B','EM','I','U','UL','OL','LI','H3','H4','H5','BLOCKQUOTE','PRE','CODE','SUB','SUP','A','TABLE','THEAD','TBODY','TR','TH','TD','SPAN','DIV']);
    function clean(node){
      Array.from(node.childNodes).forEach(function(child){
        if(child.nodeType===1){
          if(!allowed.has(child.tagName)){
            child.replaceWith(document.createTextNode(child.textContent||''));
            return;
          }
          Array.from(child.attributes).forEach(function(attr){
            var name=attr.name.toLowerCase();
            if(child.tagName==='A'&&name==='href'){
              var link=safeExternal(attr.value);
              if(!link)child.removeAttribute('href');
              else child.setAttribute('href',link);
            }else if(child.tagName==='A'&&name==='title'){
              /* title is harmless */
            }else if(name==='class'&&/^[a-z0-9 _-]{1,80}$/i.test(attr.value)){
              /* allow harmless style hooks only */
            }else{
              child.removeAttribute(attr.name);
            }
          });
          if(child.tagName==='A'&&child.hasAttribute('href')){
            child.setAttribute('target','_blank');
            child.setAttribute('rel','noopener noreferrer');
          }
          clean(child);
        }else if(child.nodeType!==3){
          child.remove();
        }
      });
    }
    clean(template.content);
    return template.innerHTML;
  }
  function sectionTitle(key){
    var names={
      model:'Mathematical model',baseline:'Established baseline',conclusion:'Current conclusion',
      assumptions:'Assumptions',constraints:'Physical constraints',proposed_extension:'Proposed extension',
      status:'Status',recorded_relation:'Recorded relation',search_directions:'Search directions',
      established_context:'Established context',reference_targets:'Reference targets'
    };
    if(names[key])return names[key];
    return String(key).replace(/[_-]+/g,' ').replace(/\b\w/g,function(ch){return ch.toUpperCase();});
  }
  function renderSectionValue(value){
    if(Array.isArray(value)){
      return '<ul>'+value.map(function(item){return '<li>'+esc(typeof item==='string'?item:JSON.stringify(item))+'</li>';}).join('')+'</ul>';
    }
    if(value&&typeof value==='object'){
      return '<pre>'+esc(JSON.stringify(value,null,2))+'</pre>';
    }
    var text=String(value==null?'':value);
    if(/<\/?(?:p|ul|ol|li|h[3-5]|blockquote|pre|table|div|strong|em|a)\b/i.test(text)){
      return safeRich(text);
    }
    return '<p>'+esc(text).replace(/\n/g,'<br>')+'</p>';
  }
  function linkRow(items){
    return '<div class="live-link-row">'+items.join('')+'</div>';
  }
  function render(record,references){
    var publication=(record.publications||[])[0]||null;
    var papers=record.papers||[];
    var authors=record.authors||[];
    var domains=record.domains||[];
    document.title=(record.title||'Research record')+' — FUNDANICS';
    var description=record.summary||'FUNDANICS research record.';
    var desc=byId('record-description');
    if(desc)desc.setAttribute('content',description.slice(0,300));
    var canonical=byId('record-canonical');
    if(canonical)canonical.setAttribute('href',window.location.origin+window.location.pathname+'?slug='+encodeURIComponent(record.slug));
    byId('crumb-title').textContent=record.title||record.slug;
    byId('record-title').textContent=record.full_title||record.title||'Research record';
    byId('record-summary').textContent=record.summary||'';
    byId('record-code').textContent=record.record_code||'';
    byId('record-status').textContent=record.scientific_status||'RESEARCH RECORD';
    byId('record-version').textContent='VERSION '+(record.version_label||'UNVERSIONED')+(record.record_date?' · '+record.record_date:'');
    byId('record-meta').innerHTML=
      (authors.length?'<span>Author: '+authors.map(function(person){return esc(person.full_name||person.display_name);}).join(', ')+'</span>':'')+
      (domains.length?domains.map(function(domain){return '<span>Domain: '+esc(domain.name)+'</span>';}).join(''):'')+
      (record.evidence_class?'<span>Evidence: '+esc(record.evidence_class)+'</span>':'')+
      (record.record_date?'<span>Date: '+esc(record.record_date)+'</span>':'');
    if(record.abstract){
      byId('record-abstract').textContent=record.abstract;
      byId('record-abstract-block').hidden=false;
    }
    var sectionNode=byId('record-sections');
    var sections=record.sections||{};
    var keys=Object.keys(sections);
    if(keys.length){
      sectionNode.innerHTML=keys.map(function(key){
        return '<section class="live-section"><h2>'+esc(sectionTitle(key))+'</h2><div class="live-section-body">'+renderSectionValue(sections[key])+'</div></section>';
      }).join('');
    }else{
      sectionNode.innerHTML='<p class="live-summary">This research record has been created. Its structured sections have not yet been developed.</p>';
    }

    if(papers.length){
      byId('record-paper-block').hidden=false;
      byId('record-papers').innerHTML=papers.map(function(paper){
        var links=[];
        var local=paper.repository_path?safeLocal(paper.repository_path):null;
        var signed=paper.storage_signed_url?safeExternal(paper.storage_signed_url):null;
        var external=paper.public_url?safeExternal(paper.public_url):null;
        if(signed)links.push('<a class="live-link" href="'+esc(signed)+'" target="_blank" rel="noopener noreferrer">Read research PDF ↗</a>');
        else if(local)links.push('<a class="live-link" href="'+local+'">Read paper ↗</a>');
        else if(paper.storage_path)links.push('<span class="live-link" aria-disabled="true">PDF temporarily unavailable</span>');
        if(external)links.push('<a class="live-link" href="'+esc(external)+'" target="_blank" rel="noopener noreferrer">External PDF ↗</a>');
        return '<div class="live-publication"><h3>'+esc(paper.title||paper.file_name||'Research document')+'</h3><p>Version '+esc(paper.version_label||record.version_label||'—')+'</p>'+linkRow(links)+'</div>';
      }).join('');
    }
    if(publication){
      byId('record-publication-block').hidden=false;
      var pubLink=publication.publication_url?safeExternal(publication.publication_url):(publication.doi?safeExternal('https://doi.org/'+publication.doi):null);
      byId('record-publications').innerHTML='<div class="live-publication"><h3>'+esc(publication.platform||'Publication')+'</h3>'+
        (publication.publication_date?'<p>'+esc(publication.publication_date)+'</p>':'')+
        (publication.doi?'<p>DOI: <a href="https://doi.org/'+esc(publication.doi)+'" target="_blank" rel="noopener noreferrer">'+esc(publication.doi)+'</a></p>':'')+
        (publication.citation_text?'<p>'+esc(publication.citation_text)+'</p>':'')+
        (pubLink?linkRow(['<a class="live-link" href="'+esc(pubLink)+'" target="_blank" rel="noopener noreferrer">Open publication ↗</a>']):'')+
        '</div>';
    }
    if(references&&references.length){
      byId('record-references-block').hidden=false;
      byId('record-references').innerHTML=references.map(function(item){
        var doi=item.doi?safeExternal('https://doi.org/'+item.doi):null;
        var source=item.source_url?safeExternal(item.source_url):null;
        return '<li>'+esc(item.citation_text||'')+
          (doi?' <a href="'+esc(doi)+'" target="_blank" rel="noopener noreferrer">DOI ↗</a>':'')+
          (source?' <a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Source ↗</a>':'')+'</li>';
      }).join('');
    }
    if(record.open_questions){
      byId('record-open-questions').textContent=record.open_questions;
      byId('record-open-questions-block').hidden=false;
    }
    byId('record-loading').hidden=true;
    byId('record-content').hidden=false;
  }

  async function init(){
    var params=new URLSearchParams(window.location.search);
    var slug=params.get('slug');
    if(!slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)){
      byId('record-loading').hidden=true;
      byId('record-error').hidden=false;
      byId('record-error').textContent='A valid research record slug is required.';
      return;
    }
    if(!window.FUNDANICS_DB){
      throw new Error('Research database client did not load.');
    }
    var records=await window.FUNDANICS_DB.loadCatalogue();
    var record=records.find(function(item){return item.slug===slug;});
    if(!record)throw new Error('This record is not public or does not exist.');
    var references=await window.FUNDANICS_DB.loadReferences(record.id);
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      var storageClient = window.supabase.createClient(
        'https://yxwvtwioyefnvopwbpfk.supabase.co',
        'sb_publishable_Do2JGEPIuguOniR6CA3twg_CFuBIgUT',
        {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}
      );
      await Promise.all((record.papers || []).map(async function(paper){
        if (!paper.storage_path) return;
        try {
          var signed = await storageClient.storage.from('research-papers')
            .createSignedUrl(paper.storage_path, 3600);
          if (signed.error) throw signed.error;
          if (signed.data && signed.data.signedUrl) {
            paper.storage_signed_url = new URL(signed.data.signedUrl, 'https://yxwvtwioyefnvopwbpfk.supabase.co').href;
          }
        } catch (error) {
          paper.storage_link_error = error.message || 'Could not create signed download link';
        }
      }));
    }
    render(record,references);
  }

  document.addEventListener('DOMContentLoaded',function(){
    init().catch(function(error){
      byId('record-loading').hidden=true;
      byId('record-error').hidden=false;
      byId('record-error').textContent=error.message||'Could not load this research record.';
    });
  });
})();
