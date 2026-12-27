import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { applyDependencyPatches } from "./apply-dependency-patches.mjs";

if (!process.env.npm_execpath)
  throw new Error("Run through npm run check:security.");
const patches = await applyDependencyPatches({ checkOnly: true });
const result = spawnSync(
  process.execPath,
  [process.env.npm_execpath, "audit", "--json"],
  { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
);
if (result.error) throw result.error;
let audit;
try {
  audit = JSON.parse(result.stdout);
} catch {
  throw new Error(
    "The npm audit service did not return a valid report. Retry when available.",
  );
}
if (audit.error || !audit.metadata)
  throw new Error(
    "npm audit could not complete. No security result was accepted.",
  );
await writeFile(
  "artifacts/phase-7/dependency-audit-after.json",
  JSON.stringify(audit, null, 2) + "\n",
);
const localMitigations = {
  "GHSA-86w9-cpqp-85rv": "node-forge",
  "GHSA-vfj7-8cjw-p6xm": "braces",
};
const findings = Object.values(audit.vulnerabilities || {}).flatMap((item) =>
  item.via
    .filter((via) => typeof via === "object")
    .map((via) => ({ package: item.name, advisory: via.url.split("/").pop() })),
);
const unknown = findings.filter(
  (item) =>
    localMitigations[item.advisory] !== item.package ||
    !patches.some((patch) => patch.package === item.package),
);
const report = {
  checkedAt: new Date().toISOString(),
  rawNpmCounts: audit.metadata.vulnerabilities,
  publishedFixes: { "decode-uri-component": "0.5.0", uuid: "11.1.1" },
  localMitigations: findings.filter((item) => !unknown.includes(item)),
  unmitigatedFindings: unknown,
  verifiedPatchFiles: patches,
  note: "Raw npm findings remain because braces/node-forge have no published fixed version. Local patches are verified by source hashes and regression tests; these findings are not claimed as removed from npm audit.",
};
await writeFile(
  "artifacts/phase-7/security-resolution.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    {
      rawNpmCounts: report.rawNpmCounts,
      locallyMitigatedAdvisories: report.localMitigations,
      unmitigatedFindings: unknown,
    },
    null,
    2,
  ),
);
if (unknown.length) process.exitCode = 1;
