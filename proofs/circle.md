# How many extrema can an electric potential have around a circle?

Mathematics · Electrostatics

## Question

Place n positive point charges in space away from a fixed circle. Restrict their Coulomb potential to the circle and assume it is nonconstant. A sharp result is available for a straight line. What is the largest possible number of isolated local maxima and minima together on the closed curve?

## Acceptance criteria

Give a bound in terms of n valid for arbitrary positive charges and show when it is attained. Include degenerate extrema and count the point where the angular parameter wraps around only once. Count extrema along the circle even if the full electric field is nonzero.

## Source

[Oliveira, theorem for straight lines · arXiv 2609.00336](https://arxiv.org/pdf/2609.00336#page=1)

## Finding

The sharp maximum is 2n, with n maxima and n minima. In fact the upper bound is 2N if N distinct nonconstant distance profiles remain after rescaling and combining proportional profiles. The count concerns extrema of the restricted potential on the circle. No condition on the normal component of the electric field is needed.

## Supporting work

Normalize the circle to |z|=1 in the horizontal plane. A charge at height d with horizontal coordinate ρ exp(iα) has squared distance 1+ρ²+d²−2ρ cos(θ−α). Drop constants from ρ=0. Otherwise choose p=s exp(iα) with 0<s<1 and s+1/s=(1+ρ²+d²)/ρ>2. Absorbing positive factors into weights and merging equal p gives the boundary function

V = Σ wₚ √Pₚ,    Pₚ(z)=(1−|p|²)/|1−p̄z|².

We first suppose V′ has simple zeros. The key is a disk extension whose angular derivative has two nodal ends per pole and no directed nodal path between two boundary points.

Put A(t)=Σ aₖ tᵏ, with a₀=1 and aₖ₊₁/aₖ=((k+1/2)/(k+1))². Coefficient comparison gives [t(1−t)A′]′=A/4. Induction gives aₖ≤1/(k+1), so A(t)≤−log(1−t)/t. Integrating the equation gives A′≥1/[4(1−t)] and t(1−t)A′→∫₀¹ A(s) ds/4>0 at 1. Thus A grows comparably to log(1/(1−t)).

For r=|z|, q=1−r² set h=√q A(r²), g=√q A(q). Using Δf(r²)=4(t f″(t)+f′(t)) at t=r² and the symmetry of the A equation under t↦1−t gives Δf+f/q²=0 for both away from singularities. For φₚ=(z−p)/(1−p̄z), we have qₚ=1−|φₚ|²=qPₚ=q|φₚ′|. The Laplacian chain rule shows that g composed with φₚ solves the same equation. Consequently

U = Σ wₚ g(φₚ)/h = M/A(r²),    M=Σ wₚ √Pₚ A(qₚ)

satisfies div(h²∇U)=0 off the poles. Denote radial and angular differentiation by subscripts r and θ. In polar coordinates the equation is ∂ᵣ(a ∂ᵣU)+b ∂θ²U=0, with a=rh² and b=h²/r.

Write F=∂θU. Since M is real analytic across the outer circle and restricts there to V, the zero set of ∂θM has one interior end at each simple boundary zero and no others near the boundary. Inside, F solves the same divergence equation by rotational invariance. It is analytic away from the poles and not identically zero. At any zero, including the center, its first nonzero homogeneous Taylor term is harmonic by the equation. In local polar coordinates it is a multiple of Rᵏ cos(kψ+β). Dividing by Rᵏ and applying the implicit function theorem yields 2k arms with alternating signs, regular away from the vertex.

At p, multiply F by 1−qₚ=|z−p|²/|1−p̄z|². Other terms vanish to second order. The p term becomes

wₚ √Pₚ D(qₚ) (∂θ log Pₚ) / A(r²),    D(t)=(1−t)(A(t)/2+tA′(t)).

Here D tends to a strictly positive finite limit, and D′=−A/4+(1−t)A′/2 grows at most logarithmically. Hence D(qₚ) extends with continuous first derivatives and zero gradient at p. The factor ∂θ log Pₚ has a simple angular zero at p because |p|>0. The implicit function theorem gives exactly two ends there.

These local descriptions and compactness give a finite graph, cutting off arcs at poles and counting the center as a vertex. Orient regular arcs by (ṙ,θ̇)=(∂θF,−∂ᵣF). This is a positive multiple of a fixed quarter turn of the Cartesian gradient. Incoming and outgoing arms therefore alternate at each interior vertex. Pair them one to one to get directed paths and possibly cycles.

Set H=a ∂ᵣU, B(r)=∫₁ʳ ds/a(s), K=U−BH. The integral converges at 1 since a is comparable there to (1−r)log²(1/(1−r)). Along regular arcs

Ḣ = −b(∂θF)²−a(∂ᵣF)² < 0,    K̇ = −BḢ < 0.

Indeed ∂ᵣH=−b ∂θF and ∂θH=a ∂ᵣF. Also ∂θU=0 there, B′=1/a and B<0. At the center H=O(r) and B=O(|log r|), so K is continuous. At the outer circle U→0 and B→0. Also H=rq[A(r²) ∂ᵣM−2rM A′(r²)] stays bounded. Thus K has zero boundary value. Strict decrease across every regular arc, with continuity at the paired vertices, precludes any path with both ends on that boundary. Each boundary end therefore uses a distinct pole end. This proves the bound 2N.

For degeneracies, perturb the strength and angle of a single nonconstant term along a line. At any original zero of V′ the two parameter derivatives of V′ cannot both vanish, since the individual kernel has just two simple stationary points. The original zero set is finite by analyticity and nonconstancy. Choose a direction avoiding the finitely many forbidden lines. Locally the perturbed zero set has the form t=f(θ) for perturbation parameter t by the analytic implicit function theorem. Each f is nonconstant analytic, so f′ is nonzero on a sufficiently small punctured neighborhood. By compactness all sufficiently small nonzero t give only simple zeros. Every original extremum has a sign change of V′ inside its own disjoint circular neighborhood, which survives the perturbation. This includes the angular seam exactly once.

For equality place unit charges at the n equally spaced points of a parallel unit circle at height ε>0. As ε→0 the value below each charge diverges, while the angular midpoint values stay bounded. The alternating high and low values force n distinct maxima and n distinct minima.

The related line bound is Oliveira, Theorem 1, arXiv 2609.00336. The disk argument above proves the circle result independently.
