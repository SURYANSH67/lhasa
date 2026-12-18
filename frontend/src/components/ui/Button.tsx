import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'bronze' | 'dark' | 'outline' | 'light' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  external?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'bronze', size = 'md', href, external, children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-300 rounded-full disabled:opacity-50 disabled:pointer-events-none tracking-normal';

    const variants = {
      bronze:
        'bg-coffee-brown text-soft-cream border border-coffee-brown hover:bg-dark-walnut hover:border-dark-walnut active:scale-[0.99] shadow-[0_8px_20px_-8px_rgba(89,53,31,0.4)]',
      dark: 'bg-dark-walnut text-soft-cream border border-dark-walnut hover:bg-coffee-brown hover:border-coffee-brown active:scale-[0.99]',
      outline:
        'bg-transparent text-coffee-brown border border-sand-beige hover:border-coffee-brown hover:bg-warm-ivory active:scale-[0.99]',
      light:
        'bg-soft-cream text-dark-walnut border border-sand-beige hover:bg-warm-ivory active:scale-[0.99]',
      ghost: 'text-dark-walnut hover:text-coffee-brown hover:bg-warm-ivory/60',
    };

    const sizes = {
      sm: 'px-4 py-2 text-xs font-medium',
      md: 'px-6 py-2.5 text-sm font-medium',
      lg: 'px-7 py-3.5 text-sm sm:text-[15px] font-medium',
    };

    const combinedClassName = cn(baseStyles, variants[variant], sizes[size], className);

    if (href) {
      if (external) {
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={combinedClassName}
          >
            {children}
          </a>
        );
      }
      return (
        <Link href={href} className={combinedClassName}>
          {children}
        </Link>
      );
    }

    return (
      <button ref={ref} className={combinedClassName} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
