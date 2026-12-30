import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import manifest from "./manifest.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

execFileSync(process.execPath, [path.join(root, "animation/components/generate-component-manifest.mjs")], { stdio: "inherit" });

manifest.build().then((manifest) => {
    const hash = manifest.hash;
    console.log("Manifest built successfully!", hash);
    console.log(manifest);
});
