import { useMemo, useRef, useState } from 'react';
import { Chart, registerables, type ChartConfiguration } from 'chart.js';
import type { BudgetKey } from '../lib/types';
import { PageHeader } from '../components/Shared';

Chart.register(...registerables);

const categoryMeta: {
  key: BudgetKey;
  label: string;
  icon: string;
}[] = [
  { key: 'transportation', label: 'Transportation', icon: 'fa-plane' },
  { key: 'accommodation', label: 'Accommodation', icon: 'fa-hotel' },
  { key: 'food', label: 'Food & Dining', icon: 'fa-utensils' },
  { key: 'sightseeing', label: 'Sightseeing & Activities', icon: 'fa-camera' },
  { key: 'localTransport', label: 'Local Transport', icon: 'fa-taxi' },
  { key: 'other', label: 'Other / Shopping', icon: 'fa-bag-shopping' },
];

const chartColors = [
  '#0e7490', '#f59e0b', '#059669',
  '#3b82f6', '#ec4899', '#64748b',
];

const styleWeights: Record<
  'budget' | 'standard' | 'luxury',
  Record<BudgetKey, number>
> = {
  budget: {
    transportation: 0.32,
    accommodation: 0.20,
    food: 0.16,
    sightseeing: 0.14,
    localTransport: 0.11,
    other: 0.07,
  },
  standard: {
    transportation: 0.30,
    accommodation: 0.25,
    food: 0.18,
    sightseeing: 0.12,
    localTransport: 0.08,
    other: 0.07,
  },
  luxury: {
    transportation: 0.26,
    accommodation: 0.32,
    food: 0.20,
    sightseeing: 0.10,
    localTransport: 0.06,
    other: 0.06,
  },
};

export default function BudgetPage() {
  const [destination, setDestination] = useState('');
  const [travellers, setTravellers] = useState(2);
  const [days, setDays] = useState(5);
  const [style, setStyle] = useState<'budget' | 'standard' | 'luxury'>('standard');
  const [budgetInput, setBudgetInput] = useState(2000);
  const [amounts, setAmounts] = useState<Record<BudgetKey, number>>(() =>
    defaultAmounts(2000, 'standard')
  );
  const [touched, setTouched] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  const total = useMemo(
    () => Object.values(amounts).reduce((a, b) => a + b, 0),
    [amounts]
  );
  const perPerson = travellers > 0 ? total / travellers : total;
  const perDay = days > 0 ? total / days : total;

  const status = useMemo(() => {
    if (total <= budgetInput) {
      const pct = budgetInput > 0 ? Math.round((total / budgetInput) * 100) : 0;
      return {
        ok: true,
        label: `Within budget — using ${pct}% of your $${budgetInput.toLocaleString()} budget`,
        color: 'var(--ts-success)',
      };
    }
    const over = total - budgetInput;
    return {
      ok: false,
      label: `Over budget by $${over.toLocaleString()} — reduce costs or raise your budget`,
      color: 'var(--ts-error)',
    };
  }, [total, budgetInput]);

  function defaultAmounts(totalBudget: number, styleKey: 'budget' | 'standard' | 'luxury') {
    const weights = styleWeights[styleKey];
    const entries = categoryMeta.map((c) => ({
      key: c.key,
      value: Math.round(totalBudget * weights[c.key]),
    }));
    return Object.fromEntries(entries.map((e) => [e.key, e.value])) as Record<BudgetKey, number>;
  }

  const recalculate = () => {
    setAmounts(defaultAmounts(budgetInput, style));
    setTouched(true);
  };

  // Render chart
  const renderChart = () => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();
    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: categoryMeta.map((c) => c.label),
        datasets: [
          {
            data: categoryMeta.map((c) => amounts[c.key]),
            backgroundColor: chartColors,
            borderWidth: 2,
            borderColor: '#fff',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { padding: 16 } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const value = Number(ctx.raw);
                const pct = total > 0 ? Math.round((value / total) * 100) : 0;
                return `${ctx.label}: $${value.toLocaleString()} (${pct}%)`;
              },
            },
          },
        },
      },
    };
    chartRef.current = new Chart(canvasRef.current, config);
  };

  const hasAnyExpense = total > 0;

  return (
    <div className="section-padding">
      <div className="container">
        <PageHeader
          eyebrow="Plan your spend"
          title="Smart Budget Estimator"
          subtitle="Adjust your trip details and expense categories to see an estimated cost breakdown. All figures are estimates, not guaranteed live prices."
        />

        <div className="row g-4">
          <div className="col-lg-5">
            <div className="info-card p-4 fade-in">
              <h5 className="mb-3">Trip Details</h5>
              <div className="mb-3">
                <label className="form-label" htmlFor="bd-dest">Destination</label>
                <input
                  id="bd-dest"
                  className="form-control"
                  placeholder="e.g. Bali"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>
              <div className="row g-3">
                <div className="col-6">
                  <label className="form-label" htmlFor="bd-travellers">Travellers</label>
                  <input
                    id="bd-travellers"
                    type="number"
                    min={1}
                    max={20}
                    className="form-control"
                    value={travellers}
                    onChange={(e) => setTravellers(Math.max(1, Number(e.target.value)))}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label" htmlFor="bd-days">Days</label>
                  <input
                    id="bd-days"
                    type="number"
                    min={1}
                    max={60}
                    className="form-control"
                    value={days}
                    onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
                  />
                </div>
              </div>
              <div className="mt-3">
                <label className="form-label" htmlFor="bd-style">Travel style</label>
                <select
                  id="bd-style"
                  className="form-select"
                  value={style}
                  onChange={(e) =>
                    setStyle(e.target.value as 'budget' | 'standard' | 'luxury')
                  }
                >
                  <option value="budget">Budget</option>
                  <option value="standard">Standard</option>
                  <option value="luxury">Luxury</option>
                </select>
              </div>
              <div className="mt-3">
                <label className="form-label" htmlFor="bd-budget">
                  Your budget (USD): ${budgetInput.toLocaleString()}
                </label>
                <input
                  id="bd-budget"
                  type="range"
                  className="form-range"
                  min={500}
                  max={30000}
                  step={100}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(Number(e.target.value))}
                />
              </div>
              <button className="btn btn-ts-primary w-100 mt-2" onClick={recalculate}>
                <i className="fa-solid fa-calculator me-2" />
                Recalculate from Budget
              </button>
              {touched && (
                <p className="small text-ts-muted mt-2 mb-0">
                  Category amounts were reset from your budget. Adjust any
                  category below to fine-tune.
                </p>
              )}
            </div>
          </div>

          <div className="col-lg-7">
            <div className="info-card p-4 mb-4 fade-in">
              <h5 className="mb-3">Estimated Expenses</h5>
              <div className="row g-3">
                {categoryMeta.map((c) => (
                  <div className="col-sm-6" key={c.key}>
                    <label className="form-label small mb-1" htmlFor={`bd-${c.key}`}>
                      <i className={`fa-solid ${c.icon} me-1 text-ts-primary`} />
                      {c.label}
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">$</span>
                      <input
                        id={`bd-${c.key}`}
                        type="number"
                        min={0}
                        className="form-control"
                        value={amounts[c.key]}
                        onChange={(e) =>
                          setAmounts((prev) => ({
                            ...prev,
                            [c.key]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-sm-4">
                <div className="stat-card text-center">
                  <div className="stat-value">${total.toLocaleString()}</div>
                  <div className="text-ts-muted small">Total estimated cost</div>
                </div>
              </div>
              <div className="col-sm-4">
                <div className="stat-card text-center">
                  <div className="stat-value">${Math.round(perPerson).toLocaleString()}</div>
                  <div className="text-ts-muted small">Per person</div>
                </div>
              </div>
              <div className="col-sm-4">
                <div className="stat-card text-center">
                  <div className="stat-value">${Math.round(perDay).toLocaleString()}</div>
                  <div className="text-ts-muted small">Per day</div>
                </div>
              </div>
            </div>

            <div
              className="alert d-flex align-items-center gap-2"
              role="status"
              style={{
                background: status.ok ? 'rgba(5, 150, 105, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                color: status.color,
                borderRadius: 14,
                fontWeight: 600,
              }}
            >
              <i className={`fa-solid ${status.ok ? 'fa-circle-check' : 'fa-circle-exclamation'}`} />
              {status.label}
            </div>
          </div>
        </div>

        <div className="info-card p-4 mt-4">
          <h5 className="mb-3">Expense Distribution</h5>
          {hasAnyExpense ? (
            <div className="chart-container">
              <canvas
                ref={(el) => {
                  if (el) {
                    canvasRef.current = el;
                    renderChart();
                  }
                }}
              />
            </div>
          ) : (
            <p className="text-ts-muted mb-0">
              Enter an amount in any category to see the distribution chart.
            </p>
          )}
        </div>

        <p className="text-ts-muted small text-center mt-4 mb-0">
          <i className="fa-solid fa-circle-info me-1" />
          All prices on this page are AI-free, rule-of-thumb estimates intended
          for planning only — not guaranteed live prices.
        </p>
      </div>
    </div>
  );
}
