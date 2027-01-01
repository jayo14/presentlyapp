import React from 'react';
import { Languages, Share2, Twitter } from 'lucide-react';
import { Logo } from './Logo';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useTheme } from './ThemeProvider';
import { Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';

export const LandingFooter: React.FC = () => {
  const { theme, setTheme } = useTheme();

  return (
    <footer
      style={{
        background: 'var(--surface-bright)',
        borderTop: '1px solid var(--outline-variant, rgba(210,197,171,0.18))',
        padding: '5rem 2rem 3rem 2rem',
      }}
    >
      <div
        style={{
          maxWidth: 1440,
          margin: '0 auto',
        }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 lg:gap-8"
      >
        <div className="lg:col-span-2">
          <Logo className="mb-4" />

          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--on-surface-variant)',
              maxWidth: '300px',
              lineHeight: 1.6,
              marginBottom: '2rem',
            }}
          >
            Lecture attendance for Nigerian universities, checked against the venue.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <a 
              href="https://x.com/PresentlyNG" 
              target="_blank" 
              rel="noopener noreferrer"
              aria-label="Presently on X"
              title="Presently on X"
              className="p-2 rounded-full border border-outline/20 text-[var(--on-surface-variant)] hover:text-primary hover:bg-surfaceHigh transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Twitter size={18} />
            </a>
          </div>
        </div>

        <div>
          <h2 className="font-headline font-medium mb-4" style={{ color: 'var(--on-surface)' }}>Product</h2>
          <ul className="space-y-3">
            <li><Link to="/features" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Features</Link></li>
            <li><Link to="/how-it-works" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">How it works</Link></li>
            <li><Link to="/pricing" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Pricing</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-headline font-medium mb-4" style={{ color: 'var(--on-surface)' }}>Who it is for</h2>
          <ul className="space-y-3">
            <li><Link to="/for-lecturers" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">For lecturers</Link></li>
            <li><Link to="/for-departments" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">For departments</Link></li>
            <li><Link to="/for-class-reps" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">For class reps</Link></li>
            <li><Link to="/compare/lecture-attendance-nigeria" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Compare tools</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-headline font-medium mb-4" style={{ color: 'var(--on-surface)' }}>Resources</h2>
          <ul className="space-y-3">
            <li><Link to="/documentation" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Documentation</Link></li>
            <li><Link to="/volunteers" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Volunteers</Link></li>
            <li><Link to="/blog" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Blog</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-headline font-medium mb-4" style={{ color: 'var(--on-surface)' }}>Company</h2>
          <ul className="space-y-3">
            <li><Link to="/about" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">About</Link></li>
            <li><Link to="/about#contact" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Contact</Link></li>
            <li><Link to="/privacy" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="text-sm text-[var(--on-surface-variant)] hover:text-primary transition-colors">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div
        style={{
          maxWidth: 1440,
          margin: '3rem auto 0 auto',
          paddingTop: '2rem',
          borderTop: '1px solid var(--outline-variant, rgba(210,197,171,0.18))',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '2rem',
        }}
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)' }}>
          © {new Date().getFullYear()} Presently. All rights reserved.
        </p>

        <TooltipProvider>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full hover:bg-surfaceHigh"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  style={{ color: 'var(--on-surface-variant)' }}
                >
                  {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Toggle Theme</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full hover:bg-surfaceHigh"
                  style={{ color: 'var(--on-surface-variant)' }}
                >
                  <Languages size={20} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Language</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full hover:bg-surfaceHigh"
                  style={{ color: 'var(--on-surface-variant)' }}
                >
                  <Share2 size={20} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Share</TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>
    </footer>
  );
};
