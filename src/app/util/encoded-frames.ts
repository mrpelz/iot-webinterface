/** What Chrome had before the standard. */
type ChromeReceiver = RTCRtpReceiver & {
  createEncodedStreams?: () => {
    readable: ReadableStream<RTCEncodedVideoFrame>;
    writable: WritableStream<RTCEncodedVideoFrame>;
  };
};

type OnFrame = (rtpTimestamp: number, data: ArrayBuffer) => void;

const readInWorker = (
  receiver: RTCRtpReceiver,
  onFrame: OnFrame,
  signal: AbortSignal,
) => {
  const worker = new Worker(
    new URL(
      '../../workers/frames.js',
      import.meta.url,
    ) /* webpackChunkName: 'frames' */,
  );
  worker.addEventListener(
    'message',
    ({ data }: MessageEvent<Parameters<OnFrame>>) => onFrame(...data),
  );
  signal.addEventListener('abort', () => worker.terminate(), { once: true });

  receiver.transform = new RTCRtpScriptTransform(worker);
};

/**
 * Reads the frames of a video as they arrive by WebRTC, before they are decoded.
 * It has to be called before the connection is made.
 */
export const readFrames = (
  receiver: RTCRtpReceiver,
  onFrame: OnFrame,
  signal: AbortSignal,
): void => {
  if ('RTCRtpScriptTransform' in globalThis) {
    readInWorker(receiver, onFrame, signal);
    return;
  }

  // Chrome before 141, e.g. the WebView of a tablet. There, it's in the page.
  const streams = (receiver as ChromeReceiver).createEncodedStreams?.();

  streams?.readable
    .pipeThrough(
      new TransformStream<RTCEncodedVideoFrame, RTCEncodedVideoFrame>({
        transform: (frame, controller) => {
          const { rtpTimestamp = 0 } = frame.getMetadata();
          onFrame(rtpTimestamp, frame.data);

          controller.enqueue(frame);
        },
      }),
    )
    .pipeTo(streams.writable)
    .catch(() => {
      // the connection was closed
    });
};
