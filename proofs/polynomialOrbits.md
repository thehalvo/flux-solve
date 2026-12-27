# Can polynomial Bateman fields realize every link as closed electric lines?

Mathematics · Knotted light

## Question

Extend the figure eight case to any finite collection of linked loops. Fix the standard Hopf pair and permit the polynomial multiplier h to vary with the link. Can every tame link occur among the regular periodic orbits of the resulting electric field?

## Acceptance criteria

Give a general existence proof verifying the polynomial constraint and the orbit topology, or prove a topological obstruction for at least one link. If the figure eight case yields an obstruction, show explicitly whether it already decides the general statement.

## Source

[Bode, discussion after Theorem 1.6 · arXiv 2409.20357](https://arxiv.org/pdf/2409.20357#page=5)

## Finding

**Yes.** Every tame link can be realized by a single $h\in\mathbb Z[i][z_1,z_2]$. Its components can be chosen as exact, regular, hyperbolic electric orbits at time zero with parametrizations rational in a circle coordinate. The parameter may require a change of speed. Other orbits and zeros are unrestricted. For the empty link take $h=1$. Assume henceforth the link is nonempty.

The [figure eight proof](figureEight.md) gives general existence by persistence under approximation. We extend its exact determinant construction to all links, interpolating on the entire union and adjusting the transverse derivative while fixing every curve.

### The field and the contact chart

Take the pair $\Phi=(\alpha,\beta)$ of [Bode, equation (4)](https://arxiv.org/pdf/2409.20357#page=2) at time zero. This is inverse stereographic projection up to orthogonal coordinates, onto $S^3$ less $(1,0)$. Set

$$
U=(−\bar z_2,\bar z_1),\quad R=iz,\quad X_h=\bar h U.
$$

The electric field pushes forward to a nowhere zero real factor times $X_h$. In the orthonormal frame $U,iU,R$ the rows of $dz_1,dz_2$ are

$$
(−\bar z_2,−i\bar z_2,iz_1),\qquad
(\bar z_1,i\bar z_1,iz_2).
$$

Their cross product is $(1,i,0)$. Multiplying by $h$ and taking real parts gives $X_h$, with the cube of the conformal scale and an orientation sign from the change of coordinates.

For real $x,Y,Z$ put

$$
f=x+iY,\quad W=x^2+Y^2+2i(xY−2Z),\qquad
z=\frac{(W−1,2f)}{W+1}.
$$

Since $\Re W=|f|^2$, this is a diffeomorphism onto the same punctured sphere by Cayley inversion. Along $dZ=Y\,dx$ we have $dW=2\bar f\,df$, hence $\sum\bar z_j\,dz_j=0$. Such curves are Legendrian, with tangent in the complex line spanned by $U$.

### Choosing a front

Transport the desired type to the chart, accounting for a possible mirror. Draw a plat, a braid with consecutive pairs joined at both ends. We may prescribe a single sign for all its letters. See [Birman and Hilden, p. 318](https://www.math.columbia.edu/~jb/hs_of_bcovs.pdf#page=5) and [Hovland, Theorem 1.1](https://arxiv.org/pdf/2608.24003). Indeed rotate successive transverse discs from angle zero to $2\pi$, rotating the terminal caps together. This isotopy inserts a full twist. The positive full twist is central and has positive expressions ending in any generator, so inserting it can cancel each negative letter. Reflect for the opposite sign.

In the $(x,Z)$ diagram draw the strands as smooth graphs with isolated transverse crossings. Lift by slope $Y=dZ/dx$. The larger slope lies on a fixed side in depth. Use this braid sign, reading all strands with increasing $x$. Close adjacent ends in disjoint height intervals with semicubical cusps at $x=\pm1$, using $Z=Z_0\pm c\,s^{3/2}$ near each turn where $s$ is distance in $x$ to that end and $c>0$. The lift is smooth and regular there since the slope is a local parameter. Rounding the projected cusps gives the plat.

With $m$ turns at each end of a component set $x=\cos(m\theta)$, so $Z$ is smooth and periodic, including at the turns. We may replace $x$ by $a\cos(m\theta)$ with rational $a>0$ arbitrarily near one, keeping $Z$ and dividing $Y$ by $a$. These small changes preserve the link. Write $u=e^{i\theta}$ and $x=a(u^m+u^{−m})/2$. Choose $a$ so $X=x(2)$ and $S=\sqrt{1+X^2}$ are rational, using $X=(q−1/q)/2$ for positive rational $q$.

### Interpolation away from the circle

Approximate $Z$ in $C^4$ by a real trigonometric polynomial, with $Z'=0$ at every turn. Primes denote $u$ derivatives. Fourier approximation and finite Hermite corrections suffice. As $x'$ has just these simple zeros in $\mathbb C^*$, $Y=Z'/x'$ is Laurent. Smooth division at the turns preserves $C^1$ closeness, hence embedding and isotopy.

Require also

$$
Y(2)=iS,\qquad Z(2)=XiS/2,
$$

and conjugate values at $1/2$. Then $W=−1$ at both points, so both map to projective infinity. To impose these first jets add

$$
p(u)=u^n(u^{2m}−1)^2(u−1/2)^2(A+B(u−2))
$$

and its reflection $p^*(u)=\overline{p(1/\bar u)}$. Its reflection vanishes to order two at $2$. Solving gives $A,B=O(n2^{−n})$, so the correction tends to zero in $C^4$. These constraints are rational linear in real Fourier coefficients since the turn condition is divisibility of $Z'$ by $u^{2m}−1$ after clearing powers of $u$. Thus rational solutions are dense.

### Keeping the real fibers simple

Choose $N>4m+4$ above the current degree on each component. We can ensure a nonzero top coefficient by adding a small multiple of $u^{N−4m−4}(u^{2m}−1)^2(u−2)^2(u−1/2)^2$ plus its reflection. At $0,\infty$ the pole orders of $x,Y,Z$ are $m,N−m,N$. Thus $Y^2$ leads in $W$ and both ends map to $(1,0)$. The formulas in projective coordinates are continuous there, also in the coefficients.

Work in the open set preserving the real embedding. Generically no point off the circles maps to the link. Compare such a parameter $v$ other than $0,\infty,2,1/2$ with a circle parameter $t$ on any component, possibly the same one. Varying $Z(v),Z'(v)$ freely over $\mathbb C$ varies $(f(v),W(v))$ with complex rank two since $x'(v)\ne0$. Keep the image at $t$ fixed. Prescribe zero jets through order two at $t$, zero first jets at the turns and $2,1/2$, and arbitrary first jets at $v$ with reflected jets at $1/\bar v$. Multiply by $u^N$, use polynomial Hermite interpolation, divide back and average with reflection. There are at most $4m+11\le 2N+1$ conditions. Equality in this chart thus has real codimension four in coefficients and parameters together. The parameters have dimension three, so the bad coefficients have measure zero by Sard's theorem.

This property is open. Near the real diagonal apply the inverse function theorem with parameters to a coordinate with nonzero derivative. Away from it use compactness of the parameter spheres and continuity even at the special points. We can therefore choose all coefficients in $\mathbb Q[i]$.

## Supporting work

### Interpolating on all components at once

First multiply $(W+1,W−1,2f)$ by $u^{2(N−m)}$ and homogenize to degree $d=4(N−m)$. There is no common zero by the leading terms at both ends and the difference of the first two entries elsewhere. On each parameter sphere use $\xi=(2u−1)/(2−u)$. This maps the circle to itself and places the two designated poles at $0,\infty$. Write

$$
z=(P_1,P_2)/P_0
$$

using the transformed forms in affine coordinate $\xi$. All coefficients are in $\mathbb Q[i]$. At both ends $P_0$ vanishes and $P_1$ does not, since $W=−1$ there. Along the circle $P_0\ne0$.

The projective image of each sphere is a closed irreducible algebraic curve, by properness of projective morphisms. Write $G_j$ for its reduced affine equation. It may be taken over $\mathbb Q[i]$ by solving for a polynomial relation of least degree by linear algebra over that field. The relation is unique up to scale since the ideal of a plane curve is principal. Each curve is smooth along its own real trace and misses all the other traces. Indeed around a trace point there is just one embedded complex arc by immersion, uniqueness of the preimage and compactness. Write $G=\prod_j G_j$.

Fix one component $j$. In the following matrices use indeterminates $z_1,z_2$. Set $F_i=P_i−z_iP_0$. Form the $(2d−1)$ by $2d$ matrix whose rows are the coefficient lists in increasing powers of $\xi$ of

$$
\xi^a F_1\quad(0\le a<d),\qquad
\xi^a F_2\quad(0\le a<d−1).
$$

Let $C_l$ be $(−1)^l$ times the minor deleting column $l$, numbering from zero. At a point on the chosen trace the gcd of $F_1,F_2$ is exactly linear. Its unique root is the parameter and it is simple in at least one equation by immersion. As $\deg F_1=d$, any nontrivial row relation would require a multiplier of $F_2$ of degree at least $d−1$. Hence the rows are independent. Both the signed minors and the vector of successive powers of the parameter span the kernel. Therefore $C_0\ne0$ and $C_l=C_0\xi^l$ on this trace.

Extend the list to every integer by

$$
\sum_{a=0}^d ([\xi^a]F_1)\,C_{l+a}=0.
$$

The initial relations hold by the first block of rows. Both end coefficients are nonzero constants, so extension in either direction gives polynomials with the same trace identities. Put $B_l=C_l\prod_{k\ne j}G_k$. Thus $B_0$ never vanishes on the chosen trace and all $B_l$ vanish on every other trace.

For a scalar $L$ on this component with denominator $P_0^e$ and numerator of degree at most $de$ in $\xi$, take $D=\deg B_0+e$. Expand on the circle

$$
\sum_l c_l\xi^l=|P_0|^{2D}\overline{B_0(z)L}.
$$

This is a Laurent polynomial over $\mathbb Q[i]$ if $L$ is defined over that field. Indeed $P_0^D B_0 L$ has degree at most $dD$, so multiplying its reflection by $P_0^D$ gives only $|l|\le dD$. The polynomial $\sum_l c_l B_l$ equals

$$
|P_0|^{2D}|B_0(z)|^2\bar L
$$

on this component and vanishes on all others. Sum these polynomials over the components, denoting the resulting polynomial by $I(L)$, with $L$ specified separately on each.

Take $\dot z=i\xi\,dz/d\xi$ and $H=I(\det(z,\dot z))$. Here $e=2$ since the numerator after cancellation is $i\xi(P_1 P_2'−P_2 P_1')$, now using primes in $\xi$. By horizontality $\dot z=\det(z,\dot z)U$, so $X_H$ is a strictly positive multiple of $\dot z$. Each compact circle is a regular periodic orbit. In physical space $\Phi^{−1}$ is rational in $z,\bar z$, hence rational in $\xi$ by reflection.

### Making the same orbits hyperbolic

Put $J=dG(R)=i\sum z_j\partial_jG$. It never vanishes along the link by smoothness and complex independence of $R$ and the tangent. Take $Q=I(J)$ with $e=\deg G$, so $QJ$ is strictly positive there. For a large positive integer $M$ use

$$
h=H(1−iMGQ).
$$

This leaves the field fixed on the link and gives $dh(R)=dH(R)−iMHQJ$ there. Use real Euclidean inner products. Write $X_h=vT$ with $v>0$ and $T$ the unit tangent, and set $N=iT$. Then $A=\langle D_R X_h,N\rangle$ is its value for $H$ plus $MvQJ$. By compactness choose $M$ so $A>2v$ everywhere on the link.

The field has zero divergence. Both $U,iU$ are restrictions of skew symmetric real linear fields, and $U(\Re h)−(iU)(\Im h)=0$ by holomorphicity. For a trajectory variation $V=cT+aN+bR$ differentiate along the flow of $X_h$. With $s$ arclength, the transverse equations are

$$
\dot b=2va,\qquad \dot a=−v_s a+(A−v)b.
$$

Indeed $\dot V=D_V X_h$ and $\dot R=vN$. Differentiating $\langle X_h,R\rangle=0$ gives the first equation and zero diagonal term in direction $R$. Divergence gives the $N$ diagonal term $−v_s$. In $\dot a$ the $c$ terms cancel by orthogonality and $\langle R,\dot N\rangle=−v$.

This system acts modulo the flow direction. Its matrix after one period in this periodic frame represents the return derivative. Both off diagonal coefficients are positive, so both columns become strictly positive by the integrating factor formula. Its determinant is $\exp(−\oint v_s\,ds/v)=1$. Hence its trace exceeds two and the orbit is hyperbolic. Multiplying $h$ by a positive common denominator gives Gaussian integer coefficients. Pullback and a nowhere zero real change of speed preserve these periodic curves and hyperbolicity, inverting the return map if necessary. Equation (5) of Bode also gives transport to other times.

### Degree of the multiplier

Let $b$ be the sum of the parametrization degrees $d$. Then $\deg G\le b$ by pulling a generic line back to each parameter sphere. The initial minors have degree at most $2d−1$. Each step of the recurrence adds at most one to the maximum degree so far. Hence $\deg B_l\le 2b−1+|l|$. Since $|l|\le dD$ this gives

$$
\deg H\le 2b−1+b(2b+1),\qquad
\deg Q\le 2b−1+b(3b−1).
$$

Thus $\deg h\le 5b^2+5b−2$. This bound uses the chosen parametrizations.
