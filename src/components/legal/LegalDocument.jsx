'use client'

import Text from '@/components/shared/text/Text'

function Section({ title, children }) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm sm:p-6">
      <Text as="h2" variant="h3" color="white" caseMode="sentence">
        {title}
      </Text>
      <div className="mt-4 flex flex-col gap-3 text-sm leading-6 text-white/65">
        {children}
      </div>
    </section>
  )
}

export default function LegalDocument({
  eyebrow = 'legal',
  title,
  intro,
  updatedLabel = 'Last updated',
  updatedDate = 'December 14, 2026',
  sections = [],
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div>
        <Text
          as="p"
          variant="caption"
          color="faint"
          className="mb-3 uppercase tracking-[0.24em] text-primary-soft"
        >
          {eyebrow}
        </Text>

        <Text as="h1" variant="h1" color="white" caseMode="sentence">
          {title}
        </Text>

        <Text
          as="p"
          variant="body"
          color="muted"
          caseMode="sentence"
          className="mt-3 text-sm leading-6 sm:text-base"
        >
          {intro}
        </Text>

        <Text
          as="p"
          variant="caption"
          color="faint"
          caseMode="sentence"
          className="mt-4"
        >
          {updatedLabel}: {updatedDate}
        </Text>
      </div>

      <div className="flex flex-col gap-4">
        {sections.map((section) => (
          <Section key={section.title} title={section.title}>
            {section.paragraphs?.map((paragraph, index) => (
              <p key={`${section.title}-${index}`}>{paragraph}</p>
            ))}
            {section.bullets?.length ? (
              <ul className="flex list-disc flex-col gap-2 pl-5">
                {section.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}
      </div>
    </div>
  )
}
