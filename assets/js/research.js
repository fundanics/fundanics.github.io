(function(){
  var app=document.getElementById('research-app');if(!app)return;
  var root=app.getAttribute('data-root')||'';
  var data=JSON.parse(document.getElementById('research-data').textContent);
  var $=function(id){return document.getElementById(id);};
  var els={q:$('q'),domain:$('f-domain'),status:$('f-status'),cls:$('f-class'),type:$('f-type'),sort:$('f-sort'),reset:$('f-reset'),list:$('results'),count:$('count')};
  function uniq(a){return a.filter(function(v,i){return a.indexOf(v)===i;}).sort();}
  function fill(sel,vals){vals.forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent=v;sel.appendChild(o);});}
  fill(els.domain,uniq([].concat.apply([],data.map(function(d){return d.domains;}))));
  fill(els.status,data.length?data[0].allStatuses:[]);
  fill(els.cls,data.length?data[0].allClasses:[]);
  fill(els.type,uniq(data.map(function(d){return d.type;})));
  var p=new URLSearchParams(location.search);
  els.q.value=p.get('q')||'';
  ['domain','status','cls','type'].forEach(function(k){var v=p.get(k);if(v)els[k].value=v;});
  function hay(d){return [d.id,d.title,d.acronym||'',d.abstract,d.domains.join(' '),d.status,d.cls,d.type,(d.keywords||[]).join(' '),d.author].join(' ').toLowerCase();}
  data.forEach(function(d){d._h=hay(d);});
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function render(){
    var toks=els.q.value.toLowerCase().split(/\s+/).filter(Boolean);
    var r=data.filter(function(d){
      return toks.every(function(t){return d._h.indexOf(t)>-1;})
        &&(!els.domain.value||d.domains.indexOf(els.domain.value)>-1)
        &&(!els.status.value||d.status===els.status.value)
        &&(!els.cls.value||d.cls===els.cls.value)
        &&(!els.type.value||d.type===els.type.value);
    });
    var s=els.sort.value;
    r.sort(function(a,b){return s==='title'?a.title.localeCompare(b.title):s==='newest'?b.date.localeCompare(a.date):a.id.localeCompare(b.id);});
    els.list.textContent='';
    els.count.textContent=r.length+' of '+data.length+' record'+(data.length===1?'':'s')+' shown';
    if(!r.length){var e=el('div','empty','No records match these filters. Clear a filter or try different words.');els.list.appendChild(e);}
    r.forEach(function(d){
      var row=el('article','row');
      var idc=el('div','id',d.id);idc.appendChild(el('div','',d.date));
      var mid=el('div');var h=el('h2');var a=el('a','',d.title);a.href=root+d.url;h.appendChild(a);mid.appendChild(h);
      mid.appendChild(el('p','',d.abstract.length>260?d.abstract.slice(0,257)+'…':d.abstract));
      d.domains.forEach(function(x){mid.appendChild(el('span','tag',x));});
      mid.appendChild(el('span','tag',d.type));mid.appendChild(el('span','tag',d.cls));
      var st=el('span','badge '+d.statusCls,d.status);
      row.appendChild(idc);row.appendChild(mid);row.appendChild(st);els.list.appendChild(row);
    });
    var u=new URLSearchParams();
    if(els.q.value)u.set('q',els.q.value);
    ['domain','status','cls','type'].forEach(function(k){if(els[k].value)u.set(k,els[k].value);});
    history.replaceState(null,'',location.pathname+(u.toString()?'?'+u:''));
  }
  ['input','change'].forEach(function(ev){[els.q,els.domain,els.status,els.cls,els.type,els.sort].forEach(function(e){e.addEventListener(ev,render);});});
  els.reset.addEventListener('click',function(){els.q.value='';['domain','status','cls','type'].forEach(function(k){els[k].value='';});els.sort.value='id';render();els.q.focus();});
  $('search-form').addEventListener('submit',function(e){e.preventDefault();render();});
  render();
})();
