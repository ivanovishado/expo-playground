import tutorials from "@/content/tutorials.json";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  loadConceptCardCached,
  getAllConceptSlugs,
} from "@/lib/concept-loader";
import { CATEGORY_CONFIG, CATEGORY_LABELS } from "@/lib/categories";
import { SITE_NAME, contentUrl, hreflangAlternates } from "@/lib/seo";
import type { Locale } from "@/lib/types";
import { SUPPORTED_LOCALES } from "@/lib/types";

const VALID_LOCALES = new Set(SUPPORTED_LOCALES.map((l) => l.code));

const UI_TEXT: Record<
  Locale,
  {
    concepts: string;
    tryInPlayground: string;
    seeInAction: string;
    expoDocsLink: string;
  }
> = {
  en: {
    concepts: "Concepts",
    tryInPlayground: "Try in Playground",
    seeInAction:
      "See this concept in action with interactive code highlighting",
    expoDocsLink: "Official Expo Documentation",
  },
  es: {
    concepts: "Conceptos",
    tryInPlayground: "Probar en el Playground",
    seeInAction:
      "Ve este concepto en acción con resaltado interactivo de código",
    expoDocsLink: "Documentación Oficial de Expo",
  },
};

export async function generateStaticParams() {
  const slugs = await getAllConceptSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!VALID_LOCALES.has(locale as Locale)) return {};
  const card = await loadConceptCardCached(slug, locale as Locale);
  if (!card) return {};

  const isEs = locale === "es";
  const title = isEs
    ? `${card.title} en React Native`
    : `${card.title} in React Native`;
  const description =
    tutorials[slug as keyof typeof tutorials][locale as Locale];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: contentUrl(locale, `/concepts/${slug}`),
      siteName: SITE_NAME,
      type: "article",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    alternates: {
      canonical: contentUrl(locale, `/concepts/${slug}`),
      languages: hreflangAlternates(`/concepts/${slug}`),
    },
  };
}

interface JsonLd {
  "@context": string;
  "@type": string;
  headline: string;
  description: string;
  inLanguage: string;
  author: { "@type": string; name: string };
  proficiencyLevel: string;
  programmingLanguage: string;
  url: string;
}

function JsonLdScript({ data }: { data: JsonLd }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export default async function ConceptPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!VALID_LOCALES.has(locale as Locale)) notFound();
  const loc = locale as Locale;
  const card = await loadConceptCardCached(slug, loc);
  if (!card) notFound();

  const config = CATEGORY_CONFIG[card.category] ?? CATEGORY_CONFIG.basics;
  const text = UI_TEXT[loc] ?? UI_TEXT.en;

  const tutorial = tutorials[slug as keyof typeof tutorials];
  const related = await Promise.all(
    tutorial.related.map((id) => loadConceptCardCached(id, loc))
  );
  const jsonLd: JsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: card.title,
    description: tutorial[loc],
    inLanguage: locale,
    author: {
      "@type": "Organization",
      name: SITE_NAME,
    },
    proficiencyLevel: "Beginner",
    programmingLanguage: "TypeScript",
    url: contentUrl(locale, `/concepts/${slug}`),
  };

  return (
    <>
      <JsonLdScript data={jsonLd} />
      <main className="mx-auto max-w-2xl px-4 py-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 text-sm text-text-tertiary"
        >
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-text-secondary">
                {loc === "es" ? "Inicio" : "Home"}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/${locale}/concepts`}
                className="hover:text-text-secondary"
              >
                {text.concepts}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span
                className="rounded-md px-1.5 py-0.5 text-xs font-medium capitalize"
                style={{
                  color: `var(${config.cssVar})`,
                  backgroundColor: `color-mix(in srgb, var(${config.cssVar}) 10%, transparent)`,
                }}
              >
                {CATEGORY_LABELS[loc][card.category]}
              </span>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-text-primary">{card.title}</li>
          </ol>
          <Link
            className="mt-2 inline-block text-accent hover:underline"
            href={`/${locale === "es" ? "en" : "es"}/concepts/${slug}`}
            hrefLang={locale === "es" ? "en" : "es"}
          >
            {locale === "es" ? "Read in English" : "Leer en español"}
          </Link>
        </nav>

        {/* Main content */}
        <article>
          <div className="concept-prose">{card.content}</div>

          <section className="mt-8">
            <h2 className="font-semibold">
              {loc === "es" ? "Tutoriales relacionados" : "Related tutorials"}
            </h2>
            <ul className="mt-2 flex flex-wrap gap-4">
              {related.map(
                (item) =>
                  item && (
                    <li key={item.slug}>
                      <Link
                        className="text-accent hover:underline"
                        href={`/${loc}/concepts/${item.slug}`}
                      >
                        {item.title}
                      </Link>
                    </li>
                  )
              )}
            </ul>
          </section>

          {/* CTA to playground */}
          <div className="mt-8 rounded-lg border border-border bg-surface-raised p-6 text-center">
            <p className="mb-3 text-sm text-text-secondary">
              {text.seeInAction}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              {text.tryInPlayground}
            </Link>
          </div>

          {/* Expo docs link */}
          <div className="mt-4 text-center">
            <a
              href={card.expoDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-accent hover:text-accent-hover hover:underline"
            >
              {text.expoDocsLink} ↗
            </a>
          </div>
        </article>
      </main>
    </>
  );
}
