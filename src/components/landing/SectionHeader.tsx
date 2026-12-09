import type { ReactNode } from 'react';
import { motion } from './lite-motion';

interface SectionHeaderProps {
  label: string;
  title: ReactNode;
  children?: ReactNode;
  align?: 'center' | 'left';
  className?: string;
}

/** One header style for every landing section: a quiet label, the title, an optional line under it. */
export function SectionHeader({ label, title, children, align = 'center', className = '' }: SectionHeaderProps) {
  const centered = align === 'center';
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.4 }}
      className={`${centered ? 'text-center mx-auto' : ''} max-w-2xl ${className}`}
    >
      <p className="text-sm font-medium text-ink mb-3">{label}</p>
      <h2 className="text-3xl md:text-5xl leading-[1.1] font-medium tracking-[-0.02em]">{title}</h2>
      {children && (
        <p className={`mt-4 text-lg leading-relaxed text-muted-foreground ${centered ? 'max-w-xl mx-auto' : ''}`}>{children}</p>
      )}
    </motion.div>
  );
}
