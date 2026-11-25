'use client';

import dynamic from 'next/dynamic';

// The WebGL shader is only needed while maintenance mode is on. The public layout imports
// this wrapper, so a direct import would ship the shader code to every page.
const AnimatedShaderBackground = dynamic(() => import('@/components/AnimatedShaderBackground'), {
  ssr: false,
});

export default function MaintenanceShaderBackground() {
  return <AnimatedShaderBackground />;
}
