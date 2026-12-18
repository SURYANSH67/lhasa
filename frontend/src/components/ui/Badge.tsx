import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'bronze' | 'olive' | 'sand' | 'outline';
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  const variants = {
    default: 'bg-sand/60 text-deep-espresso border border-sand',
    bronze: 'bg-muted-bronze/15 text-muted-bronze border border-muted-bronze/30 font-medium',
    olive: 'bg-muted-olive/15 text-muted-olive border border-muted-olive/30 font-medium',
    sand: 'bg-white text-deep-espresso/80 border border-sand',
    outline: 'border border-deep-espresso/20 text-deep-espresso',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs tracking-wider uppercase rounded-full',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
