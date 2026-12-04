import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { getCars, type Car } from '../api/cars';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getUpcomingReminders, toggleReminderComplete, type UpcomingReminder } from '../api/reminders';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import Panel from '../components/Panel';
import LicensePlate from '../components/LicensePlate';
import AddCarModal from '../components/AddCarModal';
import AddFuelModal from '../components/AddFuelModal';
import { buttonClass, secondaryButton } from '../lib/ui';
import { daysLabel, daysUntil, fmtInt, fmtKc, OIL_WARN_KM, WARN_DAYS } from '../lib/carStatus';

const PLACES_PER_FLOOR = 4;

interface Alert {
  id: string;
  title: string;
  when: string;
  warn: boolean;
}

/** Blížící se termíny jednoho auta (z připomínek) */
function alertsFor(car: Car, reminders: UpcomingReminder[], now: Date): Alert[] {
  return reminders
    .filter((r) => r.car.id === car.id && !r.completed)
    .map((r) => {
      if (r.dueDate) {
        const d = daysUntil(r.dueDate, now);
        return { id: r.id, title: r.title, when: daysLabel(d).toLowerCase(), warn: d <= WARN_DAYS };
      }
      const left = (r.dueMileage ?? 0) - (car.mileage ?? 0);
      return { id: r.id, title: r.title, when: left <= 0 ? 'po termínu' : `za ${fmtInt(left)} km`, warn: left <= OIL_WARN_KM };
    });
}

function CarBox({ car, place, alerts, onFuel }: { car: Car; place: number; alerts: Alert[]; onFuel: () => void }) {
  const warn = alerts.filter((a) => a.warn);
  return (
    <div className="bg-white border border-panel-border flex flex-col">
      <div className="px-3 py-1.5 bg-[#e9ecef] border-b border-panel-border text-sm text-ink-muted">Místo {place}</div>
      {car.photoUrl ? (
        <img src={car.photoUrl} alt={`${car.make} ${car.model}`} className="w-full h-40 object-cover border-b border-panel-border" />
      ) : (
        <div className="w-full h-40 bg-[#dddddd] border-b border-panel-border flex items-center justify-center text-ink-muted text-sm">Bez fotky</div>
      )}
      <div className="p-3 flex flex-col gap-1.5 flex-1">
        <h3 className="font-bold text-lg leading-tight">{car.make} {car.model}</h3>
        <div className="text-sm">
          {car.licensePlate ? <LicensePlate plate={car.licensePlate} size="sm" /> : <span className="text-ink-muted">bez SPZ</span>}
          <span className="ml-2 text-ink-muted">{fmtInt(car.mileage ?? 0)} km</span>
        </div>
        {warn.length ? (
          <p className="text-sm text-warning-red font-bold">
            Pozor: {warn.map((a) => `${a.title} ${a.when}`).join(', ')}
          </p>
        ) : (
          <p className="text-sm text-ok">Vše v pořádku</p>
        )}
        <div className="flex gap-2 mt-auto pt-2">
          <Link to={`/cars/${car.id}`} className={`${secondaryButton} flex-1 text-center no-underline`}>Detail</Link>
          <button onClick={onFuel} className={`${buttonClass} flex-1`}>Tankovat</button>
        </div>
      </div>
    </div>
  );
}

export default function GaragePage() {
  const { user } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [cars, setCars] = useState<Car[] | null>(null);
  const [reminders, setReminders] = useState<UpcomingReminder[]>([]);
  const [summary, setSummary] = useState<DashboardData | null>(null);
  const [adding, setAdding] = useState(false);
  const [fuelCar, setFuelCar] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const welcome = (location.state as { welcome?: boolean } | null)?.welcome;

  const load = useCallback(
    () => Promise.all([getCars(), getUpcomingReminders().catch(() => []), getDashboard().catch(() => null)])
      .then(([c, r, d]) => {
        setCars(c);
        setReminders(r);
        setSummary(d);
      })
      .catch(() => setCars([])),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const floors = Math.max(1, Math.ceil((cars?.length ?? 0) / PLACES_PER_FLOOR));
  const floor = Math.min(floors, Math.max(1, Number(params.get('patro')) || 1));
  const onFloor = (cars ?? []).slice((floor - 1) * PLACES_PER_FLOOR, floor * PLACES_PER_FLOOR);
  const alerts = useMemo(() => new Map((cars ?? []).map((c) => [c.id, alertsFor(c, reminders, now)])), [cars, reminders, now]);

  const goFloor = (n: number) => setParams(n === 1 ? {} : { patro: String(n) });
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const thisMonth = summary?.monthlyStats.find((m) => m.month === monthKey)?.total ?? 0;

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div>
          <h1 className="text-2xl font-bold">Moje garáž</h1>
          {user?.name && <p className="text-ink-muted">Ahoj, {user.name.split(' ')[0]}!</p>}
        </div>
        <button onClick={() => setAdding(true)} className={buttonClass}>+ Přidat auto</button>
      </div>

      {welcome && (
        <p className="mb-4 bg-[#d1e7dd] border border-[#a3cfbb] text-[#0f5132] px-3 py-2">
          Registrace proběhla úspěšně. Na e-mail jsme ti poslali odkaz na ověření. Teď si přidej první auto.
        </p>
      )}

      {cars === null ? (
        <p>Načítám...</p>
      ) : (
        <>
          {floors > 1 && (
            <div className="flex items-center gap-3 mb-3">
              <button onClick={() => goFloor(floor - 1)} disabled={floor <= 1} className={`${secondaryButton} disabled:opacity-50`}>◀ Předchozí patro</button>
              <span className="font-bold">Patro {floor} / {floors}</span>
              <button onClick={() => goFloor(floor + 1)} disabled={floor >= floors} className={`${secondaryButton} disabled:opacity-50`}>Další patro ▶</button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: PLACES_PER_FLOOR }, (_, i) => {
              const car = onFloor[i];
              const place = (floor - 1) * PLACES_PER_FLOOR + i + 1;
              if (car) return <CarBox key={car.id} car={car} place={place} alerts={alerts.get(car.id) ?? []} onFuel={() => setFuelCar(car.id)} />;
              return (
                <div key={`free-${i}`} className="border-2 border-dashed border-[#bbbbbb] bg-[#fafafa] min-h-[320px] flex flex-col items-center justify-center gap-3 text-ink-muted">
                  <span>Místo {place} je volné</span>
                  {i === onFloor.length && <button onClick={() => setAdding(true)} className={buttonClass}>+ Přidat auto</button>}
                </div>
              );
            })}
          </div>

          {cars.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <Panel title="Blížící se termíny">
                {reminders.length === 0 ? (
                  <p className="p-3 text-ink-muted">Žádné blížící se termíny.</p>
                ) : (
                  <table className="w-full text-sm">
                    <tbody>
                      {reminders.slice(0, 6).map((r) => {
                        const car = cars.find((c) => c.id === r.car.id);
                        const a = car ? alertsFor(car, [r], now)[0] : null;
                        return (
                          <tr key={r.id} className="border-b border-[#e5e5e5] last:border-b-0">
                            <td className="p-2 w-8">
                              <input type="checkbox" checked={r.completed} onChange={() => toggleReminderComplete(r.id).then(load)} aria-label={`Hotovo: ${r.title}`} />
                            </td>
                            <td className="p-2">
                              <b>{r.title}</b><br />
                              <span className="text-ink-muted">{r.car.make} {r.car.model}</span>
                            </td>
                            <td className={`p-2 text-right whitespace-nowrap ${a?.warn ? 'text-warning-red font-bold' : ''}`}>{a?.when}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </Panel>

              <Panel title="Náklady za celou garáž">
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-b border-[#e5e5e5]"><td className="p-2">Tento měsíc</td><td className="p-2 text-right font-bold">{fmtKc(thisMonth)}</td></tr>
                    <tr className="border-b border-[#e5e5e5]"><td className="p-2">Palivo celkem</td><td className="p-2 text-right">{fmtKc(summary?.totalFuelCost ?? 0)}</td></tr>
                    <tr className="border-b border-[#e5e5e5]"><td className="p-2">Servis a výdaje celkem</td><td className="p-2 text-right">{fmtKc((summary?.totalServiceCost ?? 0) + (summary?.totalExpensesCost ?? 0))}</td></tr>
                    <tr><td className="p-2 font-bold">Celkem</td><td className="p-2 text-right font-bold">{fmtKc(summary?.totalCost ?? 0)}</td></tr>
                  </tbody>
                </table>
              </Panel>
            </div>
          )}
        </>
      )}

      {adding && <AddCarModal onClose={() => setAdding(false)} onCreated={load} />}
      {fuelCar && <AddFuelModal carId={fuelCar} onClose={() => setFuelCar(null)} onCreated={load} />}
    </AppShell>
  );
}
