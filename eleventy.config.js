import Image from "@11ty/eleventy-img";
import path from "node:path";
import fs from "node:fs";

export default function (eleventyConfig) {
  // Files copied straight to the site (site art, stylesheet, small script)
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addWatchTarget("src/css/");

  // Full-screen interactive pieces for The Lab, copied as they are
  eleventyConfig.addPassthroughCopy({ "apps/lab": "lab" });

  // Entries in one Lab section, newest first
  eleventyConfig.addFilter("inSection", (entries, slug) =>
    entries.filter((e) => e.section === slug).sort((a, b) => b.date.localeCompare(a.date))
  );

  // Curly quotes in markdown text
  eleventyConfig.amendLibrary("md", (md) => md.set({ typographer: true }));

  // {% photo "/images/x.jpg", "alt text", { class, sizes, widths, priority } %}
  // Photos live in src/images (the Pages CMS media folder). The originals are
  // never published: each one is resized to web-friendly WebP files in /img/.
  eleventyConfig.addAsyncShortcode("photo", async function (src, alt, opts = {}) {
    if (!src) return "";
    const file = path.join("src", String(src).replace(/^\/+/, ""));
    if (!fs.existsSync(file)) {
      throw new Error(`Photo not found: ${file} (used in ${this.page?.inputPath})`);
    }
    const metadata = await Image(file, {
      widths: opts.widths || [640, 1280],
      formats: ["webp"],
      outputDir: "./_site/img/",
      urlPath: "/img/",
      sharpWebpOptions: { quality: 78 },
    });
    return Image.generateHTML(metadata, {
      alt: alt || "",
      sizes: opts.sizes || "100vw",
      loading: opts.priority ? "eager" : "lazy",
      decoding: "async",
      ...(opts.class ? { class: opts.class } : {}),
    });
  });

  // "JUL 2026" for the vertical date rail
  eleventyConfig.addFilter("railDate", (value) => {
    const d = new Date(value);
    const month = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase();
    return `${month}\u00a0${d.getUTCFullYear()}`;
  });

  // Minutes to read, from the rendered post HTML
  eleventyConfig.addFilter("readTime", (html = "") => {
    const words = String(html).replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  });

  // Scuba pages in the order set by each page's "order" field
  eleventyConfig.addCollection("scubaPages", (api) =>
    api.getFilteredByTag("scuba").sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99))
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
}
