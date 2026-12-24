/**
 * Safe markdown-lite rendering helpers for the WeChat article studio.
 *
 * Pure display helpers only: they never inject raw HTML or call the network.
 */
import type { ReactNode } from 'react'

export function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|#[^\s#]+)/g)
    .filter(Boolean)
    .map((part, index) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        return <strong key={`${keyPrefix}-b-${index}`}>{part.slice(2, -2)}</strong>
      }
      if (/^#[^\s#]+$/.test(part)) {
        return <span key={`${keyPrefix}-t-${index}`} className="no996-inline-tag">{part}</span>
      }
      return <span key={`${keyPrefix}-s-${index}`}>{part}</span>
    })
}

/** Safe markdown-lite renderer (headings, paragraphs, lists, quotes, bold). */
export function renderRichText(text: string, keyPrefix: string): ReactNode {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let paragraph: string[] = []
  let list: string[] = []

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    const key = `${keyPrefix}-p-${blocks.length}`
    blocks.push(
      <p key={key}>
        {paragraph.map((line, index) => (
          <span key={`${key}-${index}`}>
            {index > 0 ? <br /> : null}
            {renderInline(line, `${key}-${index}`)}
          </span>
        ))}
      </p>,
    )
    paragraph = []
  }
  const flushList = () => {
    if (list.length === 0) return
    const key = `${keyPrefix}-ul-${blocks.length}`
    blocks.push(
      <ul key={key}>
        {list.map((item, index) => (
          <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>
        ))}
      </ul>,
    )
    list = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading) {
      flushParagraph()
      flushList()
      const Heading = (heading[1].length <= 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4') as 'h2' | 'h3' | 'h4'
      blocks.push(<Heading key={`${keyPrefix}-h-${blocks.length}`}>{renderInline(heading[2], `${keyPrefix}-h-${blocks.length}`)}</Heading>)
      continue
    }
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) {
      flushParagraph()
      flushList()
      blocks.push(<hr key={`${keyPrefix}-hr-${blocks.length}`} />)
      continue
    }
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      flushParagraph()
      flushList()
      blocks.push(
        <blockquote key={`${keyPrefix}-q-${blocks.length}`}>
          <p>{renderInline(quote[1], `${keyPrefix}-q-${blocks.length}`)}</p>
        </blockquote>,
      )
      continue
    }
    const item = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line)
    if (item) {
      flushParagraph()
      list.push(item[1])
      continue
    }
    flushList()
    paragraph.push(line)
  }
  flushParagraph()
  flushList()
  return <>{blocks}</>
}
