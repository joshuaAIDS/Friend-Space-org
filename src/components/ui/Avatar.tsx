import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { User, Image as ImageIcon } from 'lucide-react';

interface LazyImageProps {
  src?: string;
  alt?: string;
  className?: string;
  placeholder?: React.ReactNode;
  fallbackText?: string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  priority?: boolean;
}

export function LazyImage({
  src,
  alt = '',
  className,
  placeholder,
  fallbackText,
  objectFit = 'cover',
  priority = false,
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!src) {
      setHasError(true);
      return;
    }

    const img = new Image();
    img.src = src;
    img.onload = () => setIsLoaded(true);
    img.onerror = () => setHasError(true);
  }, [src]);

  const renderPlaceholder = () => {
    if (placeholder) return placeholder;
    if (fallbackText) {
      return (
        <div className={cn("flex items-center justify-center bg-indigo-500/10 text-indigo-400 font-bold uppercase", className)}>
          {fallbackText.charAt(0)}
        </div>
      );
    }
    return (
      <div className={cn("flex items-center justify-center bg-slate-800 text-slate-600", className)}>
        <ImageIcon className="w-1/2 h-1/2" />
      </div>
    );
  };

  if (hasError || !src) {
    return renderPlaceholder();
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <AnimatePresence mode="wait">
        {!isLoaded && (
          <motion.div
            key="placeholder"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10"
          >
            {renderPlaceholder()}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        initial={{ opacity: 0 }}
        animate={{ opacity: isLoaded ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={cn("w-full h-full", className)}
        style={{ objectFit }}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

interface AvatarProps {
  src?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'custom';
  className?: string;
  status?: 'online' | 'offline' | 'away' | 'none';
}

export function Avatar({
  src,
  name,
  size = 'md',
  className,
  status = 'none',
}: AvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-[10px]',
    md: 'w-10 h-10 text-xs',
    lg: 'w-12 h-12 text-sm',
    xl: 'w-14 h-14 text-base',
    custom: '',
  };

  const statusClasses = {
    online: 'bg-emerald-500',
    offline: 'bg-slate-500',
    away: 'bg-amber-500',
    none: '',
  };

  return (
    <div className="relative inline-block">
      <LazyImage
        src={src}
        alt={name}
        fallbackText={name}
        className={cn(
          "rounded-full border border-white/10 shadow-sm",
          sizeClasses[size],
          className
        )}
        placeholder={
          <div className={cn(
            "flex items-center justify-center bg-[#1e293b] rounded-full border border-white/10",
            sizeClasses[size],
            className
          )}>
            {name ? (
              <span className="font-bold text-indigo-400 uppercase drop-shadow-sm">{name.charAt(0)}</span>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-800 rounded-full">
                <User className="text-slate-500 w-1/2 h-1/2" />
              </div>
            )}
          </div>
        }
      />
      {status !== 'none' && (
        <span className={cn(
          "absolute bottom-0 right-0 block rounded-full border-2 border-slate-900",
          statusClasses[status],
          size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-2.5 h-2.5' : 'w-3 h-3'
        )} />
      )}
    </div>
  );
}
