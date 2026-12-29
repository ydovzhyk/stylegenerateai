import {
  BriefcaseBusiness,
  Eraser,
  ImagePlus,
  Paintbrush,
  Palette,
  PenLine,
  Sparkles,
  Stamp,
  UserRound,
  WandSparkles,
} from 'lucide-react'

export const PHOTO_LAB_MODES = [
  {
    id: 'professional_portrait',
    title: 'Professional Portrait',
    label: 'LinkedIn / CV photo',
    description:
      'Turn a casual photo into a LinkedIn-ready headshot - same person, professional outfit, and a modern office look.',
    icon: BriefcaseBusiness,
    accent: 'from-primary/30 to-cyan-400/20',
    promptPlaceholder:
      'Example: Light beige blazer and a soft professional smile.',
    uploadHint: 'Upload a clear face or upper-body photo.',
  },
  {
    id: 'restore_colorize',
    title: 'Restore & Colorize',
    label: 'Old photo repair',
    description:
      'Bring old photos back - repair damage and fading, and optionally add natural color. Same photo, clearer memory.',
    icon: Sparkles,
    accent: 'from-amber-300/20 to-primary/25',
    promptPlaceholder:
      'Example: Soft 1950s period colors, or keep the shop sign lettering exactly as in the source.',
    uploadHint: 'Upload an old, blurry, damaged, or black-and-white photo.',
  },
  {
    id: 'smart_edit',
    title: 'Smart Edit',
    label: 'Prompt-based edits',
    description:
      'Change clothes, backgrounds, lighting, objects, mood, or scene details using simple instructions.',
    icon: WandSparkles,
    accent: 'from-cyan-400/20 to-primary/25',
    promptPlaceholder:
      'Example: Dress the woman in the orange hooded puffer jacket from Image 2. Fit it naturally to her body.',
    uploadHint:
      'Upload the Main photo, add Other photos (up to 5), then write the user prompt.',
  },
  {
    id: 'free_prompt',
    title: 'Free Prompt',
    label: 'Find yourself',
    description:
      'Create your own photo from a prompt, or edit an existing one. Optional photos welcome - your call.',
    icon: PenLine,
    accent: 'from-lime-300/20 to-primary/25',
    promptPlaceholder:
      'Example: A cinematic portrait of a woman in a red coat under neon rain, shallow depth of field, photorealistic.',
    uploadHint:
      'Prompt required. Photos are optional - none, Main photo, or Main + Other photos.',
  },
  {
    id: 'id_style_photo',
    title: 'ID-Style Photo',
    label: 'Passport / visa / ID look',
    description:
      'Turn a clear face photo into an official-style ID portrait. Name the country and document or service, then generate.',
    icon: Stamp,
    accent: 'from-slate-300/20 to-primary/25',
    promptPlaceholder:
      'Example: Japan visa photo. Or: Ukraine passport photo, dark navy jacket.',
    uploadHint:
      'Upload a clear face photo facing the camera. Name the country and document or service in the user prompt.',
  },
  {
    id: 'identity_transfer',
    title: 'Identity Transfer',
    label: 'Same shot, your face',
    description:
      'Keep a reference photo 1:1 - pose, clothes, and scene stay the same - and put your face into it.',
    icon: UserRound,
    accent: 'from-violet-400/20 to-primary/25',
    promptPlaceholder:
      'Example: Keep my hairstyle. Or: Keep my hairstyle and add red lipstick.',
    uploadHint:
      'Upload a Reference photo first, then a clear Photo with your face.',
  },
  {
    id: 'remove_objects',
    title: 'Remove Objects',
    label: 'Clean distractions',
    description:
      'Remove unwanted people, objects, or clutter - same photo, everything else stays as it was.',
    icon: Eraser,
    accent: 'from-rose-400/20 to-primary/25',
    promptPlaceholder:
      "Example: Remove only the seagulls near the man's feet.",
    uploadHint:
      'Upload a photo, then paint what to remove and/or describe it.',
  },
  {
    id: 'enhance_quality',
    title: 'Enhance Quality',
    label: 'Sharper & clearer',
    description:
      'Make soft, noisy, or hazy photos sharper and clearer - same shot, same person, same scene.',
    icon: ImagePlus,
    accent: 'from-emerald-300/20 to-cyan-400/20',
    promptPlaceholder: 'Example: More contrasty background.',
    uploadHint: 'Upload a soft, noisy, compressed, or hazy photo.',
  },
  {
    id: 'creative_retouch',
    title: 'Creative Retouch',
    label: 'Instagram polish',
    description:
      'Keep the same photo - cleaner skin, even tone, and a premium Instagram-ready finish.',
    icon: Paintbrush,
    accent: 'from-fuchsia-400/20 to-primary/25',
    promptPlaceholder:
      'Example: Softer polish than usual, or clean crown and hairline flyaways more completely.',
    uploadHint: 'Upload a portrait, lifestyle, or social media photo.',
  },
  {
    id: 'photo_styles',
    title: 'Photo Styles',
    label: 'Restyle your photo',
    description:
      'Turn one photo into a coloring page, cartoon, sticker, clipart, or a professional studio shot.',
    icon: Palette,
    accent: 'from-sky-300/25 to-primary/25',
    promptPlaceholder:
      'Example: Thicker outlines, or keep a hint of the outdoor background.',
    uploadHint:
      'Upload one photo, then pick a style with the buttons above the preview.',
  },
]
