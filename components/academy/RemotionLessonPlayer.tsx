import React, { useEffect, useMemo } from 'react';
import { Player } from '@remotion/player';
import { Language } from '../../i18n';
import type { AcademyInteractionEventInput, AcademyLesson, AcademyRuntimeSnapshot } from '../../services/academyTypes';
import { getAcademyRemotionProps } from '../../services/academyRemotionRegistry';
import { AcademyLessonComposition } from '../../remotion/academy/AcademyLessonComposition';

interface RemotionLessonPlayerProps {
  language: Language;
  lesson: AcademyLesson;
  snapshot: AcademyRuntimeSnapshot;
  onInteractionEvent?: (event: AcademyInteractionEventInput) => void;
}

const RemotionLessonPlayer: React.FC<RemotionLessonPlayerProps> = ({ language, lesson, snapshot, onInteractionEvent }) => {
  const inputProps = useMemo(
    () => getAcademyRemotionProps(language, lesson, snapshot),
    [language, lesson, snapshot],
  );

  useEffect(() => {
    onInteractionEvent?.({
      type: 'remotion_scene_viewed',
      source: 'remotion',
      summary: `Viewed Remotion scene for ${lesson.id}`,
      metadata: {
        sceneId: lesson.manifest.remotionScene.id,
        compositionId: lesson.manifest.remotionCompositionId,
        focusConcept: lesson.manifest.remotionScene.focusConcept,
        durationFrames: lesson.manifest.remotionScene.durationFrames,
      },
    });
  }, [lesson.id]);

  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-slate-950/70">
      <Player
        component={AcademyLessonComposition}
        inputProps={inputProps}
        durationInFrames={150}
        fps={30}
        compositionWidth={960}
        compositionHeight={540}
        controls
        style={{ width: '100%', aspectRatio: '16 / 9' }}
      />
    </div>
  );
};

export default RemotionLessonPlayer;
