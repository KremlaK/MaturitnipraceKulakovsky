interface Props {
  plate: string;
  /** dřívější parametry – nechané kvůli kompatibilitě, nic nedělají */
  stkYear?: string | null;
  size?: 'md' | 'sm';
}

// SPZ jako obyčejný rámeček s textem
export default function LicensePlate({ plate, size = 'md' }: Props) {
  return (
    <span className={`inline-block border border-[#333] bg-white px-2 font-bold ${size === 'sm' ? 'text-sm' : 'text-lg'}`} aria-label={`SPZ ${plate}`}>
      {plate.toUpperCase()}
    </span>
  );
}
