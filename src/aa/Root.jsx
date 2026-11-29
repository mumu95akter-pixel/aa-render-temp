import React from 'react';
import { Composition } from 'remotion';
import { AdultActresses } from './AA.jsx';
import props from '../../renders/adult-actresses.json';

// Separate entry point so this video renders without the other videos' compositions.
export const AARoot = () => (
  <Composition id="AdultActresses" component={AdultActresses} durationInFrames={30} fps={30} width={1920} height={1080}
    defaultProps={props} calculateMetadata={({ props: p }) => ({ durationInFrames: p.totalF })} />
);
