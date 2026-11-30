# Targeted phase timings

Seconds measured with performance.now() between phase markers; API prerequisite setup is separate. These exclude browser fixture startup before beforeEach and do not prove provider performance or resource contention. Raw timings include the final remainder/cleanup on every test, even on failure. Complete test durations are in target-1.txt.

| Test                                                                                                        | Phase                                                            | Desktop s | Mobile s |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------: | -------: |
| core team editing, explicit approval, completion and exact completed history                                | browser team approval and completed run                          |     8.450 |    4.146 |
| core team editing, explicit approval, completion and exact completed history                                | reload and keyboard completed history                            |     3.671 |    0.580 |
| pointer cancellation remains stable and explicitly approved amendment links to its predecessor              | real blocked-run prerequisite                                    |     0.648 |    0.761 |
| pointer cancellation remains stable and explicitly approved amendment links to its predecessor              | real pointer cancellation and retained accepted status           |     3.942 |    7.405 |
| pointer cancellation remains stable and explicitly approved amendment links to its predecessor              | browser amended approval and linked completed run                |     2.355 |    2.425 |
| verifier rejects injected specialist output and withholds Advisor                                           | browser verifier rejection and withheld Advisor                  |     4.603 |    7.809 |
| Viewer exact council history, narrow axe and native zoom accessibility                                      | real API completed-run prerequisite                              |     3.028 |    1.526 |
| Viewer exact council history, narrow axe and native zoom accessibility                                      | Viewer history and read-only controls                            |     2.234 |    0.947 |
| Viewer exact council history, narrow axe and native zoom accessibility                                      | narrow geometry and axe                                          |     3.749 |    2.551 |
| Viewer exact council history, narrow axe and native zoom accessibility                                      | native zoom history and keyboard events                          |     7.355 |    4.417 |
| browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection | real API evidence prerequisite                                   |     0.443 |    0.388 |
| browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection | browser wording save and refresh preserve v1                     |     2.098 |    1.997 |
| browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection | browser explicit v4 replacement through recorded audit           |     1.242 |    1.562 |
| browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection | Viewer exact replaced v4 inspection and narrow geometry          |     0.396 |    0.567 |
| inspects exact history and preserves links with keyboard operation at native 200% zoom                      | real API historical prerequisite                                 |     0.211 |    0.208 |
| inspects exact history and preserves links with keyboard operation at native 200% zoom                      | native zoom exact historical browser journey                     |     6.392 |    8.510 |
| manual synthetic source review, excerpt revisions and captured-source retirement                            | browser manual source lifecycle, excerpt and claim setup         |     5.547 |    6.984 |
| Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry           | real API historical prerequisite                                 |     0.590 |    0.549 |
| Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry           | Viewer historical v1 keyboard, provenance, axe, denial and retry |     3.948 |    4.945 |
