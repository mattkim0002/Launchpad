import React, { useState } from 'react';
import type { UserProfile, WorkExperience, Education } from '../../lib/storage';

interface Props {
  onComplete: (profile: UserProfile) => void;
  existingProfile?: UserProfile | null;
}

const STEPS = ['Basic Info', 'Experience', 'Education', 'Skills', 'Resume'];

const emptyWork = (): WorkExperience => ({
  id: crypto.randomUUID(),
  company: '',
  title: '',
  startDate: '',
  endDate: '',
  description: '',
});

const emptyEdu = (): Education => ({
  id: crypto.randomUUID(),
  school: '',
  degree: '',
  field: '',
  graduationDate: '',
  gpa: '',
});

const emptyProfile = (): UserProfile => ({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: { street: '', city: '', state: '', zip: '', country: 'United States' },
  linkedinUrl: '',
  portfolioUrl: '',
  resumeText: '',
  workExperience: [emptyWork()],
  education: [emptyEdu()],
  skills: [],
  visaSponsorship: false,
  authorizedToWork: true,
  willingToRelocate: false,
  expectedSalary: '',
});

export default function ProfileSetup({ onComplete, existingProfile }: Props) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<UserProfile>(existingProfile ?? emptyProfile());
  const [skillInput, setSkillInput] = useState('');

  const update = (key: keyof UserProfile, value: unknown) =>
    setProfile((p) => ({ ...p, [key]: value }));

  const updateAddr = (key: keyof UserProfile['address'], value: string) =>
    setProfile((p) => ({ ...p, address: { ...p.address, [key]: value } }));

  const updateWork = (id: string, key: keyof WorkExperience, value: string) =>
    setProfile((p) => ({
      ...p,
      workExperience: p.workExperience.map((w) => (w.id === id ? { ...w, [key]: value } : w)),
    }));

  const updateEdu = (id: string, key: keyof Education, value: string) =>
    setProfile((p) => ({
      ...p,
      education: p.education.map((e) => (e.id === id ? { ...e, [key]: value } : e)),
    }));

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !profile.skills.includes(s)) {
      update('skills', [...profile.skills, s]);
      setSkillInput('');
    }
  };

  const removeSkill = (s: string) =>
    update('skills', profile.skills.filter((sk) => sk !== s));

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const canProceed = () => {
    if (step === 0) return profile.firstName && profile.lastName && profile.email;
    return true;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Progress */}
      <div className="px-4 pt-4 pb-2 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted">
            Step {step + 1} of {STEPS.length}
          </span>
          <span className="text-xs font-semibold text-primary">{STEPS[step]}</span>
        </div>
        <div className="h-1 bg-border rounded-full">
          <div
            className="h-1 bg-primary rounded-full transition-all"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {step === 0 && (
          <>
            <h2 className="text-sm font-semibold text-text">Basic Information</h2>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">First Name *</label>
                <input className="input-field" value={profile.firstName} onChange={(e) => update('firstName', e.target.value)} placeholder="Jane" />
              </div>
              <div>
                <label className="label">Last Name *</label>
                <input className="input-field" value={profile.lastName} onChange={(e) => update('lastName', e.target.value)} placeholder="Smith" />
              </div>
            </div>
            <div>
              <label className="label">Email *</label>
              <input className="input-field" type="email" value={profile.email} onChange={(e) => update('email', e.target.value)} placeholder="jane@example.com" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input-field" value={profile.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+1 (555) 000-0000" />
            </div>
            <div>
              <label className="label">Street Address</label>
              <input className="input-field" value={profile.address.street} onChange={(e) => updateAddr('street', e.target.value)} placeholder="123 Main St" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">City</label>
                <input className="input-field" value={profile.address.city} onChange={(e) => updateAddr('city', e.target.value)} placeholder="San Francisco" />
              </div>
              <div>
                <label className="label">State</label>
                <input className="input-field" value={profile.address.state} onChange={(e) => updateAddr('state', e.target.value)} placeholder="CA" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">ZIP</label>
                <input className="input-field" value={profile.address.zip} onChange={(e) => updateAddr('zip', e.target.value)} placeholder="94103" />
              </div>
              <div>
                <label className="label">Country</label>
                <input className="input-field" value={profile.address.country} onChange={(e) => updateAddr('country', e.target.value)} placeholder="United States" />
              </div>
            </div>
            <div>
              <label className="label">LinkedIn URL</label>
              <input className="input-field" value={profile.linkedinUrl || ''} onChange={(e) => update('linkedinUrl', e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <label className="label">Portfolio / GitHub / Website</label>
              <input className="input-field" value={profile.portfolioUrl || ''} onChange={(e) => update('portfolioUrl', e.target.value)} placeholder="https://github.com/..." />
            </div>
            <div className="space-y-1">
              <label className="label">Work Authorization</label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={profile.authorizedToWork} onChange={(e) => update('authorizedToWork', e.target.checked)} className="accent-primary" />
                Authorized to work in the US
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={profile.visaSponsorship} onChange={(e) => update('visaSponsorship', e.target.checked)} className="accent-primary" />
                Need visa sponsorship
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={profile.willingToRelocate} onChange={(e) => update('willingToRelocate', e.target.checked)} className="accent-primary" />
                Willing to relocate
              </label>
            </div>
            <div>
              <label className="label">Expected Salary</label>
              <input className="input-field" value={profile.expectedSalary || ''} onChange={(e) => update('expectedSalary', e.target.value)} placeholder="$120,000" />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-sm font-semibold text-text">Work Experience</h2>
            {profile.workExperience.map((w, i) => (
              <div key={w.id} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">Position {i + 1}</span>
                  {profile.workExperience.length > 1 && (
                    <button
                      className="text-xs text-error"
                      onClick={() => update('workExperience', profile.workExperience.filter((x) => x.id !== w.id))}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input className="input-field" placeholder="Company" value={w.company} onChange={(e) => updateWork(w.id, 'company', e.target.value)} />
                <input className="input-field" placeholder="Title" value={w.title} onChange={(e) => updateWork(w.id, 'title', e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <input className="input-field" placeholder="Start (2022-01)" value={w.startDate} onChange={(e) => updateWork(w.id, 'startDate', e.target.value)} />
                  <input className="input-field" placeholder="End (or present)" value={w.endDate} onChange={(e) => updateWork(w.id, 'endDate', e.target.value)} />
                </div>
                <textarea className="input-field resize-none" rows={3} placeholder="Key responsibilities and achievements..." value={w.description} onChange={(e) => updateWork(w.id, 'description', e.target.value)} />
              </div>
            ))}
            <button
              className="btn-secondary w-full text-xs"
              onClick={() => update('workExperience', [...profile.workExperience, emptyWork()])}
            >
              + Add Position
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-sm font-semibold text-text">Education</h2>
            {profile.education.map((e, i) => (
              <div key={e.id} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">School {i + 1}</span>
                  {profile.education.length > 1 && (
                    <button className="text-xs text-error" onClick={() => update('education', profile.education.filter((x) => x.id !== e.id))}>
                      Remove
                    </button>
                  )}
                </div>
                <input className="input-field" placeholder="School name" value={e.school} onChange={(x) => updateEdu(e.id, 'school', x.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <input className="input-field" placeholder="Degree (B.S.)" value={e.degree} onChange={(x) => updateEdu(e.id, 'degree', x.target.value)} />
                  <input className="input-field" placeholder="Field of Study" value={e.field} onChange={(x) => updateEdu(e.id, 'field', x.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input className="input-field" placeholder="Graduated (2020-05)" value={e.graduationDate} onChange={(x) => updateEdu(e.id, 'graduationDate', x.target.value)} />
                  <input className="input-field" placeholder="GPA (optional)" value={e.gpa || ''} onChange={(x) => updateEdu(e.id, 'gpa', x.target.value)} />
                </div>
              </div>
            ))}
            <button className="btn-secondary w-full text-xs" onClick={() => update('education', [...profile.education, emptyEdu()])}>
              + Add School
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-sm font-semibold text-text">Skills</h2>
            <div className="flex gap-2">
              <input
                className="input-field flex-1"
                placeholder="e.g. TypeScript, React, SQL..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill()}
              />
              <button className="btn-primary whitespace-nowrap" onClick={addSkill}>Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {profile.skills.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 bg-primary-light text-primary text-xs px-2 py-0.5 rounded-full">
                  {s}
                  <button onClick={() => removeSkill(s)} className="hover:text-primary-dark">&times;</button>
                </span>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 className="text-sm font-semibold text-text">Resume Text</h2>
            <p className="text-xs text-muted">Paste the plain text from your resume. This is used by AI to generate personalized answers.</p>
            <textarea
              className="input-field resize-none"
              rows={16}
              placeholder="Paste your resume here..."
              value={profile.resumeText}
              onChange={(e) => update('resumeText', e.target.value)}
            />
          </>
        )}
      </div>

      {/* Nav */}
      <div className="border-t border-border p-4 flex gap-2">
        {step > 0 && (
          <button className="btn-secondary flex-1" onClick={back}>Back</button>
        )}
        {step < STEPS.length - 1 ? (
          <button className="btn-primary flex-1" onClick={next} disabled={!canProceed()}>
            Next
          </button>
        ) : (
          <button
            className="btn-primary flex-1"
            onClick={() => onComplete(profile)}
            disabled={!profile.firstName || !profile.email}
          >
            Save Profile
          </button>
        )}
      </div>
    </div>
  );
}
