// Bind shared components to English at compile time without mutable request state.
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  existsSync,
  watch,
} from "node:fs";
const root = "src/generated/en";
function emit(file, source) {
  const target = root + "/" + file;
  if (!existsSync(target) || readFileSync(target, "utf8") !== source)
    writeFileSync(target, source);
}
function compile() {
  for (const dir of ["lib", "components"])
    mkdirSync(root + "/" + dir, { recursive: true });
  for (const key of ["pages", "guide", "locale"])
    emit("lib/" + key + ".ts", 'export * from "@/i18n/' + key + '.en";\n');
  for (const file of [
    "lib/club.ts",
    "lib/navigation.ts",
    "lib/memberships.ts",
    "lib/seo.ts",
    ...readdirSync("src/components")
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => "components/" + f),
  ]) {
    const s = readFileSync("src/" + file, "utf8").replace(
      /from (["'])@\/lib\/(club|guide|locale|memberships|pages|navigation|seo)\1/g,
      "from $1@/generated/en/lib/$2$1",
    );
    emit(file, s);
  }
}
compile();
if (process.argv.includes("--watch"))
  for (const folder of ["src/components", "src/lib"]) watch(folder, compile);
