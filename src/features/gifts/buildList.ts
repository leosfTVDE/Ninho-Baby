import { categoryName } from '../../domain/catalog'
import { ownedFor } from '../../domain/enxoval'
import { deadlineIso } from '../../domain/timeline'
import { sizeLabel } from '../../domain/sizes'
import { decorateLink } from '../../lib/affiliate'
import type { Baby, EnxovalItem, Garment, PublicGiftList, Settings } from '../../domain/types'

const PRIORITY_RANK = { essential: 0, recommended: 1, optional: 2 }

/** Snapshot of what is still missing, published for guests (no private data). */
export function buildPublicList(baby: Baby, settings: Settings, items: EnxovalItem[], garments: Garment[], slug: string, message?: string): PublicGiftList {
  const l = settings.locale
  return {
    slug,
    babyName: baby.name,
    dueDate: baby.birthDate ?? baby.dueDate,
    locale: l,
    currency: settings.currency,
    message,
    updatedAt: Date.now(),
    items: items
      .filter((i) => i.giftable && !i.deletedAt && !i.hidden)
      .map((i) => ({ i, missing: i.targetQty - ownedFor(i, garments) }))
      .filter(({ missing }) => missing > 0)
      .sort((a, b) => PRIORITY_RANK[a.i.priority] - PRIORITY_RANK[b.i.priority])
      .sort((a, b) => deadlineIso(a.i, baby.birthDate ?? baby.dueDate).localeCompare(deadlineIso(b.i, baby.birthDate ?? baby.dueDate)))
      .map(({ i, missing }) => ({
        id: i.id,
        label: i.label ?? categoryName(i.categoryId, l),
        size: i.size ? sizeLabel(i.size, l) : undefined,
        missing,
        due: deadlineIso(i, baby.birthDate ?? baby.dueDate),
        priority: i.priority,
        url: decorateLink(i.url),
        priceEstimate: i.priceEstimate,
      })),
  }
}
