interface CardProps {
  children: React.ReactNode
  className?: string
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-lg p-4 ${className}`}
      style={{ background: '#0f0f0f', border: '1px solid #333333' }}
    >
      {children}
    </div>
  )
}
