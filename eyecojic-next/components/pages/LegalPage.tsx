'use client'

type Section = { number: string; title: string; content: string }

function renderContent(content: string) {
  return content.split('\n\n').map((block, bi) => {
    const lines = block.split('\n')
    const isBullet = lines.some(l => l.trim().startsWith('- '))
    if (isBullet) {
      return (
        <ul key={bi} className="list-disc list-outside ml-5 space-y-2">
          {lines.filter(l => l.trim().startsWith('- ')).map((l, li) => (
            <li key={li} className="text-sm font-light leading-relaxed text-smoke">{l.trim().replace(/^- /, '')}</li>
          ))}
        </ul>
      )
    }
    const trimmed = block.trim()
    if (trimmed.endsWith(':') && trimmed.split('\n').length === 1 && trimmed.length < 80) {
      return <p key={bi} className="font-semibold text-umber mt-4 mb-1">{trimmed}</p>
    }
    return <p key={bi} className="text-sm font-light leading-relaxed text-smoke">{trimmed}</p>
  })
}

export default function LegalPage({ title, subtitle, sections }: { title: React.ReactNode; subtitle: string; sections: Section[] }) {
  return (
    <section className="bg-white pb-20 pt-36 md:pt-44">
      <div className="max-w-4xl mx-auto px-6 md:px-10">
        <div className="mb-16">
          <h1 className="font-serif text-5xl font-light leading-[1.05] text-umber md:text-6xl">{title}</h1>
          <p className="mt-6 text-sm font-light leading-relaxed text-smoke max-w-2xl">{subtitle}</p>
        </div>
        <div className="space-y-0 border-t border-umber/10 pt-12">
          {sections.map(s => (
            <div key={s.number} className="mb-12">
              <div className="flex items-start gap-6">
                <span className="font-serif text-5xl font-light text-bronze leading-none shrink-0">{s.number}</span>
                <div className="flex-1">
                  <h2 className="font-sans text-2xl font-bold text-umber leading-snug">{s.title}</h2>
                  <div className="mt-4 space-y-3">{renderContent(s.content)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
