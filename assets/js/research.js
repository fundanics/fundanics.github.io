/* Renders the index from data/research.json. The page ships a pre-rendered copy (works without JS or from file://);
   when the JSON can be fetched, the list is rebuilt from it so editing the JSON alone updates the site. */
(function(){
  var app=document.getElementById('research-app');if(!app||!window.fetch)return;
  var root=app.getAttribute('data-root')||'';
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function entry(e){
    var p=e.publication,hasPub=p&&p.platform;
    var doc=e.document?'<a class="go" href="'+root+esc(e.document.path)+'">'+esc(e.document.label)+' →</a>':'<span class="muted">Research document: to be added.</span>';
    var pub=hasPub?'Publication: '+esc(p.platform)+(p.date?' · '+esc(p.date):''):'Publication: To be updated.';
    var doi=p&&p.doi?'DOI: <a href="https://doi.org/'+esc(p.doi)+'">'+esc(p.doi)+'</a>':'DOI: To be assigned.';
    return '<article class="entry" id="'+esc(e.slug)+'"><h2><span class="no">'+esc(e.index)+'</span> — <a href="'+root+esc(e.page)+'">'+esc(e.title)+'</a></h2><p class="desc">'+esc(e.description)+'</p><p class="doc">'+doc+'</p><p class="pubmeta'+(hasPub?'':' muted')+'">'+pub+'<br>'+doi+'</p></article>';
  }
  fetch(root+'data/research.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
    var list=(j.entries||[]).filter(function(e){return e.document&&e.document.path;}).slice().sort(function(a,b){return String(a.index).localeCompare(String(b.index));});
    document.getElementById('entries').innerHTML=list.length?list.map(entry).join(''):'<p class="empty">No research papers have been added yet.</p>';
  }).catch(function(){});
})();
