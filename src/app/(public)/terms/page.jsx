import LegalDocument from '@/components/legal/LegalDocument'

export const metadata = {
  title: 'Terms of Service | AI Style Generator',
  description: 'Terms of Service for AI Style Generator.',
}

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="legal · terms"
      title="Terms of Service"
      intro="These Terms explain how you may use AI Style Generator. By using the site or creating an account, you agree to them. Operator and payment details may be updated as the business setup is finalized."
      sections={[
        {
          title: 'Who we are',
          paragraphs: [
            'The service is provided by AI Style Generator. For questions, email stylegenerateai@gmail.com. Legal entity and billing details will be added when paid checkout goes live.',
          ],
        },
        {
          title: 'The service',
          paragraphs: [
            'AI Style Generator is an online AI photo studio. You can use tools such as Create Your Look, Photo Lab, Imagine, Animate, and related features to create or edit images and short clips from prompts and uploads.',
            'Features, limits, and pricing may change while the product is in active development. Draft pricing on the Pricing page is not a permanent offer until checkout is enabled.',
          ],
        },
        {
          title: 'Accounts, guests, and generations',
          paragraphs: [
            'You may use some features as a guest (visitor) or after registering. Free plans include a limited generation wallet. Paid packs, when available, add generations to your wallet.',
            'You are responsible for activity under your account and for keeping login details safe. Do not share accounts or try to bypass plan limits, usage checks, or safety filters.',
          ],
        },
        {
          title: 'Your content',
          bullets: [
            'You keep rights to photos and other materials you upload, to the extent you already own them.',
            'You confirm you have the right to upload and process that content with our tools.',
            'You grant AI Style Generator a limited license to host, process, and display your content as needed to run the service (including sending it to AI providers that power generation).',
            'Do not upload illegal content, content that infringes others’ rights, or content you are not allowed to share.',
          ],
        },
        {
          title: 'AI providers and safety',
          paragraphs: [
            'Outputs are generated through third-party AI provider APIs. Those providers publish usage policies that prohibit many categories of harmful use - including sexual content involving minors, child sexual abuse material, non-consensual intimate imagery, and other disallowed or abusive requests. We rely on those provider safeguards in addition to our own checks.',
            'Every photo you upload is screened with an automated moderation check before it can be used for generation. Flagged uploads are blocked. Providers may also refuse or interrupt a generation that violates their safety systems.',
            'Result quality depends heavily on your inputs. For the best outcome, upload a clear, well-lit face or reference photo of good quality - sharp focus, face visible, without heavy blur, heavy filters, or extreme occlusion. Poor source photos usually lead to weaker generations. We do not guarantee a specific likeness, commercial fitness, or uninterrupted availability. Outputs can still be imperfect, unexpected, or similar to other results. You are responsible for how you use generated results, including any further sharing or publication.',
          ],
        },
        {
          title: 'Acceptable use',
          bullets: [
            'Do not misuse the service, attack our systems, scrape at abusive scale, or reverse engineer protected parts of the product.',
            'Do not request or upload content that is illegal, that sexualizes minors, that creates non-consensual intimate imagery, or that otherwise violates our rules or our AI providers’ usage policies.',
            'Do not attempt to bypass upload checks, generation filters, plan limits, or safety systems.',
            'We may suspend or limit access if we detect abuse, unpaid misuse of free limits, or safety risks.',
          ],
        },
        {
          title: 'Payments',
          paragraphs: [
            'Paid checkout is coming soon. Until then, free generation limits apply as shown in the product. When payments launch, refund, tax, and billing terms will be updated here.',
          ],
        },
        {
          title: 'Disclaimer and liability',
          paragraphs: [
            'The service is provided “as is” and “as available.” To the fullest extent allowed by law, AI Style Generator is not liable for indirect or consequential losses, lost profits, or damages arising from AI output quality, downtime, or third-party provider issues.',
          ],
        },
        {
          title: 'Changes',
          paragraphs: [
            'We may update these Terms as the product and business setup evolve. Continued use after an update means you accept the revised Terms. Material changes will be reflected by the “Last updated” date on this page.',
          ],
        },
        {
          title: 'Contact',
          paragraphs: [
            'Questions about these Terms: stylegenerateai@gmail.com.',
          ],
        },
      ]}
    />
  )
}
