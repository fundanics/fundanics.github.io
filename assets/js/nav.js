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

/* Interactive 3D FUNDANICS planet. Three.js is loaded only on the homepage. */
(function(){
  var stage=document.getElementById('orbital-stage'),canvas=document.getElementById('orbital-canvas');
  if(!stage||!canvas)return;
  var fallback=stage.querySelector('.orbital-core'),hint=document.getElementById('orbital-hint');
  var script=document.createElement('script');
  script.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';
  script.async=true;script.onload=start;
  script.onerror=function(){if(hint)hint.textContent='3D VIEW UNAVAILABLE · STATIC VIEW ACTIVE';};
  document.head.appendChild(script);
  function start(){
    if(!window.THREE)return;
    var THREE=window.THREE,renderer,scene,camera,planetGroup,zoom=5.25,paused=false,drag=false;
    var target={x:-.16,y:.32},px=0,py=0;
    try{
      renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.setSize(stage.clientWidth,stage.clientHeight,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
      scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,stage.clientWidth/stage.clientHeight,.1,100);camera.position.z=zoom;
      scene.add(new THREE.AmbientLight(0x8793aa,1.15));
      var key=new THREE.DirectionalLight(0xf1f4ff,3);key.position.set(-3,4,5);scene.add(key);
      var rim=new THREE.PointLight(0x8b9fca,2.1,20);rim.position.set(4,-2,-3);scene.add(rim);
      var fill=new THREE.PointLight(0xe2e6f0,.75,15);fill.position.set(-4,-1,3);scene.add(fill);
      planetGroup=new THREE.Group();scene.add(planetGroup);
      var tc=document.createElement('canvas');tc.width=1024;tc.height=512;var ctx=tc.getContext('2d');
      var grad=ctx.createLinearGradient(0,0,1024,512);grad.addColorStop(0,'#10151e');grad.addColorStop(.28,'#626b79');grad.addColorStop(.5,'#171d28');grad.addColorStop(.72,'#89909b');grad.addColorStop(1,'#10141c');
      ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512);
      for(var i=0;i<1900;i++){var x=Math.random()*1024,y=Math.random()*512,r=Math.random()*2.8+.25,a=Math.random()*.16;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='rgba(225,231,241,'+a+')';ctx.fill();}
      for(var j=0;j<24;j++){var cx=Math.random()*1024,cy=Math.random()*512,rr=8+Math.random()*32,cg=ctx.createRadialGradient(cx,cy,1,cx,cy,rr);cg.addColorStop(0,'rgba(5,8,13,.5)');cg.addColorStop(.72,'rgba(80,91,108,.16)');cg.addColorStop(1,'rgba(220,225,234,0)');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(cx,cy,rr,0,Math.PI*2);ctx.fill();}
      var texture=new THREE.CanvasTexture(tc);texture.colorSpace=THREE.SRGBColorSpace;
      planetGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.28,72,56),new THREE.MeshStandardMaterial({map:texture,metalness:.42,roughness:.62})));
      planetGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.315,64,48),new THREE.MeshBasicMaterial({color:0xaab9d5,transparent:true,opacity:.075,side:THREE.BackSide})));
      var ringGroup=new THREE.Group();planetGroup.add(ringGroup);
      var ringMat=new THREE.MeshStandardMaterial({color:0xc5cad4,metalness:.8,roughness:.32,transparent:true,opacity:.72,side:THREE.DoubleSide});
      [1.72,1.83,2.04].forEach(function(rad,k){var mesh=new THREE.Mesh(new THREE.TorusGeometry(rad,.006+(k===1?.004:0),5,220),ringMat);mesh.rotation.x=Math.PI/2.25;mesh.rotation.y=.12+k*.025;ringGroup.add(mesh);});
      var pts=[];for(var q=0;q<220;q++){var ang=Math.random()*Math.PI*2,rr2=1.65+Math.random()*.48;pts.push(Math.cos(ang)*rr2,(Math.random()-.5)*.035,Math.sin(ang)*rr2);}
      var dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      var dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xc8ceda,size:.012,transparent:true,opacity:.7}));dust.rotation.x=Math.PI/2.25;ringGroup.add(dust);
      stage.classList.add('is-ready');if(fallback)fallback.setAttribute('aria-hidden','true');
      if(hint)hint.textContent='DRAG TO ROTATE · SCROLL TO ZOOM';
      var resize=function(){var w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
      if(window.ResizeObserver){new ResizeObserver(resize).observe(stage);}else{window.addEventListener('resize',resize);}
      stage.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;drag=true;stage.classList.add('is-dragging');px=e.clientX;py=e.clientY;stage.setPointerCapture(e.pointerId);});
      stage.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;target.y+=dx*.006;target.x=Math.max(-1.15,Math.min(1.15,target.x+dy*.004));});
      function release(){drag=false;stage.classList.remove('is-dragging');}
      stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',release);
      stage.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(3.8,Math.min(7.2,zoom+e.deltaY*.003));},{passive:false});
      stage.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){target.y-=.12;e.preventDefault();}if(e.key==='ArrowRight'){target.y+=.12;e.preventDefault();}if(e.key==='ArrowUp'){target.x=Math.max(-1.15,target.x-.1);e.preventDefault();}if(e.key==='ArrowDown'){target.x=Math.min(1.15,target.x+.1);e.preventDefault();}});
      document.getElementById('orbit-reset').addEventListener('click',function(){target.x=-.16;target.y=.32;zoom=5.25;});
      document.getElementById('orbit-pause').addEventListener('click',function(){paused=!paused;this.textContent=paused?'▶':'Ⅱ';this.setAttribute('aria-label',paused?'Resume planet rotation':'Pause planet rotation');});
      var clock=new THREE.Clock();
      function render(){requestAnimationFrame(render);var dt=Math.min(clock.getDelta(),.05);if(!paused&&!drag)target.y+=dt*.075;planetGroup.rotation.x+=(target.x-planetGroup.rotation.x)*.055;planetGroup.rotation.y+=(target.y-planetGroup.rotation.y)*.055;camera.position.z+=(zoom-camera.position.z)*.08;camera.lookAt(0,0,0);renderer.render(scene,camera);}
      render();
    }catch(err){if(hint)hint.textContent='3D VIEW UNAVAILABLE · STATIC VIEW ACTIVE';if(renderer)renderer.dispose();}
  }
})();
