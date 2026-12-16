(function(){
  var btn=document.getElementById('menu-btn'),nav=document.getElementById('site-nav');
  if(btn&&nav){
    btn.addEventListener('click',function(){var o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false');});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.focus();}});
  }
  document.querySelectorAll('[data-copy]').forEach(function(b){
    b.addEventListener('click',function(){
      var t=document.getElementById(b.getAttribute('data-copy')).textContent,lab=b.textContent;
      function done(m){b.textContent=m;setTimeout(function(){b.textContent=lab;},1800);}
      if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){done('Copied');},function(){done('Copy failed');});}
      else{var r=document.createRange();r.selectNodeContents(document.getElementById(b.getAttribute('data-copy')));var s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');done('Copied');}catch(e){done('Select and copy');}}
    });
  });
  var f=document.getElementById('contact-form');
  if(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var g=function(n){return f.elements[n].value.trim();};
      var title='['+g('kind')+'] '+g('subject');
      var body='**Type:** '+g('kind')+'\n**Domain:** '+g('domain')+'\n**Name / affiliation:** '+(g('name')||'(not given)')+'\n\n'+g('message')+'\n';
      var url=f.getAttribute('data-issues')+'?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);
      var out=document.getElementById('contact-out');
      out.hidden=false;out.querySelector('a').href=url;out.querySelector('a').focus();
    });
  }
})();
