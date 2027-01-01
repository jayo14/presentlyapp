import React, { useState } from 'react';

import { subscribeToNewsletter } from '../../src/lib/blog';
import { mainAction } from '../PublicPage';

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
    <div className="grid items-end gap-6 border-t border-outline pt-12 md:grid-cols-2 md:gap-12">
      <div>
        <h2 className="font-headline text-2xl font-bold text-text md:text-3xl">Get new guides by email</h2>
        <p className="mt-3 leading-relaxed text-textMuted">We will email you when there is a new guide for lecturers.</p>
      </div>
      <div>
        <form onSubmit={handleSubmit} className="flex gap-3">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Your email"
            className="h-12 w-full min-w-0 flex-1 rounded-full border border-outline bg-surface px-5 text-base text-text placeholder:text-textMuted focus:outline focus:outline-2 focus:outline-text"
          />
          <button type="submit" disabled={loading} className={`${mainAction} shrink-0 disabled:cursor-not-allowed disabled:opacity-70`}>
            {loading ? 'Joining...' : 'Subscribe'}
          </button>
        </form>
        <p role="status" className="mt-3 text-sm text-text empty:hidden">{success ? 'You are subscribed.' : error}</p>
      </div>
    </div>
  );
};
