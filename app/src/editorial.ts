// Only approved public content belongs in this manifest. GitHub write access
// is required to edit it; no browser-side secrets or draft content.
export type Insight = { slug: string; title: string; summary: string; date: string; paragraphs: string[]; source?: string }
export const publishedInsights: Insight[] = []
export const credentialDocuments: Record<string, string> = {}
// Optional HTTPS URL of the deployed Supabase contact Edge Function.
// Leave empty until configured and verified by the owner.
export const contactEndpoint = ''
