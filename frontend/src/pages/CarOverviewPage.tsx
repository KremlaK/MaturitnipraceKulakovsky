import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { deleteCar, getCar, leaveSharedCar, type Car } from '../api/cars';
import { getErrorMessage } from '../api/axios';
import { getServiceRecords, type ServiceRecord } from '../api/service';
import { getFuelRecords, getFuelStats, type FuelRecord, type FuelStats } from '../api/fuel';
import { getExpenses, type Expense } from '../api/expenses';
import { getCarStats, type CarStats } from '../api/stats';
import { getReminders, type Reminder } from '../api/reminders';
import AppShell from '../components/AppShell';
import Panel from '../components/Panel';
import LicensePlate from '../components/LicensePlate';
import AddFuelModal from '../components/AddFuelModal';
import AddServiceModal from '../components/AddServiceModal';
import AddExpenseModal from '../components/AddExpenseModal';
import AddReminderModal from '../components/AddReminderModal';
import EditCarModal from '../components/EditCarModal';
import { buttonClass, secondaryButton } from '../lib/ui';
import {
  buildCosts, buildExpenseSummary, buildRecent, buildRuler, buildStatus, fmtDate, fmtDayMonth,
  fmtDec, fmtInt, fmtKc, kmPerDay, paceLabel,
} from '../lib/carStatus';

const BODY_LABELS: Record<string, string> = { HATCHBACK: 'Hatchback', SEDAN: 'Sedan', KOMBI: 'Kombi', SUV: 'SUV' };

interface CarData {
  car: Car;
  services: ServiceRecord[];
  fuel: FuelRecord[];
  fuelStats: FuelStats | null;
  expenses: Expense[];
  stats: CarStats | null;
  reminders: Reminder[];
}

type Modal = 'fuel' | 'service' | 'expense' | 'reminder' | 'edit' | null;

export default function CarOverviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<CarData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [now] = useState(() => new Date());

  const load = useCallback((carId: string) =>
    Promise.all([
      getCar(carId), getServiceRecords(carId), getFuelRecords(carId), getFuelStats(carId).catch(() => null),
      getExpenses(carId), getCarStats(carId).catch(() => null), getReminders(carId),
    ]).then(([car, services, fuel, fuelStats, expenses, stats, reminders]) => {
      setData({ car, services, fuel, fuelStats, expenses, stats, reminders });
    }).catch(() => setNotFound(true)),
  []);

  useEffect(() => {
    if (id) load(id);
  }, [id, load]);

  const refresh = () => id && load(id);

  async function removeCar(car: Car, owner: boolean) {
    const question = owner
      ? `Opravdu smazat ${car.make} ${car.model}?\n\nSmažou se i všechna tankování, servisy, výdaje, připomínky a fotky tohoto auta. Tohle nejde vrátit.`
      : `Odebrat ${car.make} ${car.model} z tvé garáže?\n\nAuto i jeho záznamy zůstanou majiteli, jen ho přestaneš vidět.`;
    if (!confirm(question)) return;
    try {
      if (owner) await deleteCar(car.id);
      else await leaveSharedCar(car.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      alert(getErrorMessage(err, owner ? 'Auto se nepodařilo smazat.' : 'Auto se nepodařilo odebrat.'));
    }
  }

  const view = useMemo(() => {
    if (!data) return null;
    const mileage = data.car.mileage ?? 0;
    const ruler = buildRuler(mileage, data.fuel, data.services, data.reminders);
    const nextKm = ruler.future[0];
    return {
      status: buildStatus({
        mileage, reminders: data.reminders, services: data.services, fuel: data.fuel,
        averageConsumption: data.fuelStats?.averageConsumption ?? null, now,
      }),
      recent: buildRecent(data.fuel, data.services, data.expenses),
      costs: buildCosts(data.stats?.monthlyStats ?? [], now),
      summary: buildExpenseSummary(data.fuel, data.services, data.expenses),
      nextKm,
      pace: nextKm ? paceLabel(nextKm.km - mileage, kmPerDay(data.fuel, now)) : null,
    };
  }, [data, now]);

  if (notFound) {
    return (
      <AppShell>
        <p>Auto se nepodařilo najít nebo k němu nemáš přístup.</p>
        <Link to="/dashboard" className="underline">Zpět do garáže</Link>
      </AppShell>
    );
  }
  if (!data || !view || data.car.id !== id) return <AppShell><p>Načítám...</p></AppShell>;

  const { car } = data;
  const isOwner = car.isOwner !== false;
  const mileage = car.mileage ?? 0;

  return (
    <AppShell>
      <Link to="/dashboard" className="text-sm underline">← Zpět do garáže</Link>
      <h1 className="text-2xl font-bold mt-2 mb-3">{car.make} {car.model}</h1>

      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => setModal('fuel')} className={buttonClass}>Tankovat</button>
        <button onClick={() => setModal('service')} className={secondaryButton}>Přidat servis</button>
        <button onClick={() => setModal('expense')} className={secondaryButton}>Přidat výdaj</button>
        <button onClick={() => setModal('reminder')} className={secondaryButton}>Přidat připomínku</button>
        {isOwner && <button onClick={() => setModal('edit')} className={secondaryButton}>Upravit auto</button>}
        <Link to={`/cars/${car.id}/kniha`} className={`${secondaryButton} no-underline`}>Všechny záznamy</Link>
        <button onClick={() => removeCar(car, isOwner)} className="px-4 py-2 bg-white text-warning-red border border-warning-red hover:bg-[#fbeaea] sm:ml-auto">
          {isOwner ? 'Smazat auto' : 'Odebrat z mé garáže'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-panel-border">
          {car.photoUrl ? (
            <img src={car.photoUrl} alt={`${car.make} ${car.model}`} className="w-full h-72 object-cover" />
          ) : (
            <div className="w-full h-72 bg-[#dddddd] flex items-center justify-center text-ink-muted">
              Bez fotky – přidáš ji přes „Upravit auto“
            </div>
          )}
        </div>

        <Panel title="Informace o autě">
          <table className="w-full text-sm">
            <tbody>
              {[
                ['SPZ', car.licensePlate ? <LicensePlate plate={car.licensePlate} size="sm" /> : '—'],
                ['Rok výroby', car.year ?? '—'],
                ['VIN', car.vin ?? '—'],
                ['Karoserie', car.bodyType ? BODY_LABELS[car.bodyType] : '—'],
                ['Stav tachometru', `${fmtInt(mileage)} km`],
                ['Průměrná spotřeba', data.fuelStats?.averageConsumption != null ? `${fmtDec(data.fuelStats.averageConsumption)} l/100 km` : '—'],
                ['Přístup', isOwner ? 'Majitel' : car.myRole === 'SPOLUMAJITEL' ? 'Spolumajitel' : 'Servis'],
              ].map(([k, v]) => (
                <tr key={String(k)} className="border-b border-[#e5e5e5] last:border-b-0">
                  <td className="p-2 text-ink-muted w-44">{k}</td>
                  <td className="p-2 font-bold">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel title="Upozornění">
          <table className="w-full text-sm">
            <tbody>
              {view.status.map((s) => (
                <tr key={s.key} className="border-b border-[#e5e5e5] last:border-b-0">
                  <td className="p-2 w-36">{s.label}</td>
                  <td className={`p-2 font-bold ${s.warn ? 'text-warning-red' : ''}`}>{s.value}</td>
                  <td className="p-2 text-ink-muted">{s.sub}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {view.nextKm && (
            <p className="px-3 py-2 text-sm border-t border-[#e5e5e5]">
              Do {view.nextKm.label === 'OLEJ' ? 'výměny oleje' : 'další připomínky'} zbývá <b>{fmtInt(view.nextKm.km - mileage)} km</b>
              {view.pace && <> ({view.pace})</>}.
            </p>
          )}
        </Panel>

        <Panel title="Výdaje celkem">
          {view.summary.total === 0 ? (
            <p className="p-3 text-ink-muted">Zatím žádné výdaje.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {view.summary.parts.map((p) => (
                  <tr key={p.key} className="border-b border-[#e5e5e5]">
                    <td className="p-2">{p.label}</td>
                    <td className="p-2 text-right text-ink-muted">{Math.round((p.amount / view.summary.total) * 100)} %</td>
                    <td className="p-2 text-right">{fmtKc(p.amount)}</td>
                  </tr>
                ))}
                <tr className="border-b border-[#e5e5e5]">
                  <td className="p-2 font-bold">Celkem</td>
                  <td />
                  <td className="p-2 text-right font-bold">{fmtKc(view.summary.total)}</td>
                </tr>
                {view.summary.perKm != null && (
                  <tr>
                    <td className="p-2">Cena za 1 km</td>
                    <td />
                    <td className="p-2 text-right">{fmtDec(view.summary.perKm, 2)} Kč</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Náklady za posledních 6 měsíců" className="md:col-span-2">
          <div className="p-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={view.costs.months.map((m) => ({ mesic: m.label, Kc: Math.round(m.total) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dddddd" />
                <XAxis dataKey="mesic" />
                <YAxis />
                <Tooltip formatter={(v) => `${Number(v).toLocaleString('cs-CZ')} Kč`} />
                <Bar dataKey="Kc" name="Náklady" fill="#1a6fd1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Poslední záznamy" className="md:col-span-2">
          {view.recent.length === 0 ? (
            <p className="p-3 text-ink-muted">Zatím žádné záznamy.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#f5f5f5] text-left border-b border-panel-border">
                    <th className="p-2">Datum</th>
                    <th className="p-2">Záznam</th>
                    <th className="p-2 hidden sm:table-cell">Místo</th>
                    <th className="p-2 text-right hidden sm:table-cell">Tachometr</th>
                    <th className="p-2 text-right">Částka</th>
                  </tr>
                </thead>
                <tbody>
                  {view.recent.slice(0, 8).map((r) => (
                    <tr key={r.id} className="border-b border-[#e5e5e5] last:border-b-0 align-top">
                      <td className="p-2 whitespace-nowrap">{fmtDayMonth(r.date)}</td>
                      <td className="p-2">{r.title}{r.detail && <span className="block text-ink-muted text-xs">{r.detail}</span>}</td>
                      <td className="p-2 hidden sm:table-cell">{r.place || '—'}</td>
                      <td className="p-2 text-right hidden sm:table-cell">{r.mileage != null ? `${fmtInt(r.mileage)} km` : '—'}</td>
                      <td className="p-2 text-right whitespace-nowrap">{fmtKc(r.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="px-3 py-2 text-sm border-t border-[#e5e5e5]">
            Poslední záznam: {view.recent[0] ? fmtDate(view.recent[0].date) : '—'} · <Link to={`/cars/${car.id}/kniha`} className="underline">Zobrazit všechny záznamy</Link>
          </p>
        </Panel>
      </div>

      {modal === 'fuel' && <AddFuelModal carId={car.id} onClose={() => setModal(null)} onCreated={refresh} />}
      {modal === 'service' && <AddServiceModal carId={car.id} onClose={() => setModal(null)} onCreated={refresh} />}
      {modal === 'expense' && <AddExpenseModal carId={car.id} onClose={() => setModal(null)} onCreated={refresh} />}
      {modal === 'reminder' && <AddReminderModal carId={car.id} onClose={() => setModal(null)} onCreated={refresh} />}
      {modal === 'edit' && <EditCarModal car={car} onClose={() => setModal(null)} onUpdated={refresh} />}
    </AppShell>
  );
}
