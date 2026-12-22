# Design and Copy Direction

Skill: `taste-skill` v2.6.0 (`design-taste-frontend`, `taste-copywriting`), locked in `skills-lock.json`. Direction tools were run for `site` and `dashboard`; **Afterimage** was selected with a technical, dry copy register.

## Visual identity — Afterimage

- **Premise:** align the company name with the seam between a source system and its result. The home opening pairs two distinct visual fields (source / result) rather than a generic hero photo.
- **Type:** Anybody (expanded variable display, weight ~390, negative tracking, tight leading) for major headings; Figtree for body, navigation and UI. Both fonts carry OFL licences in `apps/web/public/fonts/OFL.txt` and are bundled locally (no third-party font requests).
- **Palette:** warm-paper light theme (`#f6f4ee` surface, `#18191c` ink, restrained terracotta/graphite accents) and graphite dark theme (`#141619` surface, `#f2f0ea` ink). High-contrast pairs target WCAG AA. No preset purple, neon glow, stock photography or invented client imagery.
- **Surfaces:** evidence-first, quiet rules, measured negative space, one dominant subject per section. Technical diagrams and the ten original service animations supply the imagery.
- **Dashboard:** starts inside the task. Filters and controls sit next to the table or editor they affect; counts reconcile with what is shown; labels, values and units sit together at reading size. No decorative cards or invented statistics.
- **Avoid:** decorative eyebrows, "01/02" numbering, repeated giant brand names, badge showers, routine arrow icons, and generic card trios.

## Copy register — technical and dry

- Plain B2 English. Name the subject, one verifiable fact and the next action. No slogans, urgency, ranking claims, invented outcomes or invented client stories.
- Page headline for home: **Make the system useful** (editorial copy, not a stored brand tagline).
- Company name renders literally as `[COMPANY_NAME]` until the owner sets it in Admin → Settings. Empty contact details, social links, team, work, articles, testimonials and payment methods are hidden or shown as honest empty states — never filled with fabricated placeholders.
- Buttons name the action and object in 2–4 words: "Send enquiry", "Save changes", "Publish project", "View work", "Retry admin email".
- Success and error copy states exactly what happened:
  - Enquiry received → "Your enquiry was received. Reference ENQ-…". A confirmation email is mentioned only when `notifications.client === "sent"`.
  - Failed email → "Enquiry saved. Email delivery failed; the owner can retry from the admin dashboard."
  - Unconfigured auth → "Sign-in is not configured yet. You can still browse the site and send an enquiry."
- Local-only demo project is explicitly labelled **Internal demo** and described as built for this website, with no client or result claims.
- Legal and policy pages describe actual data flows (enquiries, Firebase accounts, Cloudflare D1/R2, Vercel, Resend when enabled, direct payment instructions only).

## Page copy notes

| Page | Opening idea | Evidence / next step |
| --- | --- | --- |
| `/` | Make the system useful | Services index, original animation stills, selected work (when published), process, enquiry |
| `/services` | Ten services, each explained by its own animation | Editorial list with posters and links |
| `/services/[slug]` | Named service with held visual (animation or poster) | Problems, solutions, capabilities, technologies, approach, FAQs, related published work |
| `/work`, `/work/[slug]` | Real projects only; filters by category/type | Case-study fields populated by owner; internal demo disclosed |
| `/about`, `/team` | How the company works; real profiles only | Honest empty state until profiles are published |
| `/insights`, `/insights/[slug]` | Published articles only | Safe Markdown, author, date, category |
| `/contact` | Eight-field enquiry form | What happens next; configured direct payment instructions only |
| `/admin/*` | Task-first tables/editors | Real D1 data, status badges, audit trail |

## Content integrity rules

1. No fake clients, logos, testimonials, metrics, team members, histories or addresses.
2. No payment identifiers in code; all UPI/PhonePe/Paytm/PayPal details come from admin settings, and empty values stay hidden.
3. Animation scenes depict the actual subject of each service and carry text alternatives plus static posters for reduced motion, phones and no-JS.
