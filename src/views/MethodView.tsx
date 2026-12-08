import { ASSUMPTIONS, CBAM_FREE_ALLOCATION, FUEL_FACTORS, FUELS, GRID_FACTOR } from '../../shared/factors';
import { MOTOR_SOURCE } from '../../shared/motors';
import { Card } from '../components/Field';
import { formatInr, formatNumber } from '../format';

export function MethodView() {
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Method and sources</h1>
        <p>This page is rendered from the same module the calculators use, so what you read is what the code does.</p>
      </header>
      <Card title="Emission factors">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Factor</th>
                <th scope="col">Reference</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Grid electricity (India)</th>
                <td>{GRID_FACTOR.kgCo2PerKwh} kg CO2/kWh</td>
                <td>{GRID_FACTOR.source}</td>
              </tr>
              {FUELS.map((fuel) => (
                <tr key={fuel}>
                  <th scope="row">{FUEL_FACTORS[fuel].label}</th>
                  <td>
                    {formatNumber(FUEL_FACTORS[fuel].kgCo2PerUnit)} kg CO2/{FUEL_FACTORS[fuel].unit}
                  </td>
                  <td>{FUEL_FACTORS[fuel].source}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Motor efficiency</th>
                <td>By IE class and size</td>
                <td>{MOTOR_SOURCE}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="How the carbon border charge is estimated">
        <p>
          Charge = tonnes exported × chargeable t CO2 per tonne × phase-in share × (EU carbon price − carbon price paid
          in India) × exchange rate. For iron & steel, aluminium and hydrogen only direct emissions are chargeable; for
          cement and fertilisers electricity emissions count too.
        </p>
        <p className="muted">
          Simplification: the official method deducts free allocation using EU product benchmarks, so real certificates
          can be lower. Treat results as decision support, not a CBAM declaration.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Year</th>
                {Object.keys(CBAM_FREE_ALLOCATION).map((year) => (
                  <th scope="col" key={year}>
                    {year}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Share charged</th>
                {Object.entries(CBAM_FREE_ALLOCATION).map(([year, free]) => (
                  <td key={year}>{formatNumber((1 - free) * 100)}%</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Default assumptions (editable where shown)">
        <ul>
          <li>Electricity tariff: {formatInr(ASSUMPTIONS.electricityTariffInrPerKwh)}/kWh</li>
          <li>
            EU carbon price: €{ASSUMPTIONS.euEtsPriceEur}/t CO2 · exchange rate ₹{ASSUMPTIONS.eurInr}/€
          </li>
          <li>
            IE3 motor: {formatInr(ASSUMPTIONS.ie3MotorCostInrPerKw)}/kW · VFD: {formatInr(ASSUMPTIONS.vfdCostInrPerKw)}
            /kW saving {ASSUMPTIONS.vfdSavingShare * 100}%
          </li>
          <li>
            Rooftop solar: {formatInr(ASSUMPTIONS.solarCostInrPerKwp)}/kWp, {ASSUMPTIONS.solarKwhPerKwpYear}{' '}
            kWh/kWp/year, sized to {ASSUMPTIONS.solarTargetShare * 100}% of grid use
          </li>
          <li>
            Coal to gas: {ASSUMPTIONS.gasEfficiencyGain * 100}% efficiency gain, conversion{' '}
            {formatInr(ASSUMPTIONS.coalToGasConversionCostInrPerGj)} per GJ/year
          </li>
        </ul>
        <p className="muted">
          Results are estimates from published average factors, not third-party verified figures. AI never produces a
          number: it reads your text into fields you review, and explains figures the calculators produced.
        </p>
      </Card>
    </div>
  );
}
