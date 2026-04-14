import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface PillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const PillButton: React.FC<PillButtonProps> = ({ 
  children, 
  className, 
  variant = 'primary', 
  size = 'md',
  icon,
  ...props 
}) => {
  const variants = {
    primary: "btn-gradient text-white",
    secondary: "bg-white text-duka-ink shadow-sm border border-gray-100",
    glass: "glass text-duka-ink"
  };

  const sizes = {
    sm: "px-4 py-2 text-xs",
    md: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-base"
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      className={cn(
        "rounded-full font-bold flex items-center justify-center gap-2 transition-all",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {icon}
      {children}
    </motion.button>
  );
};
