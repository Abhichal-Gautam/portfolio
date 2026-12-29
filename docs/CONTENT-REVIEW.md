# Content review — status after the verified brief

Updated after receiving `Abhichal_Gautam.pdf`, the Amazon dashboard screenshot and the verified project information.

## 1. Applied from verified sources (done)

| Item | Source | Result on the site |
| --- | --- | --- |
| Résumé PDF | `Abhichal_Gautam.pdf` | Published as v1; hero "Download résumé", `/resume` inline viewer and every download link now work |
| Experience | Résumé | Talent Portus · Data Research Intern · currently working, with the three responsibilities verbatim |
| Education | Résumé | BCA (in progress) + Class 12 74.8% (2024) + Class 10 81.5% (2022) |
| Skills | Résumé | Added Data Collection, Dynamic Arrays, Data Modeling, Charts, Slicers, Responsive Design, Communication, Teamwork, Record Keeping, Meeting Deadlines |
| Phone | Résumé | Stored on the profile (`+91 9720093943`) — not printed anywhere on the public pages |
| Experience dates | Your correction | **Pre-Sales Associate** · Talent Portus · Nov 2026 – Present (current) and **Data Analyst Intern** · Jun 2026 – Nov 2026, with the PPO conversion noted |
| GitHub | Your message | `github.com/abhichal-gautam81` — icon in the header, footer and contact section |
| Résumé PDF | Regenerated | v2 replaces v1: it now leads with Pre-Sales Associate and the corrected dates. v1 is retained (inactive) in `/admin/resume` |
| Superstore Sales Analysis | Verified brief | Primary featured project with all five reported findings unchanged and the LinkedIn write-up linked as "Source write-up" |
| Amazon Sales Dashboard | Screenshot + brief | Second featured project, KPI cards read from the screenshot ($2.18M / $811.09K / 27.75K / 19.42M), enhanced cover + original capture in the gallery |
| Netflix Clone | Résumé | Case study updated to the résumé's wording |

### How the reported figures are framed

The Superstore numbers are presented exactly as supplied and explicitly attributed:

> "These figures are exactly as reported in my project write-up. They come from my own analysis of the dataset and have
> not been independently audited." — shown under *Results & impact* on the case-study page.

The Amazon dashboard figures carry the same treatment: they are described as "read directly from the dashboard
screenshot shown on this page — the dashboard output for this dataset, not an independently verified business result."

**Not transcribed:** the category table (`YTD Sales`, `QTD Sales`, `%YTD Sales`) and the top-5 product names in the
screenshot are only a few pixels tall and cannot be read reliably. Rather than guess at numbers, the case study
describes the visual structure and the four headline KPIs, which are legible. If you want exact category/product
figures on the page, send them and they can be added verbatim in one edit.

## 2. Still needs you

| Item | Current state | Fix it at |
| --- | --- | --- |
| Certification dates | "date pending" on both | `/admin/certifications` → Issue date |
| "Basic Computer Skills" issuer | Shown as "Issuer to be confirmed" | `/admin/certifications` → Issuer |
| Certificate images / verification links | Not shown | `/admin/certifications` |
| School names for Class 12 / Class 10 | "School details to be added" | `/admin/education` → Institution |
| GitHub profile URL | No GitHub icon anywhere | `/admin/profile` → GitHub URL |
| Superstore dashboard screenshot | Cover is a labelled chart placeholder | `/admin/projects` → *Superstore* → upload cover |
| Higher-resolution Amazon dashboard | Enhanced from a 789×433 capture; sharp but soft at full size | `/admin/projects` → *Amazon* → replace cover + screenshot |
| Netflix Clone repository / live link | Not shown | `/admin/projects` → Repository / Live URL |
| Profile photograph | Monogram placeholder | `/admin/profile` → upload photo |

## 3. Copy still authored by me — read it and make it yours

| Field | Where | Edit at |
| --- | --- | --- |
| Hero subheadline | Under the name | `/admin/profile` |
| Short intro (updated with résumé facts) | Hero / metadata | `/admin/profile` |
| About — introduction | About section | `/admin/profile` |
| About — career journey (updated) | About section | `/admin/profile` |
| Working philosophy | Pull quote | `/admin/profile` |
| Focus & interests | Chips | `/admin/profile` |
| Skill category descriptions (7) | Skills cards | `/admin/skills` |
| Experience summary | Timeline | `/admin/experience` |
| Superstore / Amazon / Netflix problem, objectives, methodology | Case-study pages | `/admin/projects` |
| Privacy notice, availability line, SEO copy | Footer, contact, metadata | `/admin/settings` |

## 4. Skill proficiency

Still **no percentages set** — no progress bars render anywhere. Add values only where you are comfortable defending
the number in an interview (`/admin/skills` → Proficiency %).

## 5. Ten-minute launch checklist

2. `/admin/certifications` — dates, issuer, certificate images
3. `/admin/education` — school names
4. `/admin/profile` — GitHub URL, portrait photo, read the About copy
5. `/admin/projects` — Superstore cover, higher-res Amazon export, Netflix links
6. `/admin/settings` — production URL, accent, SEO copy
7. `/admin/settings` → change password, then delete `ADMIN-CREDENTIALS.txt`
8. `/admin/messages` — clear any test rows

## 6. Note on the résumé PDF

The PDF you uploaded said "Data Research Intern · Currently Working", which now conflicts with your correction
(Data Analyst Intern Jun–Nov 2026 → Pre-Sales Associate Nov 2026–present). Shipping a download that contradicts the
page it sits on is worse than shipping an out-of-date one, so **v2 was generated from the same verified data as the
site** — one page, A4, same facts, same reported-figures caveat. Your original is kept as v1 in `/admin/resume` and can
be re-activated in one click, and you can upload your own file over v2 at any time without touching any code.

If you have a résumé template you prefer, upload it — nothing on the site depends on the generated layout.
