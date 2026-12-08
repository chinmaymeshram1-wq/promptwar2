import { ASSUMPTIONS, CBAM_FREE_ALLOCATION, FUEL_FACTORS, FUELS, GRID_FACTOR } from '../../shared/factors';
import { MOTOR_SOURCE } from '../../shared/motors';
import { Card } from '../components/Field';
import { TableWrap } from '../components/Primitives';
import { formatInr, formatNumber } from '../format';
import { useI18n } from '../i18n';
import { fuelLabel, fuelUnit } from '../labels';

export function MethodView() {
  const { t, language } = useI18n();
  return (
    <div className="stack fade-in">
      <header className="page-head">
        <h1>{t('methodTitle')}</h1>
        <p>{t('methodIntro')}</p>
      </header>
      <Card title={t('factorsTitle')}>
        <TableWrap label={t('factorsTable')}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t('colSource')}</th>
                <th scope="col">{t('colFactor')}</th>
                <th scope="col">{t('colRef')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{t('gridRow')}</th>
                <td>{GRID_FACTOR.kgCo2PerKwh} kg CO2/kWh</td>
                <td>{GRID_FACTOR.source}</td>
              </tr>
              {FUELS.map((fuel) => (
                <tr key={fuel}>
                  <th scope="row">{fuelLabel(fuel, language)}</th>
                  <td>
                    {formatNumber(FUEL_FACTORS[fuel].kgCo2PerUnit)} kg CO2/{fuelUnit(fuel, language)}
                  </td>
                  <td>{FUEL_FACTORS[fuel].source}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">{t('motorRow')}</th>
                <td>{t('byClass')}</td>
                <td>{MOTOR_SOURCE}</td>
              </tr>
            </tbody>
          </table>
        </TableWrap>
      </Card>
      <Card title={t('cbamHowTitle')}>
        <p>{t('cbamHow')}</p>
        <p className="muted">{t('cbamSimplification')}</p>
        <TableWrap label={t('phaseTable')}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t('yearRow')}</th>
                {Object.keys(CBAM_FREE_ALLOCATION).map((year) => (
                  <th scope="col" key={year}>
                    {year}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{t('shareRow')}</th>
                {Object.entries(CBAM_FREE_ALLOCATION).map(([year, free]) => (
                  <td key={year}>{formatNumber((1 - free) * 100)}%</td>
                ))}
              </tr>
            </tbody>
          </table>
        </TableWrap>
      </Card>
      <Card title={t('assumptionsTitle')}>
        <ul className="plain">
          <li>
            {t('tariff')}: {formatInr(ASSUMPTIONS.electricityTariffInrPerKwh)}
          </li>
          <li>
            {t('euPrice')}: €{ASSUMPTIONS.euEtsPriceEur} · {t('fx')}: ₹{ASSUMPTIONS.eurInr}
          </li>
          <li>
            IE3: {formatInr(ASSUMPTIONS.ie3MotorCostInrPerKw)}/kW · VFD: {formatInr(ASSUMPTIONS.vfdCostInrPerKw)}/kW (
            {ASSUMPTIONS.vfdSavingShare * 100}%)
          </li>
          <li>
            Solar: {formatInr(ASSUMPTIONS.solarCostInrPerKwp)}/kWp · {ASSUMPTIONS.solarKwhPerKwpYear} kWh/kWp/yr ·{' '}
            {ASSUMPTIONS.solarTargetShare * 100}%
          </li>
          <li>
            Coal → gas: +{ASSUMPTIONS.gasEfficiencyGain * 100}% ·{' '}
            {formatInr(ASSUMPTIONS.coalToGasConversionCostInrPerGj)}/GJ
          </li>
        </ul>
        <p className="muted">{t('aiPolicy')}</p>
      </Card>
    </div>
  );
}
