import { DESTINATIONS, FUELS, SECTORS } from '../../shared/factors';
import { useI18n } from '../i18n';
import { destinationLabel, fuelLabel, fuelUnit, sectorLabel } from '../labels';
import { ENTER_NUMBER, type FieldErrors } from './useFacility';

/** Localised select options and field-error text shared by the facility form sections. */
export function useFormText(errors: FieldErrors) {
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
    /** English keeps the precise validation message; Hindi gets a translated generic one. */
    error: (key: string): string | undefined => {
      const message = errors[key];
      if (!message) return undefined;
      if (message === ENTER_NUMBER) return t('enterNumber');
      return language === 'en' ? message : t('checkValue');
    },
  };
}
