import { useState, type FormEvent } from 'react';
import { createServiceRecord, updateServiceRecord, type ServiceRecord, type ServiceRecordInput } from '../api/service';
import FileUpload from './FileUpload';
import LocationPicker from './LocationPicker';
import { getErrorMessage } from '../api/axios';
import { toDateInput } from '../lib/ui';

const SERVICE_TYPES = [
  'Výměna oleje', 'STK', 'Emise', 'Pneumatiky', 'Brzdy', 'Filtry',
  'Klimatizace', 'Baterie', 'Karoserie', 'Elektrika', 'Jiná oprava',
];

interface Props {
  carId: string;
  /** existující záznam = formulář ho upraví místo vytvoření nového */
  record?: ServiceRecord;
  onClose: () => void;
  onCreated: () => void;
}

function AddServiceModal({ carId, record, onClose, onCreated }: Props) {
  const [form, setForm] = useState<ServiceRecordInput>(() => record ? {
    type: record.type,
    date: toDateInput(record.date),
    description: record.description ?? undefined,
    price: record.price ?? undefined,
    mileage: record.mileage ?? undefined,
    invoiceUrl: record.invoiceUrl ?? undefined,
    photoUrl: record.photoUrl ?? undefined,
    latitude: record.latitude,
    longitude: record.longitude,
    placeName: record.placeName ?? undefined,
  } : {
    type: '',
    date: toDateInput(),
    latitude: null,
    longitude: null,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleLocationChange(lat: number, lng: number, placeName?: string) {
    setForm((current) => ({ ...current, latitude: lat, longitude: lng, placeName }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (record) await updateServiceRecord(record.id, form);
      else await createServiceRecord(carId, form);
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
        <h2 className="text-ink font-display font-semibold text-lg mb-4 ">{record ? 'Upravit servisní záznam' : 'Servisní záznam'}</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Typ opravy *</label>
            <select
              required
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            >
              <option value="">Vyber typ</option>
              {SERVICE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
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
              <label className="block label-caps text-xs text-ink-muted mb-1">Cena (Kč)</label>
              <input
                type="number"
                min={0}
                value={form.price || ''}
                onChange={(e) => setForm({ ...form, price: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
              />
            </div>
          </div>

          <div>
            <label className="block label-caps text-xs text-ink-muted mb-1">Stav tachometru (km)</label>
            <input
              type="number"
              min={0}
              value={form.mileage || ''}
              onChange={(e) => setForm({ ...form, mileage: e.target.value ? Number(e.target.value) : undefined })}
              className="w-full px-3 py-2 rounded bg-asphalt-light text-ink border border-panel-border focus:outline-none focus:border-accent font-mono-gauge"
            />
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

          <FileUpload
            label="Faktura (PDF nebo foto)"
            accept="image/*,application/pdf"
            currentUrl={form.invoiceUrl}
            onUploaded={(url) => setForm({ ...form, invoiceUrl: url })}
          />

          <FileUpload
            label="Fotka opravy"
            accept="image/*"
            currentUrl={form.photoUrl}
            onUploaded={(url) => setForm({ ...form, photoUrl: url })}
          />

          <LocationPicker
            latitude={form.latitude ?? null}
            longitude={form.longitude ?? null}
            onChange={handleLocationChange}
          />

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

export default AddServiceModal;
