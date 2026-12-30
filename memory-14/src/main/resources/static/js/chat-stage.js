/* 原版「黄昏之时」背景：只播放一次，不循环、不重置进度。 */
(function () {
  'use strict';
  function boot() {
    var video = document.getElementById('chatBackground');
    if (!video) return;
    video.loop = false;
    video.muted = true;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.autoplay = false;
      video.pause();
      return;
    }
    video.addEventListener('playing', function () { video.classList.add('is-ready'); });
    video.addEventListener('error', function () { video.style.display = 'none'; });
    function play() {
      var attempt = video.play();
      if (attempt && attempt.catch) attempt.catch(function () {});
    }
    play();
    // 后台暂停可以续播；已经播放结束时保留最后一帧，不重新开始。
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && video.paused && !video.ended && !video.error) play();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
