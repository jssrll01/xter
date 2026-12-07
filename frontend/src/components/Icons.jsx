const make = (children) => function Icon(props) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
};

export const Sun = make(<><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></>);
export const Moon = make(<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />);
export const Power = make(<path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10" />);
export const Plus = make(<path d="M12 5v14M5 12h14" />);
export const X = make(<path d="M18 6L6 18M6 6l12 12" />);
export const Pencil = make(<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />);
export const ZoomIn = make(<><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35M11 8v6M8 11h6" /></>);
export const ZoomOut = make(<><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35M8 11h6" /></>);
export const Activity = make(<path d="M22 12h-4l-3 9L9 3l-3 9H2" />);
export const ArrowUp = make(<path d="M12 19V5M5 12l7-7 7 7" />);
export const ArrowDown = make(<path d="M12 5v14M19 12l-7 7-7-7" />);
export const Clock = make(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>);
