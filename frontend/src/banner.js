const ART = [
  String.raw` __  _______ ___ ___ `,
  String.raw` \ \/ /_   _| __| _ \ `,
  String.raw`  >  <  | | | _||   / `,
  String.raw` /_/\_\ |_| |___|_|_\ `,
];
const SHADES = [28, 34, 40, 46];

export function banner(cols) {
  const c = (n, s) => '\x1b[38;5;' + n + 'm' + s + '\x1b[0m';
  const dim = (s) => '\x1b[2;32m' + s + '\x1b[0m';
  const line = dim(' ' + '-'.repeat(Math.max(10, Math.min(cols - 2, 40))));
  return [
    '',
    ...ART.map((l, i) => c(SHADES[i], l)),
    '',
    ' ' + c(46, 'Welcome, operator.') + ' Secure web shell online.',
    dim(' ' + new Date().toLocaleString()),
    dim(' type ') + c(46, 'help') + dim(' for shell commands'),
    line,
    '',
    '',
  ].join('\r\n');
}
