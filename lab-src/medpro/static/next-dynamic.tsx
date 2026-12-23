// The two next/dynamic calls in the app are client-only lazy imports; React.lazy does the same.
import { Suspense, lazy, type ComponentType, type ReactNode } from "react";

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>;

export default function dynamic<P extends object>(loader: Loader<P>, opts: { loading?: () => ReactNode; ssr?: boolean } = {}) {
  const Lazy = lazy(async () => {
    const m = await loader();
    return { default: typeof m === "function" ? m : (m as { default: ComponentType<P> }).default };
  });
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={opts.loading ? opts.loading() : null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}
