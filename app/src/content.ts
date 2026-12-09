/* ============================================================
   CONTENT — single source of truth for the professional site.
   Derived from content.json on main + Master CV facts
   (USER-VERIFIED by Rakat 2026-12-05) + RESEARCH.md.

   HARD RULES APPLIED HERE (see docs/RESEARCH.md §0, F1–F20):
   - Dhulikona: Managing Director, NEVER founder.
   - ManyDial: worked WITH API endpoints, never built them.
   - NO R² / yield / accuracy figures. NO revenue / conversion
     numbers — the BDT 150,000 sales figure and the +20% / +15%
     engagement figures in content.json are DROPPED from this
     public site per the brief (F1–F3, pending Rakat's call).
   - Skin-cancer review is an UNPUBLISHED manuscript, never a
     published paper. Thesis is IN PROGRESS.
   - The 3 personal goals from the game whiteboard are PRIVATE
     and appear nowhere here.
   - Public name "AgriFusion BD" only (never FieldShift).
   - Referee emails/phones are CV-only — never published here.
   - Phone is not displayed on the public site (email + LinkedIn).
   - Lupus: "30 indicators, 2015–2025" is the modelling dataset;
     no live-index count is claimed (F15).
   ============================================================ */

export const profile = {
  name: 'Rakat Bin Ashraf',
  role: 'Technology | Product | Business Development | AI & Data',
  location: 'Rajshahi, Bangladesh',
  availability: 'Open to professional opportunities and collaboration',
  email: 'rakatbinashraf@gmail.com',
  linkedin: 'https://www.linkedin.com/in/rakatashraf1',
  github: 'https://github.com/rakatashraf',
  facebook: 'https://www.facebook.com/rakat.ashraf.3',
  cvUrl: '/portfolio/assets/Rakat_Bin_Ashraf.pdf',
  photoUrl: '/portfolio/assets/rakat-photo.png',
  headline: 'Connecting technology, product thinking and business execution to build practical solutions.',
  intro:
    "Computer Science and Engineering student at BAUET with hands-on experience in business development, product design, startup operations, organizational leadership and applied AI projects.",
  bio: 'Computer Science and Engineering student at Bangladesh Army University of Engineering & Technology (BAUET), interested in combining technology, business, management and innovation. Experience spans business development and e-commerce operations, startup leadership, student-organisation leadership, product design, and applied AI research projects in urban and agricultural intelligence. Thesis in progress: Intrusion Detection System in Smart Home.',
  philosophy: 'Understand deeply. Think strategically. Build purposefully. Improve continuously.',
  vision:
    'A future where technology, responsible intelligence and strategic innovation create meaningful opportunities and improve people’s lives.',
  mission:
    'To transform complex real-world challenges into practical, scalable and human-centered solutions by combining product thinking, business strategy, data intelligence and technology.',
}

export const professionalGoals = [
  { title: 'Develop product leadership', detail: 'Grow the ability to connect discovery, strategy and reliable product delivery.' },
  { title: 'Apply responsible intelligence', detail: 'Explore evidence-led AI, usable security and geospatial technologies for real problems.' },
  { title: 'Connect technology and business', detail: 'Contribute to collaborative innovation, sustainable operations and human-centered outcomes.' },
]

export type PillarId = 'product' | 'business' | 'data' | 'technology'

export const pillars: {
  id: PillarId
  index: string
  title: string
  short: string
  description: string
  capabilities: string[]
  evidence: string
  imageUrl?: string
  imageAlt?: string
}[] = [
  {
    id: 'product',
    imageUrl: "/portfolio/assets/capabilities/product.webp",
    imageAlt: "A designer sketching a mobile interface prototype on paper",
    index: '01',
    title: 'Product & Strategy',
    short: 'Product thinking, from problem to shipped product.',
    description:
      'Product discovery, problem definition and roadmaps — grounded in real products, not theory. Lupus Cortex and AgriFusion BD were both taken from a real problem through research, modelling and a working product.',
    capabilities: [
      'Product discovery',
      'Problem definition',
      'Market & user research',
      'Product roadmaps',
      'Requirements documentation',
      'Feature prioritisation',
      'Product positioning',
      'MVP planning',
      'Product experience evaluation',
    ],
    evidence: 'Product Designer Intern, Nuralis AI · Introduction to Software Product Management (Univ. of Alberta, Coursera)',
  },
  {
    id: 'business',
    imageUrl: "/portfolio/assets/capabilities/business.webp",
    imageAlt: "Business professionals reviewing documents together in a meeting",
    index: '02',
    title: 'Business Development & Leadership',
    short: 'Operations, partnerships and teams that deliver.',
    description:
      'Startup operations, business development and student-organisation leadership — including running an organisation as Managing Director and leading a national competition committee to back-to-back runner-up finishes.',
    capabilities: [
      'Market research',
      'Business development',
      'Partnership development',
      'Stakeholder coordination',
      'Startup operations',
      'Business opportunity analysis',
      'Growth initiatives',
      'Project coordination',
    ],
    evidence: 'Managing Director, Dhulikona Bangladesh · Chief of Operations, Hult Prize at BAUET · Advisor, Bangladesh Brain Bee',
  },
  {
    id: 'data',
    imageUrl: "/portfolio/assets/capabilities/data.webp",
    imageAlt: "Analyst working on a laptop displaying data charts",
    index: '03',
    title: 'Data Analytics & AI',
    short: 'Evidence-first analysis and applied machine learning.',
    description:
      'Data analysis and predictive modelling on real NASA Earth observation data — with an evidence-first discipline: model-backed results only, and no performance figure claimed without verification.',
    capabilities: [
      'Data analysis',
      'Predictive modelling',
      'AI-enabled product development',
      'Geospatial intelligence',
      'Technical research',
      'AI-assisted workflows',
      'Software prototyping',
      'Technology feasibility evaluation',
    ],
    evidence: 'Lupus Cortex (NASA EO, 30 indicators, 2015–2025) · AgriFusion BD (HLS + SMAP, Rajshahi 100 km², 2020–2026)',
  },
  {
    id: 'technology',
    imageUrl: "/portfolio/assets/capabilities/technology.webp",
    imageAlt: "Laptop screen displaying software code in a technical workspace",
    index: '04',
    title: 'Technology & Innovation',
    short: 'Prototypes and systems that make ideas testable.',
    description:
      'Backend services, APIs and Android apps that turn an idea into something people can use — plus the geospatial and NASA data pipelines behind the flagship projects.',
    capabilities: [
      'Backend development (FastAPI, REST)',
      'API integration',
      'Android development',
      'Geospatial data pipelines',
      'AI-assisted workflows',
      'Software prototyping',
      'Technical research',
      'Agile delivery (Jira)',
    ],
    evidence: 'Agile with Atlassian Jira (Coursera) · Gemini Certified Student, Educator & Faculty · NASA Space Apps Challenge 2024, 2nd runner-up Khulna',
  },
]

export type KnownProjectId = 'lupus-cortex' | 'agrifusion-bd' | 'hallmate'
export type ProjectId = string

export const projects: {
  id: ProjectId
  slug: string
  name: string
  tagline: string
  overview: string
  problem: string
  audience: string
  role: string
  methodology: string
  features: string[]
  technologies: string[]
  results: string
  liveUrl: string | null
  repoUrl: string | null
  status: string
  coverUrl?: string
  coverAlt?: string
  coverCaption?: string
  galleryUrls?: string[]
  galleryCaptions?: string[]
  objectives?: string
  discovery?: string
  architecture?: string
  process?: string
  limitations?: string
}[] = [
  {
    id: 'lupus-cortex',
    slug: 'lupus-cortex',
    name: 'Lupus Cortex',
    tagline: 'AI-powered urban intelligence and smart-city wellbeing platform',
    overview:
      'AI-powered urban intelligence and smart-city wellbeing platform using NASA Earth observation data (30 indicators, 2015–2025), with data cleaning, feature engineering, predictive modelling and evaluation, RAG-based AI interaction and a 3D City Builder.',
    problem:
      'Urban planners need NASA Earth observation data made usable for planning decisions — evidence-first, with model-backed results only.',
    audience: 'Urban planners and researchers',
    role: 'Creator / lead developer',
    methodology:
      'NASA Earth observation data, 30 indicators, 2015–2025; data cleaning, feature engineering, predictive modelling and evaluation.',
    features: [
      'Geospatial and environmental data analysis',
      'Machine learning and predictive analytics',
      'RAG-based AI interaction',
      'NASA Earth observation integrations',
      '3D City Builder',
      'Research-oriented reporting and visualization',
    ],
    technologies: ['Python', 'Machine Learning', 'Geospatial Data Analysis', 'RAG / LLMs', 'NASA Earth Observation Data', '3D City Builder', 'JavaScript'],
    results: '2nd runner-up, Software Showcasing, BAUET Tech Fair 2025.',
    liveUrl: 'https://lupuscortexdata.tech',
    repoUrl: 'https://github.com/rakatashraf/lupus-cortex-project',
    status: 'Live',
    coverUrl: '/portfolio/assets/projects/lupus-urban-model.png',
    objectives: 'Make Earth observation information useful for urban planning and research.',
    discovery: 'Uses NASA Earth observation indicators to investigate urban environmental conditions.',
    architecture: 'Earth observation data → cleaning and feature engineering → predictive modelling and evaluation → research reporting, RAG interaction and 3D City Builder.',
    process: 'Data preparation, model development, evaluation and integration into the platform.',
    limitations: 'No independently verified model accuracy or planning impact is claimed.',
  },
  {
    id: 'agrifusion-bd',
    slug: 'agrifusion-bd',
    name: 'AgriFusion BD',
    tagline: 'Agricultural intelligence platform for Bangladesh',
    overview:
      'Agricultural intelligence platform integrating NASA HLS and SMAP satellite data for NDVI and soil-moisture monitoring across 100 km² of Rajshahi (2020–2026), with a Random Forest next-NDVI model evaluated on holdout and a farmer-focused interface for Bangladesh.',
    problem:
      'Farmers need evidence-based help for crop decisions — combining NASA observations, local agronomy guidance and optional rover measurements.',
    audience: 'Farmers and agricultural decision-makers in Bangladesh',
    role: 'Creator / lead developer',
    methodology:
      'NASA HLS + SMAP; NDVI + soil-moisture for Rajshahi (100 km², 2020–2026); Random Forest next-NDVI on holdout.',
    features: [
      'NASA satellite data integration',
      'Crop monitoring and agricultural risk analysis',
      'Predictive soil moisture and vegetation analysis',
      'Farmer-focused interface',
      'Bangladesh-focused agricultural applications',
    ],
    technologies: ['Python', 'NASA Satellite Data', 'Predictive Modeling', 'Geospatial Data Analysis', 'JavaScript'],
    results:
      'Live demonstration platform. It supports decisions and does not guarantee yield, profit or soil-health improvement — no performance figures are claimed.',
    liveUrl: 'https://rakatashraf.github.io/AgriFusionBD/',
    repoUrl: 'https://github.com/rakatashraf/AgriFusionBD',
    status: 'Live demo',
    coverUrl: '/portfolio/assets/projects/agrifusion-coverage.png',
    objectives: 'Combine vegetation and soil-moisture observations to support agricultural decisions in Bangladesh.',
    discovery: 'Uses historical HLS and SMAP observations for Rajshahi, with NDVI and soil moisture as inputs.',
    architecture: 'NASA HLS / SMAP → data preparation → vegetation and soil-moisture features → Random Forest next-NDVI prediction → farmer-focused interface.',
    process: 'Historical satellite data integration, feature preparation, predictive modelling and holdout evaluation.',
    limitations: 'The demonstration does not guarantee agricultural yield, profit or soil-health improvement; no performance metric is claimed.',
  },
  {

  "slug": "hallmate",
  "name": "Hallmate",
  "tagline": "Integrated hall management system (Android app)",
  "overview": "Native Android hall-management application with separate resident and administrator experiences. The Java and Android resource branches contain the implemented dashboard, meal management, billing, complaints and notification flows.",
  "problem": "Coordinate hall meal schedules, resident information, meal charges, complaints and announcements in one application.",
  "audience": "Hall residents and administrators",
  "role": "Creator / lead developer",
  "methodology": "Native Android Java and XML layouts, with Firebase Authentication, Cloud Firestore and Firebase Messaging integrations.",
  "objectives": "Bring hall residents and administrators into one Android management system.",
  "discovery": "",
  "architecture": "Android Java/XML interface → resident and administrator activity flows → Firebase Authentication and Firestore → hall records and notifications.",
  "process": "Developed native screens and role-specific workflows, including data access and notification handling.",
  "limitations": "The repository stores Java and resources in separate branches and does not include a complete configured app module on main. No public live demo or production Firebase verification is available.",
  "features": [
    "Resident and administrator dashboards",
    "Meal on/off scheduling and weekly meal menus",
    "Daily meal costs and monthly bills",
    "Complaints and announcements",
    "Resident list and administration"
  ],
  "technologies": [
    "Android",
    "Java",
    "XML",
    "Firebase Authentication",
    "Cloud Firestore",
    "Firebase Cloud Messaging"
  ],
  "results": "Application developed; the source includes the implemented resident and administrator workflows. No public deployment or independently verified usage metrics are claimed.",
  "liveUrl": null,
  "repoUrl": "https://github.com/rakatashraf/HallMate",
  "status": "Developed",
  "coverUrl": "",
  "galleryUrls": [],
  "id": "hallmate"

  },
  {
  "slug": "luxeparlour",
  "name": "LuxeParlour",
  "tagline": "Native Android parlour booking and management platform",
  "overview": "A role-based parlour booking and management system combining an Android Java/XML client, Spring Boot REST services and Firebase integrations for customer, business owner and administrative workflows.",
  "problem": "Coordinate service discovery, appointment availability, staff scheduling, bookings and business operations across customers and parlour owners.",
  "audience": "Customers, parlour owners and administrators",
  "role": "Major project contributor (owner-confirmed); collaborative repository",
  "methodology": "Native Android client with MVVM and a Spring Boot API, with booking, role management and Firebase integration.",
  "objectives": "Bring appointment discovery, booking and business management into a coherent digital workflow.",
  "discovery": "Repository proposal and implementation describe customers, parlour owners and administrators as the principal roles.",
  "architecture": "Android Java/XML + MVVM → Spring Boot REST API → booking and role workflows → Firebase integrations and administration interface.",
  "process": "Collaborative implementation of role-based interfaces and backend booking workflows; repository documentation describes build and verification steps.",
  "limitations": "Developed development preview, not a launched commercial product. Production deployment, release signing, merchant credentials and live integration validation remain environment-specific. Individual contributions are described by the portfolio owner; no precise commit-share claim is made.",
  "features": [
    "Customer discovery and appointment booking",
    "Owner scheduling, booking management and service management",
    "Administrator interface",
    "Role-based authentication",
    "Reviews, offers and complaints",
    "Payment and notification integrations"
  ],
  "technologies": [
    "Android",
    "Java",
    "XML",
    "MVVM",
    "Spring Boot",
    "REST APIs",
    "Firebase"
  ],
  "results": "Implemented development platform with repository-documented build and verification processes; no commercial launch, customer metrics or sales figures claimed.",
  "liveUrl": null,
  "repoUrl": "https://github.com/shaikhmobashshira/LuxeParlour",
  "status": "Developed preview",
  "coverUrl": "",
  "galleryUrls": [],
  "id": "luxeparlour"
},
]

export const experiences: {
  id: string
  organization: string
  title: string
  dates: string
  current?: boolean
  summary: string
  responsibilities: string[]
  achievements: string[]
  skills: string[]
  photoUrl?: string
  category?: string
}[] = [
  {
    id: 'exp-futuregen',
    category: 'Employment',
    organization: 'Futuregen Bangladesh',
    title: 'Assistant Director of Graphics',
    dates: 'Dec 2021 – Dec 2022',
    summary: 'Designed marketing materials and promotional content.',
    responsibilities: ['Designed marketing materials and promotional content', 'Visual storytelling'],
    achievements: ['Best Employee award'],
    skills: ['Graphic Design', 'Marketing'],
  },
  {
    id: 'exp-dhulikona',
    category: 'Organizational leadership',
    organization: 'Dhulikona Bangladesh',
    title: 'Managing Director',
    dates: 'Mar 2024 – Jan 2025',
    summary: 'Led operations, management and marketing.',
    responsibilities: ['Led operations, management and marketing'],
    achievements: ['Grew public engagement'],
    skills: ['Startup Operations', 'Team Leadership', 'Marketing'],
  },
  {
    id: 'exp-nuralis',
    category: 'Internship',
    organization: 'Nuralis AI',
    title: 'Product Designer Intern',
    dates: 'Nov 2024 – Jan 2025',
    summary: 'Product design internship: social media content, product presentation and user-focused design.',
    responsibilities: ['Social media content', 'Product presentation', 'User-focused design'],
    achievements: [],
    skills: ['Product Design', 'Figma'],
  },
  {
    id: 'exp-manydial',
    category: 'Internship',
    organization: 'ManyDial',
    title: 'Business Development Manager Intern',
    dates: 'Mar 2026 – Jul 2026',
    summary: 'Business development internship in e-commerce call automation.',
    responsibilities: [
      'Worked with API-based COD confirmation, cancellation and order-status workflows',
      'Worked in Odoo CRM on sales and customer workflows',
      'Business development and client outreach for e-commerce merchants',
    ],
    achievements: ['Closed sales independently during the internship'],
    skills: ['Business Development', 'Odoo CRM', 'API Integration', 'Sales'],
  },
  {
    id: 'exp-brainbee',
    category: 'Advisory',
    organization: 'Bangladesh Brain Bee',
    title: 'Advisor',
    dates: 'May 2026 – Present',
    current: true,
    summary: 'Advisor for the Brain Bee competition; coordinates organizers and Campus Ambassadors.',
    responsibilities: ['Competition organization', 'Campus ambassador coordination'],
    achievements: ['Around 500 participants in an online competition'],
    skills: ['Team Leadership', 'Stakeholder Management'],
  },
  {
    id: 'exp-hult',
    category: 'Organizational leadership',
    organization: 'Hult Prize at BAUET',
    title: 'Chief of Operations, BAUET Organizing Committee',
    dates: '2026–27 term',
    current: true,
    summary: 'Rose through Executive Officer, Deputy Head and Head of Startup Coordination Team to Chief of Operations for the 2026–27 term.',
    responsibilities: [
      'Organizational development of the BAUET Hult Prize committee',
      'Sponsorship outreach',
      'External judge engagement',
      'Startup ecosystem activities and startup coordination',
    ],
    achievements: ['Team 2nd runner-up 2024', 'Team 1st runner-up 2025'],
    skills: ['Team Leadership', 'Stakeholder Management', 'Sponsorship', 'Startup Operations'],
  },
  {
    id: 'exp-inception',
    category: 'Organizational leadership',
    organization: 'Inception Games Ltd.',
    title: 'BAUET Campus Ambassador',
    dates: '2026',
    summary: 'Campus Ambassador; involvement in game development, esports ecosystem development and technology initiatives. Built a talent plan for Inception Games in November 2026.',
    responsibilities: ['Campus representation', 'Esports ecosystem development', 'Technology initiatives'],
    achievements: ['Built a talent plan for Inception Games (Nov 2026)'],
    skills: ['Business Development', 'Partnership Development'],
  },
]

export const skillGroups: { category: string; items: string[] }[] = [
  {
    category: 'Programming & Development',
    items: ['Python', 'C++', 'Java', 'Golang', 'JavaScript', 'HTML', 'CSS', 'Backend Development', 'API Integration', 'Git & GitHub', 'FastAPI', 'REST API'],
  },
  {
    category: 'Data & AI',
    items: ['Data Analysis', 'Data Processing', 'Feature Engineering', 'Predictive Modeling', 'Machine Learning', 'Model Evaluation', 'AI Tools & LLMs', 'Geospatial Data Analysis', 'Scientific Computing', 'scikit-learn', 'pandas', 'TensorFlow', 'MATLAB'],
  },
  {
    category: 'Business & Management',
    items: ['Business Development', 'Product Management', 'Project Management', 'Business Strategy', 'Market Research', 'Sales & Marketing', 'Partnership Development', 'Startup Operations', 'Team Leadership', 'Stakeholder Management', 'Odoo CRM'],
  },
  {
    category: 'Design & Productivity',
    items: ['Canva', 'Figma (Intermediate)', 'Adobe Illustrator', 'Google Gemini', 'LLM tools', 'Excel', 'Google Sheets', 'Microsoft 365', 'G-Suite'],
  },
]

export const researchInterests = [
  'AI safety and governance',
  'Responsible AI',
  'Usable security and privacy',
  'Human-centered technology',
  'Geospatial intelligence',
  'Earth and planetary sciences',
  'Technology startups',
  'Global business and management',
  'Product innovation',
]

export const researchItems = [
  {
    kind: 'Thesis — in progress',
    title: 'Intrusion Detection System in Smart Home',
    detail: 'BSc thesis in progress, BAUET. Expected Jun 2027.',
  },
  {
    kind: 'Unpublished manuscript',
    title: 'Deep Learning for Skin Cancer: A Chronological Review',
    detail: 'First author. Literature review of 114 papers; 39 references; 4-page IEEE-format manuscript. A manuscript — not a published paper.',
  },
]

export const coursework = [
  'Human-Computer Interaction',
  'Computer and Cybersecurity',
  'Software Engineering',
  'Information System Design',
  'Software Development Project',
]

export const achievements: { date:string; org:string; title:string; detail:string; documentUrl?:string }[] = [
  { date: '2024', org: 'NASA Space Apps Challenge', title: '2nd Runner-Up, Khulna', detail: 'Team Lead, Demeters Crew. The team placed 2nd runner-up in the Khulna regional and progressed to the global round.' },
  { date: '2025', org: 'BAUET Tech Fair', title: '2nd Runner-Up — Software Showcasing (Lupus Cortex)', detail: 'Software Showcasing category at the BAUET Tech Fair 2025.' },
  { date: '2024', org: 'Hult Prize at BAUET', title: '2nd Runner-Up — Hult Prize 2024', detail: 'BAUET Hult Prize team placed 2nd runner-up in 2024, advancing to the international round.' },
  { date: '2025', org: 'Hult Prize at BAUET', title: '1st Runner-Up — Hult Prize 2025', detail: 'BAUET Hult Prize team placed 1st runner-up in 2025, advancing to the national round.' },
  { date: '', org: 'Futuregen Bangladesh', title: 'Best Employee', detail: 'Best Employee award during the Assistant Director of Graphics role.' },
]

export const certifications: { title:string; issuer:string; platform:string; date:string; verifyUrl:string|null; documentUrl?:string }[] = [
  { title: 'Introduction to Software Product Management', issuer: 'University of Alberta', platform: 'Coursera · Non-credit certificate', date: '26 Feb 2025', verifyUrl: 'https://coursera.org/verify/G6KFWOFPCBV8' },
  { title: 'Mastering Data Analysis in Excel', issuer: 'Duke University', platform: 'Coursera · Non-credit certificate', date: '23 Mar 2025', verifyUrl: 'https://coursera.org/verify/WV5WM1X11AGZ' },
  { title: 'Agile with Atlassian Jira', issuer: 'Atlassian', platform: 'Coursera · Non-credit certificate', date: '3 Apr 2025', verifyUrl: 'https://coursera.org/verify/RVZ60649PHZY' },
  { title: 'Gemini Certified Student', issuer: 'Google', platform: 'Google', date: '', verifyUrl: null },
  { title: 'Gemini Certified Educator', issuer: 'Google', platform: 'Google', date: '', verifyUrl: null },
  { title: 'Gemini Certified Faculty', issuer: 'Google', platform: 'Google', date: '', verifyUrl: null },
]

export const education = {
  degree: 'Bachelor of Science in Computer Science and Engineering',
  institution: 'Bangladesh Army University of Engineering & Technology (BAUET)',
  dates: 'Jun 2023 – Jun 2027',
  note: 'Thesis in progress: Intrusion Detection System in Smart Home.',
}

export const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/work', label: 'Work' },
  { to: '/services', label: 'Capabilities' },
  { to: '/insights', label: 'Insights' },
  { to: '/contact', label: 'Contact' },
]

export const seo = { title: '', description: '', imageUrl: '' }

export const contactSettings={endpoint:'',captchaSiteKey:'',googleClientId:''}
