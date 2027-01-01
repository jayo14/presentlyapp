import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { closingLink } from './LandingPage/Closing';
import { gold, ink, wrap } from './LandingPage/ui';
import { PageHero, SiteShell, inlineLink } from './PublicPage';
import { SEO } from './SEO';

const SUPPORT_EMAIL = 'support@getpresently.com.ng';

const roles = [
  { id: 'backend', title: 'Backend developer', desc: 'Work on the Django API behind every register.' },
  { id: 'mobile', title: 'Mobile developer', desc: 'Build the phone app with React Native and Expo.' },
  { id: 'design', title: 'UI/UX designer', desc: 'Make check-in and reports easier to use.' },
  { id: 'social', title: 'Social media creator', desc: 'Show lecturers and students what Presently does.' },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[\p{L}][\p{L}\s'-]{1,79}$/u;
const MIN_REASON_LENGTH = 25;
const MAX_REASON_LENGTH = 600;

type FormData = {
  name: string;
  email: string;
  portfolio: string;
  reason: string;
};

type FormErrors = Partial<Record<keyof FormData | 'role', string>>;

const sanitizeName = (value: string) =>
  value.replace(/[^\p{L}\s'-]/gu, '').replace(/\s{2,}/g, ' ').slice(0, 80);

const sanitizeEmail = (value: string) =>
  value.replace(/\s+/g, '').replace(/[<>]/g, '').slice(0, 120);

const sanitizePortfolio = (value: string) =>
  value.replace(/[<>]/g, '').trim().slice(0, 160);

const sanitizeReason = (value: string) =>
  value.replace(/[<>]/g, '').replace(/\s{3,}/g, '  ').slice(0, MAX_REASON_LENGTH);

const normalizePortfolioUrl = (value: string) =>
  !value || /^https?:\/\//i.test(value) ? value : `https://${value}`;

const isValidPortfolioUrl = (value: string) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const buildMailto = ({ name, email, portfolio, reason }: FormData, role: string) => {
  const body = [
    `Role: ${role}`,
    `Name: ${name}`,
    `Email: ${email}`,
    `Portfolio: ${portfolio || 'Not given'}`,
    '',
    'Why I want to join:',
    reason,
  ].join('\r\n');
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Volunteer application: ${role}`)}&body=${encodeURIComponent(body)}`;
};

const label = 'block font-semibold';
const field = 'mt-2 w-full rounded-2xl border bg-[#FBF9F4] px-5 text-base text-text placeholder:text-[#6B6657] focus:outline focus:outline-2 focus:outline-[#1B1811]';
const fieldError = 'mt-2 text-sm font-medium text-[#B42318]';

export const VolunteersPage: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [draftLink, setDraftLink] = useState('');
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    portfolio: '',
    reason: ''
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (data: FormData, role: string): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!role) nextErrors.role = 'Select a role to continue.';
    if (!data.name.trim()) nextErrors.name = 'Full name is required.';
    else if (!NAME_REGEX.test(data.name.trim())) nextErrors.name = 'Use 2-80 letters only.';

    if (!data.email.trim()) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_REGEX.test(data.email.trim())) nextErrors.email = 'Enter a valid email address.';

    if (data.portfolio && !isValidPortfolioUrl(normalizePortfolioUrl(data.portfolio))) {
      nextErrors.portfolio = 'Enter a valid portfolio URL.';
    }

    if (!data.reason.trim()) nextErrors.reason = 'Tell us why you want to join.';
    else if (data.reason.trim().length < MIN_REASON_LENGTH) {
      nextErrors.reason = `Please add at least ${MIN_REASON_LENGTH} characters.`;
    }

    return nextErrors;
  };

  const updateFormField = (field: keyof FormData, value: string) => {
    setDraftLink('');
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const { [field]: _, ...rest } = prev;
      return rest;
    });
  };

  const handleRoleSelect = (roleId: string) => {
    setDraftLink('');
    setSelectedRole(roleId);
    setErrors((prev) => {
      if (!prev.role) return prev;
      const { role: _, ...rest } = prev;
      return rest;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedData: FormData = {
      name: sanitizeName(formData.name).trim(),
      email: sanitizeEmail(formData.email).toLowerCase(),
      portfolio: normalizePortfolioUrl(sanitizePortfolio(formData.portfolio)),
      reason: sanitizeReason(formData.reason).trim()
    };

    setFormData(normalizedData);
    const validationErrors = validate(normalizedData, selectedRole);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const first = (['role', 'name', 'email', 'portfolio', 'reason'] as const).find((key) => validationErrors[key]);
      document.querySelector<HTMLElement>(first === 'role' ? 'input[name="role"]' : `#volunteer-${first}`)?.focus();
      return;
    }

    setErrors({});
    const mailto = buildMailto(normalizedData, roles.find(({ id }) => id === selectedRole)?.title ?? '');
    setDraftLink(mailto);
    window.location.href = mailto;
  };

  const textField = (name: 'name' | 'email' | 'portfolio', text: string, sanitize: (value: string) => string, input: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`volunteer-${name}`} className={label}>{text}</label>
      <input
        id={`volunteer-${name}`}
        value={formData[name]}
        onChange={(event) => updateFormField(name, sanitize(event.target.value))}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `volunteer-${name}-error` : undefined}
        className={`${field} h-14 ${errors[name] ? 'border-[#B42318]' : 'border-outline'}`}
        {...input}
      />
      {errors[name] && <p id={`volunteer-${name}-error`} className={fieldError}>{errors[name]}</p>}
    </div>
  );

  return (
    <>
      <SEO
        title="Volunteer as a Developer or Designer"
        description="Help build attendance software for Nigerian universities. Presently needs volunteer backend and mobile developers, designers and social media creators."
        canonicalPath="/volunteers"
      />
      <SiteShell
        closing={{
          title: 'See what you would be building.',
          text: 'Read how a check-in works, or open a free course and try it yourself.',
          actions: (
            <>
              <Link to="/how-it-works" className={`${gold} focus-visible:outline-white`}>See how it works</Link>
              <Link to="/register" className={closingLink}>Start free with one course</Link>
            </>
          ),
        }}
      >
        <PageHero
          name="Volunteers"
          title="Help build a fairer register."
          intro="Presently is attendance software for Nigerian universities. We are looking for volunteers who can code, design or tell people about it."
        />

        <form onSubmit={handleSubmit} noValidate className={`${wrap} mt-12 grid gap-4 md:mt-16 lg:grid-cols-2`}>
          <fieldset aria-describedby={errors.role ? 'volunteer-role-error' : undefined} className="min-w-0 rounded-[2rem] bg-[#EFEADD] p-6 md:p-9">
            <legend className="float-left mb-6 w-full font-headline text-[32px] font-bold leading-[1.05] md:text-[40px]">What would you like to do?</legend>
            <div className="clear-both space-y-3">
              {roles.map((role) => (
                <label
                  key={role.id}
                  className={`flex cursor-pointer gap-4 rounded-[1.5rem] p-5 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1B1811] ${selectedRole === role.id ? 'bg-sungold text-[#1B1811]' : 'bg-white'}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={role.id}
                    checked={selectedRole === role.id}
                    onChange={() => handleRoleSelect(role.id)}
                    className="mt-1 h-5 !min-h-0 w-5 !min-w-0 shrink-0 accent-[#1B1811]"
                  />
                  <span>
                    <span className="block text-xl font-semibold">{role.title}</span>
                    <span className="mt-1 block leading-relaxed">{role.desc}</span>
                  </span>
                </label>
              ))}
            </div>
            {errors.role && <p id="volunteer-role-error" className={fieldError}>{errors.role}</p>}
          </fieldset>

          <div className="min-w-0 space-y-6 rounded-[2rem] bg-white p-6 md:p-9">
            <h2 className="font-headline text-[32px] font-bold leading-[1.05] md:text-[40px]">Tell us about you</h2>
            {textField('name', 'Full name', sanitizeName, { autoComplete: 'name', maxLength: 80, required: true })}
            {textField('email', 'Email address', sanitizeEmail, { type: 'email', autoComplete: 'email', maxLength: 120, required: true })}
            {textField('portfolio', 'Portfolio, LinkedIn or GitHub (optional)', sanitizePortfolio, { inputMode: 'url', maxLength: 160 })}
            <div>
              <label htmlFor="volunteer-reason" className={label}>Why do you want to join?</label>
              <textarea
                id="volunteer-reason"
                required
                maxLength={MAX_REASON_LENGTH}
                value={formData.reason}
                onChange={(event) => updateFormField('reason', sanitizeReason(event.target.value))}
                aria-invalid={Boolean(errors.reason)}
                aria-describedby="volunteer-reason-note"
                className={`${field} min-h-[140px] py-4 ${errors.reason ? 'border-[#B42318]' : 'border-outline'}`}
              />
              <p id="volunteer-reason-note" className={errors.reason ? fieldError : 'mt-2 text-sm text-[#6B6657]'}>
                {errors.reason || `At least ${MIN_REASON_LENGTH} characters. You have ${formData.reason.trim().length} of ${MAX_REASON_LENGTH}.`}
              </p>
            </div>
            <button type="submit" className={`${ink} w-full`}>Write the email</button>
            <p className="leading-relaxed text-textMuted">This opens your email app with your answers filled in. Nothing reaches us until you press send there.</p>
            <div role="status">
              {draftLink && (
                <p className="rounded-2xl bg-[#FDF3CC] p-5 leading-relaxed text-text">
                  Your email is ready to send. If your email app did not open, <a href={draftLink} className={inlineLink}>try again</a> or write to {SUPPORT_EMAIL}.
                </p>
              )}
            </div>
          </div>
        </form>
      </SiteShell>
    </>
  );
};
