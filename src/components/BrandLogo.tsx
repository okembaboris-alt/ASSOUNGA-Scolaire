type BrandLogoProps = {
  className?: string
  compact?: boolean
}

export default function BrandLogo({ className = '', compact = false }: BrandLogoProps) {
  return (
    <img
      src="/assounga-logo copy.jpg"
      alt="ASSOUNGA"
      className={`object-contain ${compact ? 'h-10 w-10 rounded-lg' : 'h-12 w-auto'} ${className}`}
    />
  )
}
