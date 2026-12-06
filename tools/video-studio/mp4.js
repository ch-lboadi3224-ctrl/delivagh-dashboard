// Frame-exact H.264 MP4 from a canvas: WebCodecs encodes, this file writes a plain
// (non-fragmented, moov-first) MP4 that plays in every browser, iPhones included.
(function () {
  const enc = new TextEncoder();
  function box(type, ...parts) {
    const body = concat(parts);
    const out = new Uint8Array(8 + body.length);
    new DataView(out.buffer).setUint32(0, out.length);
    out.set(enc.encode(type), 4);
    out.set(body, 8);
    return out;
  }
  function full(type, version, flags, ...parts) {
    return box(type, u8([version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]), ...parts);
  }
  function concat(parts) {
    const arrs = parts.map(p => p instanceof Uint8Array ? p : new Uint8Array(p));
    const len = arrs.reduce((a, b) => a + b.length, 0);
    const out = new Uint8Array(len);
    let o = 0;
    for (const a of arrs) { out.set(a, o); o += a.length; }
    return out;
  }
  const u8 = a => new Uint8Array(a);
  function u32(...vals) { const b = new Uint8Array(vals.length * 4); const d = new DataView(b.buffer); vals.forEach((v, i) => d.setUint32(i * 4, v >>> 0)); return b; }
  function u16(...vals) { const b = new Uint8Array(vals.length * 2); const d = new DataView(b.buffer); vals.forEach((v, i) => d.setUint16(i * 2, v & 0xffff)); return b; }
  const MATRIX = u32(0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000);

  window.muxMp4 = function ({ width, height, fps, avcC, samples }) {
    // samples: [{ data: Uint8Array, key: bool }], one per frame at constant fps
    const n = samples.length;
    const timescale = fps * 1000, delta = 1000;
    const dur = n * delta;
    const movieTs = 1000, movieDur = Math.round(n / fps * 1000);

    const avc1 = box('avc1',
      u8([0, 0, 0, 0, 0, 0]), u16(1), u16(0, 0), u32(0, 0, 0), u16(width, height),
      u32(0x00480000, 0x00480000, 0), u16(1), new Uint8Array(32), u16(0x0018, 0xffff),
      box('avcC', avcC));
    const stsd = full('stsd', 0, 0, u32(1), avc1);
    const stts = full('stts', 0, 0, u32(1, n, delta));
    const keys = samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean);
    const stss = full('stss', 0, 0, u32(keys.length, ...keys));
    const stsc = full('stsc', 0, 0, u32(1, 1, n, 1));
    const stsz = full('stsz', 0, 0, u32(0, n, ...samples.map(s => s.data.length)));
    const build = offset => {
      const stco = full('stco', 0, 0, u32(1, offset));
      const stbl = box('stbl', stsd, stts, stss, stsc, stsz, stco);
      const minf = box('minf', full('vmhd', 0, 1, u16(0, 0, 0, 0)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
      const mdia = box('mdia',
        full('mdhd', 0, 0, u32(0, 0, timescale, dur), u16(0x55c4, 0)),
        full('hdlr', 0, 0, u32(0), enc.encode('vide'), u32(0, 0, 0), enc.encode('VideoHandler\0')),
        minf);
      const tkhd = full('tkhd', 0, 3, u32(0, 0, 1, 0, movieDur, 0, 0), u16(0, 0, 0, 0), MATRIX, u32(width << 16, height << 16));
      const trak = box('trak', tkhd, mdia);
      const mvhd = full('mvhd', 0, 0, u32(0, 0, movieTs, movieDur, 0x00010000), u16(0x0100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0), u32(2));
      return box('moov', mvhd, trak);
    };
    const ftyp = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2avc1mp41'));
    const moovSize = build(0).length;
    const moov = build(ftyp.length + moovSize + 8);
    const data = concat(samples.map(s => s.data));
    const mdatHead = new Uint8Array(8);
    new DataView(mdatHead.buffer).setUint32(0, data.length + 8);
    mdatHead.set(enc.encode('mdat'), 4);
    return new Blob([ftyp, moov, mdatHead, data], { type: 'video/mp4' });
  };

  window.encodeCanvas = async function ({ canvas, frames, fps, paintFrame, bitrate, codec = 'avc1.42E028', keyEvery = 60 }) {
    const samples = [];
    let avcC = null, err = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta?.decoderConfig?.description && !avcC) avcC = new Uint8Array(meta.decoderConfig.description);
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        samples.push({ data, key: chunk.type === 'key', ts: chunk.timestamp });
      },
      error: e => { err = e; },
    });
    const config = { codec, width: canvas.width, height: canvas.height, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' };
    const sup = await VideoEncoder.isConfigSupported(config);
    if (!sup.supported) throw new Error('encoder config not supported: ' + codec);
    encoder.configure(config);
    for (let i = 0; i < frames; i++) {
      paintFrame(i / fps);
      const vf = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(vf, { keyFrame: i % keyEvery === 0 });
      vf.close();
      while (encoder.encodeQueueSize > 4) await new Promise(r => encoder.addEventListener('dequeue', r, { once: true }));
      if (err) throw err;
    }
    await encoder.flush();
    encoder.close();
    samples.sort((a, b) => a.ts - b.ts);
    return muxMp4({ width: canvas.width, height: canvas.height, fps, avcC, samples });
  };
})();
