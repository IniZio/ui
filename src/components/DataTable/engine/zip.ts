/** One file of a zip archive, as pieces of text. */
export type ZipFile = { name: string; text: Iterable<string> };

type Bytes = Uint8Array<ArrayBuffer>;
type Packed = { name: Bytes; data: Blob; crc: number; size: number; method: number };

/** How long the writer holds the page before it lets it draw, in ms. */
const TURN = 16;
const DEFLATED = 8;
const STORED = 0;
/** Version 2.0 of the format, names in UTF-8, and 1 January 1980, the first day it can say. */
const VERSION = 20;
const UTF8 = 0x0800;
const DATE = 0x0021;

let table: Uint32Array | undefined;

function crcTable(): Uint32Array {
  return Uint32Array.from({ length: 256 }, (_, byte) => {
    let value = byte;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value;
  });
}

function crcOf(bytes: Bytes, before: number): number {
  const steps = (table ??= crcTable());
  let crc = ~before;
  for (const byte of bytes) crc = (steps[(crc ^ byte) & 0xff] as number) ^ (crc >>> 8);
  return ~crc >>> 0;
}

/** The browser's own compressor, or undefined where it has none for this format. The archive is then larger, and as good. */
function deflater(): CompressionStream | undefined {
  try {
    return new CompressionStream('deflate-raw');
  } catch {
    return undefined;
  }
}

/** Takes pieces of bytes, compressed or as they are, and gives them back as one blob. */
function press() {
  const stream = deflater();
  if (!stream) {
    const plain: Bytes[] = [];
    return {
      method: STORED,
      add: async (bytes: Bytes) => void plain.push(bytes),
      end: async () => new Blob(plain),
    };
  }
  const writer = stream.writable.getWriter();
  const packed = new Response(stream.readable).blob();
  return {
    method: DEFLATED,
    add: (bytes: Bytes) => writer.write(bytes),
    end: async () => {
      await writer.close();
      return packed;
    },
  };
}

/** Lets the page draw and take input. A message comes sooner than a timer, also in a tab at the back. */
const breathe = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(0);
  });

async function pack({ name, text }: ZipFile): Promise<Packed> {
  const encoder = new TextEncoder();
  const { method, add, end } = press();
  let crc = 0;
  let size = 0;
  let turn = performance.now();
  for (const piece of text) {
    const bytes = encoder.encode(piece);
    crc = crcOf(bytes, crc);
    size += bytes.length;
    await add(bytes);
    if (performance.now() - turn < TURN) continue;
    await breathe();
    turn = performance.now();
  }
  return { name: encoder.encode(name), data: await end(), crc, size, method };
}

type Field = readonly [bytes: 2 | 4, value: number];

/** Numbers of 2 or 4 bytes, lowest byte first. */
function fields(...values: readonly Field[]): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(values.reduce((sum, [bytes]) => sum + bytes, 0)));
  let at = 0;
  for (const [bytes, value] of values) {
    if (bytes === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += bytes;
  }
  return view.buffer;
}

/** What the header before a file and its line in the list at the end both say. */
const about = ({ name, data, crc, size, method }: Packed): Field[] => [
  [2, VERSION],
  [2, UTF8],
  [2, method],
  [2, 0],
  [2, DATE],
  [4, crc],
  [4, data.size],
  [4, size],
  [2, name.length],
  [2, 0],
];

/** Files as one zip archive. Each is compressed where the browser can, and stored as it is where it cannot. */
export async function zip(files: readonly ZipFile[], type: string): Promise<Blob> {
  const parts: BlobPart[] = [];
  const list: BlobPart[] = [];
  let offset = 0;
  let listSize = 0;
  for (const file of files) {
    const packed = await pack(file);
    const { name, data } = packed;
    const head = fields([4, 0x04034b50], ...about(packed));
    // No comment, one disk, no attributes, then where the file starts.
    const none: Field[] = [
      [2, 0],
      [2, 0],
      [2, 0],
      [4, 0],
    ];
    const entry = fields([4, 0x02014b50], [2, VERSION], ...about(packed), ...none, [4, offset]);
    parts.push(head, name, data);
    list.push(entry, name);
    offset += head.byteLength + name.length + data.size;
    listSize += entry.byteLength + name.length;
  }
  const count: Field = [2, files.length];
  const end = fields([4, 0x06054b50], [4, 0], count, count, [4, listSize], [4, offset], [2, 0]);
  return new Blob([...parts, ...list, end], { type });
}
