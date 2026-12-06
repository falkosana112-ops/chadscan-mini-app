import { cp, mkdir, readdir, access, stat } from "node:fs/promises";
import { resolve, join } from "node:path";

const source = resolve("node_modules/@mediapipe/tasks-vision/wasm");
const target = resolve("public/mediapipe/wasm");
await access(source);
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true, force: true });
const files = await readdir(target);
const required = files.filter(name => /\.wasm$/.test(name));
if (!required.length) throw new Error("MediaPipe WASM files were not found");
for (const name of required) {
  const info = await stat(join(target, name));
  if (!info.isFile() || !info.size) throw new Error("Invalid WASM asset: " + name);
}
console.log("MediaPipe WASM assets ready:", required.join(", "));