# Weighted option comparison — weighted-1.0

Applicability: compare at least two alternatives using explicit preference ratings on a common 0–100 **benefit-oriented** scale. Users must justify commensurability; a monetary cost is not a score until the user supplies a rating transformation. This is preference aggregation, not probability, utility elicitation, a measured confidence score or evidence of decision quality.

Required inputs: named unique criteria with nonnegative weights in [0,1]; unique option names; one 0–100 score per criterion/option; score units and an explicit horizon; an assumption statement and acknowledgement. Missing/misaligned arrays, negative/all-zero weights or out-of-range scores are declined.

Formula: S(option) = Σ w_i × rating(option,i). By default Σw must equal **exactly 1** in Decimal arithmetic. Only an explicit normalize_weights=true permits w_i' = w_i / Σw, with a positive sum; the original weights and this choice remain in lineage. There is no silent normalization. Ties retain input order; comparisons use unrounded totals.

Worked example: Value weight 0.6, Ease weight 0.4. A has ratings 80 and 50: 0.6×80 + 0.4×50 = **68**. B has 60 and 90: 36+36 = **72**. B ranks first by this stated preference model, gap **4**. If A's Value rating rises explicitly to 90, its score becomes **74**. With explicit weights 1/1 and normalization enabled, A=65 and B=75; without normalization the same weights are declined.

Sensitivity: a one-point rating change changes that option's total by its normalized criterion weight; the UI shows every contribution and each option's minimum/maximum criterion score. These bounds are score trade-offs, not uncertainty intervals. Different weights/ratings can reverse the ordering. Correlated or double-counted criteria, inconsistent scales, loss of important constraints or disputed weights invalidate usefulness; the engine does not resolve them.

Precision, rounding, bounds, snapshot/replay guarantees and limitations follow QUANTITATIVE_ENGINES.md. Half-even examples: a score 1.2345665 becomes 1.234566; 1.2345675 becomes 1.234568. Zero-weight criteria are allowed when the total is positive. No factual authority is created.
