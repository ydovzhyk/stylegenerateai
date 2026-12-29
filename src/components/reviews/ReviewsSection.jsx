'use client'

import { useState } from 'react'
import Text from '@/components/shared/text/Text'
import ReviewForm from './ReviewForm'
import ReviewsFeed from './ReviewsFeed'

export default function ReviewsSection() {
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <section id="reviews" className="flex flex-col gap-8">
      <div className="max-w-3xl">
        <Text
          as="h2"
          variant="h1"
          color="white"
          caseMode="sentence"
          className="max-w-[92%] sm:max-w-none"
        >
          Reviews
        </Text>
        <Text
          as="p"
          variant="body"
          color="muted"
          caseMode="sentence"
          className="mt-3 max-w-2xl text-sm leading-6 sm:text-base"
        >
          Share your result with a short review. Photos and a short video are
          optional.
        </Text>
      </div>

      <ReviewForm
        onSubmitted={(data) => {
          if (data?.published) setRefreshKey((value) => value + 1)
        }}
      />

      <ReviewsFeed refreshKey={refreshKey} />
    </section>
  )
}
