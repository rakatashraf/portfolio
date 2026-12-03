-- Rakat World — Supabase schema (Postgres)
-- Run in: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Then run supabase/rls-policies.sql (same way) BEFORE adding any data.
-- Cost: Supabase free tier. No service-role key is ever used by the website.
-- Sole admin: rakatbinashraf@gmail.com (created in Dashboard → Authentication → Users).
-- All content below is VERIFIED ONLY. Placeholder rows are marked status='placeholder'.

create extension if not exists "pgcrypto";

-- One-row site profile -------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  bio text,
  location text,
  availability text,
  email text,
  phone text,
  linkedin text,
  github text,
  cv_url text,               -- Supabase Storage public URL of the current CV, or null
  updated_at timestamptz not null default now()
);

-- Experience / leadership ----------------------------------------------------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  organization text not null,
  summary text,
  responsibilities text[] not null default '{}',
  achievements text[] not null default '{}',
  outcomes text[] not null default '{}',
  skills text[] not null default '{}',
  start_date date,
  end_date date,
  is_current boolean not null default false,
  notes text,                -- internal note, e.g. "NOT founder" — shown in admin only
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Projects -------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text,
  overview text,
  problem text,
  audience text,
  role text,
  technologies text[] not null default '{}',
  features text[] not null default '{}',
  architecture text,
  methodology text,
  results text,
  roadmap text,
  live_url text,
  repo_url text,
  notes text,
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Skills (one row per category) ----------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  items text[] not null default '{}',
  order_index int not null default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  degree text not null,
  institution text not null,
  start_date date,
  end_date date,
  notes text,
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.research_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null,        -- paper | proposal | report | conference | interest
  title text not null,
  description text,
  link text,
  year int,
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization text,
  description text,
  date_text text,            -- free text date ("2024", "May 2026") — many dates are partial
  notes text,
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text not null,
  platform text,
  completed date,
  verify_url text,
  notes text,
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  authors text,
  venue text,
  year int,
  link text,
  notes text,
  order_index int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

-- Character dialogue lines (editable in admin) -------------------------------
create table if not exists public.dialogues (
  key text primary key,
  text text not null,
  updated_at timestamptz not null default now()
);

-- Media library (metadata only — files live in Supabase Storage bucket "media")
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null,
  public_url text,
  alt_text text,
  kind text,                -- screenshot | photo | cv | other
  created_at timestamptz not null default now()
);

-- ============ SLICE 2 ADDITION: contact form inbox ==========================
-- Written ONLY by the Edge Function (supabase/functions/contact/index.ts),
-- which runs with the service-role key server-side. Anon users may INSERT
-- directly too (defence in depth), but can never SELECT — messages are
-- only readable by the admin, in the Studio "Messages" tab.
-- If you ran schema.sql before Slice 2, just run this block on its own.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- updated_at maintenance -----------------------------------------------------
create or replace function public.touch_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;
drop trigger if exists trg_profiles on public.profiles;
create trigger trg_profiles before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists trg_experiences on public.experiences;
create trigger trg_experiences before update on public.experiences for each row execute function public.touch_updated_at();
drop trigger if exists trg_projects on public.projects;
create trigger trg_projects before update on public.projects for each row execute function public.touch_updated_at();
drop trigger if exists trg_dialogues on public.dialogues;
create trigger trg_dialogues before update on public.dialogues for each row execute function public.touch_updated_at();

-- ============================ SEED DATA =====================================
-- Mirrors content.json exactly. Re-running the seeds is safe (ON CONFLICT).

insert into public.profiles (name, role, bio, location, availability, email, phone, linkedin, github, cv_url)
values ('Rakat Bin Ashraf',
 'CSE Student · Product & Data · AI',
 'Final-semester Computer Science and Engineering student at Bangladesh Army University of Engineering & Technology (BAUET), interested in combining technology, business, management and innovation. Experience spans business development and e-commerce operations, startup leadership, student-organisation leadership, product design, and applied AI research projects in urban and agricultural intelligence.',
 'Rajshahi, Bangladesh', 'Classes 8:00 AM – 3:00 PM; available for work from 4:00 PM',
 'rakatbinashraf@gmail.com', '+880 18560-66755',
 'https://www.linkedin.com/in/rakatashraf1', 'https://github.com/rakatashraf', null)
on conflict do nothing;

insert into public.experiences (slug, title, organization, summary, responsibilities, achievements, outcomes, skills, start_date, end_date, is_current, notes, order_index, published) values
('manydial','Business Development Manager Intern','ManyDial','Business development internship in e-commerce call automation.',
 ARRAY['Worked with API-based COD confirmation, cancellation and order-status workflows','Worked in Odoo CRM on sales and customer workflows','Business development and client outreach for e-commerce merchants'],
 ARRAY['Approximately BDT 150,000 in sales during the internship'],
 ARRAY['Hands-on exposure to e-commerce operations and call-automation workflows'],
 ARRAY['Business Development','Odoo CRM','API Integration','Sales'],
 '2026-04-01','2026-07-31',false,'Worked WITH /v1/portal/callerId and /v1/portal/call/dispatch — never built them. Do not claim API development.',1,true),
('hult-prize','Chief of Operations, BAUET Organizing Committee','Hult Prize at BAUET','Rose through Executive Officer, Deputy Head and Head of Startup Coordination Team to Chief of Operations for the 2026–27 term.',
 ARRAY['Organizational development of the BAUET Hult Prize committee','Sponsorship outreach','External judge engagement','Startup ecosystem activities and startup coordination'],
 ARRAY['Chief of Operations, 2026–27 term'], '{}',
 ARRAY['Team Leadership','Stakeholder Management','Sponsorship','Startup Operations'],
 null,null,true,'Progression: Executive Officer → Deputy Head → Head of Startup Coordination Team → Chief of Operations. Exact step dates not supplied.',2,true),
('dhulikona','Managing Director','Dhulikona Bangladesh','Led operations, management and marketing.',
 ARRAY['Led operations, management and marketing'], ARRAY['+20% public engagement'], '{}',
 ARRAY['Startup Operations','Team Leadership','Marketing'],
 '2024-03-01','2025-01-31',false,'Managing Director — NOT founder. Never use "Founded and led the organisation from inception".',3,true),
('brain-bee','Advisor','Bangladesh Brain Bee','Advisor for the Brain Bee competition; coordinates organizers and Campus Ambassadors.',
 ARRAY['Competition organization','Campus ambassador coordination'],
 ARRAY['Approximately 500 participants in an online competition'], '{}',
 ARRAY['Team Leadership','Stakeholder Management'],
 '2026-05-01',null,true,'',4,true),
('nuralis','Product Designer Intern','Nuralis AI','Product design internship: social media content, product presentation and user-focused design.',
 ARRAY['Social media content','Product presentation','User-focused design'], '{}', '{}',
 ARRAY['Product Design','Figma'],
 '2024-11-01','2025-01-31',false,'Included from the verified record, not from the original portfolio brief.',5,true),
('futuregen','Assistant Director of Graphics','Futuregen Bangladesh','Designed marketing materials and promotional content.',
 ARRAY['Designed marketing materials and promotional content','Visual storytelling'],
 ARRAY['+15% engagement','Best Employee award'], '{}',
 ARRAY['Graphic Design','Marketing'],
 '2021-12-01','2022-12-31',false,'',6,true),
('inception-games','BAUET Campus Ambassador','Inception Games Ltd.','Campus Ambassador; involvement in game development, esports ecosystem development and technology initiatives. Built a talent plan for Inception Games in November 2026.',
 ARRAY['Campus representation','Esports ecosystem development','Technology initiatives'], '{}', '{}',
 ARRAY['Business Development','Partnership Development'],
 null,null,false,'Dates not supplied. Do not invent partnerships, jobs, mentors or budgets.',7,true)
on conflict (slug) do nothing;

insert into public.projects (slug, name, tagline, overview, problem, audience, role, technologies, features, architecture, methodology, results, roadmap, live_url, repo_url, notes, order_index, published) values
('lupus-cortex','Lupus Cortex','AI-powered urban intelligence and smart-city wellbeing platform',
 'AI-powered urban intelligence and smart-city wellbeing platform using geospatial and environmental data analysis, machine learning and predictive analytics, with RAG-based AI interaction, NASA Earth observation integrations and a 3D City Builder.',
 'To be added in admin — urban planners need NASA Earth observation data made usable for planning decisions.',
 'Urban planners and researchers','Creator / lead developer',
 ARRAY['Python','Machine Learning','Geospatial Data Analysis','RAG / LLMs','NASA Earth Observation Data','3D City Builder','JavaScript'],
 ARRAY['Geospatial and environmental data analysis','Machine learning and predictive analytics','RAG-based AI interaction','NASA Earth observation integrations','3D City Builder','Research-oriented reporting and visualization'],
 'To be added in admin. Repository includes a backend model service and a web frontend.',
 'To be added in admin.','No verified metrics supplied — do not invent R² or performance figures. Add verified results in admin.','To be added in admin.',
 'https://lupuscortexdata.tech','https://github.com/rakatashraf/lupus-cortex-project',
 'Do NOT link lupus-cortex.vercel.app — 402 DEPLOYMENT_DISABLED. Correct repo is lupus-cortex-project, not lupuscortex.',1,true),
('agrifusion-bd','AgriFusion BD','Agricultural intelligence platform for Bangladesh',
 'Agricultural intelligence platform integrating NASA satellite data for crop monitoring and agricultural risk analysis, with predictive soil moisture and vegetation analysis and a farmer-focused interface for Bangladesh.',
 'To be added in admin — farmers need evidence-based help for crop decisions.',
 'Farmers and agricultural decision-makers in Bangladesh','Creator / lead developer',
 ARRAY['Python','NASA Satellite Data','Predictive Modeling','Geospatial Data Analysis','JavaScript'],
 ARRAY['NASA satellite data integration','Crop monitoring and agricultural risk analysis','Predictive soil moisture and vegetation analysis','Farmer-focused interface','Bangladesh-focused agricultural applications'],
 'To be added in admin. Repository includes backend, frontend, AI, rover and Docker Compose setup.',
 'To be added in admin.','No verified metrics supplied — do not invent yield or accuracy figures. Add verified results in admin.','To be added in admin.',
 'https://rakatashraf.github.io/AgriFusionBD/','https://github.com/rakatashraf/AgriFusionBD',
 'Public name is AgriFusion BD only — no FieldShift in the public UI. Correct live URL is /AgriFusionBD/ (capital); /agri-fusion-bd/ is 404.',2,true)
on conflict (slug) do nothing;

insert into public.skills (category, items, order_index, published) values
('Programming and Development', ARRAY['Python','C++','Golang','JavaScript','HTML','CSS','Backend Development','API Integration','Git and GitHub'],1,true),
('Data and AI', ARRAY['Data Analysis','Data Processing','Feature Engineering','Predictive Modeling','Machine Learning','Model Evaluation','AI Tools and LLMs','Geospatial Data Analysis','Scientific Computing'],2,true),
('Business and Management', ARRAY['Business Development','Product Management','Project Management','Business Strategy','Market Research','Sales and Marketing','Partnership Development','Startup Operations','Team Leadership','Stakeholder Management'],3,true)
on conflict do nothing;

insert into public.education (degree, institution, start_date, end_date, notes, order_index, published) values
('Bachelor of Science in Computer Science and Engineering','Bangladesh Army University of Engineering & Technology (BAUET)','2023-06-01','2027-06-30','Final semester. Date range as printed on the Bible CV (Jun 2023 – Jun 2027). Coursework and academic achievements to be added via admin — none supplied yet, none invented.',1,true)
on conflict do nothing;

insert into public.certifications (title, issuer, platform, completed, verify_url, notes, order_index, published) values
('Introduction to Software Product Management','University of Alberta','Coursera','2025-02-26','https://coursera.org/verify/G6KFWOFPCBV8','Online non-credit course. Instructor: Kenny Wong, Associate Professor, Computing Science. Source PDF: workspace/user/files/Introduction_To_Software_Product_Management.pdf',1,true),
('Mastering Data Analysis in Excel','Duke University','Coursera','2025-03-23','https://coursera.org/verify/WV5WM1X11AGZ','Online non-credit course. Source PDF: workspace/user/files/Mastering_Data_Analysis_in_Excel.pdf',2,true),
('Agile with Atlassian Jira','Atlassian','Coursera','2025-04-03','https://coursera.org/verify/RVZ60649PHZY','Online non-credit course. Verify code RVZ60649PHZY read from the PDF binary. Source PDF: workspace/user/files/Agile_with_Atlassian_Jira.pdf',3,true)
on conflict do nothing;

insert into public.achievements (title, organization, description, date_text, notes, order_index, published) values
('2nd Runner-Up, Khulna — NASA Space Apps Challenge 2024','NASA Space Apps Challenge','Team placed 2nd runner-up in Khulna and progressed to the global round.','2024','From the verified record; details to confirm in admin if needed.',1,true),
('2nd Runner-Up — Tech Fair 2025 (Lupus Cortex)','Tech Fair','Lupus Cortex placed 2nd runner-up at the Tech Fair 2025.','2025','From the verified record; details to confirm in admin if needed.',2,true),
('Best Employee','Futuregen Bangladesh','Best Employee award during the Assistant Director of Graphics role.',null,'Date not supplied — edit in admin.',3,true)
on conflict do nothing;

insert into public.announcements (text, published) values
('Welcome to Rakat World — explore the village in Adventure Mode, or jump straight to any section in Quick Access Mode.', true)
on conflict do nothing;

insert into public.dialogues (key, text) values
('welcome','Hey! Welcome to my world. I''m Rakat. Let''s explore what I''ve been building.'),
('education','This is the Academy — my BAUET journey and what I''m learning.'),
('experience','Here you''ll find my professional journey, leadership experience, and the organizations I''ve worked with.'),
('skills','The Innovation Lab — the tools and skills I actually use. Pick a category to see more.'),
('projects-lupus','This is Lupus Cortex, one of my AI-powered urban intelligence projects. Want to explore how it works?'),
('projects-agrifusion','This is AgriFusion BD — agricultural intelligence for Bangladesh, built on NASA satellite data.'),
('research','The Research Library — AI safety, responsible AI, usable security, and geospatial intelligence.'),
('achievements','Achievement Mountain — competitions and recognition along the way.'),
('future','Future City — where I''m headed next: responsible AI, geospatial intelligence, and building products that matter.'),
('contact','Contact Station — the fastest way to reach me is LinkedIn or email. My CV is one click away.')
on conflict (key) do nothing;

-- research_items, publications, media: intentionally EMPTY.
-- No papers, publications or testimonials were supplied — add them via admin.
-- Nothing is invented here.
