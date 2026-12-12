import type { Question, Origin, Topic } from "../shared/model.js";

type TheoryProblem = Question & {
  key: string;
  topic: Topic;
  origin: Exclude<Origin, "Contributor question">;
  sourceUrl: string;
  requires?: readonly string[];
};

function citation(label: string, paper: string, page: number) {
  return {
    source: label + " · arXiv " + paper,
    sourceUrl: "https://arxiv.org/pdf/" + paper + "#page=" + page,
  };
}

export const catalogue: readonly TheoryProblem[] = [
  {
    key: "universal",
    area: "Physics",
    topic: "Knotted light",
    origin: "Research extension",
    priority: "High",
    title: "Can one light field contain every type of knot?",
    prompt:
      "A field line traces the direction of the electric field at a fixed instant. One known solution contains every positive torus knot. Could a single smooth vacuum solution of Maxwell’s equations contain a closed electric line of every tame knot type, including knots that cannot lie on a torus? Restrict attention to null fields of finite total energy. In units with c = 1, null means E · B = 0 and |E| = |B| everywhere.",
    criteria:
      "Construct one field and prove that each knot type occurs as a regular closed electric line at the same time, or find an obstruction applying to this entire class. Choosing a different solution for each knot would leave the question open.",
    ...citation("Stable electromagnetic structures, Proposition 1.7", "2302.01043", 5),
  },
  {
    key: "five",
    area: "Mathematics",
    topic: "Electrostatics",
    origin: "Research extension",
    priority: "High",
    title: "How many places can the electric field of five positive charges vanish?",
    prompt:
      "For five distinct points aᵢ in ordinary space and positive charges qᵢ, set V(x) = Σ qᵢ / |x − aᵢ|. Count points away from the charges where ∇V = 0 and the Hessian of V is invertible. A recent construction gives at least 24, exceeding Maxwell’s proposed ceiling of 16. What is the sharp maximum?",
    criteria:
      "Prove a uniform upper bound and exhibit a configuration reaching it. Certify both the count and nondegeneracy. A larger example without a matching bound is progress toward the maximum.",
    ...citation("Arathoon, Ball and Kvalheim, introduction", "2607.27197", 1),
  },
  {
    key: "handedness",
    area: "Physics",
    topic: "Cosmic magnetism",
    origin: "Source question",
    priority: "High",
    title: "Could the handedness of gravitational waves reveal the origin of the matter excess?",
    prompt:
      "Suppose one primordial field with a preferred sense of twist contributed both to the cosmic excess of matter over antimatter and to circularly polarized gravitational waves. For which magnetic spectra, if any, does the sign of the matter excess determine which polarization dominates?",
    criteria:
      "Fix a convention for handedness and follow it through both predictions. Prove a sign relation for a specified family of spectra or exhibit physically allowed histories with the same matter excess and opposite polarizations. State whether the sign varies with frequency.",
    ...citation("Review of cosmic magnetism, section 15.6", "2611.02007", 88),
  },
  {
    key: "endpoint",
    area: "Mathematics",
    topic: "Magnetic turbulence",
    origin: "Research extension",
    priority: "High",
    title: "Does a magnetized fluid conserve energy at the critical Hölder exponent of ⅓?",
    prompt:
      "In the ideal equations for an incompressible magnetized fluid on the three dimensional torus, energy conservation holds above the Hölder exponent ⅓. Examples below it can lose energy. At the boundary, take velocity u and magnetic field B continuous in time with values in the spatial Hölder class with exponent ⅓. Require B to have zero mean and nonzero magnetic helicity, the integral of A · B for curl A = B.",
    criteria:
      "Prove constancy of the integral of (|u|² + |B|²) / 2 for all such weak solutions, or construct one with a changing integral. An argument that requires spatial increments to be little o of distance to the power ⅓ would cover only a smaller class.",
    ...citation("Giardi and Székelyhidi, Theorem 1.1 and discussion", "2609.19506", 3),
  },
  {
    key: "fermions",
    area: "Physics",
    topic: "Quantum fields",
    origin: "Source question",
    priority: "High",
    title: "How many species of charged fermions are needed for conformal behavior?",
    prompt:
      "Consider quantum electrodynamics in two spatial dimensions and one time dimension. Take a noncompact U(1) gauge field and an even number N of massless Dirac species with two components each, preserving parity. At long distances, does the theory reach a conformally invariant state for every even N above a definite threshold?",
    criteria:
      "Determine the smallest such N or show why no single threshold describes the phases. Distinguish an actual fixed point from a long interval of slow evolution. Explain how the result accounts for possible spontaneous mass generation.",
    ...citation("Rychkov, section 12.3", "2509.02779", 24),
  },
  {
    key: "trefoils",
    area: "Mathematics",
    topic: "Knotted light",
    origin: "Research extension",
    priority: "Medium",
    title: "Can trefoil knots fill a whole family of electric field lines?",
    prompt:
      "On the sphere S³, the Seifert fibration of type (2,3) has trefoils as ordinary fibers and two exceptional circles. Can a nowhere vanishing Bateman field of Hopf type have exactly this pattern after compactifying space? Prescribing one trefoil leaves the rest of the field unconstrained.",
    criteria:
      "Find a real analytic vector field X tangent to the standard contact planes with the required orbit foliation. Both X and its quarter turn JX must have zero divergence for the round metric. Alternatively, prove that these simultaneous conditions forbid this foliation.",
    ...citation("Stable electromagnetic structures, Remark 4.3", "2302.01043", 13),
  },
  {
    key: "circle",
    area: "Mathematics",
    topic: "Electrostatics",
    origin: "Research extension",
    priority: "Medium",
    title: "How many extrema can an electric potential have around a circle?",
    prompt:
      "Place n positive point charges in space away from a fixed circle. Restrict their Coulomb potential to the circle and assume it is nonconstant. A sharp result is available for a straight line. What is the largest possible number of isolated local maxima and minima together on the closed curve?",
    criteria:
      "Give a bound in terms of n valid for arbitrary positive charges and show when it is attained. Include degenerate extrema and count the point where the angular parameter wraps around only once. Count extrema along the circle even if the full electric field is nonzero.",
    ...citation("Oliveira, theorem for straight lines", "2609.00336", 1),
  },
  {
    key: "crossover",
    area: "Physics",
    topic: "Cosmic magnetism",
    origin: "Source question",
    priority: "High",
    title: "What became of magnetic flux when electromagnetism emerged?",
    prompt:
      "Before the electroweak crossover, the early universe had a field associated with hypercharge. After the crossover a particular combination of fields became the ordinary electromagnetic field. How does the hot plasma transform the long wavelength correlations of the former into those of the latter?",
    criteria:
      "Derive a gauge invariant relation between the two flux correlation functions through the crossover, including its temperature and wavelength dependence. Quantify the range where thermal interactions change the result of a simple rotation of the fields.",
    ...citation("Review of cosmic magnetism, section 15.1", "2611.02007", 87),
  },
  {
    key: "ising",
    area: "Mathematics",
    topic: "Critical phenomena",
    origin: "Source question",
    priority: "High",
    title: "Do two relevant scalar operators uniquely identify the critical Ising theory?",
    prompt:
      "Consider a unitary conformal field theory in three dimensions with an internal spin reversal symmetry Z₂, a unique stress tensor and exactly two relevant scalar primaries other than the identity. One is even and one is odd under spin reversal. Relevant means that the scaling dimension is below three. Are these conditions enough to specify the Ising fixed point?",
    criteria:
      "Prove uniqueness of the local conformal data up to field redefinitions or provide an inequivalent consistent theory with the stated properties. Explain how the argument distinguishes internal spin reversal from spatial reflection.",
    ...citation("Rychkov, section 12.1", "2509.02779", 23),
  },
  {
    key: "figureEight",
    area: "Physics",
    topic: "Knotted light",
    origin: "Research extension",
    priority: "Medium",
    title: "Can an exact polynomial formula tie a figure eight knot in light?",
    prompt:
      "Use the standard Hopf pair α and β in Bateman’s representation E + iB = h(α, β) ∇α × ∇β. A general existence theorem allows complicated analytic functions h. Does a complex polynomial h suffice for an electric field line of knot type 4₁, the figure eight?",
    criteria:
      "Exhibit a polynomial with a regular closed electric orbit of the required knot type and prove closure and knot type. A rigorous obstruction at every degree would also resolve the problem. A knot in the zero set of the field is a different object.",
    ...citation("Bode, discussion after Theorem 1.6", "2409.20357", 5),
  },
  {
    key: "fluctuations",
    area: "Physics",
    topic: "Magnetic turbulence",
    origin: "Research extension",
    priority: "Medium",
    title: "Can a magnetic field with zero average twist remember its initial pattern?",
    prompt:
      "In freely decaying, homogeneous and isotropic magnetic turbulence with zero mean helicity, regions of opposite twist can still fluctuate. The Hosking integral I measures those fluctuations through the spatial correlation of the helicity density. Consider magnetically dominated ensembles with equal finite I greater than zero and equal initial magnetic energy density E and integral scale ξ, but different spectral shapes.",
    criteria:
      "Determine whether I / (E² ξ⁵) tends to the same value for these ensembles in the limit of large magnetic Reynolds number and late times. Specify the order of limits and the definition of ξ. Derive universality or give two admissible families with distinct asymptotic behavior.",
    ...citation("Zhou, Sharma and Brandenburg, section 5", "2206.07513", 14),
  },
  {
    key: "polynomialCount",
    area: "Mathematics",
    topic: "Electrostatics",
    origin: "Research extension",
    priority: "High",
    title: "Can the number of electric field zeros grow faster than any polynomial?",
    prompt:
      "For n distinct positive point charges in ℝ³, count only the nondegenerate critical points of the Coulomb potential V(x) = Σ qᵢ / |x − aᵢ| outside the charges. Existing estimates include an exponential factor. Are there constants C and k, independent of every charge and position, for which the count is at most C nᵏ?",
    criteria:
      "Prove one polynomial bound with explicit quantifiers, or construct a sequence of configurations whose counts exceed every fixed polynomial. Explain how the argument handles nearly coincident points and very unequal charges.",
    ...citation("Edelsbrunner, Fillmore and Oliveira, Result 1", "2501.05315", 2),
  },
  {
    key: "monopole",
    area: "Physics",
    topic: "Quantum fields",
    origin: "Research extension",
    priority: "Medium",
    title: "How tightly can symmetry and unitarity constrain a monopole in a quantum spin liquid?",
    prompt:
      "Assume a conformal description by quantum electrodynamics in three spacetime dimensions with four massless Dirac flavors. A monopole operator inserts one unit of magnetic flux. Numerical bounds have isolated a small region for its scaling dimension and that of a fermion bilinear using extra assumptions about the spectrum. Does isolation survive when the assumed gaps are removed?",
    criteria:
      "Specify the correlation functions and impose only unitarity, crossing, the stated global symmetries and required conserved currents. Establish a bounded isolated region for the pair of dimensions, or construct consistent crossing data connecting it to a wider region. Track any remaining assumptions explicitly.",
    ...citation("Albayrak and colleagues, conformal bounds", "2112.02106", 1),
  },
  {
    key: "tangency",
    area: "Mathematics",
    topic: "Knotted light",
    origin: "Source question",
    priority: "Medium",
    title: "Can a polynomial surface touch a sphere along any prescribed link?",
    prompt:
      "The unit sphere S³ in ℂ² can meet a complex curve along a collection of disjoint loops called a link. Holomorphic functions can realize every link type in the totally tangential sense. Can a polynomial G in two complex variables always do the same?",
    criteria:
      "For each link type, produce G whose zero set avoids the open unit ball, meets its boundary in exactly that link up to isotopy, and satisfies the regularity and critical manifold conditions of Definition 1.1. Alternatively, exhibit a link type excluded for every polynomial degree.",
    ...citation("Bode, Definition 1.1 and discussion of polynomial links", "2409.20357", 5),
  },
  {
    key: "primordialTwist",
    area: "Physics",
    topic: "Cosmic magnetism",
    origin: "Source question",
    priority: "Medium",
    title: "Which length scales acquired magnetic handedness in an early cosmic phase transition?",
    prompt:
      "Consider a cosmological model with a first order electroweak transition and a specified interaction that breaks the combined symmetry of charge conjugation and parity. As many bubbles of the new phase merge in three dimensions, how is magnetic helicity distributed over wavelengths? A single integral can hide cancellations between different scales.",
    criteria:
      "Derive the signed helicity spectrum for a stated model and initial ensemble, explain which interactions select its sign, and check its consistency with the magnetic energy spectrum. Show what changes when the symmetry breaking term is reversed or removed.",
    ...citation("Review of cosmic magnetism, section 15.2", "2611.02007", 88),
  },
  {
    key: "potts",
    area: "Mathematics",
    topic: "Critical phenomena",
    origin: "Source question",
    priority: "Medium",
    title: "Can a magnet with three equivalent states have a continuous transition in three dimensions?",
    prompt:
      "A candidate critical theory for the three state Potts universality class must respect S₃, the group permuting the states. Consider the proposed spectrum with one relevant singlet scalar and two relevant scalar multiplets in the standard two dimensional representation. Does a unitary three dimensional conformal theory with this spectrum exist?",
    criteria:
      "Construct consistent conformal data for that spectrum or exclude it using a controlled argument. State the assumptions on any additional representations. Distinguish a conclusion about this candidate spectrum from a statement about all possible magnets with three states.",
    ...citation("Rychkov, section 12.2", "2509.02779", 24),
  },
  {
    key: "polynomialOrbits",
    area: "Mathematics",
    topic: "Knotted light",
    origin: "Source question",
    priority: "High",
    title: "Can polynomial Bateman fields realize every link as closed electric lines?",
    prompt:
      "Extend the figure eight case to any finite collection of linked loops. Fix the standard Hopf pair and permit the polynomial multiplier h to vary with the link. Can every tame link occur among the regular periodic orbits of the resulting electric field?",
    criteria:
      "Give a general existence proof verifying the polynomial constraint and the orbit topology, or prove a topological obstruction for at least one link. If the figure eight case yields an obstruction, show explicitly whether it already decides the general statement.",
    requires: ["figureEight"],
    ...citation("Bode, discussion after Theorem 1.6", "2409.20357", 5),
  },
  {
    key: "seifert",
    area: "Physics",
    topic: "Knotted light",
    origin: "Source question",
    priority: "High",
    title: "Which patterns of closed electric lines can persist as a light field evolves?",
    prompt:
      "Use the trefoil case to examine the whole family of positive Seifert fibrations on compactified space S³. For coprime integers p and q greater than one, the ordinary fibers are torus knots of type (p,q). Which of these fibrations can occur as the entire electric line pattern of a nowhere vanishing null Bateman field of Hopf type?",
    criteria:
      "Prove a criterion on p and q, check the trefoil result against it, and account for exceptional fibers. Show why each allowed pattern persists under Maxwell evolution, including the role of the point at infinity.",
    requires: ["trefoils"],
    ...citation("Stable electromagnetic structures, Proposition 1.5 and Remark 1.6", "2302.01043", 4),
  },
  {
    key: "isocurvature",
    area: "Physics",
    topic: "Cosmic magnetism",
    origin: "Research extension",
    priority: "High",
    title: "Could partially twisted cosmic fields explain the matter excess without making it too uneven?",
    prompt:
      "Use the flux conversion result for the electroweak crossover. Consider statistically homogeneous primordial spectra in which one range of wavelengths carries most of the helicity and a different range carries most of the energy. Can those fields produce the observed mean abundance of baryons while keeping spatial fluctuations in the baryon to photon ratio within cosmological limits?",
    criteria:
      "Compute the mean and the fluctuation spectrum from the same initial ensemble. State the cosmological bounds and epoch used, account for diffusion, and exhibit an allowed family or prove exclusion within a precisely defined class. Check the limiting cases of maximal and vanishing helicity.",
    requires: ["crossover"],
    ...citation("Hamada, Mukaida and Uchida, analysis of baryon asymmetry", "2509.23858", 1),
  },
  {
    key: "crossing",
    area: "Mathematics",
    topic: "Quantum fields",
    origin: "Research extension",
    priority: "Medium",
    title: "Why do bounds on quantum field theories converge slowly for large scaling dimensions?",
    prompt:
      "Crossing symmetry requires different pairings of four identical scalar fields to give the same correlation function. In a unitary three dimensional conformal theory, fix the external scaling dimension Δ. Let BΛ(Δ) be the optimal upper bound on the dimension of the first nonidentity scalar using crossing derivatives through order Λ at the symmetric point. How does the error depend jointly on Λ and Δ?",
    criteria:
      "For a specified interval of Δ with finite bounds, compare BΛ with the optimum using all derivatives. Establish a rigorous rate with explicit dependence on Δ or prove a lower bound that rules out a proposed uniform rate. Separate derivative truncation from numerical rounding and spin truncation.",
    ...citation("Rychkov, section 12.4", "2509.02779", 25),
  },
];
