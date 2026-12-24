import fs from "node:fs";

export default function () {
  const { sections, entries } = JSON.parse(fs.readFileSync("src/_data/lab.json", "utf8"));
  return sections.filter((s) => entries.some((e) => e.section === s.slug));
}
