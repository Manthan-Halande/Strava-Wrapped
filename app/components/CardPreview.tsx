"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
/** Scale fixed export coordinates without CSS zoom or browser-specific division. */
export default function CardPreview({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setScale(node.clientWidth / 1080);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={`card-preview-frame ${className}`}>
      <div
        className="card-preview-canvas"
        style={{
          transform: `scale(${scale})`,
          visibility: scale ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
