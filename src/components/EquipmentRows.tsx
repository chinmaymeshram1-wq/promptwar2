import { IE_CLASSES } from '../../shared/motors';
import { LIMITS, type FuelUse, type Motor } from '../../shared/schemas';
import type { FieldErrors } from '../hooks/useFacility';
import { useFormText } from '../hooks/useFormText';
import { fuelUnit } from '../labels';
import { NumberField, SelectField, TextField } from './Field';

const NEW_MOTOR: Motor = {
  label: 'Motor',
  ratedKw: 15,
  ieClass: 'IE2',
  hoursPerYear: 4800,
  loadFactor: 0.7,
  variableLoad: false,
};
const NEW_FUEL: FuelUse = { fuel: 'diesel', quantityPerMonth: 0 };
const IE_OPTIONS = IE_CLASSES.map((value) => ({ value, label: value }));

const replaceAt = <T,>(items: readonly T[], index: number, next: T): T[] =>
  items.map((item, i) => (i === index ? next : item));
const removeAt = <T,>(items: readonly T[], index: number): T[] => items.filter((_, i) => i !== index);

interface RowsProps<T> {
  items: T[];
  errors: FieldErrors;
  onChange: (items: T[]) => void;
}

/** Editable list of fuels burned on site. */
export function FuelRows({ items, errors, onChange }: RowsProps<FuelUse>) {
  const { t, language, fuelOptions, error } = useFormText(errors);
  return (
    <fieldset className="rows">
      <legend>{t('fuels')}</legend>
      {items.length === 0 && <p className="muted">{t('noFuels')}</p>}
      {items.map((use, i) => (
        <div className="row fuel-row" key={i}>
          <SelectField
            label={t('fuelN', { n: i + 1 })}
            value={use.fuel}
            options={fuelOptions}
            onChange={(fuel) => {
              onChange(replaceAt(items, i, { ...use, fuel }));
            }}
          />
          <NumberField
            label={t('quantity', { unit: fuelUnit(use.fuel, language) })}
            value={use.quantityPerMonth}
            error={error(`fuels.${i}.quantityPerMonth`)}
            onChange={(quantityPerMonth) => {
              onChange(replaceAt(items, i, { ...use, quantityPerMonth }));
            }}
          />
          <button
            type="button"
            className="btn ghost"
            aria-label={t('removeFuel', { n: i + 1 })}
            onClick={() => {
              onChange(removeAt(items, i));
            }}
          >
            {t('remove')}
          </button>
        </div>
      ))}
      {items.length < LIMITS.maxFuels && (
        <button
          type="button"
          className="btn ghost add"
          onClick={() => {
            onChange([...items, NEW_FUEL]);
          }}
        >
          {t('addFuel')}
        </button>
      )}
    </fieldset>
  );
}

/** Editable list of major motors, as read from their nameplates. */
export function MotorRows({ items, errors, onChange }: RowsProps<Motor>) {
  const { t, error } = useFormText(errors);
  return (
    <fieldset className="rows">
      <legend>{t('motors')}</legend>
      {items.map((motor, i) => {
        const set = (patch: Partial<Motor>) => {
          onChange(replaceAt(items, i, { ...motor, ...patch }));
        };
        return (
          <div className="row motor-row" key={i}>
            <TextField
              label={t('motorName', { n: i + 1 })}
              value={motor.label}
              error={error(`motors.${i}.label`)}
              onChange={(label) => {
                set({ label });
              }}
            />
            <NumberField
              label={t('ratedKw')}
              value={motor.ratedKw}
              error={error(`motors.${i}.ratedKw`)}
              onChange={(ratedKw) => {
                set({ ratedKw });
              }}
            />
            <SelectField
              label={t('ieClass')}
              value={motor.ieClass}
              options={IE_OPTIONS}
              onChange={(ieClass) => {
                set({ ieClass });
              }}
            />
            <NumberField
              label={t('hours')}
              value={motor.hoursPerYear}
              error={error(`motors.${i}.hoursPerYear`)}
              onChange={(hoursPerYear) => {
                set({ hoursPerYear });
              }}
            />
            <NumberField
              label={t('load')}
              step="0.05"
              value={motor.loadFactor}
              error={error(`motors.${i}.loadFactor`)}
              onChange={(loadFactor) => {
                set({ loadFactor });
              }}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={motor.variableLoad}
                onChange={(e) => {
                  set({ variableLoad: e.target.checked });
                }}
              />
              {t('variable')}
            </label>
            <button
              type="button"
              className="btn ghost"
              aria-label={t('removeMotor', { n: i + 1 })}
              onClick={() => {
                onChange(removeAt(items, i));
              }}
            >
              {t('remove')}
            </button>
          </div>
        );
      })}
      {items.length < LIMITS.maxMotors && (
        <button
          type="button"
          className="btn ghost add"
          onClick={() => {
            onChange([...items, { ...NEW_MOTOR, label: `Motor ${items.length + 1}` }]);
          }}
        >
          {t('addMotor')}
        </button>
      )}
    </fieldset>
  );
}
