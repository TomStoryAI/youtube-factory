import { Composition, registerRoot, Still } from 'remotion';
import { Avatar, Banner } from './ChannelArt';
import { LeaveTheRoom } from './LeaveTheRoom';
import { ThreeAm } from './ThreeAm';

const format = { width: 1080, height: 1920, fps: 60 };
const seconds = (value: number) => Math.round(value * format.fps);

/** One composition per drawn film; the id is `film` plus the number in content/thoughts.json. */
registerRoot(() => (
  <>
    <Composition id="film004" component={LeaveTheRoom} durationInFrames={seconds(32)} {...format} />
    <Composition id="film005" component={ThreeAm} durationInFrames={seconds(30)} {...format} />
    <Still id="avatar" component={Avatar} width={800} height={800} />
    <Still id="banner" component={Banner} width={2560} height={1440} />
  </>
));
