(function(){
  // Homepage-only animated starfield layer.
  (function initCosmicBackdrop(){
    // Keep the starfield confined to the homepage.
    if(!document.querySelector('.dark-home')||document.getElementById('cosmic-backdrop')) return;
    var canvas=document.createElement('canvas');
    canvas.id='cosmic-backdrop';
    canvas.setAttribute('aria-hidden','true');
    canvas.setAttribute('role','presentation');
    document.body.prepend(canvas);
    var ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx) return;
    var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var w=0,h=0,dpr=1,stars=[],last=0,raf=0,pointer={x:-9999,y:-9999,active:false},bursts=[];
    var count=window.innerWidth<700?76:150;
    function rand(a,b){return a+Math.random()*(b-a);}
    function resize(){
      w=window.innerWidth;h=window.innerHeight;dpr=Math.min(window.devicePixelRatio||1,1.5);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      canvas.style.width=w+'px';canvas.style.height=h+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);
      count=w<700?76:150;
      stars=Array.from({length:count},function(){return{x:rand(0,w),y:rand(0,h),r:rand(.35,1.45),a:rand(.2,.78),phase:rand(0,Math.PI*2),speed:rand(.35,1.25),vx:0,vy:0};});
      draw(0);
    }
    function draw(time){
      ctx.clearRect(0,0,w,h);
      stars.forEach(function(s){
        var twinkle=reduced?1:(.72+.28*Math.sin(time*.001*s.speed+s.phase));
        var dx=pointer.x-s.x,dy=pointer.y-s.y,dist=Math.sqrt(dx*dx+dy*dy);
        var influence=pointer.active&&dist<145?(1-dist/145):0;
        if(influence&&dist>0){
          var force=influence*.48;
          s.vx-=dx/dist*force;s.vy-=dy/dist*force;
        }
        s.vx*=.91;s.vy*=.91;
        var x=s.x+s.vx,y=s.y+s.vy;
        ctx.globalAlpha=Math.min(1,s.a*twinkle+influence*.5);
        ctx.fillStyle=influence>.08?'#ffffff':'#dce9fb';
        ctx.beginPath();ctx.arc(x,y,s.r+influence*1.25,0,Math.PI*2);ctx.fill();
        if(s.r>1.12||influence>.25){
          ctx.globalAlpha=.18+influence*.28;
          ctx.fillRect(x-3,y-.35,6,.7);ctx.fillRect(x-.35,y-3,.7,6);
        }
        if(influence>.12){
          ctx.globalAlpha=influence*.16;ctx.strokeStyle='rgba(190,216,248,.8)';ctx.lineWidth=.6;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(pointer.x,pointer.y);ctx.stroke();
        }
      });
      bursts=bursts.filter(function(b){return time-b.t<850;});
      bursts.forEach(function(b){
        var p=(time-b.t)/850,r=p*190;
        ctx.globalAlpha=(1-p)*.45;ctx.strokeStyle='#c8ddfa';ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(b.x,b.y,r,0,Math.PI*2);ctx.stroke();
      });
      ctx.globalAlpha=1;
    }
    function tick(t){
      raf=0;
      if(document.visibilityState==='hidden') return;
      if(!last||t-last>28){draw(t);last=t;}
      if(!reduced) raf=requestAnimationFrame(tick);
    }
    document.addEventListener('pointermove',function(e){pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true;},{passive:true});
    document.addEventListener('pointerleave',function(){pointer.active=false;});
    document.addEventListener('click',function(e){
      if(e.target.closest('a,button,input,textarea,select')) return;
      bursts.push({x:e.clientX,y:e.clientY,t:performance.now()});
      if(reduced) draw(performance.now());
    });
    document.addEventListener('visibilitychange',function(){
      if(document.visibilityState==='visible'&&!reduced&&!raf) raf=requestAnimationFrame(tick);
    });
    window.addEventListener('resize',resize,{passive:true});
    resize();
    if(!reduced) raf=requestAnimationFrame(tick);
  })();
  // Homepage sun directory: page links unfold along a true upper semicircle.
  (function initSunDirectory(){
    var oldNav=document.querySelector('.dark-index-nav');
    if(!oldNav||document.getElementById('sun-directory')) return;
    var items=[
      ['research/','Research','01'],['investigations/','Investigations','02'],
      ['domains/','Domains','03'],['publications/','Publications','04'],
      ['laboratory/','Laboratory','05'],['about/','About','06'],
      ['contact/','Contact','07'],['','Home','08']
    ];
    var section=document.createElement('section');
    section.className='sun-directory';
    section.id='sun-directory';
    section.setAttribute('aria-label','FUNDANICS page directory');
    section.innerHTML='<div class="sun-art" aria-hidden="true"></div><div class="sun-links" aria-label="All pages"></div><button class="sun-trigger" type="button" aria-expanded="false" aria-label="Open page directory"><span class="sun-disc" aria-hidden="true"></span></button>';
    var art=section.querySelector('.sun-art');
    var beadMarkup='';
    for(var bi=0;bi<19;bi++){var ba=(90+bi*180/18)*Math.PI/180;var bx=500+184*Math.cos(ba),by=250+184*Math.sin(ba);beadMarkup+='<circle cx="'+bx.toFixed(2)+'" cy="'+by.toFixed(2)+'" r="5.2" fill="url(#sunGold)" stroke="#6e451b" stroke-width="1.4"/><circle cx="'+(bx-1.2).toFixed(2)+'" cy="'+(by-1.5).toFixed(2)+'" r="1.5" fill="#fff0bd" opacity=".8"/>';}
    var rayMarkup='';
    for(var ri=0;ri<13;ri++){var ra=(90+ri*180/12)*Math.PI/180;var rr=ri%2?226:246;var bx0=500+174*Math.cos(ra),by0=250+174*Math.sin(ra),ex=500+rr*Math.cos(ra),ey=250+rr*Math.sin(ra);var px=-Math.sin(ra),py=Math.cos(ra),rw=ri%2?7:9;var tipx=500+(rr+12)*Math.cos(ra),tipy=250+(rr+12)*Math.sin(ra);rayMarkup+='<path d="M '+(bx0+px*rw)+' '+(by0+py*rw)+' Q '+(ex+px*rw*.5)+' '+(ey+py*rw*.5)+' '+tipx+' '+tipy+' Q '+(ex-px*rw*.5)+' '+(ey-py*rw*.5)+' '+(bx0-px*rw)+' '+(by0-py*rw)+' Z" fill="'+(ri%2?'url(#sunBronze)':'url(#sunGold)')+'" stroke="#563615" stroke-width="1.4"/><path d="M '+bx0+' '+by0+' L '+tipx+' '+tipy+'" stroke="#f8d88e" stroke-width="1.2" opacity=".72"/>';}
    art.innerHTML='<svg viewBox="0 0 500 500" role="presentation" focusable="false"><defs><radialGradient id="sunGold" cx="30%" cy="24%" r="85%"><stop offset="0" stop-color="#fff0b5"/><stop offset=".28" stop-color="#dfb15b"/><stop offset=".7" stop-color="#a66d2c"/><stop offset="1" stop-color="#513016"/></radialGradient><linearGradient id="sunBronze" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d4a052"/><stop offset=".55" stop-color="#80501f"/><stop offset="1" stop-color="#38200e"/></linearGradient><radialGradient id="sunFace" cx="28%" cy="25%" r="90%"><stop stop-color="#f7d98c"/><stop offset=".36" stop-color="#c58a39"/><stop offset=".78" stop-color="#8c5b24"/><stop offset="1" stop-color="#3d2919"/></radialGradient><filter id="sunEmboss" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur"/><feOffset dy="3" result="off"/><feComposite in="off" in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="edge"/><feColorMatrix in="edge" values="0 0 0 0 0.12 0 0 0 0 0.07 0 0 0 0 0.02 0 0 0 .8 0"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g>'+rayMarkup+'</g><path d="M500 66 A184 184 0 0 0 500 434 L500 66Z" fill="url(#sunFace)" stroke="#e0b566" stroke-width="2" filter="url(#sunEmboss)"/><path d="M500 82 A168 168 0 0 0 500 418" fill="none" stroke="#4b2d12" stroke-width="2"/><path d="M500 101 A149 149 0 0 0 500 399 M500 135 A115 115 0 0 0 500 365 M500 169 A81 81 0 0 0 500 331" fill="none" stroke="#4a2a0e" stroke-width="2" opacity=".72"/><path d="M500 101 A149 149 0 0 0 500 399 M500 135 A115 115 0 0 0 500 365" fill="none" stroke="#f2d28a" stroke-width="1" opacity=".48"/><path d="M500 250 C450 190 430 225 470 250 C430 275 450 310 500 250 M500 250 C460 215 450 240 482 250 C450 260 460 285 500 250" fill="none" stroke="#4a2b10" stroke-width="2.2" opacity=".85"/><path d="M500 250 C450 190 430 225 470 250 C430 275 450 310 500 250" fill="none" stroke="#f2d28a" stroke-width="1" opacity=".45"/>'+beadMarkup+'<path d="M500 28 V472" stroke="#4a3320" stroke-width="18"/><path d="M500 28 V472" stroke="#c39448" stroke-width="2"/><path d="M488 28 H500 M488 472 H500" stroke="#f0cf86" stroke-width="3"/></svg>';
    var links=section.querySelector('.sun-links');
    items.forEach(function(item,i){
      var a=document.createElement('a');
      a.href='./'+item[0];
      a.className='sun-link';
      a.style.setProperty('--angle',(-90+i*(180/7))+'deg');
      a.style.setProperty('--order',i);
      a.innerHTML='<small>'+item[2]+'</small><span>'+item[1]+'</span>';
      links.appendChild(a);
    });
    oldNav.replaceWith(section);
    var trigger=section.querySelector('.sun-trigger');
    function setOpen(open){
      section.classList.toggle('is-open',open);
      trigger.setAttribute('aria-expanded',open?'true':'false');
      trigger.setAttribute('aria-label',open?'Close page directory':'Open page directory');
    }
    trigger.addEventListener('click',function(){setOpen(!section.classList.contains('is-open'));});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&section.classList.contains('is-open')){setOpen(false);trigger.focus();}});
  })();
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


/* Interactive 3D Earth for the FUNDANICS homepage. */
(function(){
  var stage=document.getElementById('orbital-stage'),canvas=document.getElementById('orbital-canvas');
  if(!stage||!canvas)return;
  var hint=document.getElementById('orbital-hint'),script=document.createElement('script');
  script.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';
  script.async=true;script.onload=start;
  script.onerror=function(){if(hint)hint.textContent='3D EARTH UNAVAILABLE · STATIC VIEW ACTIVE';};
  document.head.appendChild(script);
  function start(){
    if(!window.THREE)return;
    var T=window.THREE,renderer,scene,camera,earthGroup,clouds,paused=false,drag=false,zoom=5.15;
    var target={x:-.12,y:.42},px=0,py=0;
    try{
      renderer=new T.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.setSize(stage.clientWidth,stage.clientHeight,false);canvas.style.background='transparent';
      renderer.setClearColor(0x000000,0);renderer.setClearAlpha(0);
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
      scene=new T.Scene();
      camera=new T.PerspectiveCamera(34,stage.clientWidth/stage.clientHeight,.1,100);
      camera.position.set(0,0,zoom);
      scene.add(new T.AmbientLight(0x7185a6,.8));
      var sun=new T.DirectionalLight(0xfff1d8,3.0);sun.position.set(-4,2.8,5);scene.add(sun);
      var blueFill=new T.PointLight(0x3c75bd,1.2,18);blueFill.position.set(4,-2,-3);scene.add(blueFill);
      var earthGroup=new T.Group();scene.add(earthGroup);earthGroup.visible=false;
      var earthReady=false;
      var loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
      var earthMat=new T.MeshPhongMaterial({color:0x10233d,specular:new T.Color(0x263d59),shininess:18});
      var earth=new T.Mesh(new T.SphereGeometry(1.28,80,64),earthMat);earthGroup.add(earth);
      loader.load('https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg',function(tex){
        tex.colorSpace=T.SRGBColorSpace;earthMat.map=tex;earthMat.color.set(0xffffff);earthMat.needsUpdate=true;
        earthReady=true;earthGroup.visible=true;
        if(typeof sat!=='undefined'&&sat)sat.visible=true;
        if(typeof sat2!=='undefined'&&sat2)sat2.visible=true;
      },undefined,function(){
        // Keep the viewport clean rather than displaying the obsolete flat fallback globe.
        earthGroup.visible=false;
      });
      // Additive city-light map: visible on the night hemisphere like orbital Earth imagery.
      var nightMat=new T.MeshBasicMaterial({color:0xffc978,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false});
      var nightEarth=new T.Mesh(new T.SphereGeometry(1.284,80,64),nightMat);earthGroup.add(nightEarth);
      loader.load('https://threejs.org/examples/textures/planets/earth_lights_2048.png',function(tex){
        tex.colorSpace=T.SRGBColorSpace;nightMat.map=tex;nightMat.needsUpdate=true;
      },undefined,function(){});
      var cloudMat=new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.19,depthWrite:false});
      clouds=new T.Mesh(new T.SphereGeometry(1.296,72,56),cloudMat);earthGroup.add(clouds);
      loader.load('https://threejs.org/examples/textures/planets/earth_clouds_1024.png',function(tex){
        tex.colorSpace=T.SRGBColorSpace;cloudMat.map=tex;cloudMat.transparent=true;cloudMat.opacity=.24;cloudMat.needsUpdate=true;
      },undefined,function(){});
      var atmo=new T.Mesh(new T.SphereGeometry(1.34,72,56),new T.MeshBasicMaterial({color:0x4b9dff,transparent:true,opacity:.105,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false}));
      earthGroup.add(atmo);
      var starsGeo=new T.BufferGeometry(),stars=[];
      for(var s=0;s<650;s++){var v=new T.Vector3((Math.random()-.5)*15,(Math.random()-.5)*9,(Math.random()-.5)*8);if(v.length()<3)v.multiplyScalar(1.5);stars.push(v.x,v.y,v.z);}
      starsGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));
      scene.add(new T.Points(starsGeo,new T.PointsMaterial({color:0xdce8ff,size:.012,transparent:true,opacity:.65,sizeAttenuation:true})));
      // Orbital rings intentionally removed; retain satellites only.
      // No orbital trajectory: satellites move freely around Earth.
      // Detailed low-poly satellite with a metallic bus and twin solar arrays.
      var sat=new T.Group();scene.add(sat);sat.visible=false;
      var satBody=new T.Mesh(new T.BoxGeometry(.12,.085,.1),new T.MeshStandardMaterial({color:0xd9e0eb,metalness:.82,roughness:.28}));
      sat.add(satBody);
      var antenna=new T.Mesh(new T.CylinderGeometry(.006,.006,.12,8),new T.MeshBasicMaterial({color:0xe8edf7}));
      antenna.position.y=.09;sat.add(antenna);
      var panelMat=new T.MeshStandardMaterial({color:0x244c7e,metalness:.55,roughness:.34,emissive:0x0b1d32});
      [-1,1].forEach(function(side){
        var panel=new T.Mesh(new T.BoxGeometry(.22,.012,.105),panelMat);
        panel.position.x=side*.17;sat.add(panel);
        var gridLine=new T.Mesh(new T.BoxGeometry(.225,.003,.006),new T.MeshBasicMaterial({color:0x8eb9e8}));
        gridLine.position.set(side*.17,.009,0);sat.add(gridLine);
      });
      var satLight=new T.PointLight(0x8bbcff,.65,.55);sat.add(satLight);
      var sat2=sat.clone();scene.add(sat2);sat2.visible=false;
      stage.classList.add('is-ready');
      if(hint)hint.textContent='DRAG TO ROTATE · SCROLL TO ZOOM';
      function resize(){var w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
      if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
      stage.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;drag=true;stage.classList.add('is-dragging');px=e.clientX;py=e.clientY;stage.setPointerCapture(e.pointerId);});
      stage.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;target.y+=dx*.006;target.x=Math.max(-1.15,Math.min(1.15,target.x+dy*.004));});
      function release(){drag=false;stage.classList.remove('is-dragging');}
      stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',release);
      stage.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(3.7,Math.min(7.4,zoom+e.deltaY*.003));},{passive:false});
      stage.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){target.y-=.12;e.preventDefault();}if(e.key==='ArrowRight'){target.y+=.12;e.preventDefault();}if(e.key==='ArrowUp'){target.x=Math.max(-1.15,target.x-.1);e.preventDefault();}if(e.key==='ArrowDown'){target.x=Math.min(1.15,target.x+.1);e.preventDefault();}});
      document.getElementById('orbit-reset').addEventListener('click',function(){target.x=-.12;target.y=.42;zoom=5.15;});
      document.getElementById('orbit-pause').addEventListener('click',function(){paused=!paused;this.textContent=paused?'▶':'Ⅱ';this.setAttribute('aria-label',paused?'Resume Earth rotation':'Pause Earth rotation');});
      var clock=new T.Clock();
      function render(){requestAnimationFrame(render);var dt=Math.min(clock.getDelta(),.05);if(!paused&&!drag)target.y+=dt*.035;earthGroup.rotation.x+=(target.x-earthGroup.rotation.x)*.055;earthGroup.rotation.y+=(target.y-earthGroup.rotation.y)*.055;if(clouds)clouds.rotation.y+=paused?0:dt*.012;sat.position.set(Math.cos(clock.elapsedTime*.18)*2.05,Math.sin(clock.elapsedTime*.18)*.57,Math.sin(clock.elapsedTime*.18)*.2);sat.lookAt(0,0,0);sat2.position.set(Math.cos(clock.elapsedTime*.12+2.4)*2.26,Math.sin(clock.elapsedTime*.12+2.4)*.68,Math.sin(clock.elapsedTime*.12+2.4)*.18);sat2.lookAt(0,0,0);camera.position.z+=(zoom-camera.position.z)*.08;camera.lookAt(0,0,0);renderer.render(scene,camera);}
      render();
    }catch(err){if(hint)hint.textContent='3D EARTH UNAVAILABLE · STATIC VIEW ACTIVE';if(renderer)renderer.dispose();}
  }
})();
