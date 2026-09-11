import type { ReactNode } from 'react';

type AnyProps = Record<string, unknown> & { children?: ReactNode };

function passthrough({ children }: AnyProps) {
  return children ?? null;
}

function ChartContainer({ children }: AnyProps) {
  return <div data-testid="chart-responsive">{children}</div>;
}

function Sector() {
  return <path data-testid="chart-sector" />;
}

module.exports = {
  ResponsiveContainer: ChartContainer,
  PieChart: passthrough,
  Pie: passthrough,
  Sector,
  Cell: passthrough
};
