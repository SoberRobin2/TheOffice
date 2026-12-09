import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CozyModalDialog } from './CozyModalDialog';

describe('CozyModalDialog', () => {
  beforeEach(() => {
    // Polyfill minimo de showModal / close para jsdom si no estan implementados nativamente
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModalPolyfill() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function closePolyfill() {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      };
    }
  });

  afterEach(() => {
    cleanup();
  });

  it('invoca onClose exactamente una vez al pulsar el boton cerrar y cero veces al cerrar por prop', () => {
    const onClose = vi.fn();

    const { rerender } = render(
      <CozyModalDialog open title="Modal de prueba" onClose={onClose}>
        <p>Contenido</p>
      </CozyModalDialog>,
    );

    const closeBtn = screen.getByRole('button', { name: /Cerrar dialogo/i });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Reabrimos y ahora cerramos cambiando la prop open=false desde el padre
    onClose.mockClear();
    rerender(
      <CozyModalDialog open title="Modal de prueba" onClose={onClose}>
        <p>Contenido</p>
      </CozyModalDialog>,
    );
    rerender(
      <CozyModalDialog open={false} title="Modal de prueba" onClose={onClose}>
        <p>Contenido</p>
      </CozyModalDialog>,
    );

    expect(onClose).toHaveBeenCalledTimes(0);
  });
});
