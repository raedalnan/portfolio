const paths = {
  right: 'M3.5 9h11m-4.5-4.5 4.5 4.5-4.5 4.5',
  left: 'M14.5 9h-11M8 4.5 3.5 9 8 13.5',
  up: 'M9 14.5v-11M4.5 8 9 3.5 13.5 8',
  external: 'M4.5 13.5 13.5 4.5m-7 0h7v7',
};

export default function ArrowIcon({ direction = 'right' }) {
  return <svg className="arrow-icon" viewBox="0 0 18 18" width="18" height="18"
    fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">
    <path d={paths[direction]} />
  </svg>;
}
