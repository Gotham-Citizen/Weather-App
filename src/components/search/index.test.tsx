import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchBar from './index'
import { locales } from '../../utils/i18n'

const t = locales.en

describe('SearchBar', () => {
  it('disables search until there is text', async () => {
    const user = userEvent.setup()
    render(<SearchBar onSearch={vi.fn()} onLocate={vi.fn()} loading={false} t={t} />)

    const search = screen.getByRole('button', { name: t.search })
    expect(search).toBeDisabled()

    await user.type(screen.getByPlaceholderText(t.searchPlaceholder), 'Paris')
    expect(search).toBeEnabled()
  })

  it('calls onSearch with the typed city on submit', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} onLocate={vi.fn()} loading={false} t={t} />)

    await user.type(screen.getByPlaceholderText(t.searchPlaceholder), ' Madrid ')
    await user.click(screen.getByRole('button', { name: t.search }))

    expect(onSearch).toHaveBeenCalledWith(' Madrid ')
  })

  it('calls onLocate when the locate button is clicked', async () => {
    const user = userEvent.setup()
    const onLocate = vi.fn()
    render(<SearchBar onSearch={vi.fn()} onLocate={onLocate} loading={false} t={t} />)

    await user.click(screen.getByRole('button', { name: t.useMyLocation }))
    expect(onLocate).toHaveBeenCalledTimes(1)
  })

  it('disables all controls while loading', () => {
    render(<SearchBar onSearch={vi.fn()} onLocate={vi.fn()} loading t={t} />)

    expect(screen.getByPlaceholderText(t.searchPlaceholder)).toBeDisabled()
    expect(screen.getByRole('button', { name: t.useMyLocation })).toBeDisabled()
    expect(screen.getByRole('button', { name: t.search })).toBeDisabled()
  })
})
