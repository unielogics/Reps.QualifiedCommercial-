# Field Desk: applicant-owned UltraFlex handoff

New applications start with UltraFlex ($50K–$250K, 24 months). The representative records an agreed contact and funding goal, saves a visit in the existing prospect pipeline, and copies an applicant link. The applicant uses the published protected application, verifies contact details and explicitly chooses whether to share progress. No message is sent by this flow.

## Before / after

```mermaid
flowchart LR
  subgraph Before
    A[Portfolio / New / action hub] --> B[Business-type chooser]
    B --> C[Long representative intake and room PIN]
    C --> D[DealerBusiness file]
    E[Appointment outcome] --> F[Create AI intake]
    F --> G[Separate room delivery]
  end
  subgraph After
    H[My day / Apply / New / prospect / appointment] --> I[UltraFlex contact + recording permission]
    I --> J[Amount + goal + language]
    I -. Explicit secondary action .-> K[EZ Term full-review path]
    J --> L[Existing prospect + saved handoff reference]
    K --> L
    L --> M[Copy applicant-owned application link]
    M --> N[Published protected UltraFlex or EZ Term application]
    N --> O[Applicant verification + separate progress-sharing consent]
    O --> P[Same canonical intake + existing pipeline conversion]
    P --> Q[Scoped saved milestones / staff review / existing concierge]
    R[Existing files] --> S[Unchanged application detail routes and permissions]
  end
```

## Scope and boundaries

- Existing Next Field Desk, roles, prospect/company/contact records and appointment CRM are reused. New visits are not duplicate underwriting files.
- Every new drawer uses the UltraFlex program key; the API independently defaults to the same key. Auto dealer and real estate are absent from new capture. Their existing files, routes and QC support remain.
- EZ Term is the actual other published product (`small_business_ez_term`, `/small-business-loans/ez-term-loan`). Its four-step request starts the full review; staff coordinate the full document package afterward. This change does not invent a standalone full-document signing flow.
- The new application link contains only an opaque field reference. It is not a credential or a private resume token. Returning applicants use the existing authenticated resume flow. There is no QR payload or browser storage of applicant inputs.
- UltraFlex uses the staged application even if a legacy local draft exists; failure to load configuration displays Retry instead of falling back to local financial-data storage.
- Both UltraFlex contact channels must be verified before the applicant can consent to link. EZ Term requires its verified saved-draft session when sharing progress. Neither recording permission nor progress sharing changes SMS/marketing/concierge preferences.
- Original source/ad metadata remains intact. Field rep, campaign and referral provenance is additive first-party metadata, excluded from AI/lender handoff snapshots.
- Only allowlisted saved milestones reach the rep view. Applicant identity, bank records, documents and authorization remain in existing protected flows. No underwriting criteria or provider integration changes.
- Existing contracts/signatures and verification integrations remain in their current file/application engines. New 24-month contract execution with a real provider was not exercised.

## Screens

Synthetic people and businesses only. These are actual source components rendered with local auth/API/navigation fixtures; they do not demonstrate hosted Clerk or provider operation.

| Surface | Preview |
| --- | --- |
| 360px My day | [Phone](screenshots/home-360.png) |
| 390px My day | [Phone](screenshots/home-390.png) |
| 430px My day | [Phone](screenshots/home-430.png) |
| Contact / amount | [Contact](screenshots/contact-390.png), [Amount](screenshots/amount-390.png) |
| Handoff / progress | [Handoff](screenshots/handoff-390.png), [Progress](screenshots/progress-390.png) |
| Secondary full review | [EZ Term](screenshots/ez-term-390.png) |
| Obsidian / reduced viewport | [Obsidian](screenshots/obsidian-390.png), [Keyboard-sized viewport](screenshots/keyboard-390.png) |
| Tablet / desktop | [768px](screenshots/home-768.png), [1440px](screenshots/home-1440.png) |

## Validation

`pnpm typecheck`, `pnpm build`, and `node scripts/check-field-desk.mjs` are the review checks. The browser script produces 27 screenshots and exercises default product, explicit EZ Term, contact retention on Back, same-request retry after a simulated network failure, saved visit reload, existing-file destination, light/Obsidian and viewport overflow. It blocks all external requests and checks that contact details never enter local/session storage.

The legacy application destination is asserted; this harness does not exercise every legacy detail tab. Keyboard coverage uses focus and a reduced viewport, not a physical iOS/Android keyboard. Touch targets and safe-area CSS are implemented, but physical device, screen-reader and hosted authentication checks remain required before release. There is no separate lint script in this repository; Next's configured build checks and TypeScript run in CI.

## Coordinated release, only after review

1. Review backend migration `0346_field_desk_handoffs` and permission/verification tests. Deploy the additive migration and API first. Keep existing per-user pipeline grants and global feature switches unchanged.
2. Publish the public website change so field references enter the protected application and consent linking is available.
3. Publish Field Desk. Verify a controlled synthetic representative and applicant through the hosted entry points, resume, both program paths and scoped staff progress before enabling broader use.
4. If rollback is needed, revert Field Desk first, then the website. Retain the additive table and existing handoff audit records. Do not drop a populated table as routine rollback.

No deployment, production borrower modification, provider delivery, new integration or automated outreach is part of this PR. Repository branches are isolated from the current reporting and concierge work. Shared backend registration/progress files must be checked again against main before merge.
