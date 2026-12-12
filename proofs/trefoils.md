# Can trefoil knots fill a whole family of electric field lines?

Mathematics · Knotted light

## Question

On the sphere S³, the Seifert fibration of type (2,3) has trefoils as ordinary fibers and two exceptional circles. Can a nowhere vanishing Bateman field of Hopf type have exactly this pattern after compactifying space? Prescribing one trefoil leaves the rest of the field unconstrained.

## Acceptance criteria

Find a real analytic vector field X tangent to the standard contact planes with the required orbit foliation. Both X and its quarter turn JX must have zero divergence for the round metric. Alternatively, prove that these simultaneous conditions forbid this foliation.

## Source

[Stable electromagnetic structures, Remark 4.3 · arXiv 2302.01043](https://arxiv.org/pdf/2302.01043#page=13)

## Finding

Yes. I obtain a field whose orbit foliation on the standard oriented S³ is smoothly equivalent to the positive (2,3) Seifert foliation. The proof uses an interval calculation to start a convergent analytic construction. The exact field is defined by the limit, since even a very small residual in the angle would be insufficient.

Construction and topology

Use w=2z₁z₂ and l=|z₁|²−|z₂|². The map onto |w|²+l²=1 is the quotient by the free action (z₁,z₂)↦(eⁱˢz₁,e⁻ⁱˢz₂). For a holomorphic H with H′ nonzero near the closed disk, set

X=i conjugate(H′(w)) (conjugate(z₂), −conjugate(z₁)).

The Hermitian pairing with the radius vanishes, so X and JX=iX lie in the standard contact planes. Their ambient divergence is zero by antiholomorphicity. Both are tangent to all nearby spheres, so the normal contribution to the divergence vanishes as well. Thus they have zero round divergence. They are real analytic and never vanish. This meets the Bateman criterion in Bode and Peralta Salas, arXiv 2302.01043, Theorem 1.1 and Remark 4.3.

We construct H via H((ζ+a)/(1+aζ))=U(ζ), a=.20149, U(−a)=0, U=ζ+G with real coefficients and Σ n|Gₙ|1.7^(n−1)<.081. Use the phase calculation in the evidence, then the two technical notes on this question, A for the finite certificate and B for the exact correction. They give the angle condition E=0 below.

The field commutes with the free action and induces
ẇ=−2il conjugate(H′),    l̇=2 Im(wH′).
This is twice the cross product of the gradient of x=Re H(w) with the radial vector on the base sphere. In particular x is constant on each orbit. In ζ coordinates the sphere height changes by a positive smooth factor under the disk automorphism. On the equator x=x(t)=Re U(t+i√(1−t²)), with x′(t)>.875 by note B. Off the equator H′≠0. Hence x has just two nondegenerate critical points, the extrema at w=±1. Indeed the boundary restriction is Morse there and the normal second derivative on the sphere is strictly signed by the positive real derivative at ±1. Each intermediate level is a single circle, being the double of one disk arc.

Write θⱼ=arg zⱼ. The conditions θ₁+θ₂=arg w and (1+l)dθ₁+(1−l)dθ₂=0 give the increment of θ₁ over a base circuit. The upper sheet l>0 traverses the arc downwards in Im H, the lower sheet upwards. For x≠0 the increment equals
Θ(x)=∫ d arg w / √(1−|w|²)
along the upward arc. The evidence gives Θ/π=sgn x−1/5. Thus every return on a regular level advances by 2/5 turn in the free action, including x=0 by continuity of the return in a smooth local trivialization.

For clarity, this determines the actual foliation. Interpolate a,G from 0 to their final values, adjusting the additive constant. The same two extrema remain Morse. Normalize critical values to ±1. These latitude functions are related by a smooth isotopy. Indeed solve dfₛ(Vₛ)=−∂ₛfₛ locally for the evolving function fₛ. At a critical point ∂ₛfₛ vanishes and the gradient components are local coordinates, so the solution follows by integrating its first derivatives along rays in these coordinates. Patch by a partition of unity and integrate. Lift this base isotopy using a circle invariant connection.

At the initial field H(w)=w use the orientation preserving orthogonal coordinates
u=(z₁+conjugate(z₂))/√2,    v=(conjugate(z₁)−z₂)/√2.
Then x=|u|²−|v|², the free action has weights (1,−1), and X=i(u,v). Carry the final field back by the lifted isotopy. The base flow goes in the positive direction of arg(uv) by continuity. Its speed relative to the standard rotation is smooth and positive even at the poles. In planar coordinates near a pole, tangency to circles implies the vector is a smooth multiple of (−y,x) by division by the coordinate functions. Nondegenerate linearization gives a nonzero multiple there.

Rescale by that speed to get unit base rotation. The field is now (0,iv)+g(iu,−iv) with g a smooth function on the base. Its average on each latitude is 2/5 modulo integers. Near the maximum the phases of u and of the original z₁ differ by a smooth circle valued function on a base disk, so the real average there is exactly 2/5 by Θ. Continuity fixes that value everywhere. A change of fiber angle by a smooth function χ removes the oscillation. For base rotation Rₛ take
χ(b)=∫₀^{2π} s(2/5−g(Rₛ b)) ds/(2π).
Its rotation derivative is 2/5−g. The resulting speeds are (2/5,3/5). Thus all ordinary fibers are trefoils and the two coordinate circles have exceptional orders 2 and 3.

## Supporting work

Phase equation and its linearization

Write c=1/5. On the boundary take r=t+iσ with −1<t<1 and σ=√(1−t²). Let s=1/r. For λ in [0,1] set

ζ=λr+(1−λ)s,   b=r+s−ζ,   d=1−ζb=(ζ−r)(ζ−s),   W=(1+ar)(1+as).

Use M for the arcsine average in λ, equivalently the average over 0≤α≤π with λ=(1+cos α)/2. The parameters r,s also serve for analytic continuation. The boundary level is x(t)=(U(r)+U(s))/2. Introduce the reflected variable η through U(η)=2x(t)−U(ζ). Write η=b−dL, D=1+ζL, so 1−ζη=dD. With U=ζ+G we have

B=(G(ζ)+G(b)−G(r)−G(s))/d,
L=B+(G(b−dL)−G(b))/d.

Both quotients are removable at d=0. Notes A and B give bounds for this fixed point, including complex continuations. Set

F=√((1−a²)(1+aη)/((1+aζ)D)),
A=√((1+aζ)(1+aη)/(DW)),
P=(√W−F)/(ζ+a)
  =(2a+a²(r+s)+(1−a²)L/D)/((1+aζ)(F+√W)),
E=MP−c.

The second formula for P follows by rationalization, so there is no pole. Roots of the algebraic factors are continued from positive values, using the principal branches. In particular, in all chord integrals M is integration against dλ/(π√(λ(1−λ))). We prove the angle formula

Θ(x(t))/π = sgn x(t) − MP   for x(t)≠0.

Indeed, the true level arc in ζ is a graph p(y)+iy between s and r because Re U′>0 and the boundary values are ordered. More explicitly the range on every horizontal disk segment with |y|≤σ contains x(t) by monotonicity of x(t). Implicit differentiation gives |p′|≤.081/.919<.09. Thus |p(y)−t|≤.09(σ−|y|). Throughout the strip from arc to chord, |ζ|,|b|≤1.09. The expansion of B in note A bounds its nth monomial contribution by n(n−1)1.1^(n−2)≤n 1.7^(n−1), so |B|≤.081. Since |d|≤2.21, the L iteration preserves |L|≤.1 and contracts by .081, with |η|<1.32. This defines analytic branches throughout the strip. On the arc, η=conjugate(ζ) by the real coefficients and injectivity of U on the larger disk.

Set w=(ζ+a)/(1+aζ). Then 1−|w|²=(1−a²)dD/((1+aζ)(1+aη)) along the arc. Hence Θ/π is the real part of
∫ F dζ / (iπ(ζ+a)√d)
along that arc upwards. Here √d is positive on the open chord and continued across the strip. At the real crossing it is positive, giving the stated branch. Indeed dζ/(iπ√d) on the upward chord is exactly the averaging measure for M. The part −P integrates to −MP by deformation to the chord. The endpoint singularities are integrable square roots. The remaining part with numerator √W gives sgn(t+a) on the chord, by the elementary integral of 1/(t+a+iσ cos α). On the true arc the result is sgn(p(0)+a). Indeed crossing the simple pole changes the normalized integral by 2 with sign given by whether the arc moved right or left, since d(−a)=W. This sign equals sgn x since U(−a)=0. Use continuity if t=−a and x≠0. This proves the angle formula.

To solve E=0 with a controlled inverse, define
K(x)=∫ arccosh(1/|w|) dy,
where H(w)=x+iy and the integral spans the vertical slice of H of the disk. For an interior x≠0, K′(x)=−Θ(x) because ∂ₓ log|w|=∂ᵧ arg w. Endpoint terms vanish. The function being integrated vanishes as a square root at both ends by transversality, so differentiation gives integrable singularities. The same reasoning at fixed x for a variation δU gives
δK/π = Re ∫ δU(ζ) dw/(iπ w √(1−|w|²)),
using δw=−δU/H′ and dy=H′ dw/i.

Choose δU=(ζ+a)(1+aζ)φ(ζ) with real coefficients. The pole cancels and the same deformation gives exactly Tφ=√(1−a²)√W M(Aφ(ζ)). It is real by reflection. Now ∂ₜ(K(x(t))/π+|x(t)|−cx(t))=E x′(t). Vary this identity, including the motion δx=(δU(r)+δU(s))/2. The terms E∂ₜδx cancel. Consequently

(DE)δU = [∂ₜ(Tφ)+E′(t) δx]/x′(t).

This formula extends by analyticity through x=0 and to the endpoints, since both sides after cancellation are analytic there. Note B uses this identity to remove the error quadratically. The numerical polynomial in note A alone would only give approximate closure.
