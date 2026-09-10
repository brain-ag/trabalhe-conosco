import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('renders the frontend bootstrap screen', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Brain Agriculture' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Fullstack foundation is ready for the next implementation story.')
    ).toBeInTheDocument();
  });
});
