import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

import { getObjectName } from '../state/title.js';

/** The object whose page something is on, if it is one of an object. */
export const PageObjectContext = createContext<object | undefined>(undefined);

/** What an object is called where the name is shown. */
export const useObjectName = (object: object): string =>
  getObjectName(object, useContext(PageObjectContext));
