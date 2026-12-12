# Can a magnet with three equivalent states have a continuous transition in three dimensions?

Mathematics · Critical phenomena

## Question

A candidate critical theory for the three state Potts universality class must respect S₃, the group permuting the states. Consider the proposed spectrum with one relevant singlet scalar and two relevant scalar multiplets in the standard two dimensional representation. Does a unitary three dimensional conformal theory with this spectrum exist?

## Acceptance criteria

Construct consistent conformal data for that spectrum or exclude it using a controlled argument. State the assumptions on any additional representations. Distinguish a conclusion about this candidate spectrum from a statement about all possible magnets with three states.

## Source

[Rychkov, section 12.2 · arXiv 2509.02779](https://arxiv.org/pdf/2509.02779#page=24)

## Finding

Yes, under the stated multiplicities if one additional relevant scalar in the sign representation is allowed. The even local observables of six free Majorana fields give a unitary local conformal theory with a stress tensor, one relevant trivial singlet and two relevant standard doublets. There is also one relevant sign scalar. All six components have dimension 2.

If the intended spectrum excludes the sign scalar, I give a second construction of exact unitary crossing data with just the stated five components. It is a generalized free theory without a local stress tensor. The two constructions do not decide the stronger question imposing both a local stress tensor and the absence of any other relevant scalars. Neither implies a continuous transition for a microscopic Potts magnet.

## Supporting work

Local construction

Take six independent massless Majorana fields ψ_g in three spacetime dimensions, indexed by g in S₃. Use the algebra of local operators invariant under changing the sign of any one species. Equivalently, use six copies of the even observable algebra of one free Majorana theory. Specify all correlators by Wick contraction, using the propagator

⟨ψ_g(x) ψ̄_h(0)⟩ = c δ_gh γ·x / |x|³

in Euclidean notation and the usual free field normalization. See Iliesiu et al., arXiv 1508.00012, §4, equations (4.1) and (4.2). The field dimension is 1. Restricting to invariant operators preserves reflection positivity, conformal covariance and locality. Their operator products close because all sign changes are symmetries. Wick contraction yields the same correlator in every channel, so crossing holds. The sum of the six stress tensors is invariant and generates translations on every observable.

The free spectrum consists of normal ordered products of fields and derivatives, modulo the free equations of motion. A nonidentity scalar of dimension strictly below 3 must contain exactly two fields of a single species, with no derivatives. Odd counts in any species are forbidden. The antisymmetric square of the two component spinor is one dimensional, giving exactly one scalar M_g=ψ̄_g ψ_g for each g. These operators have nonzero two point functions and are primaries, since no lower dimensional nonidentity observable exists from which they could descend. Spatial reflection makes these masses pseudoscalars. They have spin zero under proper rotations, which is the scalar convention used here.

Let h in S₃ act internally by g↦hg, fixing the spacetime point. This action preserves the observable algebra and permutes the masses. Its character on the six scalar primaries is 6 at the identity and 0 elsewhere. The multiplicity of any irreducible representation therefore equals its dimension. Over the reals this is

1 ⊕ sign ⊕ standard ⊕ standard.

In particular Σ_g M_g is the trivial singlet and Σ_g sign(g) M_g is the sign scalar. The internal sign representation is independent of spatial reflection. The model allows degenerate dimensions, a larger permutation symmetry and separately conserved spin two tensors. No uniqueness of the stress tensor is imposed in this question.

Exact crossing data without the sign scalar

For a different set of assumptions take a real generalized free doublet Φ_i, i=1,2, in the standard representation, with Δ=5/4. Use Wick pairings of δ_ij |x|^(−2Δ). The covariance has a positive spectral representation proportional to

∫₀^∞ s^(Δ−3/2) exp(−√s |x|) ds / (4π|x|).

This follows by substituting √s |x|. Each integrand uses a free massive scalar propagator, so reflection positivity follows by positive superposition and the Gaussian construction. The two point law has the scalar conformal transformation law and Wick pairing gives conformal covariance and crossing at all orders.

The only relevant scalar primaries are the elementary doublet and the symmetric Wick square at dimension 5/2. Three fields already cost 15/4. Any derivative of a bilinear costs at least 7/2, while a single derivative on a field is a vector descendant. The symmetric square of the standard representation is the trivial representation plus one standard doublet, seen by splitting into trace and traceless symmetric tensors. There is no relevant sign scalar. There is also no local stress tensor, since a spin two field would need at least two derivatives and even Δ+2 exceeds 3.

Rychkov, arXiv 2509.02779, §12.2 states the singlet and doublet counts. Chester and Su, arXiv 2210.09091, §III B additionally exclude relevant sign scalars. This distinction matters when interpreting these examples.
