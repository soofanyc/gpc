import React, { useLayoutEffect, useRef } from 'react';
import '../dist/index.js';

/** Render one registered control in React 16.8+. Config is assigned as a DOM property after each change. */
export function PanelField({ control, config }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    ref.current.config = config;
  }, [control, config]);
  return React.createElement(control, { ref });
}
