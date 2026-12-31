import { execFileSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const stage = mkdtempSync(join(tmpdir(), "short-news-api-"));
const stamp = new Date()
  .toISOString()
  .slice(0, 19)
  .replace(/[-:]/g, "")
  .replace("T", "_");
const output = resolve("dist", `short_news_api_${stamp}.zip`);
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
function write(path, data) {
  const target = join(stage, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
}
try {
  if (process.argv.includes("--supabase-ca")) {
    const ca = new X509Certificate(readFileSync(".local-db/supabase.crt"));
    if (!ca.ca) throw Error("Expected a CA certificate");
    // Serialize only the public certificate, never the input file or a key.
    write("supabase.crt", ca.toString());
  }
  const files = execFileSync(
    "git",
    [
      "ls-files",
      "apps/api/src",
      "packages/contracts/index.ts",
      "shared/archive.ts",
    ],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n");
  for (const path of files) {
    if (path.endsWith(".ts") && !path.endsWith(".test.ts"))
      write(path, readFileSync(path));
  }
  const dependencies = {
    ...read("apps/api/package.json").dependencies,
    ...read("packages/contracts/package.json").dependencies,
  };
  delete dependencies["@short-news/contracts"];
  for (const name of Object.keys(dependencies))
    dependencies[name] = read(`node_modules/${name}/package.json`).version;
  dependencies["@short-news/contracts"] = "file:packages/contracts";
  write(
    "packages/contracts/package.json",
    JSON.stringify({
      name: "@short-news/contracts",
      version: "0.1.0",
      type: "module",
      exports: "./index.ts",
    }),
  );
  write(
    "package.json",
    JSON.stringify(
      {
        name: "short-news-api",
        version: "0.1.0",
        private: true,
        type: "module",
        engines: { node: "24.x" },
        scripts: { start: "node server.js" },
        dependencies,
      },
      null,
      2,
    ),
  );
  write(
    "server.js",
    'process.env.HOST ||= "0.0.0.0";\nprocess.argv.push("--live");\nawait import("./apps/api/src/index.ts");\n',
  );
  execFileSync(
    "npm",
    [
      "install",
      "--package-lock-only",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
    ],
    { cwd: stage },
  );
  mkdirSync(dirname(output), { recursive: true });
  execFileSync("zip", ["-q", "-r", output, "."], { cwd: stage });
  console.log(output);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
