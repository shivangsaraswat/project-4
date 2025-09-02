import React from 'react';
import { NavLink } from 'react-router-dom';
import { SparklesText } from '../components/magicui/sparkles-text';

type Props = React.ComponentPropsWithoutRef<typeof NavLink> & {
  activeClassName?: string;
};

const ActiveNavLink: React.FC<Props> = ({
  children,
  className = '',
  // keep prop for compatibility but do NOT apply it (no color/size changes)
  activeClassName,
  ...rest
}) => {
  return (
    <NavLink
      {...rest}
      // don't modify color or font-size here — use the className passed in from where this component is used
      className={({ isActive }) =>
        `${className} ${isActive ? '' : 'text-white hover:text-purple-400'}`.trim()
      }
    >
      {({ isActive }: { isActive: boolean }) =>
        isActive ? <SparklesText>{children}</SparklesText> : <>{children}</>
      }
    </NavLink>
  );
};

export default ActiveNavLink;