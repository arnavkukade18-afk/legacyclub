export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(renderer);
  } catch {
    return false;
  }
}

export interface FrameScheduler {
  start: (tick: (now: number) => void) => void;
  stop: () => void;
}

export function createFrameScheduler(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  isSoftwareGl: boolean
): FrameScheduler {
  let active = false;
  let rafId = 0;
  let timeoutId: number | null = null;
  let fence: WebGLSync | null = null;

  const isWebGL2 =
    typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

  const clearTimers = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (fence && isWebGL2) {
      try {
        (gl as WebGL2RenderingContext).deleteSync(fence);
      } catch {
        // Ignore deleted context errors
      }
      fence = null;
    }
  };

  return {
    start(tick: (now: number) => void) {
      if (active) return;
      active = true;

      const loop = (now: number) => {
        if (!active) return;
        tick(now);

        if (isSoftwareGl) {
          if (isWebGL2) {
            const gl2 = gl as WebGL2RenderingContext;
            if (fence) {
              try {
                gl2.deleteSync(fence);
              } catch {
                // ignore
              }
            }
            fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
            gl2.flush();
          }
          timeoutId = window.setTimeout(() => {
            if (!active) return;
            rafId = requestAnimationFrame(loop);
          }, 80);
        } else {
          rafId = requestAnimationFrame(loop);
        }
      };

      rafId = requestAnimationFrame(loop);
    },
    stop() {
      active = false;
      clearTimers();
    },
  };
}
