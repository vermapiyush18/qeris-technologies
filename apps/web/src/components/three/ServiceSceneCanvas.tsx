"use client";

import { useEffect, useRef, useState } from "react";
import { mountScene, type SceneController } from "./scene-kit";
import { buildServiceScene, type ServiceSceneKey } from "./service-scenes";

interface ServiceSceneCanvasProps {
  sceneKey: ServiceSceneKey;
  active: boolean;
  playing: boolean;
  onReady?: () => void;
  onFail?: (message: string) => void;
  className?: string;
}

export default function ServiceSceneCanvas({
  sceneKey,
  active,
  playing,
  onReady,
  onFail,
  className = "animation-canvas",
}: ServiceSceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const callbacks = useRef({ onReady, onFail });

  useEffect(() => {
    callbacks.current = { onReady, onFail };
  }, [onReady, onFail]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setReady(false);
    let controller: SceneController | null = null;
    try {
      controller = mountScene({
        canvas,
        active: true,
        playing: true,
        cameraFov: 36,
        exposure: 1.1,
        onReady: () => {
          setReady(true);
          callbacks.current.onReady?.();
        },
        setup: (context) => {
          const handle = buildServiceScene(sceneKey, {
            scene: context.scene,
            camera: context.camera,
            renderer: context.renderer,
            quality: context.quality,
            width: context.width,
            height: context.height,
          });
          return {
            update: handle.update,
            resize: handle.resize ? (width, height) => handle.resize?.(width, height) : undefined,
            dispose: handle.dispose,
          };
        },
      });
      controllerRef.current = controller;
      controller.setActive(active);
      controller.setPlaying(playing);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The interactive scene could not start.";
      callbacks.current.onFail?.(message);
    }

    return () => {
      controller?.dispose();
      controllerRef.current = null;
    };
    // Scene key changes remount the renderer; playback is synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  useEffect(() => {
    controllerRef.current?.setActive(active);
    controllerRef.current?.setPlaying(playing);
  }, [active, playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleLost = (event: Event) => {
      event.preventDefault();
      callbacks.current.onFail?.("The interactive scene lost its graphics context.");
    };
    canvas.addEventListener("webglcontextlost", handleLost as EventListener);
    return () => canvas.removeEventListener("webglcontextlost", handleLost as EventListener);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`${className}${ready ? " is-ready" : ""}`}
      aria-hidden="true"
    />
  );
}
