import { Component, type ErrorInfo, type ReactNode } from 'react';

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  override state: WebGLErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): WebGLErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'No se pudo inicializar la escena 3D WebGL.',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[WebGLErrorBoundary] Fallo de renderizado 3D:', error, info);
  }

  private readonly handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    return (
      <section
        className="cozy-panel mx-auto my-8 max-w-md p-6 text-center"
        role="alert"
        aria-live="polite"
      >
        <h2 className="text-lg font-semibold">La vista 3D necesita reiniciarse</h2>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          {this.state.errorMessage}
        </p>
        <button
          type="button"
          onClick={this.handleReset}
          className="mt-4 cursor-pointer rounded-xl bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-[var(--color-accent-ink)]"
        >
          Reintentar escena 3D
        </button>
      </section>
    );
  }
}
