# Original independent Stage4A review archive

This preserves the18 November2026 independent read-only review at baseline `1c38cb14e4756181650b1cce2775c0b9edd18456`, separately from later fix verification. Start with [the unchanged report](REPORT.md). Findings describe the original baseline, not the corrected implementation. Its test-only provider/positive-policy fixture is artificial and is not a live provider or shipped authoritative demo evidence.

All original top-level review files are preserved. Large JSON request/polling logs use deterministic lossless gzip (mtime0); decompress their `.json.gz` names to the original `.json` names in a disposable review directory to use archived harness scripts. No values or polling observations were removed. Browser caches, dependencies and profile directories are not included. Debug/initial failed harness evidence remains alongside the successful phased results; the report explains their limits. No original source cache files were changed.

[Manifest](archive-manifest.json) records original/archive hashes, sizes and successful byte-equality/decompression checks. Plain-text files may be normalized to LF by repository attributes; a separate repository-LF hash records that representation. PNG and gzip archive bytes remain exact. Archived absolute paths and loopback URLs identify the original isolated session, not running services or durable records. The scripts are historical evidence, not new application or setup commands.

The new corrections, regression runs and hosted results are documented separately in [fix verification](../acceptance-fixes-2026-11-18/README.md). Neither archive nor automated verification is human screen-reader/comprehension acceptance.
