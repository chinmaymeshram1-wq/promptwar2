import { DESTINATIONS, DESTINATION_LABELS, FUELS, FUEL_FACTORS, SECTORS, SECTOR_LABELS } from '../../shared/factors';
import { IE_CLASSES } from '../../shared/motors';
import { LIMITS, type FacilityInput, type FuelUse, type Motor } from '../../shared/schemas';
import type { FieldErrors } from '../hooks/useFacility';
import { Card, NumberField, SelectField, TextField } from './Field';

export const SECTOR_OPTIONS = SECTORS.map((value) => ({ value, label: SECTOR_LABELS[value] }));
export const DESTINATION_OPTIONS = DESTINATIONS.map((value) => ({ value, label: DESTINATION_LABELS[value] }));
const FUEL_OPTIONS = FUELS.map((value) => ({
  value,
  label: `${FUEL_FACTORS[value].label} (${FUEL_FACTORS[value].unit})`,
}));
const IE_OPTIONS = IE_CLASSES.map((value) => ({ value, label: value }));

const NEW_MOTOR: Motor = {
  label: 'Motor',
  ratedKw: 15,
  ieClass: 'IE2',
  hoursPerYear: 4800,
  loadFactor: 0.7,
  variableLoad: false,
};

interface Props {
  draft: FacilityInput;
  errors: FieldErrors;
  update: <K extends keyof FacilityInput>(key: K, value: FacilityInput[K]) => void;
}

function replaceAt<T>(items: readonly T[], index: number, next: T): T[] {
  return items.map((item, i) => (i === index ? next : item));
}

function FuelRows({
  fuels,
  errors,
  onChange,
}: {
  fuels: FuelUse[];
  errors: FieldErrors;
  onChange: (f: FuelUse[]) => void;
}) {
  return (
    <fieldset className="rows">
      <legend>Fuels burned on site (per month)</legend>
      {fuels.length === 0 && <p className="muted">No fuels added. Electricity-only plants can leave this empty.</p>}
      {fuels.map((use, i) => (
        <div className="row" key={i}>
          <SelectField
            label={`Fuel ${i + 1}`}
            value={use.fuel}
            options={FUEL_OPTIONS}
            onChange={(fuel) => onChange(replaceAt(fuels, i, { ...use, fuel }))}
          />
          <NumberField
            label={`Quantity per month (${FUEL_FACTORS[use.fuel].unit})`}
            value={use.quantityPerMonth}
            error={errors[`fuels.${i}.quantityPerMonth`]}
            onChange={(quantityPerMonth) => onChange(replaceAt(fuels, i, { ...use, quantityPerMonth }))}
          />
          <button
            type="button"
            className="btn ghost"
            aria-label={`Remove fuel ${i + 1}`}
            onClick={() => onChange(fuels.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      {fuels.length < LIMITS.maxFuels && (
        <button
          type="button"
          className="btn ghost"
          onClick={() => onChange([...fuels, { fuel: 'diesel', quantityPerMonth: 0 }])}
        >
          + Add fuel
        </button>
      )}
    </fieldset>
  );
}

function MotorRows({
  motors,
  errors,
  onChange,
}: {
  motors: Motor[];
  errors: FieldErrors;
  onChange: (m: Motor[]) => void;
}) {
  return (
    <fieldset className="rows">
      <legend>Major motors (from the nameplate)</legend>
      {motors.map((motor, i) => {
        const set = (patch: Partial<Motor>) => onChange(replaceAt(motors, i, { ...motor, ...patch }));
        return (
          <div className="row motor-row" key={i}>
            <TextField
              label={`Motor ${i + 1} name`}
              value={motor.label}
              error={errors[`motors.${i}.label`]}
              onChange={(label) => set({ label })}
            />
            <NumberField
              label="Rated kW"
              value={motor.ratedKw}
              error={errors[`motors.${i}.ratedKw`]}
              onChange={(ratedKw) => set({ ratedKw })}
            />
            <SelectField
              label="IE class"
              value={motor.ieClass}
              options={IE_OPTIONS}
              onChange={(ieClass) => set({ ieClass })}
            />
            <NumberField
              label="Hours per year"
              value={motor.hoursPerYear}
              error={errors[`motors.${i}.hoursPerYear`]}
              onChange={(hoursPerYear) => set({ hoursPerYear })}
            />
            <NumberField
              label="Load (0.1–1)"
              step="0.05"
              value={motor.loadFactor}
              error={errors[`motors.${i}.loadFactor`]}
              onChange={(loadFactor) => set({ loadFactor })}
            />
            <div className="field checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={motor.variableLoad}
                  onChange={(e) => set({ variableLoad: e.target.checked })}
                />
                Pump or fan with varying load
              </label>
            </div>
            <button
              type="button"
              className="btn ghost"
              aria-label={`Remove motor ${i + 1}`}
              onClick={() => onChange(motors.filter((_, j) => j !== i))}
            >
              Remove
            </button>
          </div>
        );
      })}
      {motors.length < LIMITS.maxMotors && (
        <button
          type="button"
          className="btn ghost"
          onClick={() => onChange([...motors, { ...NEW_MOTOR, label: `Motor ${motors.length + 1}` }])}
        >
          + Add motor
        </button>
      )}
    </fieldset>
  );
}

export function FacilityForm({ draft, errors, update }: Props) {
  return (
    <Card title="2. Check your factory data">
      <p className="muted">Monthly figures from your bills and production log. Every number below is yours to edit.</p>
      <div className="grid-3">
        <TextField label="Company (optional)" value={draft.companyName} onChange={(v) => update('companyName', v)} />
        <TextField
          label="Product"
          value={draft.productName}
          error={errors.productName}
          onChange={(v) => update('productName', v)}
        />
        <SelectField
          label="Sector"
          value={draft.sector}
          options={SECTOR_OPTIONS}
          onChange={(v) => update('sector', v)}
        />
        <NumberField
          label="Output (tonnes per month)"
          value={draft.outputTonnesPerMonth}
          error={errors.outputTonnesPerMonth}
          onChange={(v) => update('outputTonnesPerMonth', v)}
        />
        <NumberField
          label="Grid electricity (kWh per month)"
          value={draft.electricityKwhPerMonth}
          error={errors.electricityKwhPerMonth}
          onChange={(v) => update('electricityKwhPerMonth', v)}
        />
        <NumberField
          label="Electricity tariff (₹ per kWh)"
          value={draft.tariffInrPerKwh}
          error={errors.tariffInrPerKwh}
          onChange={(v) => update('tariffInrPerKwh', v)}
        />
        <SelectField
          label="Main export market"
          value={draft.destination}
          options={DESTINATION_OPTIONS}
          onChange={(v) => update('destination', v)}
        />
        <NumberField
          label="Exports to that market (tonnes per year)"
          value={draft.exportTonnesPerYear}
          error={errors.exportTonnesPerYear}
          onChange={(v) => update('exportTonnesPerYear', v)}
        />
      </div>
      <FuelRows fuels={draft.fuels} errors={errors} onChange={(fuels) => update('fuels', fuels)} />
      <MotorRows motors={draft.motors} errors={errors} onChange={(motors) => update('motors', motors)} />
    </Card>
  );
}
