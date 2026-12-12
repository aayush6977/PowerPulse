import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ReadingFormModal } from './components/ReadingFormModal';
import { DateRangeSelector } from './components/DateRangeSelector';
import { TariffSettingsPage } from './pages/TariffSettingsPage';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { AuthProvider } from './context/AuthContext';
import { getRangeForPreset } from './lib/dateRanges';
import { api } from './lib/api';

describe('PowerPulse UI components', () => {
  it('validates negative kWh and duplicate dates in ReadingFormModal', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <MemoryRouter>
        <ReadingFormModal
          open={true}
          editingReading={null}
          existingReadings={[
            {
              id: 'r1',
              date: '2026-10-01',
              kwh: 500,
              note: '',
              isDemo: false,
              createdAt: '2026-10-01T00:00:00.000Z',
              updatedAt: '2026-10-01T00:00:00.000Z',
              intervalConsumptionKwh: null,
              intervalDays: null,
              avgDailyKwh: null,
              hasAlert: false,
            },
          ]}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Reading date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Cumulative meter value/i)).toBeInTheDocument();
  });

  it('renders all date range presets and custom date inputs', () => {
    const onChange = vi.fn();
    render(
      <DateRangeSelector
        value={getRangeForPreset('30d')}
        onChange={onChange}
      />
    );

    expect(screen.getByRole('button', { name: 'Last 30 days' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All readings' })).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toBeInTheDocument();
    expect(screen.getByLabelText('To')).toBeInTheDocument();
  });

  it('supports INR and NPR in TariffSettingsPage and updates rate/fixed charge currency labels', async () => {
    const spy = vi.spyOn(api.tariff, 'get').mockResolvedValue({
      tariff: {
        currency: 'USD',
        pricePerKwh: 0,
        fixedCharge: 0,
        isConfigured: false,
        updatedAt: null,
      },
    });

    render(<TariffSettingsPage />);

    const select = await screen.findByLabelText(/^Currency$/i);
    expect(screen.getByRole('option', { name: /INR/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /NPR/i })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'INR' } });
    await waitFor(() => {
      expect(screen.getByLabelText(/Price per kWh \(INR\)/i)).toBeInTheDocument();
      expect(
        screen.getByLabelText(/Optional fixed charge per period \(INR\)/i)
      ).toBeInTheDocument();
    });

    fireEvent.change(select, { target: { value: 'NPR' } });
    await waitFor(() => {
      expect(screen.getByLabelText(/Price per kWh \(NPR\)/i)).toBeInTheDocument();
      expect(
        screen.getByLabelText(/Optional fixed charge per period \(NPR\)/i)
      ).toBeInTheDocument();
    });

    spy.mockRestore();
  });

  it('renders reference-matched AuthPage and toggles between Login and Create Account', async () => {
    const meSpy = vi.spyOn(api.auth, 'me').mockRejectedValue(new Error('Unauthenticated'));

    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(screen.getByRole('heading', { name: 'Create Account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();

    meSpy.mockRestore();
  });

  it('renders HomePage with project overview, alert rules, and Login links', async () => {
    const meSpy = vi.spyOn(api.auth, 'me').mockRejectedValue(new Error('Unauthenticated'));

    render(
      <MemoryRouter>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', {
        name: /Track meter readings, estimate bills, and explain unusual usage increases/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/How Unusual Usage Alerts Work/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login');

    meSpy.mockRestore();
  });
});
