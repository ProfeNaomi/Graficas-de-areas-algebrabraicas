import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTexProps {
  tex: string;
  block?: boolean;
  className?: string;
}

export const MathTex: React.FC<MathTexProps> = ({ tex, block = false, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex || '0', {
        displayMode: block,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex, block]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
