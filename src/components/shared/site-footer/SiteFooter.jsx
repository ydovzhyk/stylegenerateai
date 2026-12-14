'use client'

import Link from 'next/link'
import Text from '@/components/shared/text/Text'

export default function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-primary/10 bg-black/20">
      <div className="container-app flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Text
          as="p"
          variant="caption"
          color="faint"
          caseMode="sentence"
          className="text-xs leading-5"
        >
          © {year} AI Style Generator.
        </Text>

        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link
            href="/terms"
            className="text-white/65 transition hover:text-white"
          >
            Terms
          </Link>
          <Link
            href="/privacy"
            className="text-white/65 transition hover:text-white"
          >
            Privacy
          </Link>
          <Link
            href="/pricing"
            className="text-white/65 transition hover:text-white"
          >
            Pricing
          </Link>
          <a
            href="mailto:stylegenerateai@gmail.com"
            className="text-white/65 transition hover:text-white"
          >
            Contact
          </a>
        </nav>
      </div>
    </footer>
  )
}
