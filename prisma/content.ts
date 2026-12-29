/**
 * Authored content — the single source of truth for `npm run db:seed`.
 *
 * Everything here was supplied or confirmed by Abhichal Gautam (resume PDF,
 * dashboard screenshot, and direct corrections). Nothing is invented:
 *  - dates, employers and titles come from the resume or his corrections;
 *  - project figures are reproduced exactly as reported and are explicitly
 *    labelled as self-reported, not independently audited;
 *  - fields he has not supplied stay empty and render as "pending", never as
 *    a guess.
 *
 * Change copy in the admin panel once the site is running; this file only
 * matters for a fresh database.
 */

type ProjectSeed = {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  summary: string;
  problem: string;
  objectives: string;
  tools: string;
  methodology: string;
  keyFindings: string;
  results: string;
  docUrl?: string;
  repoUrl?: string;
  liveUrl?: string;
  coverImage?: string;
  status: 'PUBLISHED' | 'DRAFT';
  featured: boolean;
  sortOrder: number;
  images?: { url: string; alt: string; caption: string; sortOrder: number }[];
};

export const PROFILE = {
  id: 'main',
  fullName: 'Abhichal Gautam',
  headline: 'Data analytics, business intelligence and dashboards that answer the question.',
  subheadline:
    'I clean messy data, model it properly, and turn it into reports people can act on — Excel, Power Query and Power BI, with front-end skills when the insight needs a screen.',
  intro:
    'Pre-Sales Associate at Talent Portus, where I moved after a six-month data analyst internship that converted into a pre-placement offer. I clean and validate data, build Excel and Power BI dashboards, and translate what the numbers say into something a client or a sales conversation can use.',
  aboutIntro:
    'I am Abhichal Gautam, a data-focused developer from Agra, Uttar Pradesh. My work sits between the spreadsheet and the story: taking exports that arrive inconsistent, making them trustworthy, and then building the report that makes the answer obvious.',
  aboutJourney:
    'I joined Talent Portus as a Data Analyst Intern in June 2026 and worked there until November 2026 — collecting and organising data from multiple sources, cleaning and validating it for errors, mismatches, duplicates and blanks, and reviewing datasets for trends worth flagging. That internship converted into a pre-placement offer, and since November 2026 I have been a Pre-Sales Associate at the same company, working on the front end of the deal: understanding requirements, supporting proposals and turning analysis into material clients can act on.\n\nAlongside work I am completing a Bachelor of Computer Applications at Uttam Institute of Management & Technology, and I keep building end-to-end analytics projects — most recently a Superstore sales analysis in Excel with Python-assisted cleaning, and a Power BI dashboard over raw Amazon sales data.',
  philosophy:
    'A dashboard is an argument, not a gallery. If a chart does not change what someone does next, it does not belong on the page. That means validating the data before visualising it, labelling honestly, and keeping every transformation documented so the number can be defended.',
  interests:
    'Business intelligence\nData storytelling and dashboard design\nData research and verification\nPre-sales and business analysis\nFront-end development for data products',
  location: 'Agra, Uttar Pradesh, India',
  email: 'abhichal501@gmail.com',
  phone: '+91 9720093943',
  linkedinUrl: 'https://www.linkedin.com/in/abhichal-gautam/',
  githubUrl: 'https://github.com/abhichal-gautam81',
  availability: 'Open to data analytics, BI and reporting roles',
  yearsLabel: 'Pre-Sales Associate · BCA in progress',
};

export const CATEGORIES: { name: string; slug: string; description: string; skills: string[] }[] = [
  {
    name: 'Data Analytics',
    slug: 'data-analytics',
    description: 'Turning raw, messy exports into clean, decision-ready datasets.',
    skills: [
      'Data Cleaning',
      'Data Validation',
      'Data Visualization',
      'Reporting',
      'Data Research',
      'Data Collection',
    ],
  },
  {
    name: 'Business Intelligence',
    slug: 'business-intelligence',
    description: 'Modelling data and building reports that stakeholders actually open.',
    skills: ['Dashboard Development', 'Basic DAX', 'KPI Design', 'Business Analysis', 'Pre-Sales Support'],
  },
  {
    name: 'Data Research',
    slug: 'data-research',
    description: 'Sourcing, verifying and structuring information that does not arrive tidy.',
    skills: ['Data Research', 'Data Management', 'Source Verification', 'Documentation'],
  },
  {
    name: 'Microsoft Excel',
    slug: 'microsoft-excel',
    description: 'The workhorse: fast, auditable spreadsheets and repeatable transformations.',
    skills: ['Advanced Excel', 'VLOOKUP / XLOOKUP', 'Pivot Tables', 'Power Query', 'Dynamic Arrays'],
  },
  {
    name: 'Power BI',
    slug: 'power-bi',
    description: 'Interactive reports, data models and DAX measures.',
    skills: ['Power BI', 'Report Design', 'Data Modeling', 'Basic DAX', 'Charts', 'Slicers'],
  },
  {
    name: 'Web Development',
    slug: 'web-development',
    description: 'Front-end fundamentals used to ship the dashboards and this site.',
    skills: ['HTML', 'CSS', 'JavaScript', 'Responsive Design'],
  },
  {
    name: 'Professional Skills',
    slug: 'professional-skills',
    description: 'How the work gets delivered.',
    skills: [
      'Pre-Sales & Business Analysis',
      'Stakeholder Communication',
      'Attention to Detail',
      'Problem Solving',
      'Communication',
      'Teamwork',
      'Record Keeping',
      'Meeting Deadlines',
    ],
  },
];

/** Roles seeded by earlier versions that must not linger on an existing database. */
export const LEGACY_EXPERIENCE_ROLES = ['Data Research Intern'];
export const LEGACY_PROJECT_SLUGS = ['amazon-sales-report'];

export const EXPERIENCE = [
  {
    company: 'Talent Portus',
    role: 'Pre-Sales Associate',
    employment: 'Full-time',
    startDate: '2026-11',
    endDate: '',
    isCurrent: true,
    summary:
      'Pre-sales support: understanding client requirements and turning analysis and data work into material that supports proposals and business conversations.',
    highlights: [
      'Support the pre-sales stage — understanding requirements and preparing the material that goes in front of a client.',
      'Carry the data habit across: qualify what a client actually needs before scoping an analysis or a report.',
      'Converted from the Data Analyst Internship on a pre-placement offer (PPO) in November 2026.',
    ],
    sortOrder: 0,
    isVisible: true,
  },
  {
    company: 'Talent Portus',
    role: 'Data Analyst Intern',
    employment: 'Internship',
    startDate: '2026-06',
    endDate: '2026-11',
    isCurrent: false,
    summary: 'Data collection, cleaning and validation to support team analysis and reporting.',
    highlights: [
      'Collected and organised data from multiple sources to support team analysis and reporting.',
      'Cleaned and validated datasets — checking for errors, mismatches, duplicates, blank values and other data-quality issues.',
      'Reviewed datasets to identify trends and patterns, and flagged notable findings for further analysis.',
      'Completed the internship and received a pre-placement offer (PPO) for a full-time role.',
    ],
    sortOrder: 1,
    isVisible: true,
  },
];

export const EDUCATION = [
  {
    institution: 'Uttam Institute of Management & Technology',
    degree: 'Bachelor of Computer Applications (BCA)',
    field: 'Computer Applications',
    isCurrent: true,
    description: 'Currently pursuing.',
    sortOrder: 0,
    isVisible: true,
  },
  {
    institution: 'School details to be added',
    degree: 'Class 12 (Senior Secondary)',
    grade: '74.8%',
    endYear: '2024',
    description: 'Completed 2024.',
    sortOrder: 1,
    isVisible: true,
  },
  {
    institution: 'School details to be added',
    degree: 'Class 10 (Secondary)',
    grade: '81.5%',
    endYear: '2022',
    description: 'Completed 2022.',
    sortOrder: 2,
    isVisible: true,
  },
];

export const CERTIFICATIONS = [
  {
    title: 'Basics of Data Analytics',
    issuer: 'Microsoft × PW (Physics Wallah)',
    issueDate: '',
    description: 'Foundations of data analytics — data types, analysis workflow and interpretation.',
    sortOrder: 0,
    isVisible: true,
  },
  {
    title: 'Basic Computer Skills',
    issuer: 'Issuer to be confirmed',
    issueDate: '',
    description: 'Fundamentals of computer operation and productivity software.',
    sortOrder: 1,
    isVisible: true,
  },
];

const AMAZON_COVER = '/api/media/projects/amazon-dashboard-enhanced.webp';

export const PROJECTS: ProjectSeed[] = [
  {
    slug: 'superstore-sales-analysis',
    title: 'Superstore Sales Analysis — Excel Dashboard',
    tagline:
      'Four years of Superstore orders (2014–2017) cleaned, validated and turned into an 11-visual Excel dashboard with a Python-assisted workflow.',
    category: 'Data Analytics',
    summary:
      'An end-to-end Excel analytics project over the Superstore dataset: 5,009 orders from 793 customers in the United States between January 2014 and December 2017 — 37,871 units and $2,296,919 in sales. The data was cleaned and made consistent first, then modelled into a two-page Excel dashboard: a performance view (KPI strip, growth, seasonality, geography, category, customer segment and fulfilment) and a profitability view (sub-category profit, discount bands, weakest states and top customers). Excel formulas handled the modelling and dashboard logic; Python was used alongside them during the analysis.',
    problem:
      'A four-year Superstore extract is wide and inconsistent: duplicate and mismatched records, inconsistent labels across category and sub-category, blanks, and discounts recorded with no context. Without a cleaning and validation pass, any revenue or margin figure is unsafe to quote — and with 37,871 units across 5,009 orders, the patterns that matter (which categories actually make money, where discounting turns negative) stay buried in rows.',
    objectives:
      'Clean and de-duplicate the order table and remove inconsistencies before any figure is calculated\nValidate the fields that drive revenue and margin — sales, profit, discount, quantity\nBuild a two-page Excel dashboard with KPI cards and 11 visualisations covering growth, geography, category, segment and fulfilment\nQuantify how discounting behaviour relates to profitability\nUse Python where it made the cleaning or analysis faster than formulas alone',
    tools: 'Microsoft Excel, Excel Formulas, Pivot Tables, Charts, Python, Data Cleaning, Data Validation',
    methodology:
      'The workflow started with profiling the raw orders: row counts, data types, duplicates, blank fields and inconsistent category/sub-category labels. Cleaning and inconsistency removal came next, so every downstream figure used the same definitions. The cleaned table then fed an Excel model — formulas for calculated fields and ratios, Pivot Tables for aggregation — and from that model the dashboard was assembled across two pages. Page one carries the KPI strip (total sales, total profit, profit margin, total orders, customers, average ship time) plus six visuals for yearly growth, month-by-month seasonality, region, category, customer segment and ship mode. Page two is the profitability read: profit by sub-category, profit by discount band, the ten strongest states by sales, the ten weakest states by profit, and the ten highest-value customers — five more visuals, eleven in total. Python was used during the analysis alongside the Excel formulas.',
    keyFindings: JSON.stringify([
      'Revenue increased 52% to $2.3M across the analysed period.',
      'Overall profit margin came out at 12.5%, on an average discount of 15.6%.',
      'Discounts above 20% were associated with approximately $135K in losses.',
      'Orders sold at full price carried a 30% margin.',
      'Tables (–$17,725), Bookcases (–$3,471) and Supplies (–$1,181) were the loss-making sub-categories.',
      'Technology leads both sales ($836,154) and profit ($145,455); Furniture sells almost as much ($741,718) but keeps only $18,463.',
      'The Consumer segment drives 51% of sales, and Standard Class carries 2,994 of the 5,009 orders.',
    ]),
    results:
      'Reported outcomes from my own analysis of the Superstore dataset: revenue up 52% to $2.3M, a 12.5% profit margin, discounts above 20% associated with roughly $135K in losses, a 30% margin on full-price orders, and Tables, Bookcases and Supplies identified as loss-making sub-categories.\n\nThe dashboard itself reports $2,296,919 total sales and $286,409 total profit across 5,009 orders, 793 customers and 37,871 units, with an average order value of $459 and 4.0 days from order to ship. Every discount band above 20% is loss-making (21–30%: −$80,317; 31–50%: −$48,488; 51–70%: −$76,359), while the 0% band alone carries $1,320,988 of profit.\n\nThese figures are exactly as reported in my project write-up and as displayed by the dashboard. They come from my own analysis of the dataset and have not been independently audited.',
    docUrl: 'https://lnkd.in/p/gnuztxh4',
    coverImage: '/api/media/projects/superstore-dashboard-enhanced.webp',
    status: 'PUBLISHED',
    featured: true,
    sortOrder: 0,
    images: [
      {
        url: '/api/media/projects/superstore-dashboard-enhanced.webp',
        alt: 'Superstore Sales Performance Dashboard: KPI strip with total sales $2,296,919, profit margin 12.5% and 5,009 orders, plus charts for yearly growth, monthly trend, region, category, customer segment and ship mode',
        caption: 'Page 1 — performance dashboard: KPI strip, growth, seasonality, geography, category, segment and fulfilment',
        sortOrder: 0,
      },
      {
        url: '/api/media/projects/superstore-dashboard-original.png',
        alt: 'Original unenhanced screenshot of the Superstore performance dashboard',
        caption: 'Page 1, original capture (unprocessed)',
        sortOrder: 1,
      },
      {
        url: '/api/media/projects/superstore-profitability-enhanced.webp',
        alt: 'Superstore profitability page: profit by sub-category, profit by discount band showing losses above 20% discount, top and weakest states by profit, and top customers by sales',
        caption: 'Page 2 — profitability view: sub-category, discount bands, weakest states and top customers',
        sortOrder: 2,
      },
      {
        url: '/api/media/projects/superstore-profitability-original.png',
        alt: 'Original unenhanced screenshot of the Superstore profitability page',
        caption: 'Page 2, original capture (unprocessed)',
        sortOrder: 3,
      },
    ],
  },
  {
    slug: 'amazon-sales-dashboard',
    title: 'Amazon Sales Dashboard — Power BI',
    tagline:
      'Raw Amazon product-sales data prepared in Excel Power Query, then modelled into a Power BI dashboard for YTD/QTD revenue, product performance and review volume.',
    category: 'Business Intelligence',
    summary:
      'A business intelligence dashboard built from raw Amazon product-sales data. The data was prepared in Excel Power Query — duplicates removed, data types corrected, blanks handled — then loaded into Power BI for a KPI-led report covering sales over time, product categories and the top products by revenue and reviews.',
    problem:
      'Raw marketplace exports do not arrive analysis-ready: duplicate rows, wrong data types and blank values distort any totals built on top of them. There also has to be a report layer that lets someone compare year-to-date against quarter-to-date performance and see which products actually move the numbers.',
    objectives:
      'Prepare the raw dataset in Power Query before any measure is written\nBuild a clean data model for Power BI\nSurface YTD and QTD sales, units sold and review volume as KPI cards\nShow sales trend by month and by week\nCompare product categories and rank the top 5 products by sales and by reviews\nMake the report filterable with category and quarter slicers',
    tools: 'Microsoft Excel, Power Query, Power BI, Basic DAX, Data Modelling, Slicers',
    methodology:
      'Preparation happened in Excel Power Query: duplicate records were removed, data types corrected and blank values handled so the model would not carry silent errors. The cleaned table was loaded into Power BI and modelled, with measures written in basic DAX for the time-based KPIs. The report page combines four KPI cards with trend visuals (sales by month and by week), a category table showing YTD sales, QTD sales and % of YTD sales with data bars, and two ranked bar charts for the top 5 products by YTD sales and by YTD reviews. Category and quarter slicers filter the whole page.',
    keyFindings: JSON.stringify([
      'Headline KPI cards report $2.18M YTD sales and $811.09K QTD sales.',
      'YTD products sold is shown as 27.75K, with 19.42M YTD reviews.',
      'Monthly and weekly trend visuals make seasonal peaks visible rather than buried in rows.',
      'Category-level YTD vs QTD performance is compared in one table with % of YTD sales and in-cell data bars.',
      'Top 5 products are ranked separately by YTD sales and by YTD reviews, so revenue leaders and review leaders can be compared.',
    ]),
    results:
      'The dashboard reports $2.18M YTD sales, $811.09K QTD sales, 27.75K YTD products sold and 19.42M YTD reviews, with category, monthly and weekly breakdowns and top-5 product rankings.\n\nThose figures are read directly from the dashboard screenshot shown on this page — they are the dashboard output for this dataset, not an independently verified business result.',
    coverImage: AMAZON_COVER,
    status: 'PUBLISHED',
    featured: true,
    sortOrder: 1,
    images: [
      {
        url: AMAZON_COVER,
        alt: 'Amazon Sales Dashboard in Power BI: KPI cards for YTD and QTD sales, sales-by-month and sales-by-week charts, product-category table and top-5 product rankings',
        caption: 'Dashboard overview — enhanced upscale of the Power BI report page',
        sortOrder: 0,
      },
      {
        url: '/api/media/projects/amazon-dashboard-original.png',
        alt: 'Original unenhanced capture of the Amazon Sales Dashboard',
        caption: 'Original capture, unprocessed',
        sortOrder: 1,
      },
    ],
  },
  {
    slug: 'netflix-clone',
    title: 'Netflix Clone — Frontend Website',
    tagline: 'A Netflix-style streaming interface built with HTML, CSS and JavaScript.',
    category: 'Web Development',
    summary:
      'A frontend recreation of the Netflix browsing experience: a banner section and poster rows, responsive CSS layouts for different screen sizes, and JavaScript-driven interaction.',
    problem:
      'Streaming interfaces look simple and are not: horizontally arranged poster rows, layered imagery over a hero banner, and a layout that has to hold together from phone to desktop.',
    objectives:
      'Reproduce the Netflix-style banner and poster-row layout\nApply responsive CSS so the layout works across screen sizes\nUse JavaScript to add interactive behaviour\nKeep the markup and styles readable enough to extend',
    tools: 'HTML, CSS, JavaScript, Responsive Design',
    methodology:
      'The page is structured semantically first, styled with layout-focused CSS (flex/grid rows, image overlays on the banner), then made responsive with breakpoints so poster rows reflow on smaller screens. JavaScript handles the interactive behaviour on the page.',
    keyFindings: JSON.stringify([]),
    results: '',
    status: 'PUBLISHED',
    featured: false,
    sortOrder: 2,
  },
];
