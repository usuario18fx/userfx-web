"use client";
import { createContext, useContext } from "react";
import type { MotionValue } from "framer-motion";
export type JourneySceneState = { progress: MotionValue<number>; visible: boolean };
export const JourneySceneContext = createContext<JourneySceneState | null>(null);
export function useJourneyScene() { return useContext(JourneySceneContext); }
