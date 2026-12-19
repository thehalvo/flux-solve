# Can an exact polynomial formula tie a figure eight knot in light?

Physics · Knotted light

## Question

Use the standard Hopf pair α and β in Bateman’s representation E + iB = h(α, β) ∇α × ∇β. A general existence theorem allows complicated analytic functions h. Does a complex polynomial h suffice for an electric field line of knot type 4₁, the figure eight?

## Acceptance criteria

Exhibit a polynomial with a regular closed electric orbit of the required knot type and prove closure and knot type. A rigorous obstruction at every degree would also resolve the problem. A knot in the zero set of the field is a different object.

## Source

[Bode, discussion after Theorem 1.6 · arXiv 2409.20357](https://arxiv.org/pdf/2409.20357#page=5)

## Finding

**Yes.** The supporting work gives a finite determinant formula for a polynomial $h(z_1,z_2)$ and an exact parametrization of a regular figure eight orbit. For every tame link, one polynomial suffices for all its components simultaneously. The existence proof below makes those orbits hyperbolic by prescribing a transverse derivative before polynomial approximation. The separate explicit formula is for a regular orbit, with no assertion of hyperbolicity for that formula. Neither construction imposes conditions on zeros or other orbits away from the link.

### The electric field on the sphere

Use $\Phi=(\alpha,\beta)$ from [Bode, (4)](https://arxiv.org/pdf/2409.20357#page=2) at time zero. It identifies space with the unit sphere in $\mathbb C^2$ less $(1,0)$. Write

$$
U=(−\bar z_2,\bar z_1),\qquad R=iz,\qquad X_h=\bar h U.
$$

The electric field pushes forward to $X_h$ up to a nowhere zero real factor. Indeed $\Phi$ is inverse stereographic projection up to an orthogonal map, of scale $\lambda=2/(1+|x|^2)$. In the real orthonormal frame $U,iU,R$ the rows for $dz_1,dz_2$ are

$$
(−\bar z_2,−i\bar z_2,iz_1),\qquad(\bar z_1,i\bar z_1,iz_2).
$$

Their cross product is $(1,i,0)$. Multiplication by $h$ and taking real parts gives $X_h$. Here $\det(z,U)=1$, so any horizontal vector $v$ equals $\det(z,v)U$. The two gradients and pushforward contribute $\lambda^3$ up to orientation sign.

Use the real Euclidean inner product and contact form $\eta(Y)=\langle iz,Y\rangle$. Both $U$ and $iU$ are restrictions of skew symmetric real linear fields, hence divergence free. Thus $\eta(X_h)=0$ and for holomorphic $h$ the Cauchy Riemann equations give

$$
\operatorname{div}X_h=U(\Re h)−(iU)(\Im h)=0.
$$

### Prescribing the first derivative

Transport the desired link type by $\Phi$, accounting for any mirror convention. By [Bode, Theorem 1.5](https://arxiv.org/pdf/2409.20357#page=4) take an embedded real analytic Legendrian representative, with tangents in $\ker\eta$. Move it off the omitted point by a unitary rotation. Link type is preserved also in the punctured sphere. An isotopy of links avoiding the point at its ends can be perturbed relative to the ends to miss the point by transversality, since its trace has dimension two.

On each component take a periodic unit speed analytic parametrization $\gamma(s)$ of length $\ell$. Put $T=\gamma'$, $N=iT$, $u=\overline{\det(\gamma,T)}$ using complex columns. Then $T=\bar u U$. Prescribe

$$
h(\gamma)=u,\qquad dh(R)=−4iu.
$$

Complexify $\gamma,u$ to thin periodic strips. The maps $\gamma$ remain embeddings with disjoint images on sufficiently thin closed strips by compactness and local holomorphic immersion. Uniformly,

$$
|\gamma(s+iy)|^2=1+2y^2+O(|y|^3)
$$

by $\eta(T)=0$, $|T|=1$ and $\langle\gamma,\gamma''\rangle=−1$. Intersect the images of the open strips with a concentric open ball of radius slightly larger than one but below the norms on both outer edges of every strip. This gives a closed complex submanifold of the ball. In a neighborhood use the holomorphic prescription

$$
h((1+i\tau)\gamma(w))=(1−4i\tau)u(w).
$$

These are valid coordinates after shrinking, since $T$ and $i\gamma$ are complex independent on the core. Compactness gives global injectivity on a thin neighborhood. Both the ball and its closed complex submanifold are Stein. Cartan's theorem B applied to the square of the ideal of the submanifold extends these first jets to a holomorphic $h$ on the ball. See [Cieliebak and Eliashberg, Corollary 8.11, p. 104](https://math.stanford.edu/~eliash/Public/Site/Eilenberg_Lectures_files/stein7.pdf#page=104).

### Hyperbolicity and polynomial approximation

Along the link $X_h=T$. A variation $Y=cT+aN+bR$ of its trajectories satisfies $Y'=D_YX_h$ with ambient derivatives along the sphere. Since $D_RU=−iU$, the prescription gives $D_RX_h=3N$. Differentiating $\langle X_h,R\rangle=0$ in direction $Y$ and using $R'=N$ gives

$$
b'=−\langle T,iY\rangle+\langle Y,N\rangle=2a.
$$

The $T$ and $R$ diagonal terms of $DX_h$ vanish since $\langle T',T\rangle=0$ and $\langle 3N,R\rangle=0$. Zero divergence gives $\langle D_N X_h,N\rangle=0$. In differentiating $a=\langle Y,N\rangle$ the $c$ terms cancel by $\langle T,N\rangle=0$, and $\langle R,N'\rangle=−1$. Hence

$$
a'=3b−b=2b.
$$

The frame is periodic. Changing the return time to land on a transverse disk only adds a tangent vector to the variation. On the quotient by the tangent line these equations give return multipliers $\exp(2\ell),\exp(−2\ell)$.

Truncate the Taylor series of $h$ at zero by total degree. Its homogeneous expansion converges in $C^1$ on the closed unit ball since $h$ is holomorphic on a larger ball. The fields therefore converge in $C^1$. On a small transverse disk through each orbit the nearby return maps exist and converge in $C^1$ by smooth dependence of flows and transversality. Identity minus the original return derivative is invertible. The implicit function theorem for the fixed point, with the field as parameter, gives a nearby periodic orbit for every sufficiently large truncation. The multipliers remain off the unit circle.

The orbits stay regular and are $C^1$ close over one transit, so tubular projection makes them graphs over the original circles in disjoint tubes missing the omitted point. They form an ambient isotopic link. Take one truncation large enough for the finite collection. Pulling back by $\Phi$ proves the general assertion. Bode (5) gives transport in time.

This proves existence up to isotopy as asked in Bode's Remark 1.7. The Taylor polynomials need only preserve the link type. The problem of totally tangential polynomial zero sets is separate.

## Supporting work

### An explicit figure eight

For $u=e^{it}$ put $c=(u+1/u)/2$, $s=(u−1/u)/(2i)$, $x=c^2$ and

$$
A=−11+42x−50x^2+18x^3,\quad B=−1+x+6x^2−14x^3,\quad C=7−34x+34x^2.
$$

Set $Z=c^3A+s^3B+c^3s^3C$ and $Y=dZ/dx$, with removable values given by

$$
Y=c(3A/2+xA')+s(−3B/2+(1−x)B')+cs(3(1−2x)C/2+x(1−x)C').
$$

Put $f=x+iY$, $W=x^2+Y^2+2i(xY−2Z)$. Then $\Re W=|f|^2$ and $dW=2\bar f\,df$ on the circle.

Using the Laurent formulas take

$$
b=\frac{W(1/2)−W(2)}{2(f(1/2)−f(2))},\quad K=W(1/2)−2bf(1/2)+|b|^2,\quad k=−\Re K.
$$

Substitution gives $b=2232409/1783600−600205i/16384$ and $8436<k<8437$. Set

$$
M=(f−\bar b)/\sqrt{k},\quad L=(W−2bf+|b|^2−i\Im K)/k,\quad z=\frac{(L−1,2M)}{1+L}.
$$

Now $\Re L=|M|^2$ and $dL=2\bar M\,dM$ imply $|z|=1$ and $\sum\bar z_j dz_j=0$. This map from real $(x,Y,Z)$ space onto the sphere less $(1,0)$ is a diffeomorphism by Cayley inversion and recovery of $Z$ from $\Im W$. The figure eight is amphichiral.

### Diagram check

Use the front $(x,Z)$ with larger $Y$ over. Number quadrants $0,1,2,3$ in increasing $t$. The turns are ordinary cusps since $A(0)\pm C(0)$ and $B(1)\pm C(1)$ are nonzero. Thus the lift is regular and the cusps can be rounded in the diagram. The turns over each end have distinct $Z$ since $B(0)A(1)\ne0$.

For $0<x<1$ change the sign of $s$, of $c$, or of both. The respective crossing equations are

$$
B^2−x^3C^2=0,\quad A^2−(1−x)^3C^2=0,\quad x^3A^2−(1−x)^3B^2=0.
$$

Here are reproducible Sturm checks. All three polynomials are squarefree. Variations at $0,1$ are $(4,4),(5,1),(6,3)$ giving $0,4,3$ roots. Opposite signs at the ends of $(j,j+1)/1000$ isolate the four at $j=450,664,724,781$ and the three at $j=232,410,843$. In increasing $x$ the quadrant pairs are

$$
(1,3),(1,3),(2,3),(0,1),(2,3),(0,1),(1,3).
$$

First minus second slope has signs $+,−,−,+,+,−,+$ by differentiating the squared equations and dividing by the nonzero complementary factor. On those intervals $A$ has signs $−,−,−,+,+,−,−$, $B$ is negative and $C$ has signs $+,−,−,−,+,+,+$. Thus the lift is embedded.

Label crossings 1 through 7 in this order. Traversal with positive for over gives

$$
−6,4,1,−2,−4,6,7,5,−3,−1,2,3,−5,−7.
$$

Crossing signs up to convention are $+,+,−,−,−,−,+$. Apply Reidemeister III reversing $(1,−2),(−3,−1),(2,3)$, remove curl 3 and cancel 6,7 by Reidemeister II. This leaves $4,−2,1,−4,5,−1,2,−5$, the alternating closure of $(\sigma_1\sigma_2^{−1})^2$ up to mirror. Relabeling $4,2,1,5$ as $1,4,3,2$ gives the [Knot Atlas code](https://katlas.org/wiki/4_1).

### Excluding extra complex preimages

For $|u|=1$ no other finite nonzero $v$ has the same $f,W$. To check this put $G=W+f^2$. For $(h,j)=(f,8),(G,10)$ form

$$
D_h=128(uv)^j\frac{h(v)−h(u)}{v−u}.
$$

These are Gaussian integer polynomials of bidegrees $(15,15),(19,19)$. Take $R(u)=\operatorname{Res}_v(D_f,D_G)$ in this order.

Only powers 144 to 426 occur in $R$. Indeed as $u\to0$, the 15 roots of $D_f$ in $v$ consist of seven $v=\alpha u+O(u^2)$ with $\alpha^8=1$, $\alpha\ne1$, and eight $v\sim\beta/u$ with $\beta^8=−1$. This follows by rescaling in $f(v)=f(u)$ since the coefficients at powers $8,−8$ are $−85/128,85/128$ and the rescaled roots are simple. As $G$ has pole order 10 at both ends, $D_G$ has orders at least $9,−9$ respectively, gaining one more for $\alpha=−1$ by evenness of 10. The leading coefficient of $D_f$ has order 8. Thus the resultant has order at least $8\cdot19+7\cdot9−8\cdot9+1=144$. Inverting $u,v$ gives the same bound for $u^{570}R(1/u)$ by reversing both coefficient arrays, proving the degree bound.

Put $S=R/u^{144}$. The gcd of $S$ and $u^{282}\bar S(1/u)$ is constant, where the bar conjugates coefficients. Reduce the Sylvester determinant modulo the prime 1009 with $i=469$. One can evaluate the $34\times34$ determinant at $u=1,\ldots,283$, divide by $u^{144}$ and interpolate. The constant and leading coefficients of $S$ become 573 and 414. For $\bar S$ use $i=−469$, getting 595 and 436. Both degrees survive and Euclidean division after reversing the second polynomial gives monic gcd 1. Hence $S$ cannot vanish on the circle.

### Polynomial formula

Use $\xi=(2u−1)/(2−u)$, another circle coordinate. Substitute $u=(2\xi+1)/(\xi+2)$ and set

$$
(P_0,P_1,P_2)=(2\xi+1)^{16}(\xi+2)^{16}(1+L,L−1,2M).
$$

These polynomials, homogenized to degree 32, have no common root. At $u=0,\infty$ the poles of $W$ have order 16 with coefficient $−7225/16384$. At $\xi=0,\infty$ the choice of $b,K$ gives $P_0=0$ and $P_1\ne0$.

For indeterminates $z$ put $F_j=P_j−z_jP_0$ for $j=1,2$. Take the $63\times64$ matrix of coefficient rows of $\xi^a F_1$ for $0\le a\le31$ then $\xi^a F_2$ for $0\le a\le30$, in increasing powers from zero. Let $C_l(z)$ be $(−1)^l$ times the determinant deleting column $l$, starting at zero.

At an orbit point of parameter $\xi_0$ the gcd is $\xi−\xi_0$ by the preimage check and immersion. The rows are independent since a relation would need a multiplier of $F_2$ of degree at least 31. The kernel vector of powers therefore gives $C_l=C_0\xi_0^l$ with $C_0\ne0$. Extend $C_l$ to all integer indices by

$$
\sum_{j=0}^{32}([\xi^j]F_1)C_{l+j}=0
$$

using the first 32 entries. Both end coefficients are nonzero constants, so this produces polynomials and preserves the identity on the orbit.

Define constants $R_l$ by the Laurent expansion on the circle

$$
\sum_l R_l\xi^l=|P_0|^{130}\overline{C_0(z)\det(z,i\xi\,dz/d\xi)},\quad z=(P_1,P_2)/P_0.
$$

Reflection $\xi\mapsto1/\xi$ with coefficient conjugation gives a finite expansion since $\deg C_0\le63$ and the determinant has denominator $P_0^2$. Thus $|l|\le2080=32\cdot65$ suffices. Take

$$
h(z)=\sum_l R_l C_l(z).
$$

This has degree at most $63+2080$ by the recurrence. Along the orbit it is $|P_0|^{130}|C_0|^2$ times the conjugate of the determinant. By horizontality $X_h$ equals that positive factor times $dz/d\arg\xi$. This proves exact periodicity and regularity.
