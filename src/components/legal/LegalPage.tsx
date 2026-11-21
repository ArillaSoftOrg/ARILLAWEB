import { Fragment } from 'react';
import { CorporatePageHero } from '@/components/corporate/CorporatePageHero';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { COOKIE_CATEGORIES, COOKIE_ENTRIES } from '@/lib/cookie-config';
import {
  LEGAL_LAST_UPDATED,
  LEGAL_PAGES_READY,
  LEGAL_PATHS,
  PLACEHOLDER_PATTERN,
  type LegalDocId,
} from '@/lib/legal/config';
import { LEGAL_DOCUMENTS, type LegalSection } from '@/lib/legal/content';

const STORAGE_LABELS: Record<string, string> = {
  cookie: 'Çerez',
  localStorage: 'Yerel Depolama',
  sessionStorage: 'Oturum Depolama',
};

/** Highlights every `[DOLDURULACAK: …]` / `[DOĞRULANACAK: …]` marker so none is missed. */
function WithPlaceholders({ text }: { text: string }) {
  return (
    <>
      {text.split(PLACEHOLDER_PATTERN).map((part, i) =>
        i % 2 === 1 ? (
          <mark
            key={i}
            className="rounded bg-yellow-200 px-1 font-medium text-yellow-950"
            data-legal-placeholder
          >
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function CookieTable() {
  return (
    <div className="mt-6 space-y-8">
      {COOKIE_CATEGORIES.map((category) => {
        const entries = COOKIE_ENTRIES.filter((entry) => entry.category === category.id);
        return (
          <div key={category.id}>
            <h3 className="font-home-sans text-base font-semibold text-home-fg">{category.label}</h3>
            <p className="font-home-sans mt-1 text-sm text-home-text-secondary">{category.description}</p>
            <div className="mt-3 overflow-x-auto rounded-home-lg border border-home-border">
              <table className="font-home-sans w-full min-w-[640px] text-left text-sm">
                <thead className="bg-home-surface text-home-text-muted">
                  <tr>
                    {['Ad', 'Tür', 'Alan', 'Süre', 'Amaç'].map((h) => (
                      <th key={h} className="px-4 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-home-text-secondary">
                  {entries.map((entry) => (
                    <tr key={entry.name} className="border-t border-home-border align-top">
                      <td className="px-4 py-2 font-mono text-xs text-home-fg">{entry.name}</td>
                      <td className="px-4 py-2">{STORAGE_LABELS[entry.type] ?? entry.type}</td>
                      <td className="px-4 py-2">{entry.domain}</td>
                      <td className="px-4 py-2">{entry.duration}</td>
                      <td className="px-4 py-2">{entry.description}</td>
                    </tr>
                  ))}
                  {entries.length === 0 && (
                    <tr className="border-t border-home-border">
                      <td colSpan={5} className="px-4 py-2">
                        Bu kategori için tanımlı kayıt yok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Section({ section }: { section: LegalSection }) {
  return (
    <section id={section.id} className="scroll-mt-24">
      <h2 className="font-home-sans text-xl font-semibold tracking-[-0.01em] text-home-fg sm:text-2xl">
        {section.heading}
      </h2>
      {section.paragraphs?.map((p, i) => (
        <p key={i} className="font-home-sans mt-3 text-[15px] leading-7 text-home-text-secondary">
          <WithPlaceholders text={p} />
        </p>
      ))}
      {section.bullets && (
        <ul className="mt-3 list-disc space-y-2 pl-5">
          {section.bullets.map((b, i) => (
            <li key={i} className="font-home-sans text-[15px] leading-7 text-home-text-secondary">
              <WithPlaceholders text={b} />
            </li>
          ))}
        </ul>
      )}
      {section.cookieTable && <CookieTable />}
    </section>
  );
}

export function LegalPage({ docId }: { docId: LegalDocId }) {
  const doc = LEGAL_DOCUMENTS[docId];

  return (
    <>
      <BreadcrumbJsonLd
        items={[{ label: 'Anasayfa', href: '/' }, { label: doc.title, href: LEGAL_PATHS[docId] }]}
      />
      <CorporatePageHero eyebrow={doc.eyebrow} title={doc.title} description={doc.description} />

      <section className="bg-home-bg py-12 sm:py-16">
        <div className="mx-auto max-w-[820px] px-5 sm:px-6 lg:px-8">
          {!LEGAL_PAGES_READY && (
            <div
              role="note"
              className="font-home-sans mb-10 rounded-home-lg border border-yellow-400 bg-yellow-50 p-4 text-sm text-yellow-950"
            >
              <strong>Taslak.</strong> Bu sayfa henüz yayına hazır değildir. Sarı ile işaretli alanlar
              doldurulacak veya doğrulanacak bilgilerdir. Sayfa arama motorlarına kapalıdır.
            </div>
          )}

          <p className="font-home-sans text-sm text-home-text-muted">
            Son güncelleme: <WithPlaceholders text={LEGAL_LAST_UPDATED} />
          </p>

          <div className="mt-8 space-y-10">
            {doc.sections.map((section) => (
              <Section key={section.id} section={section} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
