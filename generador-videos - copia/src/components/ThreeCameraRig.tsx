import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";

interface ThreeCameraRigProps {
  position: [number, number, number];
  target: [number, number, number];
}

export const ThreeCameraRig: React.FC<ThreeCameraRigProps> = ({ position, target }) => {
  const camera = useThree((state) => state.camera);

  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateMatrixWorld();
  }, [camera, position[0], position[1], position[2], target[0], target[1], target[2]]);

  return null;
};
