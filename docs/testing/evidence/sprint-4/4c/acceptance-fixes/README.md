# Stage4C acceptance corrections

[Original independent review](independent-review/REPORT.md) records the failures at ed1e986bb0c818054da41c56dbde6d2aa120426c. The report and supporting scripts, JSON and screenshots are preserved verbatim. [Provenance](independent-review/provenance.json) records raw source hashes. Existing Git attributes normalize text line endings, so captured raw hashes describe the source bytes. Original cache files remain intact. Historical report links and source line references describe the baseline layout.

[New fix verification](verification/README.md) records the corrected API/browser observations, focused scripts, actual environment and full-gate results. These are implementation checks, separate from the earlier independent review and outstanding founder/human/provider/outcome acceptance.

See ADR0014 and HANDOVER for actual contract changes, failure/recovery semantics and simple Windows recheck steps. New comparator input is a retained historical case-only projection, new report lineage excludes future origins, baseline candidate totals reconcile, thresholds use exact fractions, revoked release recovery uses a scoped Steward cursor, and write/response audit occurs before commit. Real default release remains blocked.
