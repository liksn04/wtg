declare module 'flubber' {
  export function interpolate(
    from: [number, number][] | string,
    to: [number, number][] | string,
    options?: { maxSegmentLength?: number; string?: boolean }
  ): (t: number) => [number, number][] | string;
  export function combine(
    from: unknown,
    to: unknown,
    options?: { maxSegmentLength?: number; string?: boolean; single?: boolean }
  ): (t: number) => unknown;
  export function separate(
    from: unknown,
    to: unknown,
    options?: { maxSegmentLength?: number; string?: boolean; single?: boolean }
  ): (t: number) => unknown;
}
