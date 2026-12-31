(function(){
  function loadThreeLibrary(done){if(window.THREE){done();return;}if(!window.__fundanicsThreePromise){window.__fundanicsThreePromise=new Promise(function(resolve,reject){var script=document.querySelector('script[data-fundanics-three]');if(script){script.addEventListener('load',resolve,{once:true});script.addEventListener('error',reject,{once:true});}else{script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';script.async=true;script.dataset.fundanicsThree='1';script.addEventListener('load',resolve,{once:true});script.addEventListener('error',reject,{once:true});document.head.appendChild(script);}});}window.__fundanicsThreePromise.then(done).catch(function(){done();});}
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
    var count=window.innerWidth<700?76:150,visible=true;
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
      if(document.visibilityState==='hidden'||!visible) return;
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
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){visible=e[0].isIntersecting;if(visible&&document.visibilityState==='visible'&&!reduced&&!raf)raf=requestAnimationFrame(tick);else if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}},{threshold:0}).observe(document.querySelector('.dark-home'));
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&visible&&!reduced&&!raf)raf=requestAnimationFrame(tick);else if(document.visibilityState==='hidden'&&raf){cancelAnimationFrame(raf);raf=0;}});
    window.addEventListener('resize',resize,{passive:true});
    resize();
    if(!reduced) raf=requestAnimationFrame(tick);
  })();
  // Homepage 3D antique sun directory. Three.js is loaded only when the directory is first opened.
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
    section.className='sun-directory';section.id='sun-directory';
    section.setAttribute('aria-label','FUNDANICS page directory');
    section.innerHTML='<div class="sun-art" aria-hidden="true"><canvas class="sun-3d-canvas"></canvas><span class="sun-loading">Preparing 3D relief…</span></div><nav class="sun-links" id="sun-page-links" aria-label="All pages" inert></nav><button class="sun-trigger" type="button" aria-expanded="false" aria-controls="sun-page-links" aria-label="Open page directory"><span class="sun-disc" aria-hidden="true"></span></button>';
    var links=section.querySelector('.sun-links');
    items.forEach(function(item,i){
      var a=document.createElement('a');a.href='./'+item[0];a.className='sun-link';var here=location.pathname.replace(/\/$/,'');var target=new URL(a.href,location.href).pathname.replace(/\/$/,'');if(here===target)a.setAttribute('aria-current','page');
      a.style.setProperty('--angle',(-90+i*(180/7))+'deg');a.style.setProperty('--order',i);
      a.innerHTML='<small>'+item[2]+'</small><span>'+item[1]+'</span>';links.appendChild(a);
    });
    var heroGrid=oldNav.closest('.dark-grid');oldNav.remove();if(heroGrid)heroGrid.insertAdjacentElement('afterend',section);else return;
    var trigger=section.querySelector('.sun-trigger'),canvas=section.querySelector('.sun-3d-canvas');
    var started=false,loading=false,renderer=null,raf=0;
    function setOpen(open){
      section.classList.toggle('is-open',open);links.inert=!open;
      trigger.setAttribute('aria-expanded',open?'true':'false');
      trigger.setAttribute('aria-label',open?'Close page directory':'Open page directory');
      if(open&&!started&&!loading)loadThree();
      if(!open&&window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches&&raf){cancelAnimationFrame(raf);raf=0;}
      else if(open&&started&&!raf)animate();
    }
    function loadThree(){
      loading=true;
      function ready(){loading=false;if(!window.THREE){fallback();return;}buildScene();}
      if(window.THREE){ready();return;}
      loadThreeLibrary(ready);
    }
    function fallback(){loading=false;section.classList.add('sun-3d-fallback');section.querySelector('.sun-loading').textContent='3D VIEW UNAVAILABLE';}
    function buildScene(){
      if(started||!window.THREE)return;
      var T=window.THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,100);
      camera.position.set(0,0,12.8);
      try{
        renderer=new T.WebGLRenderer({canvas:canvas,alpha:true,antialias:true,powerPreference:'low-power'});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
        renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
      }catch(e){fallback();return;}
      var gold=new T.MeshStandardMaterial({color:0xc89543,metalness:.82,roughness:.28});
      var paleGold=new T.MeshStandardMaterial({color:0xf2d18a,metalness:.72,roughness:.24});
      var bronze=new T.MeshStandardMaterial({color:0x70431d,metalness:.78,roughness:.34});
      var darkGold=new T.MeshStandardMaterial({color:0x3e2816,metalness:.66,roughness:.42});
      var sun=new T.Group();sun.position.x=3.8;scene.add(sun);
      // Four nested volumetric corona shells, translated from the supplied Plotly surface model.
      var glowShells=[];
      var glowSpecs=[
        {r:2.45,z:.01,depth:.10,phase:0,min:.22,max:.38},
        {r:2.85,z:-.02,depth:.22,phase:.55,min:.14,max:.28},
        {r:3.25,z:-.06,depth:.36,phase:1.10,min:.08,max:.20},
        {r:3.65,z:-.11,depth:.52,phase:1.65,min:.04,max:.13}
      ];
      var glowStops=[
        {p:0,c:new T.Color('#12100e')},{p:.20,c:new T.Color('#331904')},
        {p:.45,c:new T.Color('#8c4c09')},{p:.72,c:new T.Color('#e0911c')},
        {p:.90,c:new T.Color('#ffd057')},{p:1,c:new T.Color('#fff5cc')}
      ];
      glowSpecs.forEach(function(spec,si){
        var rows=46,cols=28,positions=[],colors=[],indices=[];
        for(var row=0;row<=rows;row++){
          var a=Math.PI/2+Math.PI*row/rows;
          for(var col=0;col<=cols;col++){
            var nr=col/cols,rad=nr*spec.r;
            var intensity=Math.max(0,(1-nr*nr)*Math.exp(-1.8*Math.pow(nr,1.5))*(1+.18*Math.pow(nr,.7)*(1-nr)*Math.cos(12*a+spec.phase)));
            var z=spec.z-spec.depth*Math.pow(Math.max(0,1-nr*nr),1.2);
            positions.push(rad*Math.cos(a),rad*Math.sin(a),z);
            var lo=glowStops[0],hi=glowStops[glowStops.length-1];
            for(var st=0;st<glowStops.length-1;st++){if(intensity>=glowStops[st].p&&intensity<=glowStops[st+1].p){lo=glowStops[st];hi=glowStops[st+1];break;}}
            var mix=hi.p===lo.p?0:Math.max(0,Math.min(1,(intensity-lo.p)/(hi.p-lo.p)));
            var color=lo.c.clone().lerp(hi.c,mix);
            colors.push(color.r,color.g,color.b);
            if(row<rows&&col<cols){var a0=row*(cols+1)+col,a1=a0+cols+1;indices.push(a0,a1,a0+1,a1,a1+1,a0+1);}
          }
        }
        var geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
        var mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:(spec.min+spec.max)/2,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});
        var shell=new T.Mesh(geo,mat);shell.position.x=3.8;shell.renderOrder=-10+si;scene.add(shell);
        glowShells.push({mesh:shell,spec:spec});
      });
      // Half of an antique sculpted sun: the flat diameter faces the page edge,
      // while the domed bronze face and flame rays open toward the left.
      var domeGeo=new T.BufferGeometry(),domePos=[],domeIdx=[];
      var domeRows=54,domeCols=120;
      for(var dr=0;dr<=domeRows;dr++){
        var rr=2.02*dr/domeRows;
        for(var dc=0;dc<=domeCols;dc++){
          var da=Math.PI/2+Math.PI*dc/domeCols;
          var hammer=.006*Math.sin(24*rr)*Math.cos(18*da)+.003*Math.cos(42*rr)*Math.sin(28*da);
          var dz=.075+.43*Math.sqrt(Math.max(0,1-.72*Math.pow(rr/2.02,2)))+hammer+.006*Math.sin(8*Math.PI*rr/2.02)*(1-Math.pow(rr/2.02,2));
          domePos.push(rr*Math.cos(da),rr*Math.sin(da),dz);
          if(dr<domeRows&&dc<domeCols){var di=dr*(domeCols+1)+dc,dj=di+domeCols+1;domeIdx.push(di,dj,di+1,dj,dj+1,di+1);}
        }
      }
      domeGeo.setAttribute('position',new T.Float32BufferAttribute(domePos,3));domeGeo.setIndex(domeIdx);domeGeo.computeVertexNormals();
      sun.add(new T.Mesh(domeGeo,new T.MeshStandardMaterial({color:0xc99549,metalness:.78,roughness:.34,side:T.DoubleSide})));
      // Thick, burnished half-collar around the exposed curved edge.
      var collarPts=[];for(var ci=0;ci<=100;ci++){var ca=Math.PI/2+Math.PI*ci/100;collarPts.push(new T.Vector3(2.035*Math.cos(ca),2.035*Math.sin(ca),.10));}
      sun.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(collarPts),140,.075,10,false),bronze));
      [1.48,1.72,1.94].forEach(function(r,j){
        var pts=[];for(var k=0;k<=72;k++){var a=Math.PI/2+k*Math.PI/72;pts.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,.12));}
        sun.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),90,.012,6,false),j===1?paleGold:darkGold));
      });
      // Sculpted wavy flame relief, directly adapting the supplied parametric model.
      // Thirteen rays span the exposed 180-degree arc; each has a raised spine,
      // tapered edges, alternating S-curls, and engraved fluting.
      var rayGold=new T.MeshStandardMaterial({color:0xc69335,metalness:.84,roughness:.31,side:T.DoubleSide});
      var rayBright=new T.MeshStandardMaterial({color:0xe5ba5f,metalness:.78,roughness:.27,side:T.DoubleSide});
      var rayDark=new T.MeshStandardMaterial({color:0x4a2e0f,metalness:.72,roughness:.4});
      var U_STEPS=48,V_STEPS=20;
      for(var i=0;i<13;i++){
        var baseAng=Math.PI/2+i*Math.PI/12,even=i%2===0,curlSign=even?1:-1;
        var rStart=2.00,rEnd=even?3.86:3.62,maxWidth=even?.36:.31,ridgeH=even?.19:.15;
        var positions=[],indices=[];
        for(var ui=0;ui<=U_STEPS;ui++){
          var u=ui/U_STEPS;
          var wave=curlSign*(.24*Math.sin(1.6*Math.PI*u)*Math.pow(u,.65)+.08*Math.sin(3.2*Math.PI*u)*Math.pow(u,1.1));
          var radius=rStart+u*(rEnd-rStart),angle=baseAng+wave;
          var width=maxWidth*(1-.22*u)*(1-Math.pow(u,1.5));
          for(var vi=0;vi<=V_STEPS;vi++){
            var v=-1+2*vi/V_STEPS;
            var x=radius*Math.cos(angle)-v*width*Math.sin(angle);
            var y=radius*Math.sin(angle)+v*width*Math.cos(angle);
            var ridge=ridgeH*(1-.65*u)*(1-Math.pow(Math.abs(v),1.5));
            var ripple=.018*Math.sin(4*Math.PI*u)*(1-Math.abs(v))+.009*Math.cos(6*Math.PI*u+v*3)*(1-Math.abs(v));
            var z=.10+ridge+ripple;
            positions.push(x,y,z);
            if(ui<U_STEPS&&vi<V_STEPS){
              var p=ui*(V_STEPS+1)+vi,pn=p+V_STEPS+1;
              indices.push(p,pn,p+1,pn,pn+1,p+1);
            }
          }
        }
        var geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setIndex(indices);geo.computeVertexNormals();
        var ray=new T.Mesh(geo,even?rayBright:rayGold);sun.add(ray);
        // Fine raised longitudinal flutes follow the actual curved ray surface.
        [-.62,-.28,0,.28,.62].forEach(function(fr,fi){
          var pts=[];
          for(var qi=3;qi<=45;qi++){
            var u=qi/U_STEPS;
            var wave=curlSign*(.24*Math.sin(1.6*Math.PI*u)*Math.pow(u,.65)+.08*Math.sin(3.2*Math.PI*u)*Math.pow(u,1.1));
            var radius=rStart+u*(rEnd-rStart),angle=baseAng+wave;
            var width=maxWidth*(1-.22*u)*(1-Math.pow(u,1.5)),v=fr;
            var ridge=ridgeH*(1-.65*u)*(1-Math.pow(Math.abs(v),1.5));
            var ripple=.018*Math.sin(4*Math.PI*u)*(1-Math.abs(v));
            pts.push(new T.Vector3(radius*Math.cos(angle)-v*width*Math.sin(angle),radius*Math.sin(angle)+v*width*Math.cos(angle),.108+ridge+ripple));
          }
          sun.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,fi===2?.014:.008,5,false),fi===2?paleGold:rayDark));
        });
        // Dark relief seams along the tapered edges make the sculpting read clearly.
        [-.96,.96].forEach(function(v){
          var edgePts=[];
          for(var qi=2;qi<=46;qi++){
            var u=qi/U_STEPS,wave=curlSign*(.24*Math.sin(1.6*Math.PI*u)*Math.pow(u,.65)+.08*Math.sin(3.2*Math.PI*u)*Math.pow(u,1.1));
            var radius=rStart+u*(rEnd-rStart),angle=baseAng+wave,width=maxWidth*(1-.22*u)*(1-Math.pow(u,1.5));
            var ridge=ridgeH*(1-.65*u)*(1-Math.pow(Math.abs(v),1.5));
            edgePts.push(new T.Vector3(radius*Math.cos(angle)-v*width*Math.sin(angle),radius*Math.sin(angle)+v*width*Math.cos(angle),.105+ridge));
          }
          sun.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edgePts),64,.012,5,false),rayDark));
        });
      }
      // Small raised studs trace the curved half-rim; the central medallion remains faceless.
      for(var b=0;b<17;b++){
        var ba=Math.PI/2+b*Math.PI/16,bead=new T.Mesh(new T.SphereGeometry(.052,16,10),paleGold);
        bead.position.set(Math.cos(ba)*2.04,Math.sin(ba)*2.04,.19);bead.scale.z=.62;sun.add(bead);
      }
      // A clean vertical cut edge lets the semicircle sit flush against the right viewport boundary.
      var edge=new T.Mesh(new T.BoxGeometry(.14,4.18,.42),bronze);edge.position.set(.015,0,.04);sun.add(edge);
      scene.add(new T.HemisphereLight(0xffe5b0,0x21170d,1.05));
      var key=new T.DirectionalLight(0xffe0a5,3.2);key.position.set(-4,5,7);scene.add(key);
      var fill=new T.PointLight(0x9d632b,1.5,15);fill.position.set(4,-2,4);scene.add(fill);
      var rim=new T.DirectionalLight(0xffc66b,2.1);rim.position.set(1,1,-4);scene.add(rim);
      var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,sunVisible=true,clock=new T.Clock();
      function resize(){var w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
      if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);
      if('IntersectionObserver' in window)new IntersectionObserver(function(e){sunVisible=e[0].isIntersecting;if(sunVisible&&section.classList.contains('is-open')&&!reduced&&!raf)animate();else if(!sunVisible&&raf){cancelAnimationFrame(raf);raf=0;}},{threshold:0}).observe(section);
      document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&sunVisible&&section.classList.contains('is-open')&&!reduced&&!raf)animate();else if(document.visibilityState==='hidden'&&raf){cancelAnimationFrame(raf);raf=0;}});
      resize();started=true;section.classList.add('sun-3d-ready');
      function animate(){
        if(!started||!section.classList.contains('is-open')||!sunVisible||document.visibilityState==='hidden'){raf=0;return;}
        raf=requestAnimationFrame(animate);
        var t=clock.getElapsedTime();
        // Subtle turntable orbit and moving key light, echoing the supplied 60-frame Plotly study.
        sun.rotation.y=Math.sin(t*.42)*.105;sun.rotation.x=Math.sin(t*.31)*.035;
        key.position.x=-4+Math.sin(t*.55)*1.8;key.position.y=4+Math.cos(t*.38)*1.2;
        glowShells.forEach(function(layer,index){
          var wave=.5+.5*Math.sin(2*t*.72-index*.55);
          layer.mesh.material.opacity=layer.spec.min+(layer.spec.max-layer.spec.min)*wave;
          layer.mesh.scale.setScalar(1+.012*Math.sin(2*t*.72-index*.55));
        });
        renderer.render(scene,camera);
        if(!section.classList.contains('sun-first-frame')){section.classList.add('sun-first-frame');section.querySelector('.sun-loading').hidden=true;}
        if(reduced){cancelAnimationFrame(raf);raf=0;}
      }
      if(section.classList.contains('is-open'))animate();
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

  // FUNDANICS_THEME_LANGUAGE_CONTROLS — shared on every page using nav.js.
  (function initThemeAndLanguageControls(){
    var currentScript=document.currentScript;
    if(currentScript&&!document.querySelector('link[data-fundanics-theme-controls]')){
      var stylesheet=document.createElement('link');
      stylesheet.rel='stylesheet';
      stylesheet.href=new URL('../css/theme-controls.css?v=fundanics-theme-language-20261231',currentScript.src).href;
      stylesheet.dataset.fundanicsThemeControls='1';
      document.head.appendChild(stylesheet);
    }

    var header=document.querySelector('.site-header');
    var nav=document.getElementById('siteNav')||document.getElementById('site-nav')||(header&&header.querySelector('nav.nav'));
    if(header&&nav&&!document.getElementById('fundanics-theme-toggle')){
      var tools=document.createElement('div');
      tools.className='header-tools';
      tools.setAttribute('aria-label','Display and language settings');

      var themeButton=document.createElement('button');
      themeButton.type='button';
      themeButton.id='fundanics-theme-toggle';
      themeButton.innerHTML='<span aria-hidden="true">◐</span> <span id="fundanics-theme-label">Night</span>';
      themeButton.title='Colour theme: Night';
      themeButton.setAttribute('aria-label','Colour theme: Night. Activate to cycle between Night, Day and Auto.');

      var language=document.createElement('select');
      language.id='fundanics-language-select';
      language.setAttribute('aria-label','Translate this page');
      language.title='Translate the current page. Scientific terms and equations may be mistranslated.';
      var languageOptions=[
        ['','Translate'],['en','English · Original'],
        ['ar','Arabic · العربية'],['bn','Bengali · বাংলা'],
        ['zh-CN','Chinese (Simplified) · 简体中文'],['zh-TW','Chinese (Traditional) · 繁體中文'],
        ['de','German · Deutsch'],['el','Greek · Ελληνικά'],['es','Spanish · Español'],
        ['fa','Persian · فارسی'],['fil','Filipino'],['fr','French · Français'],
        ['gu','Gujarati · ગુજરાતી'],['he','Hebrew · עברית'],['hi','Hindi · हिन्दी'],
        ['id','Indonesian · Bahasa Indonesia'],['it','Italian · Italiano'],['ja','Japanese · 日本語'],
        ['kn','Kannada · ಕನ್ನಡ'],['ko','Korean · 한국어'],['ml','Malayalam · മലയാളം'],
        ['mr','Marathi · मराठी'],['ms','Malay · Bahasa Melayu'],['ne','Nepali · नेपाली'],
        ['nl','Dutch · Nederlands'],['pa','Punjabi · ਪੰਜਾਬੀ'],['pl','Polish · Polski'],
        ['pt','Portuguese · Português'],['ru','Russian · Русский'],['sw','Swahili · Kiswahili'],
        ['sv','Swedish · Svenska'],['ta','Tamil · தமிழ்'],['te','Telugu · తెలుగు'],
        ['th','Thai · ไทย'],['tr','Turkish · Türkçe'],['uk','Ukrainian · Українська'],
        ['ur','Urdu · اردو'],['vi','Vietnamese · Tiếng Việt']
      ];
      languageOptions.forEach(function(item){
        var option=document.createElement('option');
        option.value=item[0];option.textContent=item[1];language.appendChild(option);
      });
      tools.appendChild(themeButton);
      tools.appendChild(language);
      nav.insertAdjacentElement('afterend',tools);

      var labels={dark:'Night',light:'Day',system:'Auto'};
      var mode='dark';
      try{mode=localStorage.getItem('fundanics-theme')||'dark';}catch(e){mode='dark';}
      function applyTheme(next,persist){
        if(['dark','light','system'].indexOf(next)===-1)next='dark';
        mode=next;
        if(persist){try{localStorage.setItem('fundanics-theme',mode);}catch(e){}}
        var media=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');
        var effective=mode==='system'?(media&&media.matches?'dark':'light'):mode;
        document.documentElement.setAttribute('data-theme',effective);
        var meta=document.querySelector('meta[name="theme-color"]');
        if(meta)meta.setAttribute('content',effective==='dark'?'#211813':'#f4f0e8');
        var label=document.getElementById('fundanics-theme-label');
        if(label)label.textContent=labels[mode];
        themeButton.title='Colour theme: '+labels[mode];
        themeButton.setAttribute('aria-label','Colour theme: '+labels[mode]+'. Activate to cycle between Night, Day and Auto.');
      }
      applyTheme(mode,false);
      themeButton.addEventListener('click',function(){
        var next=mode==='dark'?'light':(mode==='light'?'system':'dark');
        applyTheme(next,true);
      });
      if(window.matchMedia){
        var scheme=window.matchMedia('(prefers-color-scheme: dark)');
        var update=function(){if(mode==='system')applyTheme('system',false);};
        if(scheme.addEventListener)scheme.addEventListener('change',update);
        else if(scheme.addListener)scheme.addListener(update);
      }

      var supported=languageOptions.map(function(item){return item[0];}).filter(Boolean);
      window.FUNDANICS_TRANSLATE_URL=function(code){
        if(code==='en')return window.location.href;
        if(supported.indexOf(code)===-1)return null;
        var target=new URL('https://translate.google.com/translate');
        target.searchParams.set('sl','auto');
        target.searchParams.set('tl',code);
        target.searchParams.set('u',window.location.href);
        return target.toString();
      };
      language.addEventListener('change',function(){
        var code=language.value;
        if(!code)return;
        var target=window.FUNDANICS_TRANSLATE_URL(code);
        language.value='';
        if(target&&code!=='en')window.location.assign(target);
      });
    }
  })();
})();
