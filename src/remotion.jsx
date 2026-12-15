import React from 'react';
import {registerRoot,Composition} from 'remotion';
import {Scene} from './Scene.jsx';
import {initial,dimensions} from './model.js';
function Root(){return <Composition id="RaiMotion" component={Scene} defaultProps={{project:initial}} durationInFrames={450} fps={30} width={1080} height={1920} calculateMetadata={({props})=>{const p=props.project,[width,height]=dimensions(p.format);return {width,height,fps:p.fps,durationInFrames:Math.round(p.duration*p.fps)}}}/>}
registerRoot(Root);
