import { Minus, Plus, Trash2 } from "lucide-react";

// − 2 +  control. In the cart (min 0) the minus becomes a remove button at 1;
// with min={1} it is simply disabled at 1.
export default function QtyStepper({ value, max, onChange, size = "md", name = "item", min = 0 }) {
  const removes = min === 0 && value <= 1;
  return (
    <div className={`stepper stepper-${size}`} role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={removes ? `Remove ${name}` : "Decrease quantity"}>
        {removes ? <Trash2 size={15} /> : <Minus size={15} />}
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus size={15} />
      </button>
    </div>
  );
}
