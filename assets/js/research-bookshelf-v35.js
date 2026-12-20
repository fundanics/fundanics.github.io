(function(){
  'use strict';
  var root=document.getElementById('research-library');
  if(!root)return;
  if(!document.querySelector('link[data-fundanics-book-styles]')){
    var bookStyles=document.createElement('link');
    bookStyles.rel='stylesheet';
    bookStyles.href='./assets/css/research-bookshelf-v35.css';
    bookStyles.setAttribute('data-fundanics-book-styles','1');
    document.head.appendChild(bookStyles);
  }

  // Add natural wood grain and visible joinery to the existing inline shelf SVG.
  (function enhanceWoodwork(){
    var svg=root.querySelector('.bookshelf-frame');
    if(!svg||svg.getAttribute('data-wood-finish')==='v1')return;
    var ns='http://www.w3.org/2000/svg';
    var defs=svg.querySelector('defs');
    if(!defs){defs=document.createElementNS(ns,'defs');svg.insertBefore(defs,svg.firstChild);}
    var filter=document.createElementNS(ns,'filter');
    filter.setAttribute('id','fundanics-woodgrain-v1');
    filter.setAttribute('x','-5%');filter.setAttribute('y','-8%');
    filter.setAttribute('width','110%');filter.setAttribute('height','116%');
    var noise=document.createElementNS(ns,'feTurbulence');
    noise.setAttribute('type','fractalNoise');noise.setAttribute('baseFrequency','.018 .15');
    noise.setAttribute('numOctaves','2');noise.setAttribute('seed','17');noise.setAttribute('result','grain');
    var mono=document.createElementNS(ns,'feColorMatrix');
    mono.setAttribute('in','grain');mono.setAttribute('type','saturate');mono.setAttribute('values','0');mono.setAttribute('result','mono');
    var alpha=document.createElementNS(ns,'feComponentTransfer');
    alpha.setAttribute('in','mono');alpha.setAttribute('result','softgrain');
    var fn=document.createElementNS(ns,'feFuncA');
    fn.setAttribute('type','table');fn.setAttribute('tableValues','0 .16');alpha.appendChild(fn);
    var blend=document.createElementNS(ns,'feBlend');
    blend.setAttribute('in','SourceGraphic');blend.setAttribute('in2','softgrain');blend.setAttribute('mode','multiply');
    filter.append(noise,mono,alpha,blend);defs.appendChild(filter);
    Array.prototype.forEach.call(svg.querySelectorAll('g'),function(group){
      var fill=group.getAttribute('fill')||'';
      var stroke=group.getAttribute('stroke')||'';
      if(fill.indexOf('shelf-walnut')>=0||stroke.indexOf('shelf-side')>=0){
        group.setAttribute('filter','url(#fundanics-woodgrain-v1)');
      }
    });
    var grain=document.createElementNS(ns,'g');
    grain.setAttribute('fill','none');grain.setAttribute('stroke-linecap','round');
    var grainPaths=[
      'M62 148 Q205 118 340 119 T698 148','M75 156 Q245 130 385 130 T685 156',
      'M43 294 Q190 263 330 264 T718 294','M55 303 Q230 276 376 276 T706 303',
      'M41 440 Q185 410 330 410 T721 440','M55 449 Q230 423 385 423 T705 449',
      'M55 586 Q215 556 360 558 T705 586','M82 595 Q235 570 380 570 T680 595',
      'M145 680 Q380 667 615 680'
    ];
    grainPaths.forEach(function(d,i){
      var p=document.createElementNS(ns,'path');p.setAttribute('d',d);
      p.setAttribute('stroke',i%2?'#3c2419':'#f0c49b');
      p.setAttribute('stroke-width',i%2?'1.1':'1.35');
      p.setAttribute('opacity',i%2?'.19':'.24');grain.appendChild(p);
    });
    svg.appendChild(grain);
    var dowels=document.createElementNS(ns,'g');
    [[235,150],[380,121],[525,150],[235,296],[380,267],[525,296],
     [235,442],[380,413],[525,442],[235,587],[380,559],[525,587]].forEach(function(pt){
      var outer=document.createElementNS(ns,'ellipse');
      outer.setAttribute('cx',pt[0]);outer.setAttribute('cy',pt[1]);
      outer.setAttribute('rx','3.2');outer.setAttribute('ry','2.3');
      outer.setAttribute('fill','#4a2d20');outer.setAttribute('stroke','#d5a078');
      outer.setAttribute('stroke-width','.8');outer.setAttribute('opacity','.7');
      var glint=document.createElementNS(ns,'circle');
      glint.setAttribute('cx',pt[0]-.8);glint.setAttribute('cy',pt[1]-.8);
      glint.setAttribute('r','.65');glint.setAttribute('fill','#f0c6a0');glint.setAttribute('opacity','.7');
      dowels.append(outer,glint);
    });
    svg.appendChild(dowels);
    svg.setAttribute('data-wood-finish','v1');
  })();

  var pages=[
    {
      section:'RESEARCH RECORD · FND-2026-002',
      title:'FADH',
      body:'<div class="paper-title-lockup"><p class="paper-overline">FUNDANICS RESEARCH RECORD</p><h2>FADH</h2><h3>FUNDANICS Atomic Decoupling Hypothesis</h3><p class="paper-deck">Theoretical foundations, Floquet-engineered coupling modulation, and an experimental verification roadmap.</p><span class="paper-status">HYPOTHESIS · VERSION 1.0</span></div><div class="paper-rule"></div><div class="paper-metadata"><span><b>AUTHOR</b>Kratik Sharma<br>(Ontological Cipher)</span><span><b>IDENTIFIER</b>FND-2026-002</span><span><b>DATE</b>29 November 2026</span><span><b>DOMAINS</b>Physics · Materials Science</span></div><p class="paper-small-note">The Floquet baseline is established physics. The proposed extension is unverified and has not been experimentally demonstrated by FUNDANICS.</p>'
    },
    {
      section:'01 · ABSTRACT',
      title:'A question about controlled dynamics.',
      body:'<p>FADH asks whether a precisely controlled external time-periodic stimulus can temporarily modify the effective interaction between selected components of an atomic system, enabling controlled and reversible changes in quantum dynamics.</p><p>For a periodically driven one-dimensional tight-binding model, the effective tunnelling amplitude is:</p><div class="paper-equation">J<sub>eff</sub> = J · J<sub>0</sub>(K / ħω)</div><p>At zeros of the zeroth-order Bessel function, the effective tunnelling can vanish, producing dynamical localization. This baseline is established physics.</p><p>The proposed FADH extension asks whether analogous protocols might selectively suppress targeted channels in multi-channel systems and then recover the original dynamics after a slow ramp-down.</p><div class="paper-note"><b>Scope clarification.</b> The phrase “anesthesia for atoms” is an informal metaphor for a temporary alteration of dynamical response under external modulation. It does not describe a biological process.</div>'
    },
    {
      section:'02 · ORIGINAL QUESTION',
      title:'What is being asked?',
      body:'<div class="paper-quote">Can a precisely controlled external time-periodic stimulus temporarily modify effective interactions between selected components of an atomic system, enabling controlled and reversible changes in quantum dynamics?</div><p>The question is about the effective dynamics of a driven system—not about switching off fundamental forces.</p><p>The research separates three levels:</p><ol><li><b>Established baseline:</b> periodic driving can renormalize tunnelling in an idealized lattice model.</li><li><b>Open hypothesis:</b> related methods may selectively affect broader interaction channels in multi-channel systems.</li><li><b>Experimental status:</b> the proposed extension has not been tested by an original FUNDANICS experiment.</li></ol><p>The distinction between these levels is essential to interpreting every claim that follows.</p>'
    },
    {
      section:'03 · SCIENTIFIC FOUNDATION',
      title:'What is already established?',
      body:'<p>Time-periodic driving and Floquet theory provide the established framework for describing systems with periodic Hamiltonians.</p><p>Prior work has demonstrated or developed:</p><ul><li>Dynamic localization of particles in driven lattices.</li><li>Coherent destruction of tunnelling in driven double-well systems.</li><li>Bessel-function renormalization of tunnelling in shaken optical lattices.</li><li>Effective Hamiltonians and micromotion in periodically driven quantum systems.</li><li>Long-lived prethermal regimes in which high-frequency heating can be strongly suppressed.</li></ul><p>The FADH manuscript uses this scientific foundation. It does not claim these established results as original experimental discoveries by FUNDANICS.</p><p class="paper-source-line">Background references: Floquet (1883), Shirley (1965), Sambe (1973), Dunlap &amp; Kenkre (1986), and subsequent driven-lattice studies.</p>'
    },
    {
      section:'04 · PROPOSED MECHANISM',
      title:'From periodic drive to effective coupling.',
      body:'<p>The manuscript begins with a driven lattice Hamiltonian. It transforms the system into a rotating frame, expands the time-dependent phase using the Jacobi–Anger identity, and time-averages in the high-frequency regime.</p><p>For the idealized one-dimensional model, nearest-neighbour hopping is renormalized by a Bessel function of the drive strength.</p><div class="paper-equation">ħω ≫ J</div><p><b>FADH extension — hypothesis:</b> analogous protocols might selectively suppress targeted channels in multi-channel systems, for example spin exchange versus direct tunnelling, or in dual-species lattices.</p><p>A slow ramp-down is proposed as a way to test whether the original dynamics can be recovered.</p><div class="paper-note">The extension is a research hypothesis. The manuscript identifies the microscopic modelling and controlled experiments still required to evaluate it.</div>'
    },
    {
      section:'05 · MATHEMATICAL FORMULATION',
      title:'The baseline model.',
      body:'<div class="paper-equation paper-equation-large">H(t) = −J Σ<sub>j</sub> (c†<sub>j+1</sub>c<sub>j</sub> + c†<sub>j</sub>c<sub>j+1</sub>) + K cos(ωt) Σ<sub>j</sub> j n̂<sub>j</sub></div><div class="paper-equation">J<sub>eff</sub> = J · J<sub>0</sub>(K / ħω)</div><p>Zeros of the zeroth-order Bessel function:</p><div class="paper-values"><span>x<sub>1</sub> ≈ 2.4048</span><span>x<sub>2</sub> ≈ 5.5201</span><span>x<sub>3</sub> ≈ 8.6537</span></div><p>At a zero of J<sub>0</sub>, the idealized effective tunnelling vanishes in the high-frequency, stroboscopic baseline model.</p><div class="paper-equation">Proposed recovery benchmark: V<sub>rec</sub> / V<sub>init</sub> &gt; 0.85</div><p class="paper-small-note">The 0.85 recovery threshold is an operational benchmark proposed by the manuscript. It is not a physical constant.</p>'
    },
    {
      section:'06 · ASSUMPTIONS',
      title:'Where the baseline applies.',
      body:'<p>The derivation is stated for a deliberately restricted model:</p><ol><li>Non-interacting particles.</li><li>A uniform, single-band, one-dimensional lattice.</li><li>The high-frequency regime, ħω ≫ J.</li><li>An isolated system with an exactly periodic, sinusoidal drive.</li><li>Heating and micromotion neglected in the baseline derivation.</li></ol><p>Within this idealized setting, the effective-coupling result is the established Floquet baseline described in the manuscript.</p><p>Extending the result to more complex interacting or multi-channel systems requires additional modelling. The idealized derivation alone does not establish the broader FADH hypothesis.</p>'
    },
    {
      section:'07 · PHYSICAL CONSTRAINTS',
      title:'The operating window is limited.',
      body:'<p>The manuscript identifies several constraints that any proposed experiment must address:</p><ul><li><b>Inter-band resonances:</b> these restrict the usable frequency window.</li><li><b>Many-body heating:</b> interacting driven systems absorb energy; a prethermal window is finite.</li><li><b>Micromotion:</b> observables may depend on the within-cycle motion, not only the effective Hamiltonian.</li><li><b>Energy scales:</b> lattice-tunnelling control does not imply control over ordinary chemical binding or nuclear forces.</li></ul><p>These limits are not minor implementation details. They define what the model can and cannot support.</p>'
    },
    {
      section:'08 · LIMITATIONS',
      title:'Claims the work does not make.',
      body:'<p>The manuscript explicitly excludes the following as claims:</p><ul><li>Turning off nuclear forces or fundamental electromagnetic forces.</li><li>Eliminating fundamental nuclear interactions.</li><li>Acoustically separating atoms.</li><li>Breaking ordinary chemical bonds without energy.</li><li>Having discovered a new physical law.</li></ul><p>The established result concerns effective tunnelling in a driven lattice model. The proposed extension toward selective, reversible modification of broader atomic interactions remains an unverified hypothesis.</p><div class="paper-note"><b>Research discipline:</b> a mathematical result in a restricted model is not evidence that every wider physical interpretation is true.</div>'
    },
    {
      section:'09 · TESTABLE PREDICTIONS',
      title:'What could support or reject the hypothesis?',
      body:'<ol><li><b>Bessel-zero scaling — established benchmark.</b> Within the prethermal window, |J<sub>eff</sub>/J| should follow |J<sub>0</sub>(x)|, with x = K/ħω, and minima near 2.405 and 5.520.</li><li><b>Selective modulation — proposed Stage II.</b> In a two-channel system, one targeted coupling should be reduced by at least one order of magnitude while non-targeted internal states remain largely unexcited. The manuscript proposes P<sub>exc</sub> &lt; 0.05 as a bound.</li><li><b>Reversible recovery — proposed.</b> After a hold time much longer than ħ/J and an adiabatic ramp-down, baseline coherence and transport should return without irreversible thermalization.</li></ol><p><b>Rejection criteria:</b> suppression caused only by loss or heating; failure to recover baseline dynamics; or comparable uncontrolled excitation of other degrees of freedom.</p>'
    },
    {
      section:'10 · EXPERIMENTAL ROADMAP',
      title:'What an experiment would require.',
      body:'<p>The proposed route uses ultracold atoms in a sinusoidally shaken optical lattice. The manuscript describes an illustrative <sup>87</sup>Rb benchmark design, relevant observables, controls and alternative explanations.</p><p>An experimental programme would need to:</p><ol><li>Establish the baseline Bessel-zero response.</li><li>Measure heating and identify the available prethermal window.</li><li>Test selective modulation in a specified multi-channel microscopic model.</li><li>Ramp the drive down and quantify recovery of coherence and transport.</li><li>Rule out loss, heating and uncontrolled excitation as alternative explanations.</li></ol><div class="paper-note">FUNDANICS does not claim to possess a laboratory apparatus for this experiment. The roadmap is a proposal for suitably equipped experimental groups.</div>'
    },
    {
      section:'11 · EVIDENCE STATUS',
      title:'Established baseline. Unverified extension.',
      body:'<div class="evidence-grid"><div><span class="evidence-mark established">01–02</span><h3>Established</h3><p>The Floquet baseline and idealized tunnelling-suppression result are established physics, supported by prior theoretical and experimental work.</p></div><div><span class="evidence-mark hypothesis">03</span><h3>Unverified</h3><p>The proposed selective, reversible modification of broader atomic interaction channels has no original experimental evidence from FUNDANICS.</p></div><div><span class="evidence-mark pending">04</span><h3>Not performed</h3><p>No original experiment has been performed. Multi-channel microscopic models and controlled tests remain necessary.</p></div></div><p class="paper-small-note">Evidence classes follow the published FADH research record. A proposed prediction is not an experimental result.</p>'
    },
    {
      section:'12 · CURRENT CONCLUSION',
      title:'A bounded conclusion.',
      body:'<p>The Floquet tunnelling-suppression baseline is established. The proposed extension toward selective, reversible modification of broader atomic interactions is an unverified hypothesis.</p><p>Its evaluation requires:</p><ul><li>A specific multi-channel microscopic model.</li><li>Quantitative heating and prethermal bounds.</li><li>Controlled selective-modulation measurements.</li><li>Recovery tests and controls against alternative explanations.</li></ul><p>Until those steps are completed, the broader FADH extension should be treated as a research question—not as a demonstrated capability.</p><div class="paper-closing">FUNDANICS<br><span>Curiosity is the beginning. Evidence is the discipline.</span></div>'
    },
    {
      section:'13 · REFERENCES · 01–08',
      title:'Foundations and early studies.',
      body:'<ol class="paper-references"><li><b>G. Floquet</b>, “Sur les équations différentielles linéaires à coefficients périodiques,” <i>Ann. Sci. École Norm. Sup.</i> 12, 47–88 (1883). <a href="https://doi.org/10.24033/asens.220" target="_blank" rel="noopener">DOI ↗</a></li><li><b>J. H. Shirley</b>, “Solution of the Schrödinger Equation with a Hamiltonian Periodic in Time,” <i>Phys. Rev.</i> 138, B979–B987 (1965). <a href="https://doi.org/10.1103/PhysRev.138.B979" target="_blank" rel="noopener">DOI ↗</a></li><li><b>H. Sambe</b>, “Steady States and Quasienergies of a Quantum-Mechanical System in an Oscillating Field,” <i>Phys. Rev. A</i> 7, 2203–2213 (1973). <a href="https://doi.org/10.1103/PhysRevA.7.2203" target="_blank" rel="noopener">DOI ↗</a></li><li><b>D. H. Dunlap and V. M. Kenkre</b>, “Dynamic localization of a charged particle moving under the influence of an electric field,” <i>Phys. Rev. B</i> 34, 3625–3633 (1986). <a href="https://doi.org/10.1103/PhysRevB.34.3625" target="_blank" rel="noopener">DOI ↗</a></li><li><b>F. Grossmann et al.</b>, “Coherent destruction of tunneling,” <i>Phys. Rev. Lett.</i> 67, 516–519 (1991). <a href="https://doi.org/10.1103/PhysRevLett.67.516" target="_blank" rel="noopener">DOI ↗</a></li><li><b>M. Grifoni and P. Hänggi</b>, “Driven quantum tunneling,” <i>Phys. Rep.</i> 304, 229–354 (1998). <a href="https://doi.org/10.1016/S0370-1573(98)00022-2" target="_blank" rel="noopener">DOI ↗</a></li><li><b>A. Eckardt, C. Weiss and M. Holthaus</b>, “Superfluid-Insulator Transition in a Periodically Driven Optical Lattice,” <i>Phys. Rev. Lett.</i> 95, 260404 (2005). <a href="https://doi.org/10.1103/PhysRevLett.95.260404" target="_blank" rel="noopener">DOI ↗</a></li><li><b>H. Lignier et al.</b>, “Dynamical Control of Matter-Wave Tunneling in Periodic Potentials,” <i>Phys. Rev. Lett.</i> 99, 220403 (2007). <a href="https://doi.org/10.1103/PhysRevLett.99.220403" target="_blank" rel="noopener">DOI ↗</a></li></ol>'
    },
    {
      section:'13 · REFERENCES · 09–15',
      title:'Driven systems and modern reviews.',
      body:'<ol class="paper-references" start="9"><li><b>A. Zenesini et al.</b>, “Coherent Control of Dressed Matter Waves,” <i>Phys. Rev. Lett.</i> 102, 100403 (2009). <a href="https://doi.org/10.1103/PhysRevLett.102.100403" target="_blank" rel="noopener">DOI ↗</a></li><li><b>N. Goldman and J. Dalibard</b>, “Periodically Driven Quantum Systems: Effective Hamiltonians and Engineered Gauge Fields,” <i>Phys. Rev. X</i> 4, 031027 (2014). <a href="https://doi.org/10.1103/PhysRevX.4.031027" target="_blank" rel="noopener">DOI ↗</a></li><li><b>L. D’Alessio and M. Rigol</b>, “Long-time Behavior of Isolated Periodically Driven Interacting Lattice Systems,” <i>Phys. Rev. X</i> 4, 041048 (2014). <a href="https://doi.org/10.1103/PhysRevX.4.041048" target="_blank" rel="noopener">DOI ↗</a></li><li><b>M. Bukov, L. D’Alessio and A. Polkovnikov</b>, “Universal high-frequency behavior of periodically driven systems,” <i>Adv. Phys.</i> 64, 139–226 (2015). <a href="https://doi.org/10.1080/00018732.2015.1055918" target="_blank" rel="noopener">DOI ↗</a></li><li><b>A. Eckardt</b>, “Colloquium: Atomic quantum gases in periodically driven optical lattices,” <i>Rev. Mod. Phys.</i> 89, 011004 (2017). <a href="https://doi.org/10.1103/RevModPhys.89.011004" target="_blank" rel="noopener">DOI ↗</a></li><li><b>D. A. Abanin et al.</b>, “Effective Hamiltonians, prethermalization, and slow energy absorption in periodically driven many-body systems,” <i>Phys. Rev. B</i> 95, 014112 (2017). <a href="https://doi.org/10.1103/PhysRevB.95.014112" target="_blank" rel="noopener">DOI ↗</a></li><li><b>T. Oka and S. Kitamura</b>, “Floquet Engineering of Quantum Materials,” <i>Annu. Rev. Condens. Matter Phys.</i> 10, 387–408 (2019). <a href="https://doi.org/10.1146/annurev-conmatphys-031218-013423" target="_blank" rel="noopener">DOI ↗</a></li></ol>'
    },
    {
      section:'14 · PUBLICATION RECORD',
      title:'Read the original manuscript.',
      body:'<p><b>The FUNDANICS Atomic Decoupling Hypothesis (FADH): Theoretical Foundations, Floquet-Engineered Coupling Modulation, and an Experimental Verification Roadmap.</b></p><div class="paper-pubcard"><span>FUNDANICS · VERSION 1.0</span><b>Sharma, K. (2026)</b><span>Published 29 November 2026 · Zenodo</span><a href="https://doi.org/10.5281/zenodo.24654528" target="_blank" rel="noopener">10.5281/zenodo.24654528 ↗</a><a class="paper-pdf-link" href="./hypothesis/fadh/paper/FUNDANICS_FADH.pdf" target="_blank" rel="noopener">READ FULL RESEARCH PAPER · PDF ↗</a></div><p class="paper-small-note">This interactive volume is a navigable summary of the published FUNDANICS research record. Consult the original manuscript for the complete derivations, experimental roadmap and full discussion.</p>'
    }
  ];

  var overlay=document.getElementById('book-reader-overlay');
  var left=document.getElementById('book-left');
  var right=document.getElementById('book-right');
  var leftContent=document.getElementById('book-left-content');
  var rightContent=document.getElementById('book-right-content');
  var turn=document.getElementById('book-turn');
  var turnFront=document.getElementById('book-turn-front');
  var turnBack=document.getElementById('book-turn-back');
  var status=document.getElementById('book-page-status');
  var prev=document.getElementById('book-previous');
  var next=document.getElementById('book-next');
  var close=document.getElementById('book-close');
  var selectBook=document.getElementById('book-select');
  var stage=document.getElementById('book-stage');
  var spread=document.getElementById('book-spread');
  var backdrop=document.getElementById('book-reader-backdrop');
  var currentPage=0;
  var busy=false;
  var finishTimer=null;
  var closeTimer=null;
  var pointerStart=null;

  function mobileMode(){return window.matchMedia&&window.matchMedia('(max-width:760px)').matches;}
  function stepSize(){return mobileMode()?1:2;}
  function pad(n){return String(n).padStart(2,'0');}
  function pageMarkup(item,index){
    return '<div class="paper-inner">'+
      '<div class="paper-running"><span>FUNDANICS / FADH</span><span>'+item.section+'</span></div>'+
      '<div class="paper-body">'+
        '<p class="paper-page-label">'+pad(index+1)+' / '+pad(pages.length)+'</p>'+
        '<h2>'+item.title+'</h2>'+
        item.body+
      '</div>'+
      '<div class="paper-footer"><span>FUNDANICS · RESEARCH ARCHIVE</span><span>'+pad(index+1)+'</span></div>'+
    '</div>';
  }

  function fitPaper(body){
    if(!body)return;
    body.style.fontSize='';
    body.style.lineHeight='';
    var size=mobileMode()?13.1:14.1;
    var min=mobileMode()?10.2:10.3;
    body.style.lineHeight=mobileMode()?'1.48':'1.48';
    body.style.fontSize=size+'px';
    var guard=0;
    while(body.scrollHeight>body.clientHeight+2&&size>min&&guard<24){
      size-=.25;
      body.style.fontSize=size+'px';
      guard++;
    }
    if(body.scrollHeight>body.clientHeight+2){
      body.style.letterSpacing='-.025em';
      body.style.lineHeight='1.34';
      size-=.6;
      body.style.fontSize=Math.max(min-.5,size)+'px';
    }
  }
  function fitVisiblePages(){
    root.querySelectorAll('.paper-body').forEach(fitPaper);
  }
  function normalizePage(){
    var step=stepSize();
    currentPage=Math.floor(currentPage/step)*step;
    if(currentPage+step>pages.length)currentPage=Math.max(0,pages.length-step);
  }
  function render(){
    normalizePage();
    var step=stepSize();
    var leftIndex=currentPage;
    var rightIndex=step===1?currentPage:currentPage+1;
    if(step===1){
      left.hidden=true;
      right.classList.add('single-page');
    }else{
      left.hidden=false;
      right.classList.remove('single-page');
      leftContent.innerHTML=pageMarkup(pages[leftIndex],leftIndex);
    }
    rightContent.innerHTML=pageMarkup(pages[rightIndex],rightIndex);
    var from=currentPage+1;
    var to=Math.min(currentPage+step,pages.length);
    status.textContent=step===1?'PAGE '+pad(from)+' / '+pad(pages.length):'PAGES '+pad(from)+'–'+pad(to)+' / '+pad(pages.length);
    prev.disabled=currentPage===0;
    next.disabled=currentPage+step>=pages.length;
    turn.hidden=true;
    turn.className='book-turn';
    window.requestAnimationFrame(fitVisiblePages);
  }
  function setZoom(zoomed){
    overlay.classList.toggle('is-zoomed',!!zoomed);
    overlay.dataset.zoom=zoomed?'large':'normal';
  }
  function openReader(){
    if(overlay.dataset.readerState!=='hidden')return;
    if(closeTimer)window.clearTimeout(closeTimer);
    render();
    overlay.dataset.readerState='opening';
    overlay.setAttribute('aria-hidden','false');
    document.body.classList.add('book-reader-active');
    setZoom(false);
    window.requestAnimationFrame(function(){
      window.requestAnimationFrame(function(){
        overlay.dataset.readerState='open';
        window.setTimeout(function(){close.focus({preventScroll:true});},480);
      });
    });
  }
  function closeReader(){
    if(overlay.dataset.readerState==='hidden'||overlay.dataset.readerState==='closing')return;
    if(finishTimer)window.clearTimeout(finishTimer);
    busy=false;
    turn.hidden=true;
    setZoom(false);
    overlay.dataset.readerState='closing';
    closeTimer=window.setTimeout(function(){
      overlay.dataset.readerState='hidden';
      overlay.setAttribute('aria-hidden','true');
      document.body.classList.remove('book-reader-active');
      selectBook.focus({preventScroll:true});
    },900);
  }
  function changePage(direction){
    if(busy||overlay.dataset.readerState!=='open')return;
    var step=stepSize();
    var target=currentPage+(direction==='next'?step:-step);
    if(target<0||target+step>pages.length)return;
    busy=true;
    var forward=direction==='next';
    var frontIndex,backIndex;
    if(forward){
      frontIndex=step===1?currentPage:currentPage+1;
      backIndex=target;
    }else{
      frontIndex=currentPage;
      backIndex=target+(step===2?1:0);
    }
    turnFront.innerHTML=pageMarkup(pages[frontIndex],frontIndex);
    turnBack.innerHTML=pageMarkup(pages[backIndex],backIndex);
    turn.hidden=false;
    turn.className='book-turn '+(forward?'is-forward':'is-back');
    window.requestAnimationFrame(fitVisiblePages);
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      currentPage=target;busy=false;render();return;
    }
    void turn.offsetWidth;
    window.requestAnimationFrame(function(){turn.classList.add('is-flipping');});
    var finished=false;
    function finish(){
      if(finished)return;
      finished=true;
      if(finishTimer)window.clearTimeout(finishTimer);
      currentPage=target;
      busy=false;
      turn.removeEventListener('transitionend',onEnd);
      render();
    }
    function onEnd(event){
      if(event.target===turn&&event.propertyName==='transform')finish();
    }
    turn.addEventListener('transitionend',onEnd);
    finishTimer=window.setTimeout(finish,1050);
  }

  selectBook.addEventListener('click',openReader);
  close.addEventListener('click',closeReader);
  backdrop.addEventListener('click',closeReader);
  prev.addEventListener('click',function(){changePage('previous');});
  next.addEventListener('click',function(){changePage('next');});

  spread.addEventListener('click',function(event){
    if(event.target.closest('a,button'))return;
    var rect=spread.getBoundingClientRect();
    var x=(event.clientX-rect.left)/rect.width;
    if(x<.14)changePage('previous');
    else if(x>.86)changePage('next');
    else setZoom(!overlay.classList.contains('is-zoomed'));
  });
  spread.addEventListener('pointerdown',function(event){
    if(!event.isPrimary||busy)return;
    pointerStart={x:event.clientX,y:event.clientY};
  });
  spread.addEventListener('pointerup',function(event){
    if(!pointerStart)return;
    var dx=event.clientX-pointerStart.x;
    var dy=event.clientY-pointerStart.y;
    pointerStart=null;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.15)changePage(dx<0?'next':'previous');
  });
  spread.addEventListener('pointercancel',function(){pointerStart=null;});

  stage.addEventListener('wheel',function(event){
    if(overlay.dataset.readerState!=='open')return;
    event.preventDefault();
    if(event.deltaY>14)setZoom(false);
    else if(event.deltaY< -14)setZoom(true);
  },{passive:false});

  overlay.addEventListener('keydown',function(event){
    if(event.key==='Escape'){event.preventDefault();closeReader();}
    else if(event.key==='ArrowRight'){event.preventDefault();changePage('next');}
    else if(event.key==='ArrowLeft'){event.preventDefault();changePage('previous');}
  });
  window.addEventListener('resize',function(){
    if(overlay.dataset.readerState==='open'){
      if(finishTimer)window.clearTimeout(finishTimer);
      busy=false;
      render();
      setZoom(overlay.classList.contains('is-zoomed'));
    }
  });

  function bookEscape(value){
    return String(value == null ? '' : value)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function bookDate(value){
    if(!value)return 'Date not set';
    var parts=String(value).split('-');
    if(parts.length!==3)return String(value);
    var date=new Date(Date.UTC(Number(parts[0]),Number(parts[1])-1,Number(parts[2])));
    return date.toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'});
  }
  function syncResearchBook(records){
    var record=(records||[]).find(function(item){return item.slug==='fadh';});
    var statusNode=document.getElementById('library-db-status');
    if(!record)throw new Error('FADH is not present in the public research catalogue');

    var authors=(record.authors||[]).map(function(item){
      return item.full_name||item.display_name;
    }).filter(Boolean);
    var author=authors.join(', ')||'Author not listed';
    var domains=(record.domains||[]).map(function(item){return item.name;}).filter(Boolean).join(' · ')||'Research domains not assigned';
    var version=record.version_label||'Unversioned';
    var dateText=bookDate(record.record_date);

    var volumeIndex=root.querySelector('.library-volume-index');
    if(volumeIndex){
      var volumeTitle=volumeIndex.querySelector('b');
      var volumeSubtitle=volumeIndex.querySelector('small');
      var volumeStatus=volumeIndex.querySelector('.library-index-status');
      if(volumeTitle)volumeTitle.textContent=record.title||'FADH';
      if(volumeSubtitle)volumeSubtitle.textContent=record.slug==='fadh'?'FUNDANICS Atomic Decoupling Hypothesis':(record.title||'FUNDANICS research record');
      if(volumeStatus)volumeStatus.textContent=record.record_code+' · '+record.scientific_status+' · VERSION '+version;
    }

    var shelfLabel=root.querySelector('.shelf-label');
    if(shelfLabel){
      var shelfTitle=shelfLabel.querySelector('b');
      var shelfDescription=shelfLabel.querySelector('span');
      var shelfDate=shelfLabel.querySelector('small');
      if(shelfTitle)shelfTitle.textContent=(record.title||'FADH')+' · '+record.record_code;
      if(shelfDescription)shelfDescription.textContent=domains+' · '+record.scientific_status+' · Version '+version;
      if(shelfDate)shelfDate.textContent=dateText.toUpperCase();
    }

    if(pages[0]){
      var firstPage=pages[0].body;
      firstPage=firstPage.replace('HYPOTHESIS · VERSION 1.0',
        bookEscape(record.scientific_status)+' · VERSION '+bookEscape(version));
      var metadataStart=firstPage.indexOf('<div class="paper-metadata">');
      var metadataEnd=metadataStart>=0?firstPage.indexOf('</div>',metadataStart):-1;
      if(metadataStart>=0&&metadataEnd>=0){
        var metadata='<div class="paper-metadata">'+
          '<span><b>AUTHOR</b>'+bookEscape(author)+'</span>'+
          '<span><b>IDENTIFIER</b>'+bookEscape(record.record_code)+'</span>'+
          '<span><b>DATE</b>'+bookEscape(dateText)+'</span>'+
          '<span><b>DOMAINS</b>'+bookEscape(domains)+'</span>'+
          '</div>';
        firstPage=firstPage.slice(0,metadataStart)+metadata+firstPage.slice(metadataEnd+6);
      }
      pages[0].body=firstPage;
    }

    var publication=(record.publications||[])[0];
    var primaryPaper=(record.papers||[]).find(function(item){return item.is_primary;})||(record.papers||[])[0];
    if(pages.length>1&&publication){
      var lastBody=pages[pages.length-1].body;
      var doi=publication.doi||'';
      var publicationUrl=publication.publication_url|| (doi?'https://doi.org/'+doi:'');
      var pdfPath=primaryPaper&&(primaryPaper.repository_path||primaryPaper.public_url);
      if(doi&&/^10\.[0-9]{4,9}\/.+/.test(doi)){
        lastBody=lastBody.replace('https://doi.org/10.5281/zenodo.24654528','https://doi.org/'+bookEscape(doi));
        lastBody=lastBody.replace('10.5281/zenodo.24654528',bookEscape(doi));
      }
      if(publicationUrl&&/^https:\/\//i.test(publicationUrl)){
        lastBody=lastBody.replace('href="https://doi.org/10.5281/zenodo.24654528"',
          'href="'+bookEscape(publicationUrl)+'"');
      }
      if(pdfPath&&typeof pdfPath==='string'&&pdfPath.charAt(0)!=='/'&&pdfPath.split('/').indexOf('..')===-1){
        lastBody=lastBody.replace('href="./hypothesis/fadh/paper/FUNDANICS_FADH.pdf"',
          'href="'+bookEscape(pdfPath.charAt(0)==='.'?pdfPath:'./'+pdfPath)+'"');
      }
      pages[pages.length-1].body=lastBody;
    }

    if(statusNode){
      statusNode.textContent='LIVE RESEARCH CATALOGUE · '+(records||[]).length+' PUBLIC RECORDS · CONNECTED';
      statusNode.setAttribute('data-db-state','live');
    }
    if(overlay&&overlay.dataset.readerState==='open')render();
  }

  if(window.FUNDANICS_DB&&typeof window.FUNDANICS_DB.loadCatalogue==='function'){
    window.FUNDANICS_DB.loadCatalogue().then(syncResearchBook).catch(function(){
      var statusNode=document.getElementById('library-db-status');
      if(statusNode){
        statusNode.textContent='PRE-RENDERED RESEARCH VOLUME · LIVE CATALOGUE TEMPORARILY UNAVAILABLE';
        statusNode.setAttribute('data-db-state','fallback');
      }
    });
  }else{
    var statusNode=document.getElementById('library-db-status');
    if(statusNode)statusNode.textContent='PRE-RENDERED RESEARCH VOLUME · DATABASE CLIENT UNAVAILABLE';
  }
  render();
})();
