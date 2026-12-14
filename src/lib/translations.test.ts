import { describe, expect, it } from 'vitest'
import { emptyTranslations, fromTranslations, toTranslations, toTranslationUpdates } from './translations'

const FIELDS = ['title', 'description'] as const

describe('translations', () => {
  it('seeds every language and keeps unknown ones out', () => {
    const v = fromTranslations(FIELDS, [
      { langCode: 'id-ID', title: 'Layar berkedip', description: null },
      { langCode: 'xx-XX', title: 'ignored' },
    ])
    expect(v['id-ID']).toEqual({ title: 'Layar berkedip', description: '' })
    expect(v['en-US']).toEqual({ title: '', description: '' })
  })

  it('sends only languages with the required field, trimmed', () => {
    const v = emptyTranslations(FIELDS)
    v['en-US'] = { title: ' Screen flickers ', description: '' }
    v['ja-JP'] = { title: '', description: 'orphan description' }
    expect(toTranslations(v, 'title')).toEqual([{ langCode: 'en-US', title: 'Screen flickers' }])
  })

  it('upserts only changed languages on edit and can clear optional fields', () => {
    const initial = fromTranslations(FIELDS, [{ langCode: 'en-US', title: 'A', description: 'old' }])
    const next = structuredClone(initial)
    next['en-US'].description = ''
    next['id-ID'].title = 'B'
    expect(toTranslationUpdates(next, initial)).toEqual([
      { langCode: 'en-US', title: 'A', description: '' },
      { langCode: 'id-ID', title: 'B', description: '' },
    ])
  })
})
