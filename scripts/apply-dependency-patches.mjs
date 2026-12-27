import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const digest = (text) => createHash("sha256").update(text).digest("hex");

export function patchedSource(original, patch) {
  const normalized = original?.replace(/\r\n/g, "\n") ?? null;
  const currentHash = normalized === null ? null : digest(normalized);
  if (currentHash === patch.patchedSha256) return normalized;
  if (currentHash !== patch.originalSha256)
    throw new Error(
      `Security patch source changed: ${patch.package}/${patch.file}. Review before updating the pinned hashes.`,
    );
  let result = patch.content ?? normalized;
  for (const [from, to] of patch.replacements || [])
    result = result.split(from).join(to);
  if (digest(result) !== patch.patchedSha256)
    throw new Error(`Security patch hash mismatch: ${patch.file}`);
  return result;
}

export async function applyDependencyPatches({
  checkOnly = false,
  root = projectRoot,
} = {}) {
  const patches = JSON.parse(
    await readFile(
      resolve(projectRoot, "security/dependency-patches.json"),
      "utf8",
    ),
  );
  const lock = JSON.parse(
    await readFile(resolve(root, "package-lock.json"), "utf8"),
  );
  const planned = [];
  for (const patch of patches) {
    const locations = Object.entries(lock.packages).filter(
      ([location]) =>
        location === `node_modules/${patch.package}` ||
        location.endsWith(`/node_modules/${patch.package}`),
    );
    if (!locations.length)
      throw new Error(`Security patch target missing: ${patch.package}`);
    for (const [location] of locations) {
      const installed = JSON.parse(
        await readFile(resolve(root, location, "package.json"), "utf8"),
      );
      if (installed.version !== patch.version)
        throw new Error(
          `Security patch version changed: ${patch.package}. Review the new version first.`,
        );
      const target = resolve(root, location, patch.file);
      const before = await readFile(target, "utf8").catch((error) => {
        if (error.code === "ENOENT" && patch.content) return null;
        throw error;
      });
      const after = patchedSource(before, patch);
      planned.push({
        target,
        before,
        after,
        package: patch.package,
        file: patch.file,
        sha256: patch.patchedSha256,
      });
    }
  }
  // Validate the entire plan before modifying any installed package.
  if (
    checkOnly &&
    planned.some((item) => item.before?.replace(/\r\n/g, "\n") !== item.after)
  )
    throw new Error(
      "Dependency security patches are missing. Run npm install before building.",
    );
  if (!checkOnly)
    for (const item of planned) {
      if (item.before?.replace(/\r\n/g, "\n") !== item.after)
        await writeFile(item.target, item.after);
    }
  return planned.map(({ package: name, file, sha256 }) => ({
    package: name,
    file,
    sha256,
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = await applyDependencyPatches({
    checkOnly: process.argv.includes("--check"),
  });
  console.log(
    `Verified ${result.length} pinned dependency security patch files.`,
  );
}
