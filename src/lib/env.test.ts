import { readEnv } from './env'

describe('readEnv', () => {
  it('returns the two public variables when they are valid', () => {
    expect(
      readEnv({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: 'key' }),
    ).toEqual({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: 'key' })
  })

  it('names every problem when variables are missing or invalid', () => {
    expect(() => readEnv({ VITE_SUPABASE_URL: 'not a url' })).toThrow(
      /VITE_SUPABASE_URL must be a URL[\s\S]*VITE_SUPABASE_ANON_KEY is required/,
    )
  })
})
