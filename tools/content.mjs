// FUNDANICS content model. Edit this file, then run: node tools/build.mjs
// Rule: never add equations, results, or citations that the research does not contain.

export const SITE = 'https://ontologicalcipher.github.io/fundanics/';
export const REPO = 'https://github.com/ontologicalcipher/fundanics';
export const ZENODO = 'https://zenodo.org/records/24654528';
export const DOI = 'https://doi.org/10.5281/zenodo.24654528';
export const BUILD_DATE = '2026-12-16';

export const STATUSES = [
  { key: 'VERIFIED', cls: 'verified', def: 'Supported by established evidence.' },
  { key: 'THEORETICALLY PLAUSIBLE', cls: 'plausible', def: 'Consistent with known physical principles but not experimentally established.' },
  { key: 'HYPOTHESIS', cls: 'hypothesis', def: 'A proposed explanation requiring investigation.' },
  { key: 'UNDER INVESTIGATION', cls: 'investigating', def: 'Currently being developed.' },
  { key: 'DISPROVEN / INCONSISTENT', cls: 'disproven', def: 'Contradicted by evidence or established principles.' },
];

export const CLASSES = [
  { key: 'Peer-reviewed research', def: 'Published after independent expert review. No FUNDANICS record is in this class.' },
  { key: 'Independent theoretical work', def: 'Developed with explicit derivations and assumptions, not peer-reviewed.' },
  { key: 'Preliminary hypothesis', def: 'An early proposal; questions and constraints are being defined.' },
  { key: 'Experimental observation', def: 'A recorded measurement with method and uncertainty. No FUNDANICS record is in this class yet.' },
];

export const DOMAINS = [
  { slug: 'physics', name: 'Physics', scope: 'Mechanics, electromagnetism, quantum theory, thermodynamics, relativity and the mathematical structure beneath them.', q: ['How do effective interactions change under external driving?', 'What are the exact conservation laws that bound a proposed mechanism?'] },
  { slug: 'mathematics', name: 'Mathematics', scope: 'Analysis, algebra, dynamical systems and numerical methods used to formulate and test models.', q: ['Is a proposed numerical relation dimensionally and statistically meaningful?', 'Under what conditions does an approximation hold?'] },
  { slug: 'aerospace-engineering', name: 'Aerospace Engineering', scope: 'Flight, propulsion, levitation and the momentum, energy and stability budgets of vehicles.', q: ['What momentum exchange does a proposed propulsion scheme require?', 'What is the minimum power for a given lift and speed?'] },
  { slug: 'mechanical-engineering', name: 'Mechanical Engineering', scope: 'Forces, friction, structures, thermal systems and the measurement apparatus used to test mechanisms.', q: ['How should thrust and friction be measured with controlled systematics?', 'How does contact time influence friction?'] },
  { slug: 'chemistry', name: 'Chemistry', scope: 'Molecular structure, bonding, reaction energetics and the chemistry of liquids and solutions.', q: ['What energy scales separate bond chemistry from lattice-engineering energy scales?', 'How do liquids retain structural history?'] },
  { slug: 'biology', name: 'Biology', scope: 'Living systems and the physical principles beneath them. No FUNDANICS investigation is currently assigned here.', q: ['Which physical models of information retention apply to living matter?'] },
  { slug: 'energy-systems', name: 'Energy Systems', scope: 'Generation, storage, conversion and the energy accounting of any proposed device.', q: ['Where does the energy of a proposed mechanism come from, and where does it go?'] },
  { slug: 'materials-science', name: 'Materials Science', scope: 'Structure and properties of solids and soft matter, including history-dependent and driven materials.', q: ['How do materials store the history of their deformation?', 'Which materials set the limits on field strength?'] },
  { slug: 'artificial-intelligence', name: 'Artificial Intelligence', scope: 'Computational tools for modelling, search and analysis. AI output is never treated as evidence.', q: ['Which model outputs can be independently verified numerically?'] },
  { slug: 'interdisciplinary-research', name: 'Interdisciplinary Research', scope: 'Concepts that cross disciplines or whose domain is not yet established.', q: ['In which discipline does a new concept first need to be defined and tested?'] },
];

export const REFS_FADH = [
  'G. Floquet, “Sur les équations différentielles linéaires à coefficients périodiques,” <i>Ann. Sci. École Norm. Sup.</i> 12, 47–88 (1883). DOI: 10.24033/asens.220.',
  'J. H. Shirley, “Solution of the Schrödinger Equation with a Hamiltonian Periodic in Time,” <i>Phys. Rev.</i> 138, B979–B987 (1965). DOI: 10.1103/PhysRev.138.B979.',
  'H. Sambe, “Steady States and Quasienergies of a Quantum-Mechanical System in an Oscillating Field,” <i>Phys. Rev. A</i> 7, 2203–2213 (1973). DOI: 10.1103/PhysRevA.7.2203.',
  'D. H. Dunlap and V. M. Kenkre, “Dynamic localization of a charged particle moving under the influence of an electric field,” <i>Phys. Rev. B</i> 34, 3625–3633 (1986). DOI: 10.1103/PhysRevB.34.3625.',
  'F. Grossmann, T. Dittrich, P. Jung, P. Hänggi, “Coherent destruction of tunneling,” <i>Phys. Rev. Lett.</i> 67, 516–519 (1991). DOI: 10.1103/PhysRevLett.67.516.',
  'M. Grifoni and P. Hänggi, “Driven quantum tunneling,” <i>Phys. Rep.</i> 304, 229–354 (1998). DOI: 10.1016/S0370-1573(98)00022-2.',
  'A. Eckardt, C. Weiss, M. Holthaus, “Superfluid-Insulator Transition in a Periodically Driven Optical Lattice,” <i>Phys. Rev. Lett.</i> 95, 260404 (2005). DOI: 10.1103/PhysRevLett.95.260404.',
  'H. Lignier et al., “Dynamical Control of Matter-Wave Tunneling in Periodic Potentials,” <i>Phys. Rev. Lett.</i> 99, 220403 (2007). DOI: 10.1103/PhysRevLett.99.220403.',
  'A. Zenesini, H. Lignier, D. Ciampini, O. Morsch, E. Arimondo, “Coherent Control of Dressed Matter Waves,” <i>Phys. Rev. Lett.</i> 102, 100403 (2009). DOI: 10.1103/PhysRevLett.102.100403.',
  'N. Goldman and J. Dalibard, “Periodically Driven Quantum Systems: Effective Hamiltonians and Engineered Gauge Fields,” <i>Phys. Rev. X</i> 4, 031027 (2014). DOI: 10.1103/PhysRevX.4.031027.',
  'L. D’Alessio and M. Rigol, “Long-time Behavior of Isolated Periodically Driven Interacting Lattice Systems,” <i>Phys. Rev. X</i> 4, 041048 (2014). DOI: 10.1103/PhysRevX.4.041048.',
  'M. Bukov, L. D’Alessio, A. Polkovnikov, “Universal high-frequency behavior of periodically driven systems,” <i>Adv. Phys.</i> 64, 139–226 (2015). DOI: 10.1080/00018732.2015.1055918.',
  'A. Eckardt, “Colloquium: Atomic quantum gases in periodically driven optical lattices,” <i>Rev. Mod. Phys.</i> 89, 011004 (2017). DOI: 10.1103/RevModPhys.89.011004.',
  'D. A. Abanin, W. De Roeck, W. W. Ho, F. Huveneers, “Effective Hamiltonians, prethermalization, and slow energy absorption in periodically driven many-body systems,” <i>Phys. Rev. B</i> 95, 014112 (2017). DOI: 10.1103/PhysRevB.95.014112.',
  'T. Oka and S. Kitamura, “Floquet Engineering of Quantum Materials,” <i>Annu. Rev. Condens. Matter Phys.</i> 10, 387–408 (2019). DOI: 10.1146/annurev-conmatphys-031218-013423.',
];

const AUTHOR = 'Kratik Sharma (Ontological Cipher)';
const CREATED = { v: '0.1', date: '2026-12-16', note: 'Research record created on the FUNDANICS platform. Content fields prepared for population; no results entered.' };

export const RECORDS = [
{
  id: 'FND-2026-001', slug: 'fame', title: 'FAME', short: 'A theoretical scientific concept in the FUNDANICS portfolio.',
  domains: ['Interdisciplinary Research'], status: 'HYPOTHESIS', cls: 'Preliminary hypothesis', author: AUTHOR, date: '2026-12-16', version: '0.1',
  keywords: ['fame', 'theoretical concept'],
  abstract: 'FAME is a theoretical scientific concept in the FUNDANICS portfolio. The concept, its name expansion, definitions, equations and scope have not yet been entered in this record. No claim about FAME is made on this page.',
  sections: {}, refs: [], history: [CREATED],
  needs: 'A one-sentence statement of the question FAME addresses, the quantities it involves (with units), and the observation that would count against it.',
},
{
  id: 'FND-2026-002', slug: 'fadh', title: 'FADH — FUNDANICS Atomic Decoupling Hypothesis', short: 'Can time-periodic driving temporarily and reversibly modify effective interactions in an atomic system? Baseline Floquet result established; the extension is unverified.',
  acronym: 'FADH', domains: ['Physics', 'Materials Science'], status: 'HYPOTHESIS', cls: 'Independent theoretical work', author: AUTHOR, date: '2026-11-29', version: '1.0',
  keywords: ['floquet', 'atomic anesthesia', 'bessel', 'dynamical localization', 'coherent destruction of tunnelling', 'tight-binding', 'optical lattice'],
  banner: 'The Floquet baseline (Tiers 1–2 of the manuscript) is established physics. The FADH extension to selective, reversible modification of broader atomic interactions (Tier 3) is an unverified hypothesis. No original experiment has been performed (Tier 4).',
  abstract: 'FADH asks whether a precisely controlled external time-periodic stimulus can temporarily modify the effective interaction between selected components of an atomic system, enabling controlled and reversible changes in quantum dynamics. The informal phrase “anesthesia for atoms” denotes a temporary, reversible alteration of dynamical response under external modulation, not any biological process. For a periodically driven one-dimensional tight-binding model, the effective tunnelling amplitude is J<sub>eff</sub> = J·J<sub>0</sub>(K/ħω), which vanishes at zeros of the zeroth-order Bessel function and produces dynamical localization. The manuscript explicitly does not claim that fundamental electromagnetic or nuclear forces can be switched off, or that ordinary chemical bonds can be broken without energy.',
  sections: {
    question: '<p>Can a precisely controlled external time-periodic stimulus temporarily modify effective interactions between selected components of an atomic system, enabling controlled and reversible changes in quantum dynamics?</p>',
    knowledge: '<p>Time-periodic driving, Floquet theory <span class="cite">[1–3]</span> and the dynamical suppression of tunnelling are established: dynamic localization of a particle in a lattice under an oscillating field <span class="cite">[4]</span>, coherent destruction of tunnelling in a double well <span class="cite">[5,6]</span>, and the renormalization J → J·J<sub>0</sub>(K/ħω) in shaken optical lattices, predicted <span class="cite">[7]</span> and measured with a ⁸⁷Rb condensate <span class="cite">[8,9]</span>. Effective Hamiltonians and micromotion are treated in <span class="cite">[10,12,13]</span>. Generic interacting driven systems absorb energy and heat toward infinite temperature <span class="cite">[11]</span>, but heating is exponentially suppressed at high frequency, giving a long-lived prethermal regime <span class="cite">[14]</span>.</p>',
    mechanism: '<p>Transform the driven lattice Hamiltonian into the rotating frame, expand the resulting time-dependent phase with the Jacobi–Anger identity, and time-average in the high-frequency limit (ħω ≫ J). Nearest-neighbour hopping is renormalized by a Bessel function of the drive strength. <b>FADH extension (hypothesis):</b> analogous protocols might selectively suppress targeted channels in multi-channel systems (for example spin exchange versus direct tunnelling, or dual-species lattices) and then recover the original dynamics after a slow ramp-down.</p>',
    math: '<pre class="eq">H(t) = −J Σⱼ ( c†ⱼ₊₁ cⱼ + c†ⱼ cⱼ₊₁ ) + K cos(ωt) Σⱼ j n̂ⱼ\n\nJ_eff = J · J₀(K / ħω)          (high-frequency, stroboscopic)\n\nJ₀(xₙ) = 0 :  x₁ ≈ 2.4048,  x₂ ≈ 5.5201,  x₃ ≈ 8.6537\n\nProposed recovery benchmark:  V_rec / V_init &gt; 0.85</pre><p>Within the idealized non-interacting, uniform, single-band 1D model the effective coupling follows rigorously (manuscript Tier 2). The 0.85 recovery value is an <i>operational benchmark proposed by the manuscript</i>, not a physical constant. Derivation steps are in manuscript §7–9. <a href="../../laboratory/#tool-floquet">Explore J<sub>eff</sub>/J in the Laboratory.</a></p>',
    assumptions: '<ul><li>Non-interacting particles in a uniform, single-band, one-dimensional lattice.</li><li>High-frequency regime ħω ≫ J.</li><li>Isolated system; drive exactly periodic and sinusoidal.</li><li>Heating and micromotion neglected in the baseline result.</li></ul>',
    constraints: '<ul><li>Inter-band resonances restrict the usable frequency window.</li><li>Interacting many-body systems heat; the prethermal window is finite <span class="cite">[11,14]</span>.</li><li>The baseline model does not prove that Coulomb attraction, ordinary chemical binding or nuclear forces can be switched off; their energy scales lie far outside lattice-tunnelling scales (manuscript §12.3).</li></ul>',
    limits: '<p>The manuscript excludes, as claims, nuclear decoupling, elimination of fundamental nuclear or electromagnetic forces, acoustic separation of atoms, energy-free bond breaking, and the discovery of a new physical law (Tier 5). Multi-channel microscopic models, heating bounds and recovery tests are still required.</p>',
    predictions: '<ol><li><b>Bessel-zero scaling (established benchmark).</b> In the prethermal window |J<sub>eff</sub>/J| follows |J<sub>0</sub>(x)| with x = K/ħω, collapsing onto one curve across frequencies, with minima at x₁ ≈ 2.405 and x₂ ≈ 5.520.</li><li><b>Selective modulation (proposed Stage II).</b> In a two-channel system, tuning x to a suppression point for one coupling should reduce that channel by at least one order of magnitude while leaving non-targeted internal states unexcited (proposed bound P<sub>exc</sub> &lt; 0.05).</li><li><b>Reversible recovery (proposed).</b> After a hold time ≫ ħ/J at x ≈ x₁ and an adiabatic ramp-down, baseline coherence and transport should return without irreversible thermalization.</li></ol><p><b>Rejection criteria:</b> (i) suppression does not scale with K/ħω or arises only from loss or heating; (ii) ramp-down fails to restore baseline dynamics inside the prethermal window; (iii) selective modulation induces comparable uncontrolled excitation of other degrees of freedom.</p>',
    experiments: '<p>Ultracold atoms in a sinusoidally shaken optical lattice (manuscript §16 describes an illustrative ⁸⁷Rb benchmark design, §17 observables, §19 alternative explanations and controls). No FUNDANICS laboratory apparatus exists; the roadmap is a proposal for experimental groups equipped to run it.</p>',
    evidence: '<p><b>Baseline:</b> experimentally established by other groups <span class="cite">[8,9]</span>. <b>FADH extension:</b> no original experimental evidence exists.</p>',
    conclusion: '<p>The Floquet tunnelling-suppression baseline is established. The proposed extension toward selective, reversible modification of broader atomic interactions is an unverified hypothesis requiring a specific multi-channel microscopic model and controlled experiments.</p>',
  },
  refs: REFS_FADH, refsNote: 'Numbering follows the manuscript reference list.',
  links: [['Manuscript PDF (this repository)', 'paper/FUNDANICS_FADH.pdf'], ['Zenodo record', ZENODO], ['DOI 10.5281/zenodo.24654528', DOI]],
  history: [{ v: '1.0', date: '2026-11-29', note: 'Manuscript released on Zenodo (DOI 10.5281/zenodo.24654528).' }, { v: 'site', date: '2026-12-16', note: 'Summary page moved to hypothesis/fadh/ and expanded to the FUNDANICS research-record structure. Manuscript unchanged.' }],
},
{
  id: 'FND-2026-003', slug: 'sdsf', title: 'SDSF', short: 'An exploratory numerical relationship, R ≈ 389.17 × Dstar.',
  domains: ['Interdisciplinary Research', 'Mathematics'], status: 'HYPOTHESIS', cls: 'Preliminary hypothesis', author: AUTHOR, date: '2026-12-16', version: '0.1',
  keywords: ['sdsf', 'dstar', '389.17', 'numerical relation'],
  abstract: 'SDSF is an exploratory relationship recorded as R ≈ 389.17 × Dstar. The definitions of R and Dstar, their units, the data from which the coefficient 389.17 was obtained, and its uncertainty have not yet been entered. The relationship is recorded as stated and is not a result.',
  sections: {
    math: '<pre class="eq">R ≈ 389.17 × Dstar          (as recorded; definitions pending)</pre><p>The relation is reproduced exactly as supplied. R, Dstar and the meaning of the coefficient are <b>not yet defined</b> in this record.</p>',
    constraints: '<ul><li>If R and Dstar have different dimensions, 389.17 carries units and its value depends on the unit system; if they are dimensionless, that must be stated.</li><li>A fitted coefficient needs an uncertainty and the data behind it. A coefficient found by searching many possible combinations of quantities requires a correction for that search.</li><li>The relation must hold on data not used to determine the coefficient.</li></ul>',
    predictions: '<p>Not yet developed. A testable prediction will state the quantity to be measured, the expected value with tolerance, and the outcome that rejects the relation.</p>',
  },
  refs: [], history: [CREATED],
  needs: 'Definitions and units of R and Dstar, the data or derivation that produced 389.17, its uncertainty, and an independent dataset for testing.',
},
{
  id: 'FND-2026-004', slug: 'time-as-friction', title: 'Time as Friction', short: 'An investigation into the relationship between time and friction.',
  domains: ['Physics', 'Mechanical Engineering'], status: 'HYPOTHESIS', cls: 'Preliminary hypothesis', author: AUTHOR, date: '2026-12-16', version: '0.1',
  keywords: ['time', 'friction', 'dissipation', 'arrow of time', 'ageing'],
  abstract: 'This investigation asks how time and friction are related. The precise proposal, definitions and mathematical formulation have not yet been entered in this record, and no result is claimed.',
  sections: {
    question: '<p>What is the relationship between time and friction? <i>Precise statement pending.</i></p>',
    knowledge: '<p>Established areas that any version of the question will touch (named here as search directions; formal citations will be added when they are used):</p><ul><li><b>Dissipation and the arrow of time.</b> Friction converts ordered motion into disordered microscopic motion, an irreversible process associated with entropy production.</li><li><b>Time-dependent friction.</b> Static friction between solids grows with contact time (ageing), described empirically by rate-and-state friction laws.</li><li><b>Viscous and internal friction.</b> Viscosity and viscoelastic relaxation have characteristic timescales.</li></ul>',
    constraints: '<ul><li>“Time” must be specified: coordinate time, proper time, contact duration, or thermodynamic time-direction.</li><li>“Friction” must be specified: static, kinetic, viscous or internal.</li><li>Any relation must be dimensionally consistent and must not contradict the second law of thermodynamics or relativity.</li></ul>',
    predictions: '<p>Not yet developed.</p>',
  },
  refs: [], history: [CREATED],
  needs: 'Definitions of the two quantities, the proposed relation as an equation with units, and a measurement that could contradict it.',
},
{
  id: 'FND-2026-005', slug: 'liquid-memory', title: 'Liquid Memory', short: 'An investigation into information retention in liquid systems.',
  domains: ['Physics', 'Chemistry', 'Materials Science'], status: 'HYPOTHESIS', cls: 'Preliminary hypothesis', author: AUTHOR, date: '2026-12-16', version: '0.1',
  keywords: ['liquid', 'memory', 'information retention', 'rheology', 'relaxation'],
  abstract: 'This investigation asks whether and how liquid systems retain information about their history. The proposed mechanism, the system studied, the observable that would carry the information and the mathematical model have not yet been entered. No result is claimed.',
  sections: {
    question: '<p>How can information be retained in liquid systems? <i>Precise system, observable and timescale pending.</i></p>',
    knowledge: '<p>Established, measurable history dependence exists in complex fluids and soft matter: viscoelastic stress relaxation with finite relaxation times, thixotropy (viscosity that depends on shear history), hysteresis, and memory effects in sheared suspensions and glasses. Liquid-crystalline and polymer systems also store structural history for measurable times.</p>',
    constraints: '<ul><li>Information retention is bounded by relaxation: in a simple liquid, molecular configurations decorrelate on short timescales, so retained information needs a mechanism that outlasts them.</li><li>This record is scoped to physically measurable retention. It does not assume or endorse claims that dissolved substances leave a lasting imprint in water beyond what molecular structure can carry; any such claim requires its own controlled, blinded evidence.</li></ul>',
    predictions: '<p>Not yet developed. A prediction will name the liquid, the written “input”, the readout, the retention time and the control that would show no memory.</p>',
  },
  refs: [], history: [CREATED],
  needs: 'The specific liquid system, what is written and how it is read, the expected retention time, and a null-control design.',
},
{
  id: 'FND-2026-006', slug: 'spherical-field-vehicle', title: 'Alternating Spherical Field Propulsion and Levitation Vehicle', short: 'Can alternating field configurations generate propulsion or levitation? Momentum bookkeeping and force-scale analysis for a two-sphere-plus-platform concept.',
  acronym: 'ASFPLV', domains: ['Aerospace Engineering', 'Physics'], status: 'UNDER INVESTIGATION', cls: 'Preliminary hypothesis', author: AUTHOR, date: '2026-12-16', version: '0.1',
  keywords: ['propulsion', 'levitation', 'momentum', 'electromagnetic', 'spherical field', 'vehicle', 'earnshaw'],
  banner: 'No propulsion or levitation mechanism is established here. This record defines the conservation constraints and force scales that any concrete model must satisfy before it can be tested.',
  abstract: 'This investigation asks whether alternating field configurations can produce propulsion or levitation. The reference concept has two independent flying field-generating spheres, A and B, and a separate platform not mechanically connected to them, with reference targets of 100 kg, 500 m sphere separation and 500 km/h. The first task is a mathematically consistent accounting: which momentum is exchanged with what, which forces are internal, and what the electromagnetic and environmental couplings can and cannot do.',
  sections: {
    question: '<p>Can alternating field configurations generate propulsion or levitation of a vehicle? Specifically: for two independent field-generating spheres A and B and a separate, unconnected platform, what momentum and energy exchanges are physically possible, and what field strengths do the reference targets (100 kg, 500 m separation, 500 km/h) demand?</p>',
    knowledge: '<ul><li><b>Momentum conservation including fields.</b> The electromagnetic field carries momentum (density ε₀ E×B). Total momentum of matter plus field is conserved for an isolated system.</li><li><b>Earnshaw’s theorem.</b> No static arrangement of charges, or of fixed magnets with static fields, can hold a body in stable levitation. Real levitation uses diamagnetism, superconductors, active feedback, spinning stabilization or alternating fields.</li><li><b>Induction levitation.</b> A time-varying field induces eddy currents in a nearby conductor, producing repulsion. It requires a conducting body to push against.</li><li><b>Hover power.</b> Lift by pushing air downward requires power; the ideal (momentum-theory) lower bound is P = T<sup>3/2</sup>/√(2ρA).</li></ul>',
    mechanism: '<p>Not yet proposed as a specific mechanism. The classification below is the framework every proposal must be placed in.</p><table class="data"><thead><tr><th>Category</th><th>Definition</th><th>Consequence</th></tr></thead><tbody><tr><td>Internal forces</td><td>Forces between parts of the same isolated system (A↔B).</td><td>Sum to zero net momentum change of that system.</td></tr><tr><td>External momentum exchange</td><td>Momentum transferred to something outside the system: air, ground, platform, Earth’s field, emitted radiation or mass.</td><td>The only route to net thrust or lift.</td></tr><tr><td>Electromagnetic interactions</td><td>Forces via fields, including momentum stored in the field itself.</td><td>Must be counted as field momentum, not ignored.</td></tr><tr><td>Environmental coupling</td><td>Eddy currents in conductors, interaction with Earth’s magnetic field, ionized or neutral air.</td><td>Needs a specific conductor, field or medium to be named and quantified.</td></tr><tr><td>Conservation of momentum</td><td>d(P<sub>matter</sub> + P<sub>field</sub>)/dt = external force.</td><td>A mechanism with no external exchange cannot accelerate its own centre of mass.</td></tr></tbody></table>',
    math: '<pre class="eq">Momentum balance:   F_ext = d(P_matter + P_field)/dt,   P_field = ∫ ε₀ (E × B) dV\nMaxwell-stress force: F = ∮ T · n dA − μ₀ε₀ d/dt ∫ S dV\n\nCoaxial dipole–dipole force (point dipoles, far field):\n   F = 3 μ₀ m₁ m₂ / (2π r⁴)\n\nIdeal hover power (actuator disk):  P = T^(3/2) / √(2 ρ A),   T = m g\n\nCruise drag power:                  P = ½ ρ C_d A v³</pre><p>These are standard results used as <b>bounds and scale checks</b>, not as a vehicle model. The dipole formula assumes point dipoles with r far larger than the sphere radius. Use the <a href="../../laboratory/#tool-vehicle">Laboratory momentum and force-scale tools</a> to evaluate them.</p><p>Worked scale check for the reference case (see tool): lifting 100 kg needs T ≈ 981 N. A force of 981 N <i>between</i> spheres 500 m apart, if made from two equal point dipoles, would require each to carry a magnetic moment of order 10¹⁰ A·m², several thousand times that of a one-metre-radius, strongly magnetized NdFeB sphere. And that force between A and B is internal to the pair, so it does not lift them.</p>',
    assumptions: '<ul><li>Point-dipole and far-field approximations for scale checks only.</li><li>Standard sea-level air (ρ = 1.225 kg/m³) for hover and drag bounds.</li><li>Reference targets are design reference values chosen by the author, not derived requirements.</li></ul>',
    constraints: '<ul><li>Net force on the vehicle requires momentum exchange with something external.</li><li>Static fields cannot stably levitate (Earnshaw); alternating or actively controlled fields are required.</li><li>A platform that is not mechanically connected can still interact through fields; that interaction must be modelled as a field exchange, with the platform’s own reaction accounted for.</li><li>Energy: any thrust against air costs at least the ideal power above; thrust by emitted radiation yields only P/c of force per unit power (about 3.3 nN per watt).</li></ul>',
    limits: '<ul><li>No specific alternating-field geometry has yet been specified, so no force on any body has been calculated.</li><li>Claims of net thrust without external momentum exchange contradict conservation of momentum; reported cases of such thrust have historically been traced to measurement systematics.</li><li>The 500 m separation and 500 km/h targets make field strengths and aerodynamic power the dominant difficulties.</li></ul>',
    predictions: '<p>Not yet developed. A valid prediction for this concept must state, for a defined geometry and drive: the force on each body, the momentum carried away by each external channel (air, platform, Earth’s field, radiation), and the power input, with the net momentum balance closing to zero.</p>',
    experiments: '<p>Bench experiments should be designed so that every possible external momentum channel is measured or excluded: thrust stand or torsion balance in vacuum, shielded power feeds, null runs (powered but disabled, reversed orientation, dummy load), thermal-drift and magnetic-interaction controls, and independent replication. Specific apparatus is not yet defined.</p>',
    evidence: '<p>No experimental evidence for propulsion or levitation by this concept exists.</p>',
    conclusion: '<p>Current state: model-definition stage. The conservation and scale analysis establishes what a viable proposal must contain; it does not establish that a viable proposal exists.</p>',
  },
  refs: [], history: [CREATED],
  needs: 'A specific geometry and drive waveform for spheres A and B, the intended external momentum channel, and the targeted measurable force.',
},
];

export const PUBLICATIONS = [
  { id: 'FND-PUB-001', type: 'Research paper', title: 'The FUNDANICS Atomic Decoupling Hypothesis (FADH): Theoretical Foundations, Floquet-Engineered Coupling Modulation, and an Experimental Verification Roadmap',
    authors: 'Kratik Sharma (Ontological Cipher), FUNDANICS Research Initiative', date: '2026-11-29', version: '1.0', doi: '10.5281/zenodo.24654528',
    abstract: 'A theoretical manuscript deriving the Floquet-renormalized tunnelling amplitude J_eff = J·J₀(K/ħω) for a periodically driven tight-binding lattice, separating established physics from the FADH hypothesis, and proposing a falsifiable multi-stage experimental roadmap.',
    status: 'HYPOTHESIS', cls: 'Independent theoretical work', domains: ['Physics', 'Materials Science'], record: 'fadh', keywords: ['floquet', 'bessel', 'manuscript', 'zenodo', 'fadh'] },
];

export const PUB_TYPES = ['Research paper', 'Technical report', 'Scientific note', 'Experimental record', 'Research review'];
