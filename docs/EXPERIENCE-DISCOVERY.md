# Studio experience editor
The existing GitHub owner token and publish flow are unchanged. No database, LinkedIn scraping, paid service or lookup API key is used.

- Experience → Skills: use the searchable, categorized multi-select catalog. It combines common professional skills, portfolio skill groups, and saved experience/project values. Enter a unique custom skill if none matches. Project technologies and portfolio skill groups use the same selector.
- Experience → Organization: enter the organization and select the matching result. Suggestions include existing saved records, a small curated list, and live public Wikidata search with current-rank official website (P856) and logo (P154) statements. Choosing a match fills the website, logo when available, and sources in the draft. It does not publish. Confirm the actual organization and correct branding first.
- If there is no matching public entity, enter the official HTTPS site. “Find logo from website” checks publisher Organization JSON-LD on CORS-enabled websites. Upload approved logo media or paste the official image URL if metadata is unavailable. Website icon and initials are explicit fallback treatments, not verified official logos. Public pages render the saved link and logo beside the role, with a fixed-size space and fallback on failed image loading. They never query Wikidata or use the GitHub credential. Remote images are loaded without a referrer; an organization may change or remove them. Use a permitted uploaded image if stable availability is required.
- Experience photo remains separate from logo, and existing records are backwards compatible. Only confirmed organization metadata is prefilled; no employment claims or other role text are modified.

Curated source links (checked 2027-01-01):
- BIAI: https://biai.com.bd/about — logo at https://biai.com.bd/rak-legacy/logos/biai.png
- ManyDial: https://www.manydial.com/company/contact — logo shown in official home page header: https://www.manydial.com/_next/static/media/full-logo.1fc05b83.svg
- Bangladesh Brain Bee: https://brainbeebd.site/ — logo in official header: https://brainbeebd.site/images/brain-bee.png
- Hult Prize: https://www.hultprize.org/ ; parent organization brand guide https://ask.hultprize.org/en_US/our-brand-and-guidelines/logos (not a BAUET-specific logo).
- Inception Games: https://inception.games/ — logo in official header: https://assets.inception.games/Inception-Games/logo_lh4bu1.png
- Nuralis AI: public organizational listing https://www.linkedin.com/company/the-nuralis-ai links to https://thenuralis.com/ ; this is a candidate only, as the specific employer could not be independently confirmed.
- Dhulikona: organizer logo displayed by Bangladesh Brain Bee at https://brainbeebd.site/#partners; no verified independent official site confirmed. Futuregen: no verified independent official website or logo confirmed; no guessed links.
