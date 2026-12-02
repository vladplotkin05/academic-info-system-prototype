import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginScreen } from './LoginScreen';

interface LoginHarnessProps {
  onLogin: (personalNumber: string, password: string) => void;
}

function LoginHarness({ onLogin }: LoginHarnessProps) {
  const [personalNumber, setPersonalNumber] = useState('AIS2026001');
  const [password, setPassword] = useState('heslo123');

  return (
    <LoginScreen
      personalNumber={personalNumber}
      password={password}
      authError={null}
      onPersonalNumberChange={setPersonalNumber}
      onPasswordChange={setPassword}
      onLogin={onLogin}
    />
  );
}

describe('LoginScreen', () => {
  it('renders the login fields, demo roles, and authentication errors', () => {
    render(
      <LoginScreen
        personalNumber="AIS2026001"
        password="heslo123"
        authError="Nesprávne prihlasovacie údaje"
        onPersonalNumberChange={vi.fn()}
        onPasswordChange={vi.fn()}
        onLogin={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: /Prihlásenie do rozhrania MAIS/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Osobné číslo/i)).toHaveValue('AIS2026001');
    expect(screen.getByLabelText('Heslo')).toHaveValue('heslo123');
    expect(screen.getByRole('button', { name: /Vyučujúci/ })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Nesprávne prihlasovacie údaje');
  });

  it('submits the credentials selected from the demo account list', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const { container } = render(<LoginHarness onLogin={onLogin} />);

    await user.click(screen.getByRole('button', { name: /Vyučujúci/ }));
    fireEvent.submit(container.querySelector('form')!);

    expect(onLogin).toHaveBeenCalledWith('TEACHER', 'teacher123');
  });
});
