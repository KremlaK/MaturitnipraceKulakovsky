import { useState, type FormEvent } from 'react';
import { createExpense, EXPENSE_CATEGORY_LABELS, type ExpenseInput, type ExpenseCategory, updateExpense, type Expense } from '../api/expenses';
import { getErrorMessage } from '../api/axios';
import { toDateInput } from '../lib/ui';

interface Props {
  carId: string;
  /** existující výdaj = formulář ho upraví */
  record?: Expense;
  onClose: () => void;
  onCreated: () => void;
}

function AddExpenseModal({ carId, record, onClose, onCreated }: Props) {
  const [form, setForm] = useState<ExpenseInput>(() => record ? {
    category: record.category,
    price: record.price,
    date: toDateInput(record.date),
    description: record.description ?? undefined,
  } : {
    category: 'POJISTENI',
    price: 0,
    date: toDateInput(),
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (record) await updateExpense(record.id, form);
      else await createExpense(carId, form);
      onCreated();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Něco se pokazilo.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center sm:px-4 z-50">
      <div className="bg-panel border border-panel-border rounded-t-xl sm:rounded-xl p-5 sm:p-6 w-full sm:max-w-md max-h-[92vh] overflow-y-auto pb-[max(20px,env(safe-area-inset-bottom))]">
        <h2 className="text-ink font-display font-semibold text-lg mb-4 ">{record ? 'Upravit výdaj' : 'Nový výdaj'}</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Kategorie *</label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            >
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block label-caps text-xs text-ink-muted mb-1">Datum *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
              />
            </div>
            <div>
              <label className="block label-caps text-xs text-ink-muted mb-1">Cena (Kč) *</label>
              <input
                type="number"
                required
                min={0}
                value={form.price || ''}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
              />
            </div>
          </div>

          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Poznámka</label>
            <textarea
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            />
          </div>

          {error && (
            <p className="text-warning-red text-sm font-mono-gauge border border-warning-red/30 bg-warning-red/10 rounded px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-panel-border text-ink-muted hover:text-ink hover:border-accent py-2 rounded font-mono-gauge text-sm "
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-accent hover:brightness-110 text-on-accent py-2 rounded font-mono-gauge font-bold text-sm disabled:opacity-50"
            >
              {loading ? 'Ukládám...' : record ? 'Uložit' : 'Přidat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddExpenseModal;
