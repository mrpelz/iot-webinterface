if (module.hot) module.hot.accept();

declare const self: DedicatedWorkerGlobalScope;

// What is told about a picture is before it. 64 kB are more than enough for that.
const HEAD_SIZE = 64 * 1024;

/**
 * Sits between the network and the decoder, and sends the beginning of each
 * frame to the page. The frames themselves are passed on as they are.
 */
self.addEventListener('rtctransform', ({ transformer }) => {
  const port = transformer.options as MessagePort;

  transformer.readable
    .pipeThrough(
      new TransformStream<RTCEncodedVideoFrame, RTCEncodedVideoFrame>({
        transform: (frame, controller) => {
          const { rtpTimestamp } = frame.getMetadata();
          port.postMessage([rtpTimestamp, frame.data.slice(0, HEAD_SIZE)]);

          controller.enqueue(frame);
        },
      }),
    )
    .pipeTo(transformer.writable)
    .catch(() => {
      // the connection was closed
    });
});
