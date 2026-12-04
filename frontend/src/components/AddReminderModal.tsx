import { useState, type FormEvent } from 'react';
import { createReminder, REMINDER_TYPE_LABELS, type ReminderInput, type ReminderType, updateReminder, type Reminder } from '../api/reminders';
import { getErrorMessage } from '../api/axios';
import { toDateInput } from '../lib/ui';

interface Props {
  carId: string;
  /** existující připomínka = formulář ji upraví */
  record?: Reminder;
  onClose: () => void;
  onCreated: () => void;
}

function AddReminderModal({ carId, record, onClose, onCreated }: Props) {
  const [form, setForm] = useState<ReminderInput>(() => record ? {
    type: record.type,
    title: record.title,
    notes: record.notes ?? undefined,
    dueDate: record.dueDate ? toDateInput(record.dueDate) : undefined,
    dueMileage: record.dueMileage ?? undefined,
    emailAlert: record.emailAlert,
  } : {
    type: 'STK',
    title: '',
    emailAlert: true,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleTypeChange(type: ReminderType) {
    setForm({ ...form, type, title: type !== 'VLASTNI' ? REMINDER_TYPE_LABELS[type] : '' });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!form.dueDate && !form.dueMileage) {
      setError('Zadej alespoň datum nebo nájezd.');
      return;
    }

    setLoading(true);
    try {
      if (record) await updateReminder(record.id, form);
      else await createReminder(carId, form);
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
        <h2 className="text-ink font-display font-semibold text-lg mb-4 ">{record ? 'Upravit připomínku' : 'Nová připomínka'}</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Typ *</label>
            <select
              required
              value={form.type}
              onChange={(e) => handleTypeChange(e.target.value as ReminderType)}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            >
              {Object.entries(REMINDER_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Název *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block label-caps text-xs text-ink-muted mb-1">Termín (datum)</label>
              <input
                type="date"
                value={form.dueDate || ''}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value || undefined })}
                className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
              />
            </div>
            <div>
              <label className="block label-caps text-xs text-ink-muted mb-1">Nebo nájezd (km)</label>
              <input
                type="number"
                min={0}
                value={form.dueMileage || ''}
                onChange={(e) => setForm({ ...form, dueMileage: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
              />
            </div>
          </div>
          <p className="text-ink-muted text-xs -mt-2 font-mono-gauge opacity-70">Vyplň alespoň jedno z polí výše.</p>

          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Poznámka</label>
            <textarea
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            />
          </div>

          <label className="flex items-center gap-2 text-ink-muted text-sm font-mono-gauge">
            <input
              type="checkbox"
              checked={form.emailAlert}
              onChange={(e) => setForm({ ...form, emailAlert: e.target.checked })}
              className="w-4 h-4 accent-accent"
            />
            Poslat e-mailové upozornění
          </label>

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

export default AddReminderModal;
