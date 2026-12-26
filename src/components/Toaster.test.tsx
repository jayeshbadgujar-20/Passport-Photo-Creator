import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toaster } from './Toaster';

describe('Toaster', () => {
  it('renders nothing when toast list is empty', () => {
    const { container } = render(<Toaster toasts={[]} onDismiss={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders toast title, description, and calls onDismiss when closed', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <Toaster
        toasts={[
          {
            id: 't1',
            type: 'success',
            title: 'PDF downloaded',
            description: 'Saved passport-photos.pdf',
          },
        ]}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('PDF downloaded');
    expect(screen.getByText('Saved passport-photos.pdf')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledWith('t1');
  });
});
