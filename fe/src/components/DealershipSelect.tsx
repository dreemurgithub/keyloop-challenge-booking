interface Props {
  dealerships: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}

export function DealershipSelect({ dealerships, value, onChange }: Props) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="">Dealership…</option>
      {dealerships.map((d) => (
        <option key={d.id} value={d.id}>{d.name}</option>
      ))}
    </select>
  );
}
