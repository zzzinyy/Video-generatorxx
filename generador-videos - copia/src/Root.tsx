import React from "react";
import { Composition } from "remotion";
import "./index.css";
import { MinimalisticGraphics } from "./compositions/MinimalisticGraphics";
import { GraphComposition } from "./compositions/GraphComposition";
import { BreakdownComposition } from "./compositions/BreakdownComposition";
import { MapRouteComposition } from "./compositions/MapRouteComposition";
import { StickFigureComposition } from "./compositions/StickFigureComposition";
import { Explainer3DComposition } from "./compositions/Explainer3DComposition";
import { RobloxStoryComposition } from "./compositions/RobloxStoryComposition";
import { Educational3DComposition } from "./compositions/Educational3DComposition";
import { FlatExplainerComposition } from "./compositions/FlatExplainerComposition";
import { ChatStoryComposition } from "./compositions/ChatStoryComposition";
import { WhatHappensIfComposition } from "./compositions/WhatHappensIf";
import { CartoonSeriesComposition } from "./compositions/CartoonSeries";
import { withViralCoverIntro } from "./components/ViralCoverIntro";
import {
  DEFAULT_BREAKDOWN,
  DEFAULT_CARTOON_SERIES,
  DEFAULT_CHAT_STORY,
  DEFAULT_EDUCATIONAL_3D,
  DEFAULT_EXPLAINER_3D,
  DEFAULT_FLAT_EXPLAINER,
  DEFAULT_GRAPH,
  DEFAULT_MAP_ROUTE,
  DEFAULT_MINIMALISTIC,
  DEFAULT_ROBLOX_STORY,
  DEFAULT_STICK_FIGURE,
  DEFAULT_WHAT_HAPPENS_IF,
} from "./presets/defaultProps";

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;

function calcDuration({ props }: { props: Record<string, unknown> }) {
  const sec = Math.max(3, Number(props.durationInSeconds) || 8);
  return {
    durationInFrames: Math.round(sec * FPS),
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
  };
}

const MinWithCover = withViralCoverIntro(MinimalisticGraphics);
const GraphWithCover = withViralCoverIntro(GraphComposition);
const BreakdownWithCover = withViralCoverIntro(BreakdownComposition);
const MapRouteWithCover = withViralCoverIntro(MapRouteComposition);
const StickWithCover = withViralCoverIntro(StickFigureComposition);
const Explainer3DWithCover = withViralCoverIntro(Explainer3DComposition);
const RobloxWithCover = withViralCoverIntro(RobloxStoryComposition);
const Edu3DWithCover = withViralCoverIntro(Educational3DComposition);
const FlatWithCover = withViralCoverIntro(FlatExplainerComposition);
const ChatWithCover = withViralCoverIntro(ChatStoryComposition);
const WhiWithCover = withViralCoverIntro(WhatHappensIfComposition);
const CartoonWithCover = withViralCoverIntro(CartoonSeriesComposition);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MinimalisticGraphics"
        component={MinWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_MINIMALISTIC}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="GraphComposition"
        component={GraphWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_GRAPH}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="BreakdownComposition"
        component={BreakdownWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_BREAKDOWN}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="MapRouteComposition"
        component={MapRouteWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_MAP_ROUTE}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="StickFigureComposition"
        component={StickWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_STICK_FIGURE}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="Explainer3DComposition"
        component={Explainer3DWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_EXPLAINER_3D}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="RobloxStoryComposition"
        component={RobloxWithCover}
        durationInFrames={360}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_ROBLOX_STORY}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="Educational3DComposition"
        component={Edu3DWithCover}
        durationInFrames={240}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_EDUCATIONAL_3D}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="FlatExplainerComposition"
        component={FlatWithCover}
        durationInFrames={540}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_FLAT_EXPLAINER}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="ChatStoryComposition"
        component={ChatWithCover}
        durationInFrames={540}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_CHAT_STORY}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="WhatHappensIf"
        component={WhiWithCover}
        durationInFrames={540}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_WHAT_HAPPENS_IF}
        calculateMetadata={calcDuration}
      />
      <Composition
        id="CartoonSeries"
        component={CartoonWithCover}
        durationInFrames={600}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={DEFAULT_CARTOON_SERIES}
        calculateMetadata={calcDuration}
      />
    </>
  );
};
