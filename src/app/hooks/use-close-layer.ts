import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

/** Closes the `Layer` something is in, does nothing for what's on a page. */
export const CloseLayerContext = createContext<() => void>(() => undefined);

export const useCloseLayer = (): (() => void) => useContext(CloseLayerContext);
