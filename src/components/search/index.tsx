import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Translation } from '../../types'

interface SearchBarProps {
  onSearch: (city: string) => void
  onLocate: () => void
  loading: boolean
  t: Translation
}

export default function SearchBar({ onSearch, onLocate, loading, t }: SearchBarProps) {
  const [query, setQuery] = useState('')

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSearch(query)
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <label className="visually-hidden" htmlFor="city-search">
        {t.searchPlaceholder}
      </label>
      <input
        id="city-search"
        type="text"
        placeholder={t.searchPlaceholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={loading}
      />
      <button
        type="button"
        className="locate-button"
        onClick={onLocate}
        disabled={loading}
        aria-label={t.useMyLocation}
        title={t.useMyLocation}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <circle cx="12" cy="12" r="8" />
          <line x1="12" y1="1" x2="12" y2="4" />
          <line x1="12" y1="20" x2="12" y2="23" />
          <line x1="1" y1="12" x2="4" y2="12" />
          <line x1="20" y1="12" x2="23" y2="12" />
        </svg>
      </button>
      <button type="submit" disabled={loading || !query.trim()} aria-label={t.search}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </button>
    </form>
  )
}
