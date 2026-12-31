const FPS = 60;

/** Gives the page `window.encode`: pictures [from, to) of a canvas go to the server as one H.264 stream. */
export function recorder(canvas, picture) {
  window.encode = async (from, to, name) => {
    const parts = [];
    let failed;
    const encoder = new VideoEncoder({
      output: (chunk) => {
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        parts.push(bytes);
      },
      error: (e) => {
        failed = e;
      },
    });
    const big = canvas.width > 1080;
    const config = {
      codec: big ? 'avc1.640034' : 'avc1.64002a',
      width: canvas.width,
      height: canvas.height,
      framerate: FPS,
      bitrate: big ? 60e6 : 16e6,
      avc: { format: 'annexb' },
      latencyMode: 'quality',
    };
    const hard = await VideoEncoder.isConfigSupported({
      ...config,
      hardwareAcceleration: 'prefer-hardware',
    });
    encoder.configure({
      ...config,
      hardwareAcceleration: hard.supported ? 'prefer-hardware' : 'no-preference',
    });
    for (let i = from; i < to; i++) {
      picture(i / FPS);
      const frame = new VideoFrame(canvas, { timestamp: ((i - from) * 1e6) / FPS });
      encoder.encode(frame, { keyFrame: (i - from) % 120 === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 1));
      if (failed) throw failed;
      if (i % 60 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    await encoder.flush();
    await fetch(`/part/${name}`, { method: 'POST', body: new Blob(parts) });
    return { hardware: hard.supported, bytes: parts.reduce((s, p) => s + p.length, 0) };
  };
}
