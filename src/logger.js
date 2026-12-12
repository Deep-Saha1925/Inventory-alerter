// Minimal dependency-free logger. Set LOG_LEVEL=silent to mute (used in tests).
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

function threshold() {
  return LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;
}

function write(level, message, meta) {
  if (LEVELS[level] < threshold()) return;
  const line = `${new Date().toISOString()} [${level.toUpperCase()}] ${message}`;
  const out = meta === undefined ? line : `${line} ${JSON.stringify(meta)}`;
  (level === 'error' || level === 'warn' ? console.error : console.log)(out);
}

export const debug = (m, meta) => write('debug', m, meta);
export const info = (m, meta) => write('info', m, meta);
export const warn = (m, meta) => write('warn', m, meta);
export const error = (m, meta) => write('error', m, meta);

export default { debug, info, warn, error };
