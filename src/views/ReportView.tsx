import { useState } from 'react';
import type { DemoProfile } from '../../shared/demoProfiles';
import { ASSUMPTIONS } from '../../shared/factors';
import type { ExtractResponse, FacilityInput } from '../../shared/schemas';
import { Stepper } from '../components/Stepper';
import type { useFacility } from '../hooks/useFacility';
import { useI18n } from '../i18n';
import { InputStep } from './steps/InputStep';
import { ReportStep } from './steps/ReportStep';
import { ReviewStep } from './steps/ReviewStep';

/** Starting point for manual entry: required numbers left empty so the user must fill them. */
export const BLANK_INPUT: FacilityInput = {
  companyName: '',
  productName: '',
  sector: 'iron_steel',
  outputTonnesPerMonth: Number.NaN,
  electricityKwhPerMonth: Number.NaN,
  fuels: [],
  motors: [],
  destination: 'EU',
  exportTonnesPerYear: 0,
  tariffInrPerKwh: ASSUMPTIONS.electricityTariffInrPerKwh,
};

export type Step = 1 | 2 | 3;

interface Props {
  facility: ReturnType<typeof useFacility>;
  step: Step;
  setStep: (step: Step) => void;
}

export function ReportView({ facility, step, setStep }: Props) {
  const { t } = useI18n();
  const [extraction, setExtraction] = useState<ExtractResponse | null>(null);
  const [demoName, setDemoName] = useState<string | null>(null);

  const start = (input: FacilityInput, source: { extraction?: ExtractResponse; demo?: string }) => {
    facility.setDraft(input);
    setExtraction(source.extraction ?? null);
    setDemoName(source.demo ?? null);
    setStep(2);
  };

  return (
    <div className="stack">
      <header className="page-head">
        <h1>{t('navReport')}</h1>
        <p>{t('reportIntro')}</p>
      </header>
      <Stepper current={step} onGo={setStep} />
      {step === 1 && (
        <InputStep
          onExtracted={(result) => {
            start({ ...BLANK_INPUT, ...result.fields }, { extraction: result });
          }}
          onDemo={(profile: DemoProfile) => {
            start(profile.input, { demo: profile.label });
          }}
          onManual={() => {
            start(BLANK_INPUT, {});
          }}
        />
      )}
      {step === 2 && (
        <ReviewStep
          facility={facility}
          extraction={extraction}
          demoName={demoName}
          onBack={() => {
            setStep(1);
          }}
          onGenerate={() => {
            setStep(3);
          }}
        />
      )}
      {step === 3 && facility.valid && facility.assessment && (
        <ReportStep
          input={facility.valid}
          assessment={facility.assessment}
          onEdit={() => {
            setStep(2);
          }}
          onRestart={() => {
            setStep(1);
          }}
        />
      )}
    </div>
  );
}
