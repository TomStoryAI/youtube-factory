import type {
  BarsSceneProps,
  FileTreeSceneProps,
  HookSceneProps,
  LoopSceneProps,
  SceneSpec,
  StatementSceneProps,
  StorySceneProps,
  TerminalSceneProps,
} from '@youtube-factory/pipeline/episodes/scenes';
import type React from 'react';
import { Freeze } from 'remotion';
import { BarsScene } from './scenes/BarsScene';
import { FileTreeScene } from './scenes/FileTreeScene';
import { HookScene } from './scenes/HookScene';
import { LoopScene } from './scenes/LoopScene';
import { StatementScene } from './scenes/StatementScene';
import { StoryScene } from './scenes/story/StoryScene';
import { TerminalScene } from './scenes/TerminalScene';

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
    case 'hook':
      content = (
        <HookScene props={scene.props as HookSceneProps} durationInFrames={durationInFrames} />
      );
      break;
    case 'statement':
      content = (
        <StatementScene
          props={scene.props as StatementSceneProps}
          durationInFrames={durationInFrames}
        />
      );
      break;
    case 'terminal':
      content = (
        <TerminalScene
          props={scene.props as TerminalSceneProps}
          durationInFrames={durationInFrames}
        />
      );
      break;
    case 'bars':
      content = (
        <BarsScene props={scene.props as BarsSceneProps} durationInFrames={durationInFrames} />
      );
      break;
    case 'file-tree':
      content = (
        <FileTreeScene
          props={scene.props as FileTreeSceneProps}
          durationInFrames={durationInFrames}
        />
      );
      break;
    case 'story':
      content = (
        <StoryScene props={scene.props as StorySceneProps} durationInFrames={durationInFrames} />
      );
      break;
    case 'loop':
      content = (
        <LoopScene props={scene.props as LoopSceneProps} durationInFrames={durationInFrames} />
      );
      break;
    default:
      throw new Error(`unsupported scene kind: ${(scene as { kind: string }).kind}`);
  }

  if (scene.frozenFrame !== undefined) {
    return <Freeze frame={scene.frozenFrame}>{content}</Freeze>;
  }
  return <>{content}</>;
};
