/**
 * The telemetry a skin is drawn with, and its text: what the dash's formatters
 * (simracing_dash libs/render_engine/render_formatters.c) print for each binding.
 */

/** Binding key to raw value: times and the delta in ms, gear -1 = R and 0 = N. */
export type Telemetry = Record<string, number | string>;

/** RENDER_MAX_TEXT_LEN is 16 bytes with the NUL, so the dash cuts every value here. */
const MAX_TEXT = 15;

const int = (v: number) => String(Math.trunc(v));
const oneDecimal = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : '--');
const count = (v: number) => (v === 0 ? '--' : int(v));
const enumIndex = (v: number) => (v === 255 ? '--' : int(v));
const gear = (v: number) => (v === -1 ? 'R' : v === 0 ? 'N' : int(v));
const pad = (v: number, n: number) => String(v).padStart(n, '0');

function time(ms: number): string {
  if (ms <= 0 || ms > 24 * 3_600_000) return '-:--.---';
  return `${Math.floor(ms / 60_000)}:${pad(Math.floor(ms / 1000) % 60, 2)}.${pad(ms % 1000, 3)}`;
}

function delta(ms: number): string {
  const abs = Math.abs(ms);
  return `${ms < 0 ? '-' : '+'}${Math.floor(abs / 1000)}.${pad(abs % 1000, 3)}`;
}

const CORNERS = ['fl', 'fr', 'rl', 'rr'];
const corners = (prefix: string) =>
  Object.fromEntries(CORNERS.map((c) => [`${prefix}_${c}`, oneDecimal]));

const FORMATTERS: Record<string, (v: number) => string> = {
  'powertrain.rpm': int,
  'powertrain.gear': gear,
  'powertrain.speed_kph': int,
  'powertrain.fuel_remaining': oneDecimal,
  'powertrain.fuel_used': oneDecimal,
  'powertrain.fuel_per_lap': oneDecimal,
  'powertrain.laps_remaining_on_fuel': oneDecimal,
  'powertrain.water_temp_c': oneDecimal,
  'powertrain.oil_temp_c': oneDecimal,
  'powertrain.throttle_pct': int,
  'powertrain.brake_pct': int,
  'powertrain.clutch_pct': int,
  'session.delta_time': delta,
  'session.current_lap_time': time,
  'session.best_lap_time': time,
  'session.last_lap_time': time,
  'session.predicted_lap_time': time,
  'session.current_sector_time': time,
  'session.last_sector_time': time,
  'session.current_lap': int,
  'session.total_laps': count,
  'session.position': int,
  'session.total_cars': int,
  'electronics.abs_level': int,
  'electronics.tc_level': int,
  'electronics.tc_cut': int,
  'electronics.engine_map': int,
  'electronics.flags': int,
  ...corners('electronics.brake_temp'),
  ...corners('tyres.temp'),
  ...corners('tyres.pressure'),
  'tyres.compound': enumIndex,
  'session_id.session_type': enumIndex,
};
const TEXT_KEYS = new Set(['session_id.track_name', 'session_id.car_model']);

export const isBindingKey = (key: string) => key in FORMATTERS || TEXT_KEYS.has(key);

/** The text the dash shows for `key`, or null when it has no such binding or no value yet. */
export function bindingText(key: string, data: Telemetry): string | null {
  const value = data[key];
  if (value === undefined || !isBindingKey(key)) return null;
  const text = TEXT_KEYS.has(key) ? String(value) : FORMATTERS[key](Number(value));
  return text.slice(0, MAX_TEXT);
}

/** strtof(): how a bar, an indicator and a led_strip read that text back. */
export const textToNumber = (text: string) => Number.parseFloat(text) || 0;
