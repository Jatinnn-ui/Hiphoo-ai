import { Badge, langs, slug } from '../ui'
export default function HeroBadges() {
  return (
    <div className="hero-badges" aria-label="Supported languages">
      {langs.map((name) => (
        <Badge
          key={name}
          file={'languages/' + slug(name)}
          name={name}
          size={34}
        />
      ))}
    </div>
  )
}
