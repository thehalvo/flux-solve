# Why do bounds on quantum field theories converge slowly for large scaling dimensions?

Mathematics · Quantum fields

## Question

Crossing symmetry requires different pairings of four identical scalar fields to give the same correlation function. In a unitary three dimensional conformal theory, fix the external scaling dimension Δ. Let BΛ(Δ) be the optimal upper bound on the dimension of the first nonidentity scalar using crossing derivatives through order Λ at the symmetric point. How does the error depend jointly on Λ and Δ?

## Acceptance criteria

For a specified interval of Δ with finite bounds, compare BΛ with the optimum using all derivatives. Establish a rigorous rate with explicit dependence on Δ or prove a lower bound that rules out a proposed uniform rate. Separate derivative truncation from numerical rounding and spin truncation.

## Source

[Rychkov, section 12.4 · arXiv 2509.02779](https://arxiv.org/pdf/2509.02779#page=25)

## Finding

**A lower bound on the truncation error.** Write ε=Δ−½, N=Λ+1. For 0<ε≤1/10 and Λ≥3 there is an absolute C such that

$$
B_\infty+\frac{1}{\exp(C(N+1/\varepsilon))}\ \le\ B_\Lambda\ \le\ 3.
$$

This excludes any uniform estimate A exp(−cΛᵖ) with p>1 and A,c>0, even on a closed subinterval. Sharpness and the behavior at large Δ remain open.

Use the closed crossing cone at each gap, with positive block data, unit identity coefficient, scalar D≥½ and even spins l≥2 with D≥l+1. No spin cutoff or rounding is used.

**Obtaining a maximizing measure.** Let G(z,w) be the reduced correlator, g a block, and ∗ the point z=w=½. Crossing says (4zw)^(−Δ)G is invariant under (z,w)↦(1−z,1−w). In ordinary z coordinates or radial coordinates ρ=z/(1+√(1−z))², blocks expand positively in
(zw)^(E/2) Pⱼ((z+w)/(2√(zw)))
using the respective variables. Here E=D+n, n≥0, |j−l|≤n and Pⱼ is Legendre. Even the monomial weights are positive by its generating function. See [Hogervorst and Rychkov](https://arxiv.org/pdf/1303.1111) §§2,3. With leading diagonal ρ coefficient one, the total coefficient at n is ≤n+1 when D−l≥1, by [Rychkov and Yvernay (3.10)](https://arxiv.org/pdf/1510.08486#page=8) since each numerator parameter pairs with one larger by ½ including the factorial.

On z=w=(1+t)/2 put m=2Δ. A radial term including the crossing prefactor has slope λ=√2 E−m relative to center value. Its third derivative divided by its first is λ²−3λ/2+3Δ+7/4−Δ/(2λ) by differentiation. This exceeds 7.5 for E≥3, whereas for identity it is (m+1)(m+2)<7.5 with negative slope. Thus third derivative minus 7.5 times first excludes gap 3.

Let b=inf BΛ≥m by [generalized free data (11)](https://arxiv.org/pdf/1212.3616#page=6). If b=m use those data. Otherwise approximate crossing through increasing orders with gaps ≥m approaching b and errors tending to zero in each derivative. Weight nonidentity data by g(∗), giving measures denoted by μ also in the limit. First derivatives bound their mass since λ≥(√2−1)m. Distribute this same mass over ordinary z levels at ∗. For fixed odd k the integral of binom(E−m,k) tends to −binom(−m,k). It has modulus ≤1 on 0≤E−m≤k by splitting the falling product, and is positive above. Thus all fixed moments are eventually bounded. Extract a weak limit of primary measures. Every fixed derivative passes by higher moments since angular monomials have nonnegative exponents summing to E and normalized block jets are continuous, including the conserved limit. In the limit the absolute binomial integrals are O(k+1) for odd k. Sum against tᵏ, 0<t<1. The odd part of (1+t)^(E−m) gives integrability of this power. Hence the ordinary expansion converges absolutely for |z|,|w|<1 on the cut domain and crossing holds by continuation. Thus b=B∞ with positive measures. A discrete optimum is ≤b, so the lower bound applies there too.

**Testing all separating functionals.** Set R=K(N+1/ε), K a large absolute constant. Write z,w=½+u±v and F=(4zw)^(−Δ). A nonzero real functional ℒ on independent crossing equations acts by derivatives at zero through Λ, odd in u and even in v, on Fg/g(∗). Put r=√(ρ(z)ρ(w)), X=r/ρ(½), Y=(ρ(z)+ρ(w))/(2r). Then X−1,Y−1 are analytic coordinates in u,v² by the inverse function theorem. Define the polynomial

$P(x,y)=\mathcal L(F X^{Rx} P_{Ry}(Y)).$

Indeed in the Legendre expansion at 1 the coefficient of (Y−1)ᵏ is $(Ry−k+1)_{2k}/(2^k(k!)^2)$ in rising factorials, and Y−1 starts at order two. Thus total degree is ≤Λ. P is nonzero since nonnegative integer powers in X and Legendre polynomials span the requisite jets after multiplication by F.

On J=[2,3]×[½,1] put W=64(x−2)(3−x)(y−½)(1−y). Normalize WᴺP to sup norm one. P is bounded by Cᴺ on any fixed bounded box by Chebyshev extrapolation from the middle half of J where W≥9/16. Hence a maximizer of |WᴺP| stays uniformly interior. Let M≥1 be |P| there. At distance t from it,

|P|≤M exp(CNt).

Locally even for complex points this follows for WᴺP with M replaced by 1 by substituting affine cosines in both variables. The resulting Laurent polynomials have degrees ≤3N each and inverse angles have imaginary parts O(t), so apply maximum modulus inside and outside the unit circles. Divide by Wᴺ. For larger real t use Chebyshev growth [C(1+t)]^(2N).

Below we prove that within c/N of this point in (D/R,l/R) there is spinning μ mass ≥exp(−CR), for any small fixed c and K large enough. On those blocks ℒ(Fg/g(∗)) is the radial probability average of P((D+n)/R,j/R). It differs from the maximizing signed value by ≤M/2. Indeed Cauchy on radius c₀/N bounds variation by CMN times distance locally. Level probabilities are ≤(n+1)ρ(½)ⁿ, so the growth estimate gives a tail small relative to M after a fixed large level for K large. Then take c small and K sufficiently large for all remaining levels.

For scalars 1≤D≤4 the D derivative of ℒ(Fg/g(∗)) is ≤exp(CN) in modulus. In the ordinary expansion (2.26),(2.27) of Hogervorst and Rychkov normalize leading coefficient to one. For |D′−D|≤1/32 each path numerator is bounded by its value at D+1/32 since E−j≥1. Denominators n(2D′+n−3)+j(j+1) have modulus ≥cn² since j=1 at n=1. Comparison of reciprocal denominators costs ≤1+C/n per step. Convergence at z=w=¾ by the radial bound absorbs the polynomial loss near ∗, where g(∗)≥2⁻ᴰ for real D. For spinning blocks the possible pole at D=l+1, n=1,j=l−1 is removable by the quadratic numerator. Now Taylor expand ∂D(g/g(∗)) in X−1,Y−1 through degree Λ. Reexpress in XⁱPⱼ(Y) with coefficients ≤Cᴺ by Cauchy, binomial expansion and Legendre orthogonality on [−1,1]. Apply the bound on P(i/R,j/R).

If ℒ is nonnegative at gap b+s, 0<s<1, the maximizing sign is positive since the detected spinning blocks are allowed. Thus the integral against μ is ≥exp(−CR)/2−s exp(CN), since only scalars in [b,b+s) can subtract. For s=exp(−C′R) with C′ large this is positive. By exact crossing this is ℒ on the negative identity. Separation proves feasibility, as claimed.

## Supporting work

**Spectral estimate.** For t=(tᵢ)∈ℝ⁶ near 0, tᵢ=(τᵢ,uᵢ)∈ℝ×ℝ², let aᵢ=(1/R+iτᵢ,uᵢ), bᵢ=(−1/R+iτᵢ′,uᵢ′) with t′ the conjugated bra parameter. Set

Q(p,q)=1−2p·q+p²q², L=Q(a₁,a₂)Q(b₁,b₂), H=Q(a₁,b₂)Q(b₁,a₂),
qᵢ=R²(aᵢ−bᵢ)², U=L/H, V=q₁q₂/(R⁴H).

With bilinear squares the Gram kernel for v(t) is

R^(−4Δ)L^(−Δ)G[U,V]=(q₁q₂)^(−Δ)G[V,U],

where brackets use zw,(1−z)(1−w). Indeed take points a₁,I(a₂),I(b₂),b₁ with I inversion, including conformal factors for both inversions and scale R^(−2Δ) per state. Initially use imaginary times near zero for Euclidean reflection, then complexify independently. Each direct block is a positive kernel. For a=(D−l)/2≥½ it occurs in generalized free data at external dimension a by (11), leading coefficient 2(a)ₗ²/[l!(2a+l−1)ₗ]>0 including the free limit. Map the half space to the ball and project by [radial quantization](https://arxiv.org/pdf/1602.07982#page=46) and change external dimension by the ket factor Q(a₁,a₂)^(a−Δ). Use the positive measure μ/g(∗) plus identity. For projections take vectors indexed by point and label set with inner products given by restricting the kernel to the intersection. Complete modulo null vectors.

**Continuation.** Put h=R(t−t′), hᵢ=(sᵢ,pᵢ), so qᵢ=(2+isᵢ)²+pᵢ². For |t|,|t′|≤δ small with complex thickening c/R, |qᵢ| lies between a positive constant and CM², M=1+|h|. For real h the factorization qᵢ=∏±(2+i(sᵢ±|pᵢ|)) gives |qᵢ|≥c(1+|hᵢ|), stable under small shifts. As H−L vanishes when either aᵢ=bᵢ, 1−U=O(M²/R²). Both crossed roots are O(M²/R²) by sum and product. Continue logs of nonzero products on this convex tube. Each nonidentity monomial mixture including prefactor before its weight is bounded by

CᴱR^(−2E)M^(2j+2 max(0,E−j−2Δ))≤CᴱR^(−2E)M^(2E−2),

extracting V^((E−j)/2) first and using E−j≥1. For small δ this is ≤C2⁻ᴱR⁻², so center mass bounds the sum. This analytic kernel continues the vectors in norm. Taylor coefficient norms squared equal corresponding diagonal mixed kernel coefficients by finite differences. Cauchy estimates thus extend the series over successive overlapping disks.

**Casimirs.** On v the multipliers
A=(D(D−3)+l(l+1))/R², B=(D−1)(D−2)l(l+1)/R⁴
act by differential operators. For summed embedding generators T set C₂=tr(T²)/2, C₄=tr(T⁴)/2. Then A=C₂/R², B=(C₂²+3C₂−C₄)/(2R⁴) by [Dolan and Osborn (2.6),(2.7)](https://arxiv.org/pdf/1108.6194#page=5). Test on restricted vectors at bounded D, continue analytically, then exhaust D.

On waves exp(iRφ) write ∇ᵢφ=(−ωᵢ,kᵢ), zᵢ=(iτᵢ,uᵢ), πᵢ=(−ωᵢ,ikᵢ). The leading matrix for T/R up to sign is ΣZᵢ∧Pᵢ where Z₁=(1,z₁²,z₁), P₁=(0,2z₁·π₁,π₁), with first two slots exchanged for label 2. Apply Z∧∇ on homogeneous lifts with square p²−ab for (a,b,p), see [Costa et al.](https://arxiv.org/pdf/1107.3554#page=4). Thus leading symbols are real since Z·Z,P·P are real and Z·P imaginary. At zero they are

d=ω₁ω₂−k₁·k₂, (d²−m₁²m₂²)/4, mᵢ²=ωᵢ²−|kᵢ|²,

by tracing the square and taking the four vector Gram determinant (fourth elementary symmetric function).

Choose (ω₁,k₁)=(1,0), (ω₂,k₂)=(x²+y²,(2xy,0)) for target (x,y) in J, giving S=(x²+y²,x²y²). A smooth real phase makes both symbols equal S locally. Indeed the frequency minor in ω₂,k₂₁ has determinant xy. On the plane with those conjugate coordinates zero hold other frequencies fixed and solve the levels by implicit function. This isotropic graph swept by both Hamilton flows stays isotropic since symbols Poisson commute by operator commutation and flow directions pair to zero with level tangents. Base projection is invertible by the same minor. Thus the resulting graph is a gradient. By compactness use uniform small neighborhoods and derivative bounds with ωᵢ>|kᵢ|.

**Packet norm.** For a nonzero smooth real bump f supported in |t|<δ/4 put w=∫ f(t)exp(−iRφ(t))v(t)dt. Then

R⁶‖w‖²=(2π)⁶∫ f² ψ(∇φ)dt+O(R⁻²),

where ψ is the density representing (q₁q₂)^(−Δ) against waves exp(iξ·h), the product of ε exp(−2ωᵢ)(mᵢ²)^(Δ−3/2)/(πΓ(2Δ)) on future cones by momentum disk integration and Lorentz invariance followed by continuation.

In the norm use midpoint t and difference h/R, phase R(φ(t+h/(2R))−φ(t−h/(2R))). Cut off h/R smoothly beyond δ, identically one to δ/2. On dyadic shells |h|≈M≥1 choose |hᵢ| comparable to M. Near |sᵢ|=|pᵢ| use hᵢ·∂ᵢ, elsewhere M∂sᵢ. Iteration preserves scalar kernel bounds by Cauchy under small complex dilations (factorization of qᵢ), respectively shifts of size cM off cone. First derivatives of the phase here have magnitude ≥cM by timelike gradients, higher ones O(M), also interpolating to ∇φ(t)·h. Thus each integration by parts gains 1/M with smooth shell partitions. Ten iterations absorb shell volume O(M⁶), giving total remainder O(R⁻²). Replacing amplitude product by f² and phase by its linearization costs O(M²/R²), O(M³/R²) with the same derivative bounds by midpoint symmetry. Interpolate in phase and sum the O(M⁻¹/R²) shell errors. Removing the cutoff for the linear integral costs O(R⁻⁴) likewise. Fourier inversion applies since ψ is integrable and smooth near these frequencies.

Thus ‖w‖≍εR⁻³ since Rε≥K. The upper bound is uniform for bounded smooth families. Integrating by parts gives (A−S₁)w and (B−S₂)w as R⁻¹ times packets with uniformly smooth amplitudes since leading symbols cancel and corrections are O(1/R) in every fixed derivative. Apply the upper bound to real and imaginary parts. The norm outside either spectral tolerance c′/N is ≤CN‖w‖/(c′R). Choose c′ small then K large to retain half the norm jointly. Here D=O(R) and separated squared roots recover D/R,l/R to O(c′/N+1/R).

On t=t′, H−L=(8+O(δ+1/R))/R² by mixed difference, R⁴V=16+O(δ+1/R). Hence crossed roots are near 4/R², direct roots have modulus ≤1−c/R². The restricted direct series continues along this diagonal. Its weight relative to μ is ≤exp(CR) on the projection by ordinary positivity and the radial level bound at 1−c/R². Thus integrating projected vectors gives the mass bound, absorbing ε²R⁻⁶≥K²R⁻⁸ into the exponential.
