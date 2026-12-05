import type { ProjectId } from '../content'
const evidence: Record<ProjectId, { title: string; url: string; note: string }[]> = {
  'lupus-cortex': [{ title: 'Repository screenshot', url: 'https://github.com/rakatashraf/lupus-cortex-project/blob/main/lupus%20cortex/Screenshot%202026-07-11%20231639.png', note: 'Original image from the project repository.' }],
  'agrifusion-bd': [
    { title: 'NASA data report', url: 'https://github.com/rakatashraf/AgriFusionBD/blob/main/AI/_report/NASA_Data_Report.pdf', note: 'Original project documentation.' },
    { title: 'NASA features and AgriFusion report', url: 'https://github.com/rakatashraf/AgriFusionBD/blob/main/AI/_report/NASA_Features_and_AgriFusion_Report.pdf', note: 'Original feature and data documentation.' },
    { title: 'Repository dashboard image', url: 'https://github.com/rakatashraf/AgriFusionBD/blob/main/AI/_report/dash1.png', note: 'Original image from the project report folder.' },
  ],
  hallmate: [],
}
export function ProjectEvidence({ project }: { project: ProjectId }) {
  const items = evidence[project]
  if (!items.length) return null
  return <section aria-labelledby="cs-evidence-heading"><h2 id="cs-evidence-heading">Project evidence</h2><ul className="case-list">{items.map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a><p>{item.note}</p></li>)}</ul></section>
}
