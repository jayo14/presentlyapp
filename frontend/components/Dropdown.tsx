import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

const EMPTY = '__empty__';
const SEARCH_FROM = 12;
const base = 'flex h-auto min-h-14 w-full items-center justify-between gap-3 whitespace-normal rounded-2xl border-2 border-[var(--line-strong)] bg-surface px-4 py-2 text-left text-lg text-text shadow-none focus:outline focus:outline-[3px] focus:outline-offset-1 focus:outline-text focus:ring-0 disabled:cursor-not-allowed disabled:opacity-60 [&>span]:line-clamp-1 [&>svg]:h-6 [&>svg]:w-6 [&>svg]:shrink-0 [&>svg]:opacity-100';
const menu = 'z-[120] rounded-2xl border border-outline bg-surface p-1.5 text-text shadow-[0_16px_40px_rgba(27,24,17,0.2)]';
const item = 'min-h-12 cursor-pointer rounded-xl py-2.5 pl-4 pr-11 text-lg leading-snug';

const contains = (_value: string, search: string, keywords?: string[]) => (keywords?.join(' ').toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0);

const SearchDropdown: React.FC<DropdownProps> = ({ value, onChange, options, placeholder = 'Choose from the list', disabled, className, ...rest }) => {
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger {...rest} disabled={disabled} role="combobox" aria-expanded={open} className={cn(base, className)}>
        <span className={chosen ? '' : 'text-textMuted'}>{chosen?.label ?? placeholder}</span>
        <ChevronDown aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(menu, 'w-[var(--radix-popover-trigger-width)]')}>
        <Command filter={contains} className="bg-transparent text-text">
          <CommandInput placeholder="Type to search" aria-label="Search the list" className="h-12 text-lg" />
          <CommandList className="max-h-[min(20rem,45vh)]">
            <CommandEmpty className="px-4 py-5 text-lg">Nothing matches that.</CommandEmpty>
            <CommandGroup className="p-0 pt-1.5">
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  keywords={[option.label]}
                  onSelect={() => { onChange(option.value); setOpen(false); }}
                  className={cn(item, 'relative data-[selected=true]:bg-[var(--sand)] data-[selected=true]:text-text')}
                >
                  {option.label}
                  {option.value === value && <Check size={22} aria-hidden="true" className="absolute right-3" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export const Dropdown: React.FC<DropdownProps> = (props) => {
  const { value, onChange, options, placeholder, disabled, className, ...rest } = props;
  if (options.length >= SEARCH_FROM) return <SearchDropdown {...props} />;

  const hasEmpty = options.some((option) => option.value === '');
  return (
    <Select value={value === '' && hasEmpty ? EMPTY : value} onValueChange={(next) => onChange(next === EMPTY ? '' : next)} disabled={disabled}>
      <SelectTrigger {...rest} className={cn(base, className)}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent className={cn(menu, 'max-h-[min(24rem,var(--radix-select-content-available-height))]')}>
        {options.map((option) => (
          <SelectItem key={option.value || EMPTY} value={option.value || EMPTY} className={cn(item, 'focus:bg-[var(--sand)] focus:text-text [&>span:first-child]:right-3 [&>span:first-child]:h-6 [&>span:first-child]:w-6 [&_svg]:h-5 [&_svg]:w-5')}>{option.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
