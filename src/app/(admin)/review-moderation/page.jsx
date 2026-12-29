import Text from '@/components/shared/text/Text'
import ReviewModerationPanel from '@/components/admin/review-moderation/ReviewModerationPanel'

export const metadata = {
  title: 'Review Moderation | AI Style Generator',
  description: 'Reviews that did not pass automatic AI review',
}

export default function ReviewModerationPage() {
  return (
    <div>
      <div className="mb-5 max-w-3xl sm:mb-6">
        <Text
          as="p"
          variant="caption"
          color="faint"
          className="mb-3 uppercase tracking-[0.24em] text-primary-soft"
        >
          admin · reviews
        </Text>

        <Text
          as="h1"
          variant="h1"
          color="white"
          caseMode="sentence"
          className="max-w-[92%] sm:max-w-none"
        >
          Review moderation
        </Text>

        <Text
          as="p"
          variant="body"
          color="muted"
          caseMode="sentence"
          className="mt-3 max-w-2xl text-sm leading-6 sm:text-base"
        >
          Only reviews that failed AI review wait here. Publish the ones that
          are safe to show, or reject the rest.
        </Text>
      </div>

      <ReviewModerationPanel />
    </div>
  )
}
