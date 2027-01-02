import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface RoundCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

export const RoundCheckbox: React.FC<RoundCheckboxProps> = ({ checked, onChange, className, ...rest }) => (
  <Checkbox
    {...rest}
    checked={checked}
    onCheckedChange={(next) => onChange(next === true)}
    className={cn('h-7 !min-h-0 w-7 !min-w-0 rounded-full border-2 border-[var(--line-strong)] bg-white shadow-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-current focus-visible:ring-0 data-[state=checked]:border-[#1B1811] data-[state=checked]:bg-[#1B1811] data-[state=checked]:text-white dark:data-[state=checked]:border-white [&_svg]:stroke-[3]', className)}
  />
);
