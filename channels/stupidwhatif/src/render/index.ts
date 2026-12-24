import { loadFont as loadDisplay } from '@remotion/google-fonts/BowlbyOne';
import { loadFont as loadTypewriter } from '@remotion/google-fonts/SpecialElite';
import { registerRoot } from 'remotion';
import { RemotionRoot } from './Root';

loadDisplay('normal', { weights: ['400'], subsets: ['latin'] });
loadTypewriter('normal', { weights: ['400'], subsets: ['latin'] });
registerRoot(RemotionRoot);
