# Expected monetary value and decision trees — decision_tree-1.0

Applicability: finite, explicitly modeled risk-neutral decisions with comparable terminal net payoffs. A chance-only root gives EMV; nested decision/chance nodes give backward induction. Terminal-only input represents a deterministic payoff. The engine does not infer a decision structure, probabilities, costs, risk tolerance, discount rates or exchange rates.

Required inputs: typed terminal/chance/decision nodes, names and unique sibling branch labels. Every terminal has an explicit payoff and the exact shared currency label/time horizon. Chance nodes require 2–8 explicit probabilities in [0,1] summing exactly to **1**. Decision nodes have 2–8 branches and no probabilities. Maximum 63 nodes/depth 8. Missing payoffs, mixed currency/horizon/units, unsupported node shapes and probability sums are declined.

Formula: V(terminal)=net payoff; V(chance)=Σ p(child)×V(child); V(decision)=max V(child). A tie uses the first supplied branch. This is a risk-neutral policy under the inputs, not a guaranteed realized payoff. No normalization, FX, discounting, recursion beyond the depth bound or external lookup occurs.

Worked example in user-labelled USD over 12 months: Risky has payoff 100 with probability 0.25 and −20 with probability 0.75. EMV=25−15=**10**. Safe has deterministic payoff **15**. The decision node returns **15**, choosing Safe under risk neutrality. All supplied terminal bounds are **−20 to 100**. They include unchosen and even zero-probability branches; they are not the outcome range of the selected policy or a confidence interval.

Sensitivity: the UI lists each decision's alternative child EMVs. At a chance node, moving 0.01 probability from its lowest-valued child to its highest-valued child would change that node's EMV by 0.01×spread, **only if feasible**. This is a labelled counterfactual, not an invented baseline probability or a guaranteed root-level effect through intervening decision nodes. What would change the policy: explicit probability/payoff/branch revisions. Tail aversion, liquidity, constraints and nonmonetary objectives require separate user judgment.

The common numerical contract applies. Monetary display rounds half-even to two places; −0.005 displays **0.00**, while canonical six-place output remains **−0.005000**. A different currency or horizon is rejected, not converted. Historical runs preserve original tree/leaf values and snapshots; reruns create new results.
