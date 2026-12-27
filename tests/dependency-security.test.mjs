import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  generateKeyPairSync,
  privateEncrypt,
  constants,
  createHash,
} from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  applyDependencyPatches,
  patchedSource,
} from "../scripts/apply-dependency-patches.mjs";
const require = createRequire(import.meta.url);

test("all installed security patches are present and unexpected source changes fail closed", async () => {
  assert.equal((await applyDependencyPatches({ checkOnly: true })).length, 6);
  const patches = JSON.parse(
    await readFile("security/dependency-patches.json", "utf8"),
  );
  for (const patch of patches)
    assert.throws(
      () => patchedSource("unexpected upstream change", patch),
      /source changed/,
    );
});

test("the vulnerable query-string release is absent from the dependency lock", async () => {
  const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
  assert.equal(
    Object.keys(lock.packages).some((location) =>
      /(?:^|\/)node_modules\/query-string$/.test(location),
    ),
    false,
  );
});

test("braces rejects excessive nesting and cyclic ASTs while preserving normal globs", () => {
  const braces = require("braces");
  assert.deepEqual(braces.expand("src/{app,lib}/{1..2}.ts"), [
    "src/app/1.ts",
    "src/app/2.ts",
    "src/lib/1.ts",
    "src/lib/2.ts",
  ]);
  const deep = "{".repeat(400) + "a,b" + "}".repeat(400);
  for (const fn of [
    braces,
    braces.parse,
    braces.compile,
    braces.expand,
    braces.stringify,
  ])
    assert.throws(() => fn(deep), /LOCKIN_BRACES_DEPTH_LIMIT/);
  let ast = { type: "text", value: "x" };
  for (let i = 0; i < 400; i++) ast = { type: "root", nodes: [ast] };
  const cycle = { type: "root", nodes: [] };
  cycle.nodes.push(cycle);
  for (const fn of [braces.compile, braces.expand, braces.stringify]) {
    assert.throws(() => fn(ast), /LOCKIN_BRACES_DEPTH_LIMIT/);
    assert.throws(() => fn(cycle), /LOCKIN_BRACES_DEPTH_LIMIT/);
  }
  assert.equal(
    braces.stringify(braces.parse("file/\\{literal\\}.js")),
    "file/{literal}.js",
  );
});

test("RSA verification rejects extra nested DigestAlgorithm elements and accepts valid signatures", () => {
  const forge = require("node-forge");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 1024,
  });
  const key = forge.pki.publicKeyFromPem(
    publicKey.export({ type: "spki", format: "pem" }),
  );
  const digest = createHash("sha256")
    .update("LockIn signature regression")
    .digest("binary");
  const a = forge.asn1;
  const node = (type, constructed, value) =>
    a.create(a.Class.UNIVERSAL, type, constructed, value);
  const oid = () =>
    node(a.Type.OID, false, a.oidToDer(forge.oids.sha256).getBytes());
  const nil = () => node(a.Type.NULL, false, "");
  const signature = (parts) => {
    const info = node(a.Type.SEQUENCE, true, [
      node(a.Type.SEQUENCE, true, parts),
      node(a.Type.OCTETSTRING, false, digest),
    ]);
    return privateEncrypt(
      { key: privateKey, padding: constants.RSA_PKCS1_PADDING },
      Buffer.from(a.toDer(info).getBytes(), "binary"),
    ).toString("binary");
  };
  assert.equal(key.verify(digest, signature([oid(), nil()])), true);
  assert.equal(key.verify(digest, signature([oid()])), true);
  assert.throws(
    () => key.verify(digest, signature([oid(), nil(), nil()])),
    /DigestInfo/,
  );
  assert.throws(
    () =>
      key.verify(
        digest,
        signature([oid(), node(a.Type.NULL, false, "garbage")]),
      ),
    /DigestInfo/,
  );
  assert.throws(
    () =>
      key.verify(
        digest,
        signature([oid(), node(a.Type.SEQUENCE, true, [nil()])]),
      ),
    /DigestInfo/,
  );
  assert.equal(
    key.verify(
      createHash("sha256").update("different").digest("binary"),
      signature([oid(), nil()]),
    ),
    false,
  );
});

test("Xcode project UUIDs retain their 24-character format", () => {
  const xcode = require("xcode");
  const project = xcode.project("unused-test.pbxproj");
  project.allUuids = () => [];
  assert.match(project.generateUuid(), /^[A-F0-9]{24}$/);
});
