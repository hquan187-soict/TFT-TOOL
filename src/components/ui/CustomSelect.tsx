'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface CustomSelectOption {
  value: string;
  label: string;
  hint?: string;
}

export interface CustomSelectProps {
  options: ReadonlyArray<CustomSelectOption>;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  /**
   * Fixed/min width utility class applied to the outer wrapper and trigger to
   * prevent VI <-> EN bilingual layout shift. Defaults to `'w-[168px]'`.
   */
  fixedWidthClass?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  /** Optional leading icon rendered inside the trigger button. */
  icon?: React.ReactNode;
  /** Horizontal alignment of the popover menu relative to the trigger. */
  align?: 'left' | 'right';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  ariaLabel,
  id,
  className = '',
  triggerClassName = '',
  menuClassName = '',
  fixedWidthClass = 'w-[168px]',
  size = 'sm',
  disabled = false,
  icon,
  align = 'left',
}) => {
  const generatedId = useId();
  const triggerId = id ?? `custom-select-${generatedId}`;
  const listboxId = `${triggerId}-listbox`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [openUpward, setOpenUpward] = useState<boolean>(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const selectedIndex = useMemo(
    () => options.findIndex((opt) => opt.value === value),
    [options, value]
  );

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const getOptionId = useCallback(
    (index: number) => `${triggerId}-option-${index}`,
    [triggerId]
  );

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    setHighlightedIndex(-1);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openMenu = useCallback(
    (initialIndex?: number) => {
      if (disabled || options.length === 0) return;

      if (typeof window !== 'undefined' && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < 220 && spaceAbove > spaceBelow);
      }

      const fallbackIndex = selectedIndex >= 0 ? selectedIndex : 0;
      const nextIndex =
        typeof initialIndex === 'number' &&
        initialIndex >= 0 &&
        initialIndex < options.length
          ? initialIndex
          : fallbackIndex;

      setHighlightedIndex(nextIndex);
      setIsOpen(true);
    },
    [disabled, options.length, selectedIndex]
  );

  const commitOption = useCallback(
    (index: number) => {
      const opt = options[index];
      if (!opt) return;
      if (opt.value !== value) {
        onChange(opt.value);
      }
      closeMenu(true);
    },
    [options, value, onChange, closeMenu]
  );

  // Close when disabled becomes true
  useEffect(() => {
    if (disabled && isOpen) {
      closeMenu(false);
    }
  }, [disabled, isOpen, closeMenu]);

  // Click-outside & Escape dismissal while open
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, closeMenu]);

  // Keep highlighted option visible inside scrollable listbox
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0) return;
    const node = optionRefs.current[highlightedIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, highlightedIndex]);

  const handleTriggerClick = () => {
    if (disabled) return;
    if (isOpen) {
      closeMenu(false);
    } else {
      openMenu();
    }
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          openMenu(selectedIndex >= 0 ? selectedIndex : 0);
        } else if (options.length > 0) {
          setHighlightedIndex((prev) =>
            prev < 0 ? 0 : (prev + 1) % options.length
          );
        }
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          openMenu(selectedIndex >= 0 ? selectedIndex : options.length - 1);
        } else if (options.length > 0) {
          setHighlightedIndex((prev) =>
            prev <= 0 ? options.length - 1 : prev - 1
          );
        }
        break;
      }
      case 'Home': {
        if (!isOpen) return;
        event.preventDefault();
        if (options.length > 0) {
          setHighlightedIndex(0);
        }
        break;
      }
      case 'End': {
        if (!isOpen) return;
        event.preventDefault();
        if (options.length > 0) {
          setHighlightedIndex(options.length - 1);
        }
        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (highlightedIndex >= 0) {
          commitOption(highlightedIndex);
        } else {
          closeMenu(true);
        }
        break;
      }
      case 'Escape': {
        if (isOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeMenu(true);
        }
        break;
      }
      case 'Tab': {
        if (isOpen) {
          closeMenu(false);
        }
        break;
      }
      default:
        break;
    }
  };

  const sizeClasses =
    size === 'md'
      ? 'h-9 px-3 text-xs gap-2'
      : 'h-[30px] px-2.5 text-[11px] gap-1.5';

  return (
    <div
      ref={containerRef}
      className={`relative inline-block shrink-0 ${fixedWidthClass} ${className}`}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={
          isOpen && highlightedIndex >= 0
            ? getOptionId(highlightedIndex)
            : undefined
        }
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full inline-flex items-center justify-between rounded-[8px] border bg-[var(--bg-slot)] text-[var(--text-primary)] font-semibold transition-colors duration-150 select-none ${sizeClasses} ${
          disabled
            ? 'opacity-50 cursor-not-allowed border-[var(--border-subtle)]'
            : isOpen
              ? 'border-[var(--accent-border)] bg-[var(--bg-elevated)] cursor-pointer'
              : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer'
        } ${triggerClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 flex-1 text-left">
          {icon && (
            <span className="shrink-0 text-[var(--text-muted)] inline-flex items-center">
              {icon}
            </span>
          )}
          <span
            className={`truncate ${
              selectedOption
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] font-normal'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[var(--accent-primary)]' : ''
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          tabIndex={-1}
          className={`absolute z-50 min-w-full w-max max-w-[280px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--dropdown-bg)] py-1 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] dark:shadow-[0_14px_30px_-10px_rgba(0,0,0,0.65)] max-h-64 overflow-y-auto ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } ${align === 'right' ? 'right-0' : 'left-0'} ${menuClassName}`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isHighlighted = index === highlightedIndex;
            return (
              <button
                key={option.value}
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                id={getOptionId(index)}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => commitOption(index)}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 text-left transition-colors duration-100 ${
                  size === 'md' ? 'text-xs' : 'text-[11px]'
                } ${
                  isSelected
                    ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)] font-semibold'
                    : isHighlighted
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="truncate min-w-0 flex-1">{option.label}</span>
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  {option.hint && (
                    <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                      {option.hint}
                    </span>
                  )}
                  <span className="w-3.5 h-3.5 inline-flex items-center justify-center">
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 text-[var(--accent-primary)]"
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
