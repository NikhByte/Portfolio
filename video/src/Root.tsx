import React from 'react';
import {Composition} from 'remotion';
import {Showcase, totalFrames, FPS} from './Showcase';

export const Root: React.FC = () => (
  <>
    <Composition id="ReadmeDemo" component={Showcase} durationInFrames={totalFrames()} fps={FPS} width={1920} height={1080} defaultProps={{portrait: false}} />
    <Composition id="SocialDemo" component={Showcase} durationInFrames={totalFrames()} fps={FPS} width={1080} height={1920} defaultProps={{portrait: true}} />
  </>
);
