import type { ProjectId } from '../content'
const evidence: Record<ProjectId, {title:string;url:string;note:string;image?:string;alt?:string}[]> = {
  'lupus-cortex': [{title:'Urban model — repository image',url:'https://github.com/rakatashraf/lupus-cortex-project/blob/main/lupus%20cortex/Screenshot%202026-07-11%20231639.png',note:'Original project-repository image of an urban model, not a live measurement.',image:'/portfolio/assets/projects/lupus-urban-model.png',alt:'Isometric architectural city model with buildings, trees and a central development'}],
  'agrifusion-bd': [
    {title:'Satellite observation coverage',url:'https://github.com/rakatashraf/AgriFusionBD/blob/main/AI/_report/dash1.png',note:'Original report heatmap showing observation coverage across regions and data sources. Historical report evidence, not live data.',image:'/portfolio/assets/projects/agrifusion-coverage.png',alt:'Heatmap of observation coverage across Bangladesh regions for rainfall, soil moisture, vegetation, temperature, water storage and weather'},
    {title:'NASA data report',url:'https://github.com/rakatashraf/AgriFusionBD/blob/main/AI/_report/NASA_Data_Report.pdf',note:'Original project documentation.'},
    {title:'NASA features and AgriFusion report',url:'https://github.com/rakatashraf/AgriFusionBD/blob/main/AI/_report/NASA_Features_and_AgriFusion_Report.pdf',note:'Original feature and data documentation.'},
  ],
  hallmate: [
    {title:'Resident dashboard — native source',url:'https://github.com/rakatashraf/HallMate/blob/java/java/com/example/hallmate/userside/UserDashboard.java',note:'Implemented resident meal, billing, complaints and notification workflows.'},
    {title:'Android UI resources',url:'https://github.com/rakatashraf/HallMate/tree/res/res/layout',note:'Original XML screen layouts and design assets.'}
  ],
  luxeparlour: [
    {title:'Project documentation and verification',url:'https://github.com/shaikhmobashshira/LuxeParlour/blob/main/README.md',note:'Native Android, Spring Boot and Firebase implementation; development preview, not commercial launch.'},
    {title:'Android implementation',url:'https://github.com/shaikhmobashshira/LuxeParlour/tree/main/android/app/src/main',note:'Original application source and resources.'}
  ],
}
export function ProjectEvidence({project}:{project:ProjectId}) {
  const items=evidence[project]??[]
  if(!items.length)return null
  return <section aria-labelledby="cs-evidence-heading"><h2 id="cs-evidence-heading">Project evidence</h2><div className="evidence-grid">{items.map(item=><figure className="evidence-card" key={item.url}>{item.image&&<a href={item.image} target="_blank" rel="noreferrer"><img loading="lazy" src={item.image} alt={item.alt}/></a>}<figcaption><h3><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a></h3><p>{item.note}</p></figcaption></figure>)}</div></section>
}
