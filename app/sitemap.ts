import { execFileSync } from "node:child_process";
import type { MetadataRoute } from "next";
import { getAllConceptSlugs } from "@/lib/concept-loader";
import { SITE_URL, contentUrl, hreflangAlternates } from "@/lib/seo";
import { SUPPORTED_LOCALES } from "@/lib/types";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getAllConceptSlugs();
  const locales = SUPPORTED_LOCALES.map(({ code }) => code);
  function modified(...paths: string[]) {
    const date = execFileSync(
      "git",
      ["--literal-pathspecs", "log", "-1", "--format=%cI", "--", ...paths],
      { encoding: "utf8" }
    ).trim();
    return date || undefined;
  }

  const indexPages: MetadataRoute.Sitemap = locales.map((locale) => ({
    url: contentUrl(locale, "/concepts"),
    lastModified: modified(
      "app/(content)/[locale]/concepts/page.tsx",
      `content/concepts/${locale}`
    ),
    changeFrequency: "weekly",
    priority: 0.9,
    alternates: { languages: hreflangAlternates("/concepts") },
  }));

  const conceptPages: MetadataRoute.Sitemap = locales.flatMap((locale) =>
    slugs.map((slug) => ({
      url: contentUrl(locale, `/concepts/${slug}`),
      lastModified: modified(
        `content/concepts/${locale}/${slug}.mdx`,
        "app/(content)/[locale]/concepts/[slug]/page.tsx",
        "content/tutorials.json"
      ),
      changeFrequency: "monthly" as const,
      priority: 0.8,
      alternates: { languages: hreflangAlternates(`/concepts/${slug}`) },
    }))
  );

  return [
    {
      url: SITE_URL,
      lastModified: modified(
        "app/(playground)",
        "components",
        "content/examples"
      ),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    ...indexPages,
    ...conceptPages,
  ];
}
