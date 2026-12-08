import type { FacilityInput } from '../../shared/schemas';
import type { FieldErrors } from '../hooks/useFacility';
import { useFormText } from '../hooks/useFormText';
import { FuelRows, MotorRows } from './EquipmentRows';
import { Card, NumberField, SelectField, TextField } from './Field';

interface Props {
  draft: FacilityInput;
  errors: FieldErrors;
  update: <K extends keyof FacilityInput>(key: K, value: FacilityInput[K]) => void;
}

/** Step 2 form: product, energy, export market, fuels and motors. Every field is controlled and validated. */
export function FacilityForm({ draft, errors, update }: Props) {
  const { t, sectorOptions, destinationOptions, error } = useFormText(errors);
  return (
    <>
      <Card title={t('secProduct')}>
        <div className="form-grid">
          <TextField
            label={t('company')}
            value={draft.companyName}
            onChange={(v) => {
              update('companyName', v);
            }}
          />
          <TextField
            label={t('product')}
            value={draft.productName}
            error={error('productName')}
            onChange={(v) => {
              update('productName', v);
            }}
          />
          <SelectField
            label={t('sector')}
            value={draft.sector}
            options={sectorOptions}
            onChange={(v) => {
              update('sector', v);
            }}
          />
          <NumberField
            label={t('output')}
            value={draft.outputTonnesPerMonth}
            error={error('outputTonnesPerMonth')}
            onChange={(v) => {
              update('outputTonnesPerMonth', v);
            }}
          />
        </div>
      </Card>
      <Card title={t('secEnergy')}>
        <div className="form-grid">
          <NumberField
            label={t('electricity')}
            value={draft.electricityKwhPerMonth}
            error={error('electricityKwhPerMonth')}
            onChange={(v) => {
              update('electricityKwhPerMonth', v);
            }}
          />
          <NumberField
            label={t('tariff')}
            value={draft.tariffInrPerKwh}
            error={error('tariffInrPerKwh')}
            onChange={(v) => {
              update('tariffInrPerKwh', v);
            }}
          />
          <SelectField
            label={t('market')}
            value={draft.destination}
            options={destinationOptions}
            onChange={(v) => {
              update('destination', v);
            }}
          />
          <NumberField
            label={t('exportTonnes')}
            value={draft.exportTonnesPerYear}
            error={error('exportTonnesPerYear')}
            onChange={(v) => {
              update('exportTonnesPerYear', v);
            }}
          />
        </div>
        <FuelRows
          items={draft.fuels}
          errors={errors}
          onChange={(fuels) => {
            update('fuels', fuels);
          }}
        />
        <MotorRows
          items={draft.motors}
          errors={errors}
          onChange={(motors) => {
            update('motors', motors);
          }}
        />
      </Card>
    </>
  );
}
