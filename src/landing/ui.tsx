export const langs = ['Python', 'Java', 'JavaScript', 'C', 'C++']
export const slug = (name: string) =>
  name === 'C++' ? 'cpp' : name.toLowerCase()
export function Badge({
  file,
  name = '',
  size = 64,
}: {
  file: string
  name?: string
  size?: number
}) {
  return (
    <img
      loading="lazy"
      decoding="async"
      suppressHydrationWarning
      alt={name}
      width={size}
      height={size}
      src={
        '/brand/badges/' +
        file +
        '-' +
        (typeof document !== 'undefined' &&
        document.documentElement.dataset.theme === 'dark'
          ? 'dark'
          : 'light') +
        '.svg'
      }
    />
  )
}
export function Pose({ name, size = 128 }: { name: string; size?: number }) {
  const path = '/brand/mascot/'
  return (
    <img
      className="pose"
      loading="lazy"
      alt=""
      width={size}
      height={size}
      sizes={name === 'thinking'
        ? '(max-width: 600px) 220px, (max-width: 900px) 210px, 340px'
        : name === 'listening' || name === 'explaining'
          ? '(max-width: 480px) 90vw, (max-width: 760px) 440px, 580px'
          : name === 'happy' ? '64px' : '(max-width: 760px) 230px, 210px'}
      decoding="async"
      src={path + '256/hippo-' + name + '.webp'}
      srcSet={['256/', '512/', '']
        .map(
          (dir, i) =>
            path + dir + 'hippo-' + name + '.webp ' + [256, 512, 1254][i] + 'w',
        )
        .join(', ')}
    />
  )
}
