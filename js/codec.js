// The whole menu travels inside the link (after #m=), compressed, so no server or database is needed.

const PREFIX = '1';

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('The menu link is damaged.');
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function pipe(bytes, stream) {
  const output = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(output).arrayBuffer());
}

export async function encodeMenu(menu) {
  const json = new TextEncoder().encode(JSON.stringify(menu));
  return PREFIX + toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

export async function decodeMenu(code) {
  if (!code || code[0] !== PREFIX) throw new Error('This menu link is from an unknown version.');
  if (code.length > 12000) throw new Error('The menu link is too long.');
  let bytes;
  try {
    bytes = await pipe(fromBase64Url(code.slice(1)), new DecompressionStream('deflate-raw'));
  } catch {
    throw new Error('The menu link is damaged. Ask the restaurant for a new QR code.');
  }
  if (bytes.length > 200000) throw new Error('The menu link is too large.');
  return JSON.parse(new TextDecoder().decode(bytes));
}
