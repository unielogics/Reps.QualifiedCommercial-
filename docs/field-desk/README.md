# Field Desk on a phone

## Before and after

| Before | Now |
| --- | --- |
| A visit starts from the application drawer or prospect page | Contacts → + → name, mobile, business, city, optional email and permission. Saving an application directly also creates a contact. |
| Finding a person requires a prospect or file search | Search Contacts, open their profile, review added date, local time, city, existing files and applications, then choose New application. |
| Leads and portfolio compete for space | Files opens existing files. Search or expand Filters. Switch to Field applications for purpose, visit, follow-up, sharing and submission progress. Existing file IDs and the application detail routes remain unchanged. |
| My day emphasizes recent visits | Pick a local calendar day to see shared submissions, their status and the amounts recorded in Field Desk. These figures are requests, never approvals. |
| Copy a field link | Copy or send the application link with an independent optional one-time SMS or email opt-in. Let the applicant make the choice in person. |
| EZ Term follow-up handled separately | After verified email, sharing and SMS permission, the applicant can request one room text and set their PIN privately. Open the notification, review the request and choose Text secure room link. |

## Application and file flow

```mermaid
flowchart TD
    A[Contacts / Apply / appointment / prospect] --> B[UltraFlex by default]
    B -. Full application .-> C[EZ Term]
    C --> D[Existing contact and prospect or new contact]
    B --> D
    D --> E[Goal, amount, language and optional attribution]
    E --> F[Copy link or send by chosen channel]
    F --> G[Applicant verifies and chooses whether to share]
    G --> H[Existing protected application and canonical Funding file]
    H --> I[Staff sees original acquisition alongside rep assist]
    H --> J[Shared milestones in My day, Files and notifications]
    H --> K[EZ Term requested room SMS]
    K --> L[Applicant PIN, bank statements or Plaid, typed ID photo]
```

- UltraFlex starts at $50K–$250K over 24 months. Both client and helper can work through the business and loan fields on the applicant's device. Applicants and owners complete verification, private uploads, PINs, authorizations and signing.
- EZ Term is the published full-review path. Staff handle additional package requirements. The upload room remains on the same intake, profile and bucket.
- A field reference grants no access to answers. Resume requires verification. UltraFlex requires verified email and mobile to share progress. EZ Term requires its verified saved draft. Saving a contact, preparing a link or sharing progress grants no marketing consent.
- Check SMS and email independently. Each send uses the saved destination. Accepted means submitted to the delivery service. If a send is unconfirmed, check the message log before any follow-up. Automatic retries are disabled for uncertain delivery.
- Field application updates are in-app only. Receipt by Quidity requires a live submission reference. Approval and document delivery are separate outcomes. The existing lender submission controls remain in force.

## Synthetic previews

| Surface | Preview |
| --- | --- |
| My day | [360](screenshots/home-360.png) · [390](screenshots/home-390.png) · [430](screenshots/home-430.png) |
| Phonebook | [Contacts](screenshots/contacts-390.png) · [Add](screenshots/add-390.png) · [Details](screenshots/person-390.png) |
| Files | [360](screenshots/files-360.png) · [390](screenshots/files-390.png) · [430](screenshots/files-430.png) · [Field applications](screenshots/applications-390.png) |
| Handoff | [Contact](screenshots/contact-390.png) · [Amount](screenshots/amount-390.png) · [SMS and email](screenshots/send-390.png) · [Status](screenshots/progress-390.png) |
| EZ Term | [Application](screenshots/ez-term-390.png) · [Secure room](screenshots/room-390.png) |
| Appearance | [Obsidian](screenshots/obsidian-390.png) · [Reduced viewport](screenshots/keyboard-390.png) |
| Larger screens | [Tablet](screenshots/home-768.png) · [Desktop](screenshots/home-1440.png) · [Files](screenshots/files-1440.png) |

## Review and release

Run `pnpm typecheck`, `pnpm build` and `node scripts/check-field-desk.mjs`. The browser fixture uses the real components with synthetic authentication, API and navigation. The reduced-height test simulates keyboard space. CI saves the screenshots. The legacy destination test checks the existing route.

After review, release API → Funding dashboard → QCWeb → Reps. No new migration or provider changes. Keep existing access controls, concierge and reporting configuration. Verify the deployed builds and signed-out boundaries. With separately authorized test identities, check hosted Clerk, real phone keyboard and camera, controlled delivery and provider behavior. Roll back in reverse order, retaining the existing access and message history.
