import { motion, useMotionValue, useSpring } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function TiltCard({
  className,
  children,
  intensity = 8,
}: {
  className?: string;
  children: ReactNode;
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const springRx = useSpring(rx, { stiffness: 300, damping: 25 });
  const springRy = useSpring(ry, { stiffness: 300, damping: 25 });
  const scale = useSpring(1, { stiffness: 300, damping: 25 });

  return (
    <motion.div
      ref={ref}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        ry.set(-x * intensity);
        rx.set(y * intensity);
        scale.set(1.02);
      }}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
        scale.set(1);
      }}
      style={{
        rotateX: springRx,
        rotateY: springRy,
        scale: scale,
        transformStyle: "preserve-3d",
        transition: "box-shadow 0.3s ease",
      }}
      className={cn(
        "relative transition-shadow duration-300 hover:shadow-2xl",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}
