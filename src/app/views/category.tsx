import { ComponentChild, FunctionComponent } from 'preact';

import { CategoryHeader, CategoryWrapper } from '../components/category.js';

export const Category: FunctionComponent<{
  header: ComponentChild;
}> = ({ children, header }) => (
  <CategoryWrapper>
    <CategoryHeader>{header}</CategoryHeader>
    {children}
  </CategoryWrapper>
);
