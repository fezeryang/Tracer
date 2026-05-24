import React from 'react';
import { Composition, Folder } from 'remotion';
import { AcademyLessonComposition } from './AcademyLessonComposition';
import type { AcademyLessonCompositionProps } from '../../services/academyRemotionRegistry';

const defaultProps = {
  compositionId: 'academy-options-premium-basics',
  title: 'Options Premium Basics',
  concepts: ['premium', 'intrinsic', 'extrinsic'],
  activeConcept: 'premium',
  dataMode: 'simulation',
  tool: 'pricing',
  stock: 100,
  strike: 105,
  dte: 30,
  volatility: 0.35,
  optionType: 'call',
  latestEventSummary: 'Viewed Remotion scene',
  selectedChartPointLabel: '',
  interactionCount: 1,
  acceptanceCriteria: [
    'Watch the lesson animation and name the core variable.',
    'Complete one interaction in the lesson tool and inspect the state change.',
    'Ask the Teaching Agent to observe the current work and suggest the next move.',
    'Submit the exercise answer and review structured feedback.',
  ],
} satisfies AcademyLessonCompositionProps;

export const RemotionRoot: React.FC = () => (
  <Folder name="Academy">
    <Composition
      id="AcademyLesson"
      component={AcademyLessonComposition}
      durationInFrames={150}
      fps={30}
      width={960}
      height={540}
      defaultProps={defaultProps}
    />
  </Folder>
);
