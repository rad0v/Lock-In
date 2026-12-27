# Dependency security — 16 October 2026

The current lockfile reports **15 npm advisories** (11 moderate, 3 high and 1 critical). The affected `braces` and `node-forge` versions have local patches. The raw npm count remains visible and is not described as clean.

| Package / advisory | Treatment | Evidence |
| --- | --- | --- |
| braces 3.0.3 — [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) | No published fixed version found. Locally bound parser nesting and validate AST depth/cycles iteratively before recursive compile/expand/stringify. | Deep string and AST input and cycles reject with a controlled error; normal glob expansion/escaping works. |
| node-forge 1.4.6 — [GHSA-86w9-cpqp-85rv](https://github.com/advisories/GHSA-86w9-cpqp-85rv) | No published fixed version found. Locally require one algorithm OID with at most one empty NULL parameter, rejecting extra nested DigestAlgorithm elements. | Valid SHA-256 signatures with/without NULL verify; extra elements, nonempty NULL and nested parameters reject; wrong digest fails. |

The remaining affected dependencies are reached through build tools. Neither patched package appears in the final Android runtime source map (`artifacts/phase-7/final-bundle-check.json`). Do not infer exploitability of every affected parent from the raw path count.

## Reproducible patching and checks

`security/dependency-patches.json` records exact package versions, original and patched SHA-256 hashes, and small source replacements. `npm install`/`npm ci` applies all six files through `postinstall`. Every copy found in the lockfile is checked. The vulnerable `query-string` release is no longer in the dependency tree. An unexpected package version or source hash fails installation instead of guessing how to patch it. The EAS post-install build guard independently verifies the installed patch hashes.

```powershell
npm run check:dependency-patches
npm run check:security
npm test
```

The security audit command queries npm, saves the unmodified report, verifies patch hashes, and fails on any new or unmitigated advisory. Passing that command means the currently reported cases are covered by the recorded mitigations; it does not mean npm audit reports zero findings or that the application is free of vulnerabilities.

Evidence: `artifacts/phase-7/dependency-audit-after.json` and `security-resolution.json`. Patches modify installed dependency files without changing upstream package versions, registry integrity records or licenses. They are temporary maintenance work until official fixed versions are available. When upgrading these packages, review/remove the relevant patches and overrides, rerun security regressions, regenerate native config and test the app. Do not use a forced SDK downgrade to reduce the audit count.
