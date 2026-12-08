import { DESTINATIONS, FUELS, SECTORS } from '../../shared/factors';
import { IE_CLASSES } from '../../shared/motors';
import { LIMITS, type FacilityInput, type FuelUse, type Motor } from '../../shared/schemas';
import { ENTER_NUMBER, type FieldErrors } from '../hooks/useFacility';
import { useI18n } from '../i18n';
import { destinationLabel, fuelLabel, fuelUnit, sectorLabel } from '../labels';
import { Card, NumberField, SelectField, TextField } from './Field';

const NEW_MOTOR: Motor = {
  label: 'Motor',
  ratedKw: 15,
  ieClass: 'IE2',
  hoursPerYear: 4800,
  loadFactor: 0.7,
  variableLoad: false,
};
const IE_OPTIONS = IE_CLASSES.map((value) => ({ value, label: value }));

const replaceAt = <T,>(items: readonly T[], index: number, next: T): T[] =>
  items.map((item, i) => (i === index ? next : item));

/** Localised options and error text shared by the form sections. */
function useFormText(errors: FieldErrors) {
  const { t, language } = useI18n();
  return {
    t,
    language,
    sectorOptions: SECTORS.map((value) => ({ value, label: sectorLabel(value, language) })),
    destinationOptions: DESTINATIONS.map((value) => ({ value, label: destinationLabel(value, language) })),
    fuelOptions: FUELS.map((value) => ({
      value,
      label: `${fuelLabel(value, language)} (${fuelUnit(value, language)})`,
    })),
    error: (key: string): string | undefined => {
      const message = errors[key];
      if (!message) return undefined;
      if (message === ENTER_NUMBER) return t('enterNumber');
      return language === 'en' ? message : t('checkValue');
    },
  };
}

interface RowsProps<T> {
  items: T[];
  errors: FieldErrors;
  onChange: (items: T[]) => void;
}

function FuelRows({ items, errors, onChange }: RowsProps<FuelUse>) {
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
            onChange={(fuel) => onChange(replaceAt(items, i, { ...use, fuel }))}
          />
          <NumberField
            label={t('quantity', { unit: fuelUnit(use.fuel, language) })}
            value={use.quantityPerMonth}
            error={error(`fuels.${i}.quantityPerMonth`)}
            onChange={(quantityPerMonth) => onChange(replaceAt(items, i, { ...use, quantityPerMonth }))}
          />
          <button
            type="button"
            className="btn ghost row-remove"
            aria-label={t('removeFuel', { n: i + 1 })}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            {t('remove')}
          </button>
        </div>
      ))}
      {items.length < LIMITS.maxFuels && (
        <button
          type="button"
          className="btn ghost add"
          onClick={() => onChange([...items, { fuel: 'diesel', quantityPerMonth: 0 }])}
        >
          {t('addFuel')}
        </button>
      )}
    </fieldset>
  );
}

function MotorRows({ items, errors, onChange }: RowsProps<Motor>) {
  const { t, error } = useFormText(errors);
  return (
    <fieldset className="rows">
      <legend>{t('motors')}</legend>
      {items.map((motor, i) => {
        const set = (patch: Partial<Motor>) => onChange(replaceAt(items, i, { ...motor, ...patch }));
        return (
          <div className="row motor-row" key={i}>
            <TextField
              label={t('motorName', { n: i + 1 })}
              value={motor.label}
              error={error(`motors.${i}.label`)}
              onChange={(label) => set({ label })}
            />
            <NumberField
              label={t('ratedKw')}
              value={motor.ratedKw}
              error={error(`motors.${i}.ratedKw`)}
              onChange={(ratedKw) => set({ ratedKw })}
            />
            <SelectField
              label={t('ieClass')}
              value={motor.ieClass}
              options={IE_OPTIONS}
              onChange={(ieClass) => set({ ieClass })}
            />
            <NumberField
              label={t('hours')}
              value={motor.hoursPerYear}
              error={error(`motors.${i}.hoursPerYear`)}
              onChange={(hoursPerYear) => set({ hoursPerYear })}
            />
            <NumberField
              label={t('load')}
              step="0.05"
              value={motor.loadFactor}
              error={error(`motors.${i}.loadFactor`)}
              onChange={(loadFactor) => set({ loadFactor })}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={motor.variableLoad}
                onChange={(e) => set({ variableLoad: e.target.checked })}
              />
              {t('variable')}
            </label>
            <button
              type="button"
              className="btn ghost row-remove"
              aria-label={t('removeMotor', { n: i + 1 })}
              onClick={() => onChange(items.filter((_, j) => j !== i))}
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
          onClick={() => onChange([...items, { ...NEW_MOTOR, label: `Motor ${items.length + 1}` }])}
        >
          {t('addMotor')}
        </button>
      )}
    </fieldset>
  );
}

interface Props {
  draft: FacilityInput;
  errors: FieldErrors;
  update: <K extends keyof FacilityInput>(key: K, value: FacilityInput[K]) => void;
}

export function FacilityForm({ draft, errors, update }: Props) {
  const { t, sectorOptions, destinationOptions, error } = useFormText(errors);
  return (
    <>
      <Card title={t('secProduct')}>
        <div className="form-grid">
          <TextField label={t('company')} value={draft.companyName} onChange={(v) => update('companyName', v)} />
          <TextField
            label={t('product')}
            value={draft.productName}
            error={error('productName')}
            onChange={(v) => update('productName', v)}
          />
          <SelectField
            label={t('sector')}
            value={draft.sector}
            options={sectorOptions}
            onChange={(v) => update('sector', v)}
          />
          <NumberField
            label={t('output')}
            value={draft.outputTonnesPerMonth}
            error={error('outputTonnesPerMonth')}
            onChange={(v) => update('outputTonnesPerMonth', v)}
          />
        </div>
      </Card>
      <Card title={t('secEnergy')}>
        <div className="form-grid">
          <NumberField
            label={t('electricity')}
            value={draft.electricityKwhPerMonth}
            error={error('electricityKwhPerMonth')}
            onChange={(v) => update('electricityKwhPerMonth', v)}
          />
          <NumberField
            label={t('tariff')}
            value={draft.tariffInrPerKwh}
            error={error('tariffInrPerKwh')}
            onChange={(v) => update('tariffInrPerKwh', v)}
          />
          <SelectField
            label={t('market')}
            value={draft.destination}
            options={destinationOptions}
            onChange={(v) => update('destination', v)}
          />
          <NumberField
            label={t('exportTonnes')}
            value={draft.exportTonnesPerYear}
            error={error('exportTonnesPerYear')}
            onChange={(v) => update('exportTonnesPerYear', v)}
          />
        </div>
        <FuelRows items={draft.fuels} errors={errors} onChange={(fuels) => update('fuels', fuels)} />
        <MotorRows items={draft.motors} errors={errors} onChange={(motors) => update('motors', motors)} />
      </Card>
    </>
  );
}
