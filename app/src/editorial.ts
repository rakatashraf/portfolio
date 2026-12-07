// Public editorial content; overrides are stored in portfolio-data.json.
export type Insight={slug:string;title:string;summary:string;date:string;paragraphs:string[];source?:string}
export const publishedInsights:Insight[]=[]
export const credentialDocuments:Record<string,string>={}
