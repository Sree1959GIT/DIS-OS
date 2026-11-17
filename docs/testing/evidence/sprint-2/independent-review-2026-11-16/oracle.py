"""Independent review arithmetic. Does not import DIS-OS functions or tests."""
import json
import math
import platform
from decimal import Decimal, localcontext, ROUND_HALF_EVEN
from fractions import Fraction as F
from pathlib import Path
from random import Random

destination = Path(__file__).parent
def rounded(value):
    with localcontext() as c:
        c.prec = 60
        d = Decimal(value.numerator) / Decimal(value.denominator)
        return str(d.quantize(Decimal('0.000001'), rounding=ROUND_HALF_EVEN))

weighted = {'Lean': F(7,10)*60 + F(3,10)*90, 'Full': F(7,10)*90 + F(3,10)*40}
# Nested decision/chance calculation, explicitly expanded rather than application recursion.
expand = F(3,5)*200 + F(2,5)*(-50)
operate = F(1,2)*60 + F(1,2)*(-40)
adaptive = F(2,5)*max(expand,70) + F(3,5)*max(20,operate)
binary = (F(3,10)*F(3,4)) / (F(3,10)*F(3,4)+F(7,10)*F(1,4))
beta = F(3+4,3+5+7)
def sample(seed, count, novel=False):
    generator = Random(seed)
    draws = []
    first = []
    for i in range(count):
        uniform = F(generator.getrandbits(64), 2**64)
        if novel:
            bernoulli = F(generator.getrandbits(64), 2**64)
            value = -2*(10+20*uniform) + (100 if bernoulli < F(1,4) else 0)
        else:
            value = 100*uniform
        if i < 5:
            first.append({'u': str(uniform), 'value': str(value)})
        draws.append(value)
    ordered = sorted(draws)
    percentiles = {f'p{p:02}': rounded(ordered[math.ceil(F(p*count,100))-1]) for p in (5,50,95)}
    return {'seed': seed, 'samples': count, 'percentiles': percentiles,
            'mean': rounded(sum(draws,F(0))/count), 'first_five': first,
            'rank_positions_one_based': [math.ceil(F(p*count,100)) for p in (5,50,95)]}

data = {'method': 'Independent exact Fraction arithmetic and separate stdlib-RNG sampler; no DIS-OS imports.',
        'python': platform.python_version(), 'weighted': {k:rounded(v) for k,v in weighted.items()},
        'nested_tree': {'expand': rounded(expand), 'operate': rounded(operate),
                        'adaptive': rounded(adaptive), 'fixed': '45.000000', 'root':rounded(max(adaptive,45))},
        'binary_bayes': rounded(binary), 'beta_binomial': rounded(beta),
        'zero_trials_beta_3_5': rounded(F(3,8)),
        'recorded_uniform_seed42': sample(42,1000),
        'novel_negative_sum_seed17': sample(17,1000,True),
        'novel_statistical_expectation': {'mean': -15, 'variance': float(F(400,3)+1875),
                                          'mean_standard_error_N1000': math.sqrt(float(F(400,3)+1875)/1000),
                                          'support': [-60,80]}}
(destination/'independent-expected.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8')
print(json.dumps(data,indent=2))
