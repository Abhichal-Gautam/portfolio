import Image from 'next/image';
import { GraduationCap, BadgeCheck, ExternalLink, Award } from 'lucide-react';
import { Reveal } from '@/components/ui/reveal';
import type { Certification, Education } from '@prisma/client';
import { formatMonth } from '@/lib/utils';

export function EducationCerts({
  education,
  certifications,
}: {
  education: Education[];
  certifications: Certification[];
}) {
  return (
    <div className="mt-10 grid gap-5 lg:grid-cols-2">
      <Reveal>
        <div className="card h-full p-5">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" style={{ color: 'rgb(var(--accent))' }} />
            <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Education</h3>
          </div>
          <ul className="mt-4 space-y-4">
            {education.map((item) => (
              <li key={item.id} className="border-l pl-4" style={{ borderColor: 'rgb(var(--accent) / 0.4)' }}>
                <p className="text-[15px] font-semibold">{item.degree}</p>
                <p className="text-[13px] text-muted">{item.institution}</p>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  {item.startYear && item.endYear
                    ? `${item.startYear} — ${item.isCurrent ? 'Present' : item.endYear}`
                    : item.startYear
                      ? `${item.startYear} — ${item.isCurrent ? 'Present' : ''}`
                      : item.isCurrent
                        ? 'Currently pursuing'
                        : 'Dates pending'}
                  {item.grade ? ` · ${item.grade}` : ''}
                </p>
                {item.description && <p className="mt-2 text-[13px] leading-relaxed text-muted">{item.description}</p>}
              </li>
            ))}
            {education.length === 0 && <li className="text-[13px] text-muted">No education entries published yet.</li>}
          </ul>
        </div>
      </Reveal>

      <Reveal delay={80}>
        <div className="card h-full p-5">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4" style={{ color: 'rgb(var(--accent))' }} />
            <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Certifications</h3>
          </div>
          <ul className="mt-4 space-y-4">
            {certifications.map((cert) => (
              <li key={cert.id} className="flex gap-3">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'rgb(var(--accent))' }} />
                <div className="min-w-0">
                  <p className="text-[14.5px] font-semibold">{cert.title}</p>
                  <p className="text-[12.5px] text-muted">{cert.issuer}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">
                    {cert.issueDate ? formatMonth(cert.issueDate) : 'date pending'}
                  </p>
                  {cert.description && <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{cert.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors hover:text-[rgb(var(--accent))]"
                        style={{ color: 'rgb(var(--accent))' }}
                      >
                        Verify <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {cert.imageUrl && (
                      <a href={cert.imageUrl} target="_blank" rel="noopener noreferrer" className="text-muted">
                        <Image
                          src={cert.imageUrl}
                          alt={`${cert.title} certificate`}
                          width={96}
                          height={64}
                          className="h-12 w-auto rounded-md border object-cover"
                          style={{ borderColor: 'rgb(var(--line))' }}
                          loading="lazy"
                        />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
            {certifications.length === 0 && (
              <li className="text-[13px] text-muted">No certifications published yet.</li>
            )}
          </ul>
        </div>
      </Reveal>
    </div>
  );
}
