import type { SceneSpec, WalterSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import type React from 'react';
import { Freeze } from 'remotion';
import { WalterScene } from './scenes/walter/WalterScene';

export interface SceneRendererProps {
  scene: SceneSpec;
  durationInFrames: number;
}

/**
 * Maps a typed scene spec to its Remotion component. A scene inside the
 * loop-back carries `frozenFrame: 0`; Freeze renders it on local frame 0 so
 * the final frame matches the opening frame pixel for pixel.
 */
export const SceneRenderer: React.FC<SceneRendererProps> = ({ scene, durationInFrames }) => {
  let content: React.ReactNode;
  switch (scene.kind) {
    case 'walter':
      content = (
        <WalterScene
          props={scene.props as WalterSceneProps}
          durationInFrames={durationInFrames}
        />
      );
      break;
    default:
      throw new Error(`Wissens-Walter cannot render scene kind ${(scene as { kind: string }).kind}`);
  }

  if (scene.frozenFrame !== undefined) {
    return <Freeze frame={scene.frozenFrame}>{content}</Freeze>;
  }
  return <>{content}</>;
};
