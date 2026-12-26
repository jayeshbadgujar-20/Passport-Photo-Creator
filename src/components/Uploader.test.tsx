import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { Uploader } from './Uploader';

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const TEXT_BYTES = new Uint8Array([0x6e, 0x6f, 0x74, 0x20, 0x61, 0x6e, 0x20, 0x69, 0x6d, 0x67]);

describe('Uploader', () => {
  it('renders upload prompt and accessible file input when empty', () => {
    render(
      <Uploader
        image={null}
        error={null}
        isLoading={false}
        onSelectFile={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByText(/Drop your photo here/i)).toBeInTheDocument();
    expect(screen.getByTestId('photo-file-input')).toHaveAttribute(
      'accept',
      'image/jpeg,image/png,.jpg,.jpeg,.png',
    );
  });

  it('displays validation error alert when error prop is set', () => {
    render(
      <Uploader
        image={null}
        error={{ code: 'UNSUPPORTED_TYPE', message: 'Please upload a JPG or PNG image.' }}
        isLoading={false}
        onSelectFile={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Unable to load photo');
    expect(alert).toHaveTextContent('Please upload a JPG or PNG image.');
  });

  it('displays preview metadata and calls onClear when Remove is clicked', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();

    render(
      <Uploader
        image={{
          objectUrl: 'blob:mock-preview',
          fileName: 'portrait.jpg',
          format: 'jpeg',
          mimeType: 'image/jpeg',
          fileSizeBytes: 2048,
          width: 1200,
          height: 1600,
          originalWidth: 6000,
          originalHeight: 8000,
          wasDownscaled: true,
        }}
        error={null}
        isLoading={false}
        onSelectFile={vi.fn()}
        onClear={onClear}
      />,
    );

    expect(screen.getByAltText('Uploaded photo: portrait.jpg')).toHaveAttribute(
      'src',
      'blob:mock-preview',
    );
    expect(screen.getByText('portrait.jpg')).toBeInTheDocument();
    expect(screen.getByText(/JPEG · 1200 × 1600 px · 2.0 KB/)).toBeInTheDocument();
    expect(screen.getByText(/Downscaled from 6000 × 8000 px/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

describe('App upload integration', () => {
  const createObjectUrlMock = vi.fn(() => 'blob:mock-object-url');
  const revokeObjectUrlMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: createObjectUrlMock,
      revokeObjectURL: revokeObjectUrlMock,
    });
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({
        width: 1200,
        height: 1600,
        close: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('loads a valid JPG photo and removes it cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId('photo-file-input');
    const file = new File([JPEG_BYTES], 'me.jpg', { type: 'image/jpeg' });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText('me.jpg')).toBeInTheDocument();
    });
    expect(screen.getByText(/JPEG · 1200 × 1600 px/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Crop Photo' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Sheet Preview/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByText(/Drop your photo here/i)).toBeInTheDocument();
    expect(revokeObjectUrlMock).toHaveBeenCalledWith('blob:mock-object-url');
  });

  it('shows an error for a spoofed JPG with invalid magic bytes', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId('photo-file-input');
    const badFile = new File([TEXT_BYTES], 'fake.jpg', { type: 'image/jpeg' });
    await user.upload(input, badFile);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /does not appear to be a valid JPG or PNG image/i,
      );
    });
  });

  it('shows a HEIC-specific error message', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    const input = screen.getByTestId('photo-file-input');
    const heicFile = new File([TEXT_BYTES], 'photo.heic', { type: 'image/heic' });
    await user.upload(input, heicFile);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/HEIC\/HEIF photos are not supported/i);
    });
  });
});
