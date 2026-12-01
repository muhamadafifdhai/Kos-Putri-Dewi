import React, { useState, useEffect } from 'react';
import { useKost } from '../context/KostContext';
import {
  Building2,
  Heart,
  Crown,
  Sparkles,
  Flower2,
  ShieldCheck,
  Home,
} from 'lucide-react';

interface DynamicLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  overrideLogoUrl?: string;
  overrideLogoType?: 'icon' | 'custom_image';
  overrideIcon?: 'building' | 'heart' | 'crown' | 'sparkles' | 'flower' | 'shield';
  overrideBgGradient?: string;
}

export const DynamicLogo: React.FC<DynamicLogoProps> = ({
  size = 'md',
  className = '',
  overrideLogoUrl,
  overrideLogoType,
  overrideIcon,
  overrideBgGradient,
}) => {
  const { config } = useKost();
  const [imageError, setImageError] = useState(false);

  const logoType = overrideLogoType !== undefined ? overrideLogoType : (config.logoType || 'icon');
  const logoUrl = overrideLogoUrl !== undefined ? overrideLogoUrl : (config.logoUrl || '');
  const logoIcon = overrideIcon !== undefined ? overrideIcon : (config.logoIcon || 'building');
  const bgGradient = overrideBgGradient !== undefined ? overrideBgGradient : (config.logoBgGradient || 'from-emerald-600 to-teal-500');

  // Reset image error state whenever logoUrl or logoType changes
  useEffect(() => {
    setImageError(false);
  }, [logoUrl, logoType]);

  // Size mappings
  const sizeClasses = {
    xs: 'w-7 h-7 rounded-lg text-xs',
    sm: 'w-8 h-8 rounded-xl text-sm',
    md: 'w-10 h-10 rounded-2xl text-base',
    lg: 'w-12 h-12 rounded-2xl text-lg',
    xl: 'w-16 h-16 rounded-3xl text-xl',
  };

  const iconSizes = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-8 h-8',
  };

  const renderIcon = () => {
    const iconClass = iconSizes[size];
    switch (logoIcon) {
      case 'heart':
        return <Heart className={`${iconClass} fill-current`} />;
      case 'crown':
        return <Crown className={iconClass} />;
      case 'sparkles':
        return <Sparkles className={iconClass} />;
      case 'flower':
        return <Flower2 className={iconClass} />;
      case 'shield':
        return <ShieldCheck className={iconClass} />;
      case 'building':
      default:
        return <Building2 className={iconClass} />;
    }
  };

  // If custom image is chosen and valid
  if (logoType === 'custom_image' && logoUrl && !imageError) {
    return (
      <div
        className={`${sizeClasses[size]} overflow-hidden bg-white border border-slate-200/80 shadow-xs flex items-center justify-center shrink-0 ${className}`}
      >
        <img
          src={logoUrl}
          alt={config.name || 'Logo Kost'}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  // Otherwise render vector badge
  return (
    <div
      className={`${sizeClasses[size]} bg-gradient-to-tr ${bgGradient} text-white flex items-center justify-center shrink-0 shadow-sm ${className}`}
    >
      {renderIcon()}
    </div>
  );
};
