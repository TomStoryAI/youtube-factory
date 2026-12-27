import type { WalterAct, WalterSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { PALETTE } from '../../theme';
import {
  BrainCopyAct,
  CableLinkAct,
  CerebellumDeskAct,
  DelayArcAct,
  VolumeKnobAct,
} from './BrainActs';
import {
  BubbleBurstAct,
  DryOilsAct,
  GeosminSourceAct,
  NoseSpoonAct,
  PetrichorCardAct,
  RainDropAct,
  RainHookAct,
  ScentMixAct,
  StreptoSporesAct,
} from './RainActs';
import {
  BrainBelievesAct,
  CanalsAct,
  EyeJerkAct,
  FixPointAct,
  FluidLagAct,
  HairSignalAct,
  SettleDialAct,
  SpinHookAct,
  StillSpinningAct,
} from './SpinActs';
import { StudyScanAct } from './StudyActs';
import { type BackdropVariant, Headline, Note, PaperBackdrop, ramp, SourceTag } from './stage';
import { GentleStrokeAct, TickleAct, TickleCompareAct } from './TicklingActs';
import type { ActProps } from './types';

/** Every validated walter act has exactly one animated component. */
export const ACT_COMPONENTS: Record<WalterAct, React.FC<ActProps>> = {
  tickle: TickleAct,
  tickleCompare: TickleCompareAct,
  gentleStroke: GentleStrokeAct,
  brainCopy: BrainCopyAct,
  cerebellumDesk: CerebellumDeskAct,
  volumeKnob: VolumeKnobAct,
  studyScans: StudyScanAct,
  cableLink: CableLinkAct,
  delayArc: DelayArcAct,
  rainHook: RainHookAct,
  geosminSource: GeosminSourceAct,
  streptoSpores: StreptoSporesAct,
  noseSpoon: NoseSpoonAct,
  rainDrop: RainDropAct,
  bubbleBurst: BubbleBurstAct,
  dryOils: DryOilsAct,
  petrichorCard: PetrichorCardAct,
  scentMix: ScentMixAct,
  spinHook: SpinHookAct,
  canals: CanalsAct,
  fluidLag: FluidLagAct,
  hairSignal: HairSignalAct,
  stillSpinning: StillSpinningAct,
  brainBelieves: BrainBelievesAct,
  eyeJerk: EyeJerkAct,
  settleDial: SettleDialAct,
  fixPoint: FixPointAct,
};

const BACKDROPS: Record<WalterAct, BackdropVariant> = {
  tickle: 'room',
  tickleCompare: 'room',
  gentleStroke: 'room',
  brainCopy: 'brain',
  cerebellumDesk: 'brain',
  cableLink: 'brain',
  volumeKnob: 'lab',
  delayArc: 'lab',
  studyScans: 'board',
  rainHook: 'board',
  geosminSource: 'brain',
  streptoSpores: 'brain',
  noseSpoon: 'board',
  rainDrop: 'lab',
  bubbleBurst: 'lab',
  dryOils: 'board',
  petrichorCard: 'board',
  scentMix: 'brain',
  spinHook: 'room',
  canals: 'brain',
  fluidLag: 'brain',
  hairSignal: 'brain',
  stillSpinning: 'lab',
  brainBelieves: 'brain',
  eyeJerk: 'lab',
  settleDial: 'lab',
  fixPoint: 'room',
};

/**
 * One illustrated Mid-Century Motion shot: paper backdrop with a slow push-in,
 * the act with Walter, source tag, poster headline and optional note.
 */
export const WalterScene: React.FC<{ props: WalterSceneProps; durationInFrames: number }> = ({
  props,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const Act = ACT_COMPONENTS[props.act];
  const push = 1 + ramp(frame, 0, durationInFrames) * 0.035;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: PALETTE.cream }}>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: '50% 58%' }}>
        <PaperBackdrop variant={BACKDROPS[props.act]} />
        <Act props={props} durationInFrames={durationInFrames} />
      </AbsoluteFill>
      {props.source ? <SourceTag text={props.source} /> : null}
      <Headline lines={props.lines} highlightIndex={props.highlightIndex} />
      {props.note ? <Note text={props.note} /> : null}
    </AbsoluteFill>
  );
};
