import { Mail, Linkedin, Github, MapPin, Clock } from 'lucide-react';
import { Reveal } from '@/components/ui/reveal';
import { ContactForm } from '@/components/site/contact-form';
import { SectionHeading } from '@/components/site/section-heading';

export function ContactSection({
  email,
  linkedinUrl,
  githubUrl,
  location,
  availability,
}: {
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  location: string;
  availability: string;
}) {
  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-24 py-20">
      <div className="container-page grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading
            index="07"
            eyebrow="Contact"
            title={
              <span id="contact-title">
                Have a dataset that needs <em className="not-italic" style={{ color: 'rgb(var(--accent))' }}>a clear answer?</em>
              </span>
            }
            description="A role, a dashboard, a reporting problem, or just a hello. Tell me what the data needs to say and I will tell you how I would get there."
          />

          <Reveal delay={80}>
            <ul className="mt-8 space-y-3 text-[14px]">
              <li>
                <a href={`mailto:${email}`} className="group flex items-center gap-3 text-muted transition-colors hover:text-[rgb(var(--text))]">
                  <span className="grid h-9 w-9 place-items-center rounded-xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                    <Mail className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Email</span>
                    {email}
                  </span>
                </a>
              </li>
              {linkedinUrl && (
                <li>
                  <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-muted transition-colors hover:text-[rgb(var(--text))]">
                    <span className="grid h-9 w-9 place-items-center rounded-xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                      <Linkedin className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">LinkedIn</span>
                      /in/abhichal-gautam
                    </span>
                  </a>
                </li>
              )}
              {githubUrl && (
                <li>
                  <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-muted transition-colors hover:text-[rgb(var(--text))]">
                    <span className="grid h-9 w-9 place-items-center rounded-xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                      <Github className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">GitHub</span>
                      View repositories
                    </span>
                  </a>
                </li>
              )}
              <li className="flex items-center gap-3 text-muted">
                <span className="grid h-9 w-9 place-items-center rounded-xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                  <MapPin className="h-4 w-4" />
                </span>
                <span>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Location</span>
                  {location}
                </span>
              </li>
              {availability && (
                <li className="flex items-center gap-3 text-muted">
                  <span className="grid h-9 w-9 place-items-center rounded-xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                    <Clock className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Availability</span>
                    {availability}
                  </span>
                </li>
              )}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={120}>
          <ContactForm />
        </Reveal>
      </div>
    </section>
  );
}
