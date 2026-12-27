import { ComponentChild, FunctionComponent } from 'preact';

import {
  Entry as EntryComponent,
  List as ListComponent,
} from '../components/list.js';

export const Entry: FunctionComponent<{
  id?: string;
  label?: ComponentChild;
}> = ({ children, id, label }) => (
  <EntryComponent>
    {label ? <label htmlFor={id}>{label}</label> : null}
    {children}
  </EntryComponent>
);

export const List: FunctionComponent = ({ children }) => (
  <ListComponent>{children}</ListComponent>
);
