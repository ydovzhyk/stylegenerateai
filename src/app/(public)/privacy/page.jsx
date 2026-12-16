import LegalDocument from '@/components/legal/LegalDocument'

export const metadata = {
  title: 'Privacy Policy | AI Style Generator',
  description: 'Privacy Policy for AI Style Generator.',
}

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="legal · privacy"
      title="Privacy Policy"
      updatedDate="December 16, 2026"
      intro="This Privacy Policy explains what AI Style Generator collects, how we use it, and the choices you have. Operator and payment details may be updated as the business setup is finalized."
      sections={[
        {
          title: 'Who we are',
          paragraphs: [
            'The service is provided by AI Style Generator. Contact: stylegenerateai@gmail.com. Full legal-entity details will be published when paid checkout goes live.',
          ],
        },
        {
          title: 'What we collect',
          bullets: [
            'Account data you provide (for example name/email when you register).',
            'Visitor identifiers and usage data needed to apply free generation limits and keep the product working.',
            'Photos, prompts, masks, references, and similar inputs you upload or type for a generation.',
            'Generated results and gallery items you choose to keep (when signed in).',
            'Technical logs such as IP address, device/browser hints, and error diagnostics.',
            'Messages you send through Contact or support email.',
          ],
        },
        {
          title: 'How we use data',
          bullets: [
            'To run generations and show results in the product.',
            'To operate accounts, wallets/generation limits, and gallery features.',
            'To secure the service, prevent abuse, and debug failures.',
            'To respond to feedback and improve features (in aggregate or based on feedback you send).',
          ],
        },
        {
          title: 'AI providers, moderation, and processing',
          paragraphs: [
            'Before a photo can be used, we run an automated moderation check on the upload. Photos flagged as unsafe or policy-violating are blocked and are not sent for generation.',
            'To create results, we send necessary inputs (such as your photo and prompt) to third-party AI providers that power image and video generation. Those providers apply their own usage policies and safety systems, which prohibit many categories of harmful content - including sexual content involving minors, child sexual abuse material, non-consensual intimate imagery, and other disallowed uses.',
            'AI Style Generator does not use your uploads to train its own foundation models. Third-party providers process data under their own terms and privacy practices for the purpose of returning a generation result and enforcing their safety rules.',
          ],
        },
        {
          title: 'Storage and access',
          paragraphs: [
            'Files and results may be stored with our hosting and storage providers (including cloud object storage) so we can deliver the service, show catalog previews, and keep gallery items for registered users.',
            'Private user media (such as gallery saves, uploaded avatars, and temporary generation exports) is stored without public bucket access. The product issues short-lived signed links or serves files through authenticated API requests after checking that the signed-in user owns the item. Public marketing assets and catalog template previews may still be delivered through time-limited signed links so the site can show them without making the storage bucket openly listable.',
            'Avoid uploading highly sensitive documents or content you would not want processed by an online AI service.',
          ],
        },
        {
          title: 'Cookies and similar tech',
          paragraphs: [
            'We use cookies or local storage as needed for login sessions, language preference, visitor continuity, and basic product operation. We do not run a separate advertising cookie network on the product today.',
          ],
        },
        {
          title: 'How long we keep data',
          paragraphs: [
            'Account and gallery data are kept while your account remains active and as needed to provide the service. Temporary generation artifacts may be removed earlier. Contact messages are kept as long as useful to respond and improve the product. We may retain limited logs for security and abuse prevention.',
          ],
        },
        {
          title: 'Your choices',
          bullets: [
            'You can update account details in Settings where available.',
            'You can ask us to delete an account or specific gallery items by emailing stylegenerateai@gmail.com.',
            'You can stop using the service at any time. Guest usage may still leave technical visitor records needed for free limits.',
          ],
        },
        {
          title: 'Children',
          paragraphs: [
            'The service is not directed at children under 16. Do not upload photos of children unless you are the parent/guardian and the use is lawful. Do not use the service to create sexual content involving minors.',
          ],
        },
        {
          title: 'International processing',
          paragraphs: [
            'We and our providers may process data in countries other than where you live (for example where our hosting or AI providers operate). By using the service, you understand that processing may happen across borders as needed to deliver results.',
          ],
        },
        {
          title: 'Changes',
          paragraphs: [
            'We may update this Privacy Policy as the product and business setup evolve. The “Last updated” date on this page will change when we do. Continued use means you accept the updated policy.',
          ],
        },
        {
          title: 'Contact',
          paragraphs: [
            'Privacy questions: stylegenerateai@gmail.com.',
          ],
        },
      ]}
    />
  )
}
