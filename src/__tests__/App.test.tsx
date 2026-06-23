import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../App'

describe('App', () => {
  it('renders the header and empty states with no file selected', () => {
    render(<App />)
    expect(screen.getByText('AI Document Prep Studio')).toBeInTheDocument()
    expect(screen.getByText(/upload a file and click convert/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /convert to markdown/i })).toBeDisabled()
  })

  it('converts an uploaded CSV end to end and shows the result', async () => {
    const user = userEvent.setup()
    render(<App />)

    const file = new File(['name,score\nAlice,90\nBob,85\n'], 'scores.csv', { type: 'text/csv' })
    const input = screen.getByLabelText(/upload a document/i) as HTMLInputElement
    await user.upload(input, file)

    const convertBtn = screen.getByRole('button', { name: /convert to markdown/i })
    expect(convertBtn).toBeEnabled()
    await user.click(convertBtn)

    // Preview and Analysis are both always visible — no tabs to switch.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^copy$/i })).toBeInTheDocument()
    })
    expect(screen.getByText('Document Analysis')).toBeInTheDocument()
    expect(screen.getByText('Words')).toBeInTheDocument()

    // Switch to raw view to assert on the literal Markdown text.
    await user.click(screen.getByRole('button', { name: /^raw$/i }))
    expect(screen.getByText(/Alice/)).toBeInTheDocument()
  })

  it('shows an error banner for an unsupported file type', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<App />)

    const file = new File(['binary'], 'archive.zip')
    const input = screen.getByLabelText(/upload a document/i) as HTMLInputElement
    await user.upload(input, file)

    expect(await screen.findByText(/aren't supported yet/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /convert to markdown/i })).toBeDisabled()
  })

  it('lets the user pick a different output profile from the dropdown', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByText('Standard Markdown')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /standard markdown/i }))
    await user.click(screen.getByRole('option', { name: /rag-optimized/i }))

    expect(screen.getByRole('button', { name: /rag-optimized/i })).toBeInTheDocument()
  })

  it('toggles the theme attribute on the document element', async () => {
    const user = userEvent.setup()
    render(<App />)

    const before = document.documentElement.getAttribute('data-theme')
    await user.click(screen.getByRole('button', { name: /switch to (dark|light) theme/i }))
    const after = document.documentElement.getAttribute('data-theme')

    expect(after).not.toBe(before)
  })

  it('shows a real per-chunk breakdown when chunking is enabled, and copies a chunk on click', async () => {
    const user = userEvent.setup()
    render(<App />)

    const file = new File(['name,score\nAlice,90\nBob,85\nCara,70\n'], 'scores.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText(/upload a document/i), file)
    await user.click(screen.getByRole('checkbox', { name: /chunk output/i }))
    await user.click(screen.getByRole('button', { name: /convert to markdown/i }))

    await waitFor(() => {
      expect(screen.getByText(/Chunk Preview/)).toBeInTheDocument()
    })

    const chunkRow = screen.getByRole('button', { name: /chunk 1/i })
    await user.click(chunkRow)
    await waitFor(() => expect(chunkRow).toHaveTextContent(/copied/i))
  })

  it('resets the file and result when the reset button is clicked', async () => {
    const user = userEvent.setup()
    render(<App />)

    const file = new File(['name,score\nAlice,90\n'], 'scores.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText(/upload a document/i), file)
    await user.click(screen.getByRole('button', { name: /convert to markdown/i }))
    await waitFor(() => expect(screen.getByRole('button', { name: /^copy$/i })).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /^reset$/i }))

    expect(screen.queryByText('scores.csv')).not.toBeInTheDocument()
    expect(screen.getByText(/upload a file and click convert/i)).toBeInTheDocument()
  })
})
