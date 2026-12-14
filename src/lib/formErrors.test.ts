import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import { applyServerErrors, goFieldToKey } from './formErrors'

describe('goFieldToKey', () => {
  it('converts Go struct names to JSON keys', () => {
    expect(goFieldToKey('AssetTag')).toBe('assetTag')
    expect(goFieldToKey('CategoryID')).toBe('categoryId')
    expect(goFieldToKey('DataMatrixImageURL')).toBe('dataMatrixImageUrl')
    expect(goFieldToKey('FCMToken')).toBe('fcmToken')
    expect(goFieldToKey('Email')).toBe('email')
    expect(goFieldToKey('NewPassword')).toBe('newPassword')
  })
})

describe('applyServerErrors', () => {
  const err = new ApiError(400, {
    status: 'error',
    message: 'Validation failed',
    error: [
      { field: 'AssetTag', tag: 'required', value: '', message: 'AssetTag is required' },
      { field: 'Translations[0].Title', tag: 'max', value: '', message: 'Title too long' },
      { field: 'Mystery', tag: 'x', value: '', message: 'Something else' },
    ],
  })

  it('sets matching fields and returns the rest', () => {
    const setError = vi.fn()
    const rest = applyServerErrors(err, setError, ['assetTag', 'title'])
    expect(setError).toHaveBeenCalledWith('assetTag', { type: 'server', message: 'AssetTag is required' })
    expect(setError).toHaveBeenCalledWith('title', { type: 'server', message: 'Title too long' })
    expect(rest).toEqual(['Something else'])
  })

  it('honours explicit maps and ignores non-validation errors', () => {
    const setError = vi.fn()
    applyServerErrors(err, setError, ['tag'], { AssetTag: 'tag' })
    expect(setError).toHaveBeenCalledWith('tag', expect.anything())
    expect(applyServerErrors(new Error('x'), setError, [])).toEqual([])
  })
})
