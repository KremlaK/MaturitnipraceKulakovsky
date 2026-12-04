import type { CarBodyType } from '../api/cars';

interface Props {
  value: CarBodyType | null;
  onChange: (value: CarBodyType | null) => void;
  /** dřívější parametr – už se nepoužívá */
  makeModel?: string;
}

// Výběr typu karoserie
export default function BodyTypePicker({ value, onChange }: Props) {
  return (
    <div>
      <label htmlFor="body-type" className="block text-sm font-bold mb-1">Karoserie</label>
      <select
        id="body-type"
        value={value ?? ''}
        onChange={(e) => onChange((e.target.value || null) as CarBodyType | null)}
        className="w-full h-10 px-2 bg-white border border-[#aaa]"
      >
        <option value="">Neuvedeno</option>
        <option value="HATCHBACK">Hatchback</option>
        <option value="SEDAN">Sedan</option>
        <option value="KOMBI">Kombi</option>
        <option value="SUV">SUV</option>
      </select>
    </div>
  );
}
