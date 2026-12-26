// 여러 소리가 겹쳐 1을 넘으면 그 순간만 낮춘다. 넘친 소리는 브라우저가 잘라 지직거린다.
// Godot의 웹 재생 방식(Sample)은 버스 효과를 지원하지 않아, 스피커로 나가는 연결을 여기로 돌린다.
// index.html이 게임보다 먼저 읽는다. 내보낼 때 addons/web_music이 빌드 폴더의 music/에 복사한다.
(() => {
  const THRESHOLD = -3, RATIO = 20; // dB
  const connect = AudioNode.prototype.connect;
  const limiters = new WeakMap();

  function limiter(context) {
    if (!limiters.has(context)) {
      const squeeze = new DynamicsCompressorNode(context, { threshold: THRESHOLD, knee: 0, ratio: RATIO, attack: 0.002, release: 0.25 });
      // 브라우저가 줄인 만큼 전체를 다시 키우므로(Web Audio 규격의 makeup gain) 그만큼 되돌린다.
      const makeup = -THRESHOLD * (1 - 1 / RATIO) * 0.6;
      const restore = new GainNode(context, { gain: 10 ** (-makeup / 20) });
      connect.call(squeeze, restore);
      connect.call(restore, context.destination);
      limiters.set(context, squeeze);
    }
    return limiters.get(context);
  }

  AudioNode.prototype.connect = function (target, ...rest) {
    if (!(target instanceof AudioDestinationNode)) return connect.call(this, target, ...rest);
    connect.call(this, limiter(this.context), ...rest);
    return target;
  };
})();
