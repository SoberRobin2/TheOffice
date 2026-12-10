import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SceneSettingsModal } from './SceneSettingsModal';

describe('SceneSettingsModal', () => {
  beforeEach(() => {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModalPolyfill() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function closePolyfill() {
        this.removeAttribute('open');
      };
    }
  });

  afterEach(() => {
    cleanup();
  });

  it('permite alternar entre Jardin Boutique y Leonida Keys sin eliminar ninguno', () => {
    const onSelectBiome = vi.fn();
    const onSelectColorPreference = vi.fn();

    render(
      <SceneSettingsModal
        open
        activeBiome="garden"
        colorPreference="system"
        resolvedScheme="light"
        onSelectBiome={onSelectBiome}
        onSelectColorPreference={onSelectColorPreference}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(/Jardin Boutique/i)).toBeTruthy();
    const leonidaBtn = screen.getByRole('button', { name: /Leonida Keys/i });
    fireEvent.click(leonidaBtn);
    expect(onSelectBiome).toHaveBeenCalledWith('leonida_keys');

    const nightBtn = screen.getByRole('button', { name: /^Noche$/i });
    fireEvent.click(nightBtn);
    expect(onSelectColorPreference).toHaveBeenCalledWith('dark');
  });
});
