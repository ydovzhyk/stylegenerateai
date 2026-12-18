import Text from '@/components/shared/text/Text'
import GenerationLoadPanel from '@/components/admin/generation-load/GenerationLoadPanel'

export const metadata = {
  title: 'Generation Load | AI Style Generator',
  description: 'Live generation queue and server load metrics for admins',
}

export default function GenerationLoadPage() {
  return (
    <div>
      <div className="mb-5 max-w-3xl sm:mb-6">
        <Text
          as="p"
          variant="caption"
          color="faint"
          className="mb-3 uppercase tracking-[0.24em] text-primary-soft"
        >
          admin · load
        </Text>

        <Text
          as="h1"
          variant="h1"
          color="white"
          caseMode="sentence"
          className="max-w-[92%] sm:max-w-none"
        >
          Generation load
        </Text>

        <Text
          as="p"
          variant="body"
          color="muted"
          caseMode="sentence"
          className="mt-3 max-w-2xl text-sm leading-6 sm:text-base"
        >
          Live load plus saved history: peak and average concurrent generations
          for the last hour and 24 hours, and a per-minute table kept for 30
          days. You do not need to keep this page open.
        </Text>
      </div>

      <GenerationLoadPanel />
    </div>
  )
}
