import React, { useState } from 'react';

import { subscribeToNewsletter } from '../../src/lib/blog';
import { ink } from '../LandingPage/ui';

interface NewsletterSignupProps {
  source: string;
}

export const NewsletterSignup: React.FC<NewsletterSignupProps> = ({ source }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess(false);

    if (!email.trim()) {
      setError('Please provide a valid email address.');
      return;
    }

    setLoading(true);
    const result = await subscribeToNewsletter(email.trim(), source);
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Unable to subscribe right now.');
      return;
    }

    setSuccess(true);
    setEmail('');
  };

  return (
    <div className="grid items-center gap-6 rounded-[2rem] bg-[#EFEADD] p-7 md:p-10 lg:grid-cols-2 lg:gap-12">
      <div>
        <h2 className="font-headline text-[32px] font-bold leading-[1.05] text-text md:text-[40px]">Get new guides by email</h2>
        <p className="mt-3 leading-relaxed text-textMuted">We will email you when there is a new guide for lecturers.</p>
      </div>
      <div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Your email"
            className="h-14 w-full min-w-0 shrink-0 sm:flex-1 sm:shrink rounded-full border border-outline bg-surface px-5 text-base text-text placeholder:text-textMuted focus:outline focus:outline-2 focus:outline-text"
          />
          <button type="submit" disabled={loading} className={`${ink} shrink-0 disabled:cursor-not-allowed disabled:opacity-70`}>
            {loading ? 'Joining...' : 'Subscribe'}
          </button>
        </form>
        <p role="status" className="mt-3 text-sm text-text empty:hidden">{success ? 'You are subscribed.' : error}</p>
      </div>
    </div>
  );
};
