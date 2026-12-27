import { styled } from 'goober';

import { colors, dimensions } from '../style.js';

export const CategoryWrapper = styled('category-wrapper')`
  display: flow-root;
  scroll-snap-align: start;
`;

export const CategoryHeader = styled('category-header')`
  position: sticky;
  z-index: 1;
  display: block;
  padding: 0 ${dimensions.fontPadding};
  background-color: ${colors.backgroundSecondary(80)};
  block-size: ${dimensions.fontSizeLarge};
  font-size: ${dimensions.fontSizeSmall};
  font-weight: 600;
  inset-block-start: ${dimensions.headerHeight};
  line-height: ${dimensions.fontSizeLarge};
  will-change: contents;
`;
