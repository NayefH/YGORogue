// Keep unchanged elements (especially card images, focus and scroll containers) mounted.
export function patchChildren(current: Node, next: Node, preserveMotion: boolean): void {
  const desired = Array.from(next.childNodes)
  for (let i = 0; i < desired.length; i++) {
    const existing = current.childNodes[i],
      incoming = desired[i]
    if (!existing) {
      current.appendChild(incoming.cloneNode(true))
      continue
    }
    if (
      existing.nodeType !== incoming.nodeType ||
      (existing instanceof Element &&
        incoming instanceof Element &&
        existing.tagName !== incoming.tagName)
    ) {
      current.replaceChild(incoming.cloneNode(true), existing)
      continue
    }
    if (existing.nodeType === Node.TEXT_NODE) {
      if (existing.nodeValue !== incoming.nodeValue) existing.nodeValue = incoming.nodeValue
      continue
    }
    if (existing instanceof Element && incoming instanceof Element) {
      const sameImage =
        existing instanceof HTMLImageElement &&
        incoming instanceof HTMLImageElement &&
        !!existing.dataset.cardId &&
        existing.dataset.cardId === incoming.dataset.cardId &&
        existing.dataset.imageKind === incoming.dataset.imageKind
      const animated =
        preserveMotion &&
        (existing.tagName === 'MAIN' ||
          ['home-portrait', 'arena', 'selected-card-detail', 'hand', 'modal'].some(
            (name) => existing.classList.contains(name) && incoming.classList.contains(name),
          ))
      for (const attr of Array.from(existing.attributes))
        if (
          !incoming.hasAttribute(attr.name) &&
          !(sameImage && (attr.name === 'hidden' || attr.name === 'data-fallback')) &&
          !(animated && attr.name === 'style')
        )
          existing.removeAttribute(attr.name)
      for (const attr of Array.from(incoming.attributes))
        if (!(sameImage && attr.name === 'src') && existing.getAttribute(attr.name) !== attr.value)
          existing.setAttribute(attr.name, attr.value)
      patchChildren(existing, incoming, preserveMotion)
    }
  }
  while (current.childNodes.length > desired.length) current.removeChild(current.lastChild!)
}
