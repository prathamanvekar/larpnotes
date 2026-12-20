/** Small deterministic teaching models, not a live network stack. */
export function ipv4Subnet(address: string, prefix: number) {
  const parts = address.trim().split('.');
  if (parts.length !== 4 || parts.some(p => !/^\d{1,3}$/.test(p) || Number(p) > 255))
    throw new Error('Enter four IPv4 octets from 0 to 255, for example 192.168.10.77.');
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32)
    throw new Error('Enter a whole prefix length from 0 to 32.');
  const value = parts.reduce((n, p) => n * 256 + Number(p), 0);
  const size = 2 ** (32 - prefix);
  const network = Math.floor(value / size) * size;
  const last = network + size - 1;
  const format = (n: number) => [24,16,8,0].map(shift => Math.floor(n / 2 ** shift) % 256).join('.');
  const usable = prefix < 31 ? size - 2 : size;
  return {
    network: format(network), last: format(last), mask: format(2 ** 32 - size), size, usable,
    firstHost: format(prefix < 31 ? network + 1 : network),
    lastHost: format(prefix < 31 ? last - 1 : last),
    special: prefix === 31 ? 'Point-to-point /31: both addresses can be endpoints; no directed broadcast.' : prefix === 32 ? 'Host route /32: one address; no subnet broadcast.' : '',
    bits: parts.map(p => Number(p).toString(2).padStart(8, '0')).join(''),
  };
}
export function transmissionDelay(bytes: number, megabits: number) {
  return bytes * 8 / (megabits * 1000); // milliseconds, decimal Mb/s
}
export const hammingOriginal = [0,1,1,0,0,1,1];
export function hammingSyndrome(bits: number[]) {
  if (bits.length !== 7 || bits.some(b => b !== 0 && b !== 1)) throw new Error('Use exactly seven binary bits.');
  const checks = [1,2,4].map(mask => bits.reduce((parity,bit,i) => ((i+1)&mask) ? parity ^ bit : parity,0));
  return { checks, position: checks[0] + 2*checks[1] + 4*checks[2] };
}
/** Deliberately tiny textbook RSA. Never use for protecting real data. */
export function rsaToy(message: number) {
  if (!Number.isInteger(message) || message<0 || message>=33) throw new Error('Enter a whole message value from 0 to 32.');
  const ciphertext = message ** 3 % 33;
  // All intermediate integers in this fixed toy fit exactly below 2^53.
  return { ciphertext, recovered: ciphertext ** 7 % 33 };
}
